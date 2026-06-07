const express = require('express');
const {
  startInterviewController,
  submitAnswerController,
  finishInterviewController,
  getSessionStatusController,
  getStatsController,
} = require('../controllers/interviewSession.controller');

const router = express.Router();

// ── Core Interview Lifecycle ──────────────────────────────────────────────────
router.post('/start',  startInterviewController);   // POST /api/interview/start
router.post('/answer', submitAnswerController);      // POST /api/interview/answer
router.post('/finish', finishInterviewController);   // POST /api/interview/finish

// ── Supporting Endpoints ──────────────────────────────────────────────────────
router.get('/session/:sessionId', getSessionStatusController);  // GET  /api/interview/session/:id
router.get('/sessions/stats',     getStatsController);          // GET  /api/interview/sessions/stats

module.exports = router;
