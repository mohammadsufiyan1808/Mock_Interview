export function cleanText(rawText) {
  if (!rawText) return "";
  return rawText
    .replace(/\r\n/g, '\n') // Normalize Windows line breaks
    .replace(/\n{3,}/g, '\n\n') // Max 2 consecutive newlines
    .replace(/[ \t]+/g, ' ') // Collapse multiple spaces
    .replace(/\x00/g, '') // Remove null bytes
    .trim();
}
