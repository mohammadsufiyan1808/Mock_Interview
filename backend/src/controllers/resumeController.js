const { parseResume: parseResumeFile } = require('../services/resumeParser.service');

/**
 * POST /api/resume/upload
 * Accepts a multipart/form-data upload with field name "resume".
 * Parses the file and returns clean extracted text.
 */
const uploadResume = async (req, res, next) => {
  try {
    // File presence check (multer puts it on req.file)
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: { message: 'No file uploaded. Please attach a resume using the "resume" field.' },
      });
    }

    const { originalname, mimetype, size } = req.file;

    // Call the parser service
    const { text, extractionTimeMs } = await parseResumeFile(req.file);

    return res.status(200).json({
      success: true,
      fileName: originalname,
      fileType: mimetype,
      fileSizeKB: parseFloat((size / 1024).toFixed(1)),
      extractionTimeMs,
      textLength: text.length,
      text,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/resume/parse (stub — ready for Groq analysis later)
 */
const parseResume = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Resume parse route is ready. Groq analysis integration coming soon.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { uploadResume, parseResume };
