const { generateQuestions: generateQuestionsService } = require('../services/questionGeneration.service');

/**
 * POST /api/interview/generate-questions
 *
 * Body:
 * {
 *   "role": "Backend Developer",
 *   "interviewType": "Technical",
 *   "experienceLevel": "Fresher",
 *   "candidateProfile": { ...resumeAnalysis output... }
 * }
 */
const generateQuestionsController = async (req, res, next) => {
  try {
    const { role, interviewType, experienceLevel, candidateProfile } = req.body;

    // ── Input Validation ──────────────────────────────────────────────────────
    if (!role || typeof role !== 'string' || role.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: { message: '"role" is required and must be a non-empty string.' },
      });
    }

    if (!candidateProfile || typeof candidateProfile !== 'object') {
      return res.status(400).json({
        success: false,
        error: { message: '"candidateProfile" is required and must be the object from resume analysis.' },
      });
    }

    const validInterviewTypes = ['Technical', 'HR', 'Mixed', 'Full Stack', 'System Design'];
    const resolvedType = validInterviewTypes.includes(interviewType) ? interviewType : 'Technical';

    const validLevels = ['Fresher', 'Junior', 'Mid-Level', 'Senior'];
    const resolvedLevel = validLevels.includes(experienceLevel)
      ? experienceLevel
      : (candidateProfile.experienceLevel || 'Fresher');

    // ── Generate ──────────────────────────────────────────────────────────────
    const { questions, model, responseTimeMs } = await generateQuestionsService(
      role.trim(),
      resolvedType,
      resolvedLevel,
      candidateProfile
    );

    return res.status(200).json({
      success: true,
      role: role.trim(),
      interviewType: resolvedType,
      experienceLevel: resolvedLevel,
      totalQuestions: questions.length,
      model,
      responseTimeMs,
      questions,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { generateQuestionsController };
