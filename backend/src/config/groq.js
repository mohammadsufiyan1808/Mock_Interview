const Groq = require('groq-sdk');

// Validate key presence at startup
if (!process.env.GROQ_API_KEY) {
  console.warn('\x1b[33m[Groq] WARNING: GROQ_API_KEY is not set in .env — AI features will fail.\x1b[0m');
}

const groqClient = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// Default model for all Groq calls
const GROQ_MODEL = 'llama-3.3-70b-versatile';

module.exports = { groqClient, GROQ_MODEL };
