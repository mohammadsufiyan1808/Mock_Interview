// Interview Controller — placeholder for future implementation
const generateQuestions = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, message: 'Generate questions route ready. Implementation coming soon.' });
  } catch (error) {
    next(error);
  }
};

const evaluateAnswer = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, message: 'Evaluate answer route ready. Implementation coming soon.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { generateQuestions, evaluateAnswer };
