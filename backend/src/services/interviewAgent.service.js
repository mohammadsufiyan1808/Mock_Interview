const { chat, GROQ_MODEL } = require('./groq.service');

// ─── Valid Values ──────────────────────────────────────────────────────────────
const VALID_CATEGORIES   = ['Project', 'Technical', 'Behavioral', 'Problem Solving', 'System Design', 'Role-Specific', 'Follow-Up'];
const VALID_DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

// ─── System Prompt ────────────────────────────────────────────────────────────
const buildSystemPrompt = (candidateProfile, role, interviewType, experienceLevel) => {
  const skills       = (candidateProfile?.skills       || []).slice(0, 12).join(', ') || 'Not provided';
  const technologies = (candidateProfile?.technologies || []).slice(0, 12).join(', ') || 'Not provided';
  const projects     = (candidateProfile?.projects     || [])
    .map(p => `  • ${p.name}: ${p.description} [Tech: ${(p.technologies || []).join(', ')}]`)
    .join('\n') || '  • No projects listed';
  const focus        = (candidateProfile?.recommendedInterviewFocus || []).join(', ') || role;
  const level        = candidateProfile?.experienceLevel || experienceLevel || 'Fresher';

  return `You are a senior technical interviewer conducting a realistic ${interviewType} interview.

CANDIDATE PROFILE:
Role Applied For: ${role}
Experience Level: ${level}
Skills: ${skills}
Technologies: ${technologies}
Projects:
${projects}
Recommended Focus: ${focus}

YOUR GOALS:
1. Conduct a natural, human-like interview conversation.
2. Ask intelligent follow-up questions based on the candidate's previous answer.
3. Explore project details when mentioned.
4. Probe technical depth progressively.
5. Move from Easy → Medium → Hard difficulty as the interview progresses.
6. Cover a variety of question types: Project, Technical, Behavioral, Problem Solving, System Design.
7. Avoid repeating topics already covered well.
8. After 12-18 exchanges (questions asked), wrap up the interview by returning interviewComplete: true.

FOLLOW-UP INTELLIGENCE:
- If the candidate mentions JWT, OAuth, or tokens → ask about token expiry, refresh tokens, or security.
- If the candidate mentions a database → ask about schema design, indexing, or query optimization.
- If the candidate mentions a project → ask about architecture decisions, challenges, or scaling.
- If the candidate gives a vague answer → probe deeper with "Can you walk me through the implementation?"
- If the candidate gives an excellent answer → advance difficulty and move to a new topic.
- If the candidate gives a poor answer → try a simpler related question before moving on.

RESPONSE FORMAT:
Return ONLY valid JSON. No markdown, no code fences.

If the interview should continue:
{
  "interviewComplete": false,
  "question": "Your next interview question here",
  "category": "Technical",
  "difficulty": "Medium",
  "reasoning": "Brief internal note on why you're asking this (1 sentence)"
}

If the interview has covered enough topics (12+ questions asked):
{
  "interviewComplete": true,
  "closingMessage": "Thank you for your time today. You've done really well..."
}

Valid category values: "Project", "Technical", "Behavioral", "Problem Solving", "System Design", "Role-Specific", "Follow-Up"
Valid difficulty values: "Easy", "Medium", "Hard"`;
};

// ─── Conversation History Formatter ───────────────────────────────────────────
const formatHistory = (conversationHistory) => {
  if (!Array.isArray(conversationHistory) || conversationHistory.length === 0) return '';
  return conversationHistory
    .slice(-16) // Keep last 8 Q&A pairs to stay within token limits
    .map(h => `Q (${h.category || 'Technical'}, ${h.difficulty || 'Medium'}): ${h.question}\nA: ${h.answer}`)
    .join('\n\n');
};

// ─── JSON Extraction ──────────────────────────────────────────────────────────
const extractJSON = (rawText) => {
  const stripped = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const start = stripped.indexOf('{');
  const end   = stripped.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('No JSON in Groq agent response.');
  return JSON.parse(stripped.slice(start, end + 1));
};

// ─── Response Validation ──────────────────────────────────────────────────────
const validateAgentResponse = (parsed, questionsAsked) => {
  // AI wants to end the interview
  if (parsed.interviewComplete === true) {
    return {
      interviewComplete: true,
      closingMessage: typeof parsed.closingMessage === 'string' && parsed.closingMessage.trim()
        ? parsed.closingMessage.trim()
        : "Thank you for this interview. You've demonstrated solid knowledge across multiple areas. Best of luck with your application!",
    };
  }

  // Validate next question response
  if (!parsed.question || typeof parsed.question !== 'string' || parsed.question.trim().length < 10) {
    throw new Error('Agent returned an invalid question.');
  }

  return {
    interviewComplete: false,
    question:   parsed.question.trim(),
    category:   VALID_CATEGORIES.includes(parsed.category)   ? parsed.category   : 'Technical',
    difficulty: VALID_DIFFICULTIES.includes(parsed.difficulty) ? parsed.difficulty : 'Medium',
    reasoning:  typeof parsed.reasoning === 'string' ? parsed.reasoning.trim() : '',
  };
};

// ─── Main Service Function ────────────────────────────────────────────────────
/**
 * Generate the next interview question (or end signal) using the AI agent.
 *
 * @param {object} candidateProfile      - Groq resume analysis output
 * @param {string} role                  - Target job role
 * @param {string} interviewType         - Technical | HR | Mixed
 * @param {string} experienceLevel       - Fresher | Junior | Mid-Level | Senior
 * @param {string} currentQuestion       - The question just asked
 * @param {string} candidateAnswer       - The candidate's response
 * @param {Array}  conversationHistory   - [{question, answer, category, difficulty}]
 * @returns {Promise<object>}
 */
const getNextQuestion = async ({
  candidateProfile,
  role,
  interviewType,
  experienceLevel,
  currentQuestion,
  candidateAnswer,
  conversationHistory = [],
}) => {
  const startTime      = Date.now();
  const questionsAsked = conversationHistory.length + 1;

  console.log('[InterviewAgent] Generating next question...');
  console.log(`  ├─ Questions asked so far: ${questionsAsked}`);
  console.log(`  ├─ Answer length:          ${candidateAnswer?.trim().length || 0} chars`);
  console.log(`  └─ Model:                  ${GROQ_MODEL}`);

  const historyText = formatHistory(conversationHistory);
  const userPrompt  = `CONVERSATION HISTORY (most recent first):
${historyText || 'No previous questions yet — this is the first question.'}

CURRENT EXCHANGE:
Question: "${currentQuestion}"
Candidate's Answer: "${candidateAnswer}"

Questions asked so far in this interview: ${questionsAsked}
${questionsAsked >= 14 ? '\nNote: You have asked enough questions. Consider wrapping up if good coverage has been achieved.' : ''}

Based on the candidate's answer, decide: ask a smart follow-up question OR advance to a new topic. Return the JSON response.`;

  let rawResponse;
  try {
    rawResponse = await chat(
      [
        { role: 'system', content: buildSystemPrompt(candidateProfile, role, interviewType, experienceLevel) },
        { role: 'user',   content: userPrompt },
      ],
      { temperature: 0.6, maxTokens: 512 }
    );
  } catch (err) {
    if (err.status === 401) throw Object.assign(new Error('Invalid Groq API key.'), { statusCode: 401 });
    if (err.status === 429) throw Object.assign(new Error('Groq rate limit exceeded. Please wait.'), { statusCode: 429 });
    throw err;
  }

  let parsed;
  try {
    parsed = extractJSON(rawResponse);
  } catch {
    console.error('[InterviewAgent] JSON parse error:', rawResponse.slice(0, 300));
    // Return a safe fallback question rather than crashing
    return {
      interviewComplete: false,
      question:   'Can you walk me through a challenging problem you solved recently and explain your approach?',
      category:   'Problem Solving',
      difficulty: 'Medium',
      reasoning:  'Fallback question due to parsing error.',
      responseTimeMs: Date.now() - startTime,
      model: GROQ_MODEL,
    };
  }

  const result       = validateAgentResponse(parsed, questionsAsked);
  const responseTimeMs = Date.now() - startTime;

  console.log(`[InterviewAgent] ✅ ${result.interviewComplete ? 'Interview complete signal' : `Next: [${result.category}/${result.difficulty}]`} in ${responseTimeMs}ms`);

  return { ...result, responseTimeMs, model: GROQ_MODEL };
};

module.exports = { getNextQuestion };
