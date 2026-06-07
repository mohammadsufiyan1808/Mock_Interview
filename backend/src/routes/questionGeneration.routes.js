const express = require('express');
const { generateQuestionsController } = require('../controllers/questionGeneration.controller');

const router = express.Router();

// POST /api/interview/generate-questions
router.post('/generate-questions', generateQuestionsController);

module.exports = router;
