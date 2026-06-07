const express = require('express');
const uploadMiddleware = require('../middlewares/upload.middleware');
const { uploadResume, parseResume } = require('../controllers/resumeController');

const router = express.Router();

// POST /api/resume/upload — Upload + extract text from a PDF or DOCX resume
router.post('/upload', uploadMiddleware, uploadResume);

// POST /api/resume/parse — Stub for Groq-powered analysis (next phase)
router.post('/parse', parseResume);

module.exports = router;
