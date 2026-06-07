const express = require('express');
const { analyzeResumeController } = require('../controllers/resumeAnalysis.controller');

const router = express.Router();

// POST /api/resume/analyze — AI analysis of raw resume text using Groq
router.post('/analyze', analyzeResumeController);

module.exports = router;
