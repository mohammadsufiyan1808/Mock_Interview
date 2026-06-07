const express = require('express');
const { evaluateAnswerController, calculateResultsController } = require('../controllers/answerEvaluation.controller');

const router = express.Router();

// POST /api/interview/evaluate-answer  — evaluate a single answer via Groq
router.post('/evaluate-answer', evaluateAnswerController);

// POST /api/interview/calculate-results — aggregate all evaluations into final scores
router.post('/calculate-results', calculateResultsController);

module.exports = router;
