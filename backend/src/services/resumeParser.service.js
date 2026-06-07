const fs = require('fs');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const { cleanText } = require('../utils/textCleaner');

/**
 * Safely delete a file from disk (used after parsing to avoid storing resumes).
 * @param {string} filePath
 */
const deleteFile = (filePath) => {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    console.error(`[ResumeParser] Failed to delete file: ${filePath}`, err.message);
  }
};

/**
 * Extract raw text from a PDF file.
 * @param {string} filePath
 * @returns {Promise<string>}
 */
const extractFromPDF = async (filePath) => {
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);

  if (!data || !data.text) {
    throw new Error('PDF appears to be empty or could not be read.');
  }

  return data.text;
};

/**
 * Extract raw text from a DOCX file.
 * @param {string} filePath
 * @returns {Promise<string>}
 */
const extractFromDOCX = async (filePath) => {
  const result = await mammoth.extractRawText({ path: filePath });

  if (result.messages && result.messages.length > 0) {
    result.messages.forEach((msg) => {
      console.warn(`[ResumeParser] DOCX warning: ${msg.message}`);
    });
  }

  if (!result.value) {
    throw new Error('DOCX appears to be empty or could not be read.');
  }

  return result.value;
};

/**
 * Parse a resume file (PDF or DOCX) and return clean extracted text.
 * Deletes the file from disk after parsing regardless of success or failure.
 *
 * @param {object} file - Multer file object
 * @param {string} file.path - Absolute path to the uploaded file
 * @param {string} file.mimetype - MIME type of the file
 * @param {string} file.originalname - Original file name from the client
 * @param {number} file.size - File size in bytes
 * @returns {Promise<{ text: string, extractionTimeMs: number }>}
 */
const parseResume = async (file) => {
  const { path: filePath, mimetype, originalname, size } = file;
  const startTime = Date.now();

  console.log(`[ResumeParser] Starting parse`);
  console.log(`  ├─ File: ${originalname}`);
  console.log(`  ├─ Type: ${mimetype}`);
  console.log(`  └─ Size: ${(size / 1024).toFixed(1)} KB`);

  let rawText = '';

  try {
    if (mimetype === 'application/pdf') {
      rawText = await extractFromPDF(filePath);
    } else if (
      mimetype ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      rawText = await extractFromDOCX(filePath);
    } else {
      throw new Error(`Unsupported MIME type: ${mimetype}`);
    }
  } catch (err) {
    deleteFile(filePath);
    throw err;
  }

  // Always clean up file after extraction
  deleteFile(filePath);

  const cleanedText = cleanText(rawText);
  const extractionTimeMs = Date.now() - startTime;

  console.log(`[ResumeParser] ✅ Parsed successfully`);
  console.log(`  ├─ Text length: ${cleanedText.length} chars`);
  console.log(`  └─ Time: ${extractionTimeMs}ms`);

  if (!cleanedText || cleanedText.length < 50) {
    throw new Error(
      'Resume text is too short or empty. The file may be image-based or corrupted.'
    );
  }

  return { text: cleanedText, extractionTimeMs };
};

module.exports = { parseResume };
