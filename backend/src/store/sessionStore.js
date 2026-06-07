/**
 * sessionStore.js
 *
 * In-memory session store for the Interview Session Orchestrator.
 * Each session lives for SESSION_TTL_MS (default 90 minutes).
 * A background sweep runs every 10 minutes to evict expired sessions.
 *
 * Session shape:
 * {
 *   sessionId          : string   — uuid v4
 *   role               : string
 *   interviewType      : string
 *   experienceLevel    : string
 *   candidateProfile   : object   — output of resumeAnalysis.service
 *   questions          : array    — pre-generated seed questions
 *   currentQuestionIndex : number
 *   conversationHistory: array    — [{question, answer, category, difficulty}]
 *   evaluations        : array    — [{question, answer, evaluation}]
 *   startTime          : Date
 *   lastActivityAt     : Date
 *   interviewStatus    : 'active' | 'completed' | 'expired'
 * }
 */

const { v4: uuidv4 } = require('uuid');

const SESSION_TTL_MS    = 90 * 60 * 1000;  // 90 minutes
const SWEEP_INTERVAL_MS = 10 * 60 * 1000;  // sweep every 10 min

const sessions = new Map();

// ─── Sweep expired sessions ───────────────────────────────────────────────────
const sweepExpired = () => {
  const now = Date.now();
  let count = 0;
  for (const [id, session] of sessions) {
    if (now - session.lastActivityAt.getTime() > SESSION_TTL_MS) {
      sessions.delete(id);
      count++;
    }
  }
  if (count > 0) console.log(`[SessionStore] Swept ${count} expired session(s).`);
};

const sweepInterval = setInterval(sweepExpired, SWEEP_INTERVAL_MS);
// Prevent the interval from blocking Node.js process exit
if (sweepInterval.unref) sweepInterval.unref();

// ─── Create ───────────────────────────────────────────────────────────────────
const createSession = ({ role, interviewType, experienceLevel, candidateProfile, questions }) => {
  const sessionId = uuidv4();
  const session = {
    sessionId,
    role,
    interviewType,
    experienceLevel,
    candidateProfile,
    questions:            [...questions],
    currentQuestionIndex: 0,
    conversationHistory:  [],
    evaluations:          [],
    startTime:            new Date(),
    lastActivityAt:       new Date(),
    interviewStatus:      'active',
  };
  sessions.set(sessionId, session);
  console.log(`[SessionStore] Created session ${sessionId} | Role: ${role} | Questions: ${questions.length}`);
  return session;
};

// ─── Get ──────────────────────────────────────────────────────────────────────
const getSession = (sessionId) => {
  const session = sessions.get(sessionId);
  if (!session) return null;

  // Mark expired on read
  if (Date.now() - session.lastActivityAt.getTime() > SESSION_TTL_MS) {
    session.interviewStatus = 'expired';
  }
  return session;
};

// ─── Update ───────────────────────────────────────────────────────────────────
const updateSession = (sessionId, patch) => {
  const session = sessions.get(sessionId);
  if (!session) return null;
  Object.assign(session, patch, { lastActivityAt: new Date() });
  return session;
};

// ─── Append a new AI-generated question to the session ────────────────────────
const appendQuestion = (sessionId, question) => {
  const session = sessions.get(sessionId);
  if (!session) return null;
  session.questions.push(question);
  session.lastActivityAt = new Date();
  return session;
};

// ─── Append a completed Q&A turn to history ───────────────────────────────────
const appendConversationTurn = (sessionId, { question, answer, category, difficulty }) => {
  const session = sessions.get(sessionId);
  if (!session) return null;
  session.conversationHistory.push({ question, answer, category, difficulty });
  session.lastActivityAt = new Date();
  return session;
};

// ─── Store an evaluation result ───────────────────────────────────────────────
const storeEvaluation = (sessionId, evalRecord) => {
  const session = sessions.get(sessionId);
  if (!session) return null;
  session.evaluations.push(evalRecord);
  session.lastActivityAt = new Date();
  return session;
};

// ─── Delete (manual cleanup) ──────────────────────────────────────────────────
const deleteSession = (sessionId) => sessions.delete(sessionId);

// ─── Stats ────────────────────────────────────────────────────────────────────
const getStats = () => ({
  totalSessions:  sessions.size,
  activeSessions: [...sessions.values()].filter(s => s.interviewStatus === 'active').length,
});

module.exports = {
  createSession,
  getSession,
  updateSession,
  appendQuestion,
  appendConversationTurn,
  storeEvaluation,
  deleteSession,
  getStats,
};
