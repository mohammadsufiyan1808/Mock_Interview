/**
 * Text Cleaner Utility
 * Cleans raw text extracted from PDF/DOCX resumes for consistent AI processing.
 */

/**
 * Clean raw resume text extracted from a file.
 * @param {string} rawText
 * @returns {string} cleaned text
 */
const cleanText = (rawText) => {
  if (!rawText || typeof rawText !== 'string') return '';

  return rawText
    .replace(/\r\n/g, '\n')          // Normalize Windows line endings
    .replace(/\r/g, '\n')            // Normalize old Mac line endings
    .replace(/[^\x20-\x7E\n]/g, ' ') // Remove non-ASCII / non-printable chars (keep newlines)
    .replace(/[ \t]+/g, ' ')         // Collapse multiple spaces/tabs into one
    .replace(/\n{3,}/g, '\n\n')      // Collapse 3+ blank lines into 2
    .replace(/^ +/gm, '')            // Remove leading spaces on each line
    .trim();
};

module.exports = { cleanText };
