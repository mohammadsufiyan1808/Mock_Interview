const { chat, GROQ_MODEL } = require('./groq.service');

// ─── Constants ────────────────────────────────────────────────────────────────
const VALID_CATEGORIES = ['Introduction', 'Project', 'Technical', 'Behavioral', 'Problem Solving', 'System Design', 'Role-Specific'];
const VALID_DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

// ─── System Prompt ────────────────────────────────────────────────────────────
const buildSystemPrompt = () => `You are a senior technical interviewer at a top technology company.
Your task is to generate realistic, personalized interview questions tailored to the candidate's actual resume.

Rules:
- Questions MUST reference the candidate's real projects, technologies, and experience.
- Avoid generic textbook questions when resume-specific ones are possible.
- Questions should progressively increase in difficulty.
- Return ONLY a valid JSON array. No markdown, no code fences, no extra text.

Return this exact format:
[
  {
    "id": 1,
    "category": "Introduction",
    "difficulty": "Easy",
    "question": "Your question here",
    "expectedFocus": ["topic1", "topic2"]
  }
]

Valid category values: "Introduction", "Project", "Technical", "Behavioral", "Problem Solving", "System Design", "Role-Specific"
Valid difficulty values: "Easy", "Medium", "Hard"`;

// ─── User Prompt Builder ──────────────────────────────────────────────────────
const buildUserPrompt = (role, interviewType, experienceLevel, candidateProfile) => {
  const totalQuestions = 15;

  const distribution = `ALL ${totalQuestions - 2} questions MUST be strictly based on their Resume (Projects, Technical Skills, and listed experience). Mix Project and Technical questions naturally.
Do NOT generate introduction or general behavioral questions here.`;

  const projectSummary = Array.isArray(candidateProfile.projects) && candidateProfile.projects.length > 0
    ? candidateProfile.projects.map(p => `  - ${p.name}: ${p.description} (Tech: ${(p.technologies || []).join(', ')})`).join('\n')
    : '  - No specific projects listed';

  return `Generate exactly ${totalQuestions - 2} interview questions for the following candidate.

TARGET ROLE: ${role}
INTERVIEW TYPE: ${interviewType}
EXPERIENCE LEVEL: ${experienceLevel}

CANDIDATE PROFILE:
Summary: ${candidateProfile.candidateSummary || 'Not provided'}
Skills: ${(candidateProfile.skills || []).join(', ') || 'Not listed'}
Technologies: ${(candidateProfile.technologies || []).join(', ') || 'Not listed'}
Experience Level: ${candidateProfile.experienceLevel || experienceLevel}
Strengths: ${(candidateProfile.strengths || []).join(', ') || 'Not listed'}
Recommended Focus Areas: ${(candidateProfile.recommendedInterviewFocus || []).join(', ') || 'General'}

PROJECTS:
${projectSummary}

QUESTION DISTRIBUTION (generate exactly these amounts):
${distribution}

IMPORTANT:
- You MUST follow the exact sequence above.
- Start with easier questions, progress to harder ones.
- At least 3 questions must directly reference a specific project by name.
- At least 4 questions must reference a specific technology from their stack.
- Numbering starts at 1 and must be sequential.
- Return only the JSON array.`;
};

// ─── JSON Extraction ──────────────────────────────────────────────────────────
const extractJSONArray = (rawText) => {
  const stripped = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const start = stripped.indexOf('[');
  const end = stripped.lastIndexOf(']');

  if (start === -1 || end === -1) {
    throw new Error('No JSON array found in Groq response.');
  }

  return JSON.parse(stripped.slice(start, end + 1));
};

// ─── Validation & Sanitization ────────────────────────────────────────────────
const validateAndSanitize = (questions, experienceLevel) => {
  if (!Array.isArray(questions)) {
    throw new Error('Groq returned a non-array response for questions.');
  }

  const minQ = 13; // we need 13 AI questions to make 15 total
  const maxQ = 15;

  let sanitized = questions
    .filter(q => q && typeof q.question === 'string' && q.question.trim().length > 10)
    .map((q, idx) => ({
      id: idx + 3,
      category: VALID_CATEGORIES.includes(q.category) ? q.category : 'Technical',
      difficulty: VALID_DIFFICULTIES.includes(q.difficulty) ? q.difficulty : 'Medium',
      question: q.question.trim(),
      expectedFocus: Array.isArray(q.expectedFocus)
        ? q.expectedFocus.filter(f => typeof f === 'string')
        : [],
    }))
    .slice(0, maxQ - 2);

  // If it generated too many, slice it down to exactly 13
  sanitized = sanitized.slice(0, 13);

  // If it generated too few, pad with generic technical questions
  const FALLBACKS = [
    { category: 'Technical', difficulty: 'Medium', question: 'Can you explain the principles of object-oriented programming?' },
    { category: 'Problem Solving', difficulty: 'Medium', question: 'How do you handle a situation where your code is running too slowly?' },
    { category: 'Technical', difficulty: 'Medium', question: 'Explain how RESTful APIs work and their core constraints.' },
    { category: 'System Design', difficulty: 'Medium', question: 'How would you design a scalable architecture for a high-traffic web application?' },
    { category: 'Technical', difficulty: 'Medium', question: 'What are the main differences between relational and non-relational databases?' }
  ];

  while (sanitized.length < 13) {
    const f = FALLBACKS.shift() || FALLBACKS[0];
    sanitized.push({
      id: sanitized.length + 3,
      category: f.category,
      difficulty: f.difficulty,
      question: f.question,
      expectedFocus: []
    });
  }

  return sanitized;
};

// ─── Main Service Function ────────────────────────────────────────────────────
/**
 * Generate personalized interview questions using Groq.
 *
 * @param {string} role - Target job role
 * @param {string} interviewType - "Technical" | "HR" | "Mixed"
 * @param {string} experienceLevel - "Fresher" | "Junior" | "Mid-Level" | "Senior"
 * @param {object} candidateProfile - Output from resumeAnalysis.service.js
 * @returns {Promise<{ questions: Array, model: string, responseTimeMs: number }>}
 */
const generateQuestions = async (role, interviewType, experienceLevel, candidateProfile) => {
  const startTime = Date.now();

  console.log('[QuestionGen] Starting question generation...');
  console.log(`  ├─ Role:             ${role}`);
  console.log(`  ├─ Interview Type:   ${interviewType}`);
  console.log(`  ├─ Experience:       ${experienceLevel}`);
  console.log(`  ├─ Skills found:     ${(candidateProfile.skills || []).length}`);
  console.log(`  ├─ Projects found:   ${(candidateProfile.projects || []).length}`);
  console.log(`  └─ Model:            ${GROQ_MODEL}`);

  const userPrompt = buildUserPrompt(role, interviewType, experienceLevel, candidateProfile);

  let rawResponse;
  try {
    rawResponse = await chat(
      [
        { role: 'system', content: buildSystemPrompt() },
        { role: 'user', content: userPrompt },
      ],
      { temperature: 0.5, maxTokens: 4096 }
    );
  } catch (err) {
    if (err.status === 401) throw Object.assign(new Error('Invalid Groq API key.'), { statusCode: 401 });
    if (err.status === 429) {
      console.warn('[QuestionGen] ⚠️ Groq rate limit exceeded. Falling back to generic questions array.');
      const aiQuestions = validateAndSanitize([], experienceLevel);
      const BEHAVIORAL_POOL = [
        "Tell me about a challenge you faced and how you solved it.",
        "Describe a situation where you had to learn something quickly.",
        "Tell me about a time you worked in a team.",
        "Describe a time when you disagreed with a team member. How did you resolve it?",
        "Tell me about a time you failed or made a mistake. What did you learn?"
      ];
      const randomBehavioral = BEHAVIORAL_POOL[Math.floor(Math.random() * BEHAVIORAL_POOL.length)];
      return {
        questions: [
          { id: 1, category: "Introduction", difficulty: "Easy", question: "Tell me about yourself and your background.", expectedFocus: ["Background"] },
          { id: 2, category: "Behavioral", difficulty: "Easy", question: randomBehavioral, expectedFocus: ["STAR method"] },
          ...aiQuestions
        ],
        model: 'fallback-generic',
        responseTimeMs: Date.now() - startTime
      };
    }
    throw err;
  }

  let parsed;
  try {
    parsed = extractJSONArray(rawResponse);
  } catch (parseErr) {
    console.error('[QuestionGen] Failed to parse JSON:', rawResponse.slice(0, 400));
    throw new Error('AI returned an invalid question format. Please try again.');
  }

  const aiQuestions = validateAndSanitize(parsed, experienceLevel);

  const BEHAVIORAL_POOL = [
    "Tell me about a challenge you faced and how you solved it.",
    "Describe a situation where you had to learn something quickly.",
    "Tell me about a time you worked in a team.",
    "Describe a time when you disagreed with a team member. How did you resolve it?",
    "Tell me about a time you failed or made a mistake. What did you learn?"
  ];
  const randomBehavioral = BEHAVIORAL_POOL[Math.floor(Math.random() * BEHAVIORAL_POOL.length)];

  const questions = [
    {
      id: 1,
      category: "Introduction",
      difficulty: "Easy",
      question: "Tell me about yourself and your background.",
      expectedFocus: ["Background", "Experience", "Goals"]
    },
    {
      id: 2,
      category: "Behavioral",
      difficulty: "Easy",
      question: randomBehavioral,
      expectedFocus: ["STAR method", "Problem solving", "Communication"]
    },
    ...aiQuestions
  ];

  const responseTimeMs = Date.now() - startTime;

  console.log('[QuestionGen] ✅ Questions generated');
  console.log(`  ├─ Count:          ${questions.length}`);
  console.log(`  └─ Response time:  ${responseTimeMs}ms`);

  return { questions, model: GROQ_MODEL, responseTimeMs };
};

module.exports = { generateQuestions };
