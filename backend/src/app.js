require('dotenv').config();
const express = require('express');
const cors = require('cors');

const logger = require('./middlewares/logger');
const errorHandler = require('./middlewares/errorHandler');

const healthRoutes = require('./routes/healthRoutes');
const resumeRoutes = require('./routes/resumeRoutes');
const resumeAnalysisRoutes = require('./routes/resumeAnalysis.routes');
const interviewRoutes = require('./routes/interviewRoutes');
const interviewSessionRoutes = require('./routes/interviewSession.routes');
const questionGenerationRoutes = require('./routes/questionGeneration.routes');
const answerEvaluationRoutes = require('./routes/answerEvaluation.routes');
const interviewAgentRoutes = require('./routes/interviewAgent.routes');
const resultsRoutes = require('./routes/resultsRoutes');

const app = express();

// ─── Core Middleware ──────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Logging Middleware ───────────────────────────────────────────────────────
app.use(logger);

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/health', healthRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/resume', resumeAnalysisRoutes);
// ── Session Orchestrator (primary unified API) ──
app.use('/api/interview', interviewSessionRoutes);
// ── Granular AI service routes (backward compat) ──
app.use('/api/interview', interviewRoutes);
app.use('/api/interview', questionGenerationRoutes);
app.use('/api/interview', answerEvaluationRoutes);
app.use('/api/interview', interviewAgentRoutes);
app.use('/api/results', resultsRoutes);

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: { message: `Route not found: ${req.method} ${req.originalUrl}` },
  });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use(errorHandler);

module.exports = app;
