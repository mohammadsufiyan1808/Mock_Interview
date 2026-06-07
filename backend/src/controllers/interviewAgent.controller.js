const { getNextQuestion } = require('../services/interviewAgent.service');

/**
 * POST /api/interview/next-question
 *
 * Body:
 * {
 *   "candidateProfile": { ... },
 *   "role": "Backend Developer",
 *   "interviewType": "Technical",
 *   "experienceLevel": "Mid-Level",
 *   "currentQuestion": "Explain JWT...",
 *   "candidateAnswer": "It's a token...",
 *   "conversationHistory": [
 *      { question: "...", answer: "...", category: "...", difficulty: "..." }
 *   ]
 * }
 */
const getNextQuestionController = async (req, res, next) => {
  try {
    const {
      candidateProfile,
      role,
      interviewType,
      experienceLevel,
      currentQuestion,
      candidateAnswer,
      conversationHistory
    } = req.body;

    // Validation
    if (!candidateProfile || typeof candidateProfile !== 'object') {
      return res.status(400).json({ success: false, error: { message: 'candidateProfile is required.' } });
    }
    if (!currentQuestion || typeof currentQuestion !== 'string') {
      return res.status(400).json({ success: false, error: { message: 'currentQuestion is required.' } });
    }
    if (typeof candidateAnswer !== 'string') {
      return res.status(400).json({ success: false, error: { message: 'candidateAnswer is required.' } });
    }

    const resolvedRole = role?.trim() || 'Software Engineer';
    const validTypes = ['Technical', 'HR', 'Mixed', 'Full Stack', 'System Design'];
    const resolvedType = validTypes.includes(interviewType) ? interviewType : 'Technical';
    const validLevels = ['Fresher', 'Junior', 'Mid-Level', 'Senior'];
    const resolvedLevel = validLevels.includes(experienceLevel) ? experienceLevel : 'Fresher';
    const resolvedHistory = Array.isArray(conversationHistory) ? conversationHistory : [];

    const result = await getNextQuestion({
      candidateProfile,
      role: resolvedRole,
      interviewType: resolvedType,
      experienceLevel: resolvedLevel,
      currentQuestion: currentQuestion.trim(),
      candidateAnswer: candidateAnswer.trim(),
      conversationHistory: resolvedHistory,
    });

    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getNextQuestionController };
