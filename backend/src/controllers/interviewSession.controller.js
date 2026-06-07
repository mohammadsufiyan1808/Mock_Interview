const {
  startSession,
  submitAnswer,
  finishSession,
  getSessionStatus,
} = require('../services/interviewSession.service');

const { getStats } = require('../store/sessionStore');

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/interview/start
// ─────────────────────────────────────────────────────────────────────────────
const startInterviewController = async (req, res, next) => {
  try {
    const { resumeText, role, interviewType, experienceLevel } = req.body;

    if (!resumeText || typeof resumeText !== 'string' || resumeText.trim().length < 50) {
      return res.status(400).json({
        success: false,
        error: { message: '"resumeText" is required (min 50 characters).' },
      });
    }
    if (!role || typeof role !== 'string' || role.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: { message: '"role" is required.' },
      });
    }

    const validTypes  = ['Technical', 'HR', 'Mixed', 'Full Stack', 'System Design'];
    const validLevels = ['Fresher', 'Junior', 'Mid-Level', 'Senior'];

    const result = await startSession({
      resumeText:      resumeText.trim(),
      role:            role.trim(),
      interviewType:   validTypes.includes(interviewType)  ? interviewType  : 'Technical',
      experienceLevel: validLevels.includes(experienceLevel) ? experienceLevel : 'Fresher',
    });

    return res.status(201).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/interview/answer
// ─────────────────────────────────────────────────────────────────────────────
const submitAnswerController = async (req, res, next) => {
  try {
    const { sessionId, answer } = req.body;

    if (!sessionId || typeof sessionId !== 'string') {
      return res.status(400).json({
        success: false,
        error: { message: '"sessionId" is required.' },
      });
    }
    if (typeof answer !== 'string') {
      return res.status(400).json({
        success: false,
        error: { message: '"answer" is required and must be a string.' },
      });
    }

    const result = await submitAnswer({ sessionId: sessionId.trim(), answer: answer.trim() });

    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    // Translate service-level status codes to HTTP
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, error: { message: err.message } });
    }
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/interview/finish
// ─────────────────────────────────────────────────────────────────────────────
const finishInterviewController = async (req, res, next) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId || typeof sessionId !== 'string') {
      return res.status(400).json({
        success: false,
        error: { message: '"sessionId" is required.' },
      });
    }

    const report = await finishSession({ sessionId: sessionId.trim() });

    return res.status(200).json({ success: true, report });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, error: { message: err.message } });
    }
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/interview/session/:sessionId — optional status poll
// ─────────────────────────────────────────────────────────────────────────────
const getSessionStatusController = (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const status = getSessionStatus(sessionId);
    return res.status(200).json({ success: true, ...status });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, error: { message: err.message } });
    }
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/interview/sessions/stats — server-side stats
// ─────────────────────────────────────────────────────────────────────────────
const getStatsController = (req, res) => {
  return res.status(200).json({ success: true, ...getStats() });
};

module.exports = {
  startInterviewController,
  submitAnswerController,
  finishInterviewController,
  getSessionStatusController,
  getStatsController,
};
