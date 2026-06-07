/**
 * interviewSession.service.js
 *
 * Core orchestration layer. Coordinates all AI micro-services:
 *   resumeAnalysis → questionGeneration → interviewAgent → answerEvaluation → reportGenerator
 *
 * The controller calls only these functions — no AI calls ever reach the controller.
 */

const { analyzeResume }      = require('./resumeAnalysis.service');
const { generateQuestions }  = require('./questionGeneration.service');
const { getNextQuestion }    = require('./interviewAgent.service');
const { evaluateAnswer }     = require('./answerEvaluation.service');
const { generateInterviewReport } = require('./reportGenerator.service');

const store = require('../store/sessionStore');

// ─── Constants ────────────────────────────────────────────────────────────────
const MIN_QUESTIONS_BEFORE_COMPLETION = 6;  // AI agent can signal done only after this many turns
const MAX_QUESTIONS_HARD_STOP         = 20; // Absolute ceiling

// ─── Utility: extract question text from object or string ─────────────────────
const qText = (q) => (typeof q === 'object' ? q.question : q);

// ─────────────────────────────────────────────────────────────────────────────
// 1. START SESSION
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Orchestrate: analyzeResume → generateQuestions → createSession
 *
 * @param {{ resumeText, role, interviewType, experienceLevel }} params
 * @returns {{ sessionId, firstQuestion, candidateSummary, totalSeededQuestions }}
 */
const startSession = async ({ resumeText, role, interviewType, experienceLevel }) => {
  console.log('\n[Orchestrator] ─── START SESSION ────────────────────────────────');
  console.log(`  Role: ${role} | Type: ${interviewType} | Level: ${experienceLevel}`);

  // ── Step 1: Resume Analysis ────────────────────────────────────────────────
  console.log('[Orchestrator] Step 1/2 → Resume Analysis...');
  const { analysis: candidateProfile } = await analyzeResume({ resumeText, targetRole: role });
  console.log(`[Orchestrator]   ✓ Profile built — Skills: ${(candidateProfile.skills || []).length}`);

  // ── Step 2: Question Generation ───────────────────────────────────────────
  console.log('[Orchestrator] Step 2/2 → Question Generation...');
  const { questions } = await generateQuestions(role, interviewType, experienceLevel, candidateProfile);
  console.log(`[Orchestrator]   ✓ Generated ${questions.length} seed questions`);

  // ── Step 3: Create Session ────────────────────────────────────────────────
  const session = store.createSession({
    role, interviewType, experienceLevel, candidateProfile, questions,
  });

  const firstQuestion = questions[0];

  console.log(`[Orchestrator] ✅ Session ${session.sessionId} ready — first question set`);

  return {
    sessionId:            session.sessionId,
    firstQuestion:        { ...firstQuestion, index: 1, total: questions.length },
    candidateSummary:     candidateProfile.candidateSummary || '',
    skills:               candidateProfile.skills || [],
    totalSeededQuestions: questions.length,
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. SUBMIT ANSWER
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Orchestrate: validateSession → evaluateAnswer → getNextQuestion (agent) → updateSession
 *
 * @param {{ sessionId, answer }} params
 * @returns {{ evaluation, nextQuestion, interviewComplete, questionsAnswered }}
 */
const submitAnswer = async ({ sessionId, answer }) => {
  // ── Validate session ───────────────────────────────────────────────────────
  const session = store.getSession(sessionId);
  if (!session)                                 throw Object.assign(new Error('Session not found.'),              { statusCode: 404 });
  if (session.interviewStatus === 'expired')    throw Object.assign(new Error('Session has expired.'),            { statusCode: 410 });
  if (session.interviewStatus === 'completed')  throw Object.assign(new Error('Interview already completed.'),    { statusCode: 409 });

  const { role, interviewType, experienceLevel, candidateProfile, questions, currentQuestionIndex, conversationHistory } = session;

  const currentQuestion = questions[currentQuestionIndex];
  if (!currentQuestion) throw Object.assign(new Error('No current question found in session.'), { statusCode: 500 });

  const currentQText = qText(currentQuestion);
  const category     = currentQuestion.category   || 'Technical';
  const difficulty   = currentQuestion.difficulty || 'Medium';

  console.log(`\n[Orchestrator] ─── ANSWER #${currentQuestionIndex + 1} (${sessionId.slice(0, 8)}) ───`);
  console.log(`  Category: ${category} | Difficulty: ${difficulty}`);

  // ── Step 1: Evaluate answer (parallel with agent step using Promise.all) ──
  console.log('[Orchestrator] Step 1/2 → Evaluate answer + generate next question (parallel)...');

  const questionsAnsweredSoFar = conversationHistory.length + 1;
  const isHardStop = questionsAnsweredSoFar >= MAX_QUESTIONS_HARD_STOP;

  const [evalResult, agentResult] = await Promise.all([
    // Answer evaluation
    evaluateAnswer(currentQText, answer, category, difficulty, role),

    // Next question (agent) — only if not at hard stop
    isHardStop
      ? Promise.resolve({ interviewComplete: true, closingMessage: 'You have completed all interview questions. Excellent effort!' })
      : getNextQuestion({
          candidateProfile,
          role,
          interviewType,
          experienceLevel,
          currentQuestion: currentQText,
          candidateAnswer: answer,
          conversationHistory,
        }),
  ]);

  console.log(`[Orchestrator]   ✓ Eval score: ${evalResult.evaluation?.overallScore}/10 | Agent: ${agentResult.interviewComplete ? 'COMPLETE' : `[${agentResult.category}/${agentResult.difficulty}]`}`);

  // ── Step 2: Persist everything ────────────────────────────────────────────
  const evalRecord = {
    question:   currentQText,
    answer,
    category,
    difficulty,
    evaluation: evalResult.evaluation,
  };

  store.storeEvaluation(sessionId, evalRecord);
  store.appendConversationTurn(sessionId, { question: currentQText, answer, category, difficulty });

  // Apply agent's completion override only after minimum questions
  const shouldComplete = agentResult.interviewComplete && questionsAnsweredSoFar >= MIN_QUESTIONS_BEFORE_COMPLETION;

  if (shouldComplete || isHardStop) {
    store.updateSession(sessionId, {
      interviewStatus: 'completed',
      currentQuestionIndex: currentQuestionIndex + 1,
      endTime: new Date(),
    });
    console.log(`[Orchestrator] ✅ Interview complete — ${questionsAnsweredSoFar} questions answered`);
    return {
      evaluation:       evalResult.evaluation,
      interviewComplete: true,
      closingMessage:   agentResult.closingMessage || 'Interview complete. Thank you for your time!',
      questionsAnswered: questionsAnsweredSoFar,
    };
  }

  // ── Step 3: Append AI-generated next question & advance index ─────────────
  const nextQObj = {
    question:   agentResult.question,
    category:   agentResult.category,
    difficulty: agentResult.difficulty,
    reasoning:  agentResult.reasoning,
    isGenerated: true,
  };

  store.appendQuestion(sessionId, nextQObj);
  store.updateSession(sessionId, { currentQuestionIndex: currentQuestionIndex + 1 });

  // Read updated session to get fresh question count
  const updatedSession = store.getSession(sessionId);

  return {
    evaluation:         evalResult.evaluation,
    interviewComplete:  false,
    nextQuestion: {
      ...nextQObj,
      index: updatedSession.currentQuestionIndex + 1,
      total: updatedSession.questions.length,
    },
    questionsAnswered: questionsAnsweredSoFar,
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. FINISH — Generate Final Report
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Orchestrate: aggregateEvaluations → generateReport → markSessionComplete
 *
 * @param {{ sessionId }} params
 * @returns {object} Full interview report
 */
const finishSession = async ({ sessionId }) => {
  const session = store.getSession(sessionId);
  if (!session) throw Object.assign(new Error('Session not found.'), { statusCode: 404 });
  if (session.interviewStatus === 'expired') throw Object.assign(new Error('Session has expired.'), { statusCode: 410 });

  // If somehow finish is called before completing, mark it done
  if (session.interviewStatus === 'active') {
    store.updateSession(sessionId, { interviewStatus: 'completed', endTime: new Date() });
  }

  const freshSession = store.getSession(sessionId);

  console.log(`\n[Orchestrator] ─── FINISH (${sessionId.slice(0, 8)}) ───`);
  console.log(`  Evaluations: ${freshSession.evaluations.length} | Duration: ${Math.round((Date.now() - freshSession.startTime) / 60000)}m`);

  if (freshSession.evaluations.length === 0) {
    throw Object.assign(new Error('No answers were submitted for this session.'), { statusCode: 422 });
  }

  const report = generateInterviewReport(
    freshSession.evaluations,
    freshSession.role,
    {
      sessionId,
      startTime: freshSession.startTime,
      endTime:   freshSession.endTime || new Date(),
    }
  );

  console.log(`[Orchestrator] ✅ Report generated — Overall: ${report.overallScore}/10`);

  return report;
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. SESSION STATUS (optional polling endpoint)
// ─────────────────────────────────────────────────────────────────────────────
const getSessionStatus = (sessionId) => {
  const session = store.getSession(sessionId);
  if (!session) throw Object.assign(new Error('Session not found.'), { statusCode: 404 });
  return {
    sessionId,
    interviewStatus:      session.interviewStatus,
    currentQuestionIndex: session.currentQuestionIndex,
    totalQuestions:       session.questions.length,
    questionsAnswered:    session.evaluations.length,
    startTime:            session.startTime,
  };
};

module.exports = { startSession, submitAnswer, finishSession, getSessionStatus };
