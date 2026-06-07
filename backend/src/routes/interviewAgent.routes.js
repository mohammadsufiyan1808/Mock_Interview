const express = require('express');
const { getNextQuestionController } = require('../controllers/interviewAgent.controller');

const router = express.Router();

// POST /api/interview/next-question
router.post('/next-question', getNextQuestionController);

module.exports = router;
