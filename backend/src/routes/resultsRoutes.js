const express = require('express');
const { generateReport } = require('../controllers/resultsController');

const router = express.Router();

// POST /api/results/report — Generate a full interview performance report
router.post('/report', generateReport);

module.exports = router;
