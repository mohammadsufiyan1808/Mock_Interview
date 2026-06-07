const { groqClient, GROQ_MODEL } = require('../config/groq');

/**
 * Send a prompt to Groq and return the raw text content of the response.
 *
 * @param {Array<{role: string, content: string}>} messages
 * @param {object} options
 * @param {string} [options.model]         - Override the default model
 * @param {number} [options.temperature]   - 0.0–2.0, defaults to 0.3
 * @param {number} [options.maxTokens]     - Max tokens in the response
 * @returns {Promise<string>}
 */
const chat = async (messages, options = {}) => {
  const {
    model = GROQ_MODEL,
    temperature = 0.3,
    maxTokens = 4096,
  } = options;

  const completion = await groqClient.chat.completions.create({
    model,
    messages,
    temperature,
    max_tokens: maxTokens,
  });

  const content = completion.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error('Groq returned an empty response.');
  }

  return content.trim();
};

module.exports = { chat, GROQ_MODEL };
