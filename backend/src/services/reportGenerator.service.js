/**
 * reportGenerator.service.js
 *
 * Aggregates all per-question evaluations from a completed session
 * into a structured final interview report.
 */

// ─── Helpers ──────────────────────────────────────────────────────────────────
const clamp = (val, fallback = 5) => {
  const n = Number(val);
  return Number.isFinite(n) ? Math.min(10, Math.max(1, Math.round(n))) : fallback;
};

const avg = (evals, key) => {
  const valid = evals.filter(e => e && Number.isFinite(Number(e[key])));
  if (valid.length === 0) return 0;
  return Math.round(valid.reduce((sum, e) => sum + Number(e[key]), 0) / valid.length);
};

const unique = (arr) =>
  [...new Map(arr.map(s => [s.toLowerCase().trim(), s.trim()])).values()];

// ─── Grade Helper ─────────────────────────────────────────────────────────────
const scoreGrade = (score) => {
  if (score >= 9) return { label: 'Exceptional', color: 'green' };
  if (score >= 7) return { label: 'Good',        color: 'blue'  };
  if (score >= 5) return { label: 'Average',     color: 'amber' };
  if (score >= 3) return { label: 'Below Average', color: 'orange' };
  return             { label: 'Needs Work',     color: 'red'   };
};

// ─── Summary Builder ──────────────────────────────────────────────────────────
const buildSummary = (overallScore, role, questionsAnswered, grade) => {
  const templates = {
    Exceptional: `Outstanding performance! This candidate demonstrated exceptional knowledge and communication skills across ${questionsAnswered} questions as a ${role}. Highly recommended.`,
    Good:        `Strong performance as a ${role} candidate. The candidate answered ${questionsAnswered} questions with solid understanding and clear communication. Minor gaps exist but are addressable.`,
    Average:     `Adequate performance for a ${role} position. The candidate showed foundational knowledge across ${questionsAnswered} questions, but depth and completeness need improvement.`,
    'Below Average': `The candidate needs significant improvement before being interview-ready for a ${role} role. Core concepts require further study based on ${questionsAnswered} answered questions.`,
    'Needs Work': `Substantial preparation is needed. The candidate's responses across ${questionsAnswered} questions indicate gaps in fundamental knowledge required for a ${role} role.`,
  };
  return templates[grade.label] || templates['Average'];
};

// ─── Category Score Breakdown ─────────────────────────────────────────────────
const buildCategoryBreakdown = (evaluationRecords) => {
  const categoryMap = {};
  for (const record of evaluationRecords) {
    const cat = record.category || 'Technical';
    if (!categoryMap[cat]) categoryMap[cat] = [];
    if (record.evaluation?.overallScore) {
      categoryMap[cat].push(clamp(record.evaluation.overallScore));
    }
  }
  return Object.entries(categoryMap).map(([category, scores]) => ({
    category,
    score: scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0,
    questionCount: scores.length,
  }));
};

// ─── Learning Path Generator ──────────────────────────────────────────────────
const RESOURCE_LIBRARY = {
  'System Design':   { time: '10 Hours', priority: 'high' },
  'Database':        { time: '5 Hours',  priority: 'medium' },
  'REST API':        { time: '3 Hours',  priority: 'medium' },
  'Security':        { time: '4 Hours',  priority: 'high' },
  'Algorithms':      { time: '8 Hours',  priority: 'high' },
  'STAR Method':     { time: '1 Hour',   priority: 'low' },
  'Communication':   { time: '2 Hours',  priority: 'low' },
  'Architecture':    { time: '6 Hours',  priority: 'medium' },
};

const buildLearningPath = (improvements, worstCategories) => {
  const path = [];

  // Map improvements to resources
  for (const imp of improvements.slice(0, 4)) {
    const match = Object.keys(RESOURCE_LIBRARY).find(key =>
      imp.toLowerCase().includes(key.toLowerCase())
    );
    path.push({
      topic:    imp,
      reason:   `Identified as a weak area from your interview performance.`,
      time:     match ? RESOURCE_LIBRARY[match].time : '3 Hours',
      priority: match ? RESOURCE_LIBRARY[match].priority : 'medium',
    });
  }

  // Fill with lowest-scoring categories if path is short
  for (const cat of worstCategories.slice(0, Math.max(0, 4 - path.length))) {
    if (!path.find(p => p.topic.toLowerCase().includes(cat.category.toLowerCase()))) {
      path.push({
        topic:    `${cat.category} Skills`,
        reason:   `Scored ${cat.score}/10 in this category — room for improvement.`,
        time:     '4 Hours',
        priority: cat.score < 5 ? 'high' : 'medium',
      });
    }
  }

  return path.slice(0, 4);
};

// ─── Main Export ──────────────────────────────────────────────────────────────
/**
 * Generate a full interview report from all per-question evaluation records.
 *
 * @param {Array<{question, answer, category, difficulty, evaluation}>} evaluationRecords
 * @param {string} role
 * @param {object} meta - { startTime, endTime, sessionId }
 * @returns {object} Complete interview report
 */
const generateInterviewReport = (evaluationRecords, role, meta = {}) => {
  const evals = evaluationRecords.map(r => r.evaluation).filter(Boolean);

  if (evals.length === 0) {
    return {
      overallScore: 0, technicalScore: 0, communicationScore: 0,
      confidenceScore: 0, problemSolvingScore: 0,
      strengths: [], improvements: [], questionFeedback: evaluationRecords,
      summary: 'No answers were evaluated.',
      grade: scoreGrade(0),
      categoryBreakdown: [],
      learningPath: [],
      meta: { ...meta, role, questionsAnswered: 0 },
    };
  }

  // ── Aggregate scores ─────────────────────────────────────────────────────
  const overallScore        = avg(evals, 'overallScore');
  const technicalScore      = avg(evals, 'technicalAccuracy');
  const communicationScore  = avg(evals, 'communication');
  const confidenceScore     = avg(evals, 'confidence');
  const problemSolvingScore = avg(evals, 'completeness');
  const depthScore          = avg(evals, 'depthOfKnowledge');

  // ── Deduplicated strengths & improvements ────────────────────────────────
  const allStrengths    = evals.flatMap(e => e.strengths    || []);
  const allImprovements = evals.flatMap(e => e.improvements || []);

  const topStrengths    = unique(allStrengths).slice(0, 5);
  const topImprovements = unique(allImprovements).slice(0, 5);

  // ── Category breakdown ────────────────────────────────────────────────────
  const categoryBreakdown = buildCategoryBreakdown(evaluationRecords);
  const worstCategories   = [...categoryBreakdown].sort((a, b) => a.score - b.score);

  // ── Grade & summary ──────────────────────────────────────────────────────
  const grade   = scoreGrade(overallScore);
  const summary = buildSummary(overallScore, role, evals.length, grade);

  // ── Learning path ─────────────────────────────────────────────────────────
  const learningPath = buildLearningPath(topImprovements, worstCategories);

  // ── Duration ──────────────────────────────────────────────────────────────
  const durationMs = meta.endTime && meta.startTime
    ? new Date(meta.endTime) - new Date(meta.startTime)
    : null;

  const report = {
    overallScore,
    technicalScore,
    communicationScore,
    confidenceScore,
    problemSolvingScore,
    depthScore,
    grade,
    summary,
    strengths:    topStrengths.map(t    => ({ title: t, description: '' })),
    improvements: topImprovements.map(t => ({ title: t, description: 'Focus on improving this area.', focusArea: 'Practice' })),
    categoryBreakdown,
    learningPath,
    questionFeedback: evaluationRecords,
    meta: {
      ...meta,
      role,
      questionsAnswered: evals.length,
      totalQuestions:    evaluationRecords.length,
      durationMs,
      durationFormatted: durationMs
        ? `${Math.floor(durationMs / 60000)}m ${Math.floor((durationMs % 60000) / 1000)}s`
        : null,
    },
  };

  console.log(`[ReportGenerator] ✅ Report built | Score: ${overallScore}/10 | Grade: ${grade.label} | Q: ${evals.length}`);

  return report;
};

module.exports = { generateInterviewReport };
