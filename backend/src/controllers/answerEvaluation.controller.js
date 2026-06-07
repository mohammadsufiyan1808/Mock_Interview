const { evaluateAnswer: evaluateAnswerService, calculateInterviewResults } = require('../services/answerEvaluation.service');

/**
 * POST /api/interview/evaluate-answer
 *
 * Body:
 * {
 *   "question": "Explain JWT authentication...",
 *   "candidateAnswer": "JWT is a token-based...",
 *   "category": "Technical",
 *   "difficulty": "Medium",
 *   "role": "Backend Developer"
 * }
 */
const evaluateAnswerController = async (req, res, next) => {
  try {
    const { question, candidateAnswer, category, difficulty, role } = req.body;

    // ── Validation ─────────────────────────────────────────────────────────────
    if (!question || typeof question !== 'string' || question.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: { message: '"question" is required and must be a non-empty string.' },
      });
    }

    if (typeof candidateAnswer !== 'string') {
      return res.status(400).json({
        success: false,
        error: { message: '"candidateAnswer" is required and must be a string.' },
      });
    }

    const validCategories = ['Project', 'Technical', 'Behavioral', 'Problem Solving', 'System Design', 'Role-Specific', 'HR'];
    const resolvedCategory  = validCategories.includes(category) ? category : 'Technical';
    const validDifficulties = ['Easy', 'Medium', 'Hard'];
    const resolvedDifficulty = validDifficulties.includes(difficulty) ? difficulty : 'Medium';
    const resolvedRole = role?.trim() || 'Software Engineer';

    // ── Evaluate ────────────────────────────────────────────────────────────────
    const { evaluation, model, responseTimeMs } = await evaluateAnswerService(
      question.trim(),
      candidateAnswer.trim(),
      resolvedCategory,
      resolvedDifficulty,
      resolvedRole
    );

    return res.status(200).json({
      success: true,
      model,
      responseTimeMs,
      evaluation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/interview/calculate-results
 *
 * Body:
 * {
 *   "questionFeedback": [{ question, answer, evaluation }, ...]
 * }
 */
const calculateResultsController = async (req, res, next) => {
  try {
    const { questionFeedback } = req.body;

    if (!Array.isArray(questionFeedback) || questionFeedback.length === 0) {
      return res.status(400).json({
        success: false,
        error: { message: '"questionFeedback" must be a non-empty array.' },
      });
    }

    const results = calculateInterviewResults(questionFeedback);

    return res.status(200).json({ success: true, results });
  } catch (error) {
    next(error);
  }
};

module.exports = { evaluateAnswerController, calculateResultsController };
