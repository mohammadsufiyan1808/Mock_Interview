const express = require('express');
const { generateQuestions, evaluateAnswer } = require('../controllers/interviewController');

const router = express.Router();

// POST /api/interview/questions — Generate personalized interview questions
router.post('/questions', generateQuestions);

// POST /api/interview/evaluate — Evaluate a candidate's answer
router.post('/evaluate', evaluateAnswer);

module.exports = router;
