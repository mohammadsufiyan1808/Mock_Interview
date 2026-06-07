const { analyzeResume } = require('../services/resumeAnalysis.service');

/**
 * POST /api/resume/analyze
 *
 * Body:
 * {
 *   "resumeText": "...",
 *   "targetRole": "Backend Developer"  (optional)
 * }
 */
const analyzeResumeController = async (req, res, next) => {
  try {
    const { resumeText, targetRole } = req.body;

    // ── Validation ────────────────────────────────────────────────────────────
    if (!resumeText || typeof resumeText !== 'string') {
      return res.status(400).json({
        success: false,
        error: { message: 'Request body must include a "resumeText" string field.' },
      });
    }

    const trimmed = resumeText.trim();
    if (trimmed.length < 50) {
      return res.status(400).json({
        success: false,
        error: { message: 'Resume text is too short. Please provide at least 50 characters.' },
      });
    }

    if (trimmed.length > 30000) {
      return res.status(400).json({
        success: false,
        error: { message: 'Resume text is too long. Maximum 30,000 characters allowed.' },
      });
    }

    // ── Run Analysis ──────────────────────────────────────────────────────────
    const { analysis, model, responseTimeMs } = await analyzeResume({ resumeText: trimmed, targetRole });

    return res.status(200).json({
      success: true,
      model,
      responseTimeMs,
      analysis,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { analyzeResumeController };
