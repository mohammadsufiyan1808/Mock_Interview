const { chat, GROQ_MODEL } = require('./groq.service');

// ─── Required fields in the AI response ───────────────────────────────────────
const REQUIRED_FIELDS = [
  'candidateSummary',
  'skills',
  'technologies',
  'projects',
  'education',
  'experienceLevel',
  'strengths',
  'potentialWeaknesses',
  'recommendedInterviewFocus',
];

const ARRAY_FIELDS = [
  'skills',
  'technologies',
  'projects',
  'education',
  'strengths',
  'potentialWeaknesses',
  'recommendedInterviewFocus',
];

// ─── System Prompt ────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are an expert technical recruiter and interview preparation specialist.

Analyze the candidate resume text provided by the user and return ONLY valid JSON with no markdown, no code fences, and no extra explanation.

Return exactly this structure:
{
  "candidateSummary": "A 2-3 sentence professional summary of the candidate.",
  "skills": ["skill1", "skill2"],
  "technologies": ["tech1", "tech2"],
  "projects": [
    {
      "name": "Project Name",
      "description": "Brief description of the project.",
      "technologies": ["tech1", "tech2"]
    }
  ],
  "education": ["Degree - Institution - Year"],
  "experienceLevel": "Fresher | Junior | Mid-Level | Senior",
  "strengths": ["strength1", "strength2"],
  "potentialWeaknesses": ["weakness1", "weakness2"],
  "recommendedInterviewFocus": ["topic1", "topic2"]
}

Rules:
- Return ONLY the JSON object above.
- Do NOT include markdown code fences like \`\`\`json.
- Do NOT add any text before or after the JSON.
- All array values must be strings (except projects which are objects).
- experienceLevel must be exactly one of: Fresher, Junior, Mid-Level, Senior.`;

// ─── JSON Extraction ──────────────────────────────────────────────────────────
/**
 * Extracts a JSON object from raw Groq output.
 * Handles cases where the model wraps output in markdown code fences.
 * @param {string} rawText
 * @returns {object}
 */
const extractJSON = (rawText) => {
  // Strip markdown code fences if present
  const stripped = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  // Find the first { and last } to isolate the JSON object
  const start = stripped.indexOf('{');
  const end = stripped.lastIndexOf('}');

  if (start === -1 || end === -1) {
    throw new Error('No JSON object found in Groq response.');
  }

  const jsonString = stripped.slice(start, end + 1);
  return JSON.parse(jsonString);
};

// ─── Response Validation ──────────────────────────────────────────────────────
/**
 * Validates the AI-returned analysis object.
 * Fills in defaults for missing fields to prevent downstream crashes.
 * @param {object} analysis
 * @returns {object} sanitized analysis
 */
const validateAndSanitize = (analysis) => {
  const sanitized = { ...analysis };

  // Ensure all required fields exist
  for (const field of REQUIRED_FIELDS) {
    if (!(field in sanitized)) {
      sanitized[field] = ARRAY_FIELDS.includes(field) ? [] : '';
    }
  }

  // Ensure array fields are actually arrays
  for (const field of ARRAY_FIELDS) {
    if (!Array.isArray(sanitized[field])) {
      sanitized[field] = sanitized[field] ? [String(sanitized[field])] : [];
    }
  }

  // Validate experienceLevel
  const validLevels = ['Fresher', 'Junior', 'Mid-Level', 'Senior'];
  if (!validLevels.includes(sanitized.experienceLevel)) {
    sanitized.experienceLevel = 'Fresher';
  }

  // Validate projects array items
  if (Array.isArray(sanitized.projects)) {
    sanitized.projects = sanitized.projects.map((p) => ({
      name: p.name || 'Unnamed Project',
      description: p.description || '',
      technologies: Array.isArray(p.technologies) ? p.technologies : [],
    }));
  }

  return sanitized;
};

// ─── Main Service Function ────────────────────────────────────────────────────
/**
 * Analyzes resume text using Groq and returns a structured candidate profile.
 *
 * @param {string} resumeText - Clean extracted resume text
 * @param {string} [targetRole] - Optional target role to bias the analysis
 * @returns {Promise<{ analysis: object, model: string, responseTimeMs: number }>}
 */
const analyzeResume = async ({ resumeText, targetRole = '' } = {}) => {
  if (!resumeText || typeof resumeText !== 'string' || resumeText.trim().length < 50) {
    throw new Error('Resume text is too short to analyze. Minimum 50 characters required.');
  }

  const startTime = Date.now();

  console.log('[ResumeAnalysis] Starting Groq analysis...');
  console.log(`  ├─ Resume length: ${resumeText.length} chars`);
  console.log(`  ├─ Target role:   ${targetRole || 'Not specified'}`);
  console.log(`  └─ Model:         ${GROQ_MODEL}`);

  const userContent = targetRole
    ? `Target Role: ${targetRole}\n\nResume:\n${resumeText}`
    : `Resume:\n${resumeText}`;

  let rawResponse;
  try {
    rawResponse = await chat(
      [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userContent },
      ],
      { temperature: 0.2, maxTokens: 2048 }
    );
  } catch (err) {
    // Classify Groq SDK errors
    if (err.status === 401) {
      throw Object.assign(new Error('Invalid Groq API key. Check your GROQ_API_KEY in .env.'), { statusCode: 401 });
    }
    if (err.status === 429) {
      console.warn('[ResumeAnalysis] ⚠️ Groq rate limit exceeded. Falling back to generic mock analysis.');
      return {
        analysis: validateAndSanitize({
          candidateSummary: "Candidate displays strong foundational knowledge and a willingness to learn.",
          skills: ["JavaScript", "React", "Node.js", "Git", "Problem Solving"],
          technologies: ["JavaScript", "Node.js"],
          projects: [{ name: "Generic Project", description: "A generic web application built using modern frameworks.", technologies: ["JavaScript"] }],
          education: ["B.S. in Computer Science"],
          experienceLevel: "Fresher",
          strengths: ["Fast learner", "Adaptable", "Strong communication"],
          potentialWeaknesses: ["Limited architectural experience"],
          recommendedInterviewFocus: ["Problem Solving", "Web Fundamentals"]
        }),
        model: 'fallback-generic',
        responseTimeMs: Date.now() - startTime
      };
    }
    if (err.code === 'ETIMEDOUT' || err.code === 'ECONNABORTED') {
      throw Object.assign(new Error('Groq request timed out. Please try again.'), { statusCode: 504 });
    }
    throw err;
  }

  let parsed;
  try {
    parsed = extractJSON(rawResponse);
  } catch (parseErr) {
    console.error('[ResumeAnalysis] Failed to parse Groq JSON response:', rawResponse.slice(0, 300));
    throw new Error('AI returned an invalid response. Please try again.');
  }

  const analysis = validateAndSanitize(parsed);
  const responseTimeMs = Date.now() - startTime;

  console.log('[ResumeAnalysis] ✅ Analysis complete');
  console.log(`  ├─ Skills found:    ${analysis.skills.length}`);
  console.log(`  ├─ Projects found:  ${analysis.projects.length}`);
  console.log(`  ├─ Experience:      ${analysis.experienceLevel}`);
  console.log(`  └─ Response time:   ${responseTimeMs}ms`);

  return { analysis, model: GROQ_MODEL, responseTimeMs };
};

module.exports = { analyzeResume };
