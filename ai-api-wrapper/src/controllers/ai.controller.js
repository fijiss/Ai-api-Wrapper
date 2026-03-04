const aiService = require('../services/ai.service');
const cache = require('../services/cache.service');
const { body, validationResult } = require('express-validator');

const handleErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

const textValidator = [
  body('text')
    .notEmpty().withMessage('Text is required')
    .isString().withMessage('Text must be a string')
    .isLength({ min: 10, max: 50000 }).withMessage('Text must be 10–50,000 characters'),
  handleErrors,
];

const summarize = [
  ...textValidator,
  body('style').optional().isIn(['concise', 'detailed', 'bullet', 'eli5']),
  handleErrors,
  async (req, res) => {
    try {
      const result = await aiService.summarize(req.body.text, req.body.style);
      res.json({ success: true, data: result });
    } catch (err) {
      console.error('Summarize error:', err);
      res.status(500).json({ success: false, message: err.message || 'AI request failed' });
    }
  },
];

const autoTag = [
  ...textValidator,
  body('maxTags').optional().isInt({ min: 1, max: 20 }),
  handleErrors,
  async (req, res) => {
    try {
      const result = await aiService.autoTag(req.body.text, req.body.maxTags);
      res.json({ success: true, data: result });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message || 'AI request failed' });
    }
  },
];

const analyzeSentiment = [
  ...textValidator,
  async (req, res) => {
    try {
      const result = await aiService.analyzeSentiment(req.body.text);
      res.json({ success: true, data: result });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message || 'AI request failed' });
    }
  },
];

const extractKeyPoints = [
  ...textValidator,
  async (req, res) => {
    try {
      const result = await aiService.extractKeyPoints(req.body.text);
      res.json({ success: true, data: result });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message || 'AI request failed' });
    }
  },
];

const analyzeAll = [
  ...textValidator,
  async (req, res) => {
    try {
      const result = await aiService.analyzeAll(req.body.text);
      res.json({ success: true, data: result });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message || 'AI request failed' });
    }
  },
];

const getUsage = async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const tokensUsed = await cache.getInt(`tokens:${today}`);
    const DAILY_LIMIT = parseInt(process.env.DAILY_TOKEN_LIMIT) || 100000;

    res.json({
      success: true,
      data: {
        date: today,
        tokensUsed,
        tokensRemaining: Math.max(0, DAILY_LIMIT - tokensUsed),
        dailyLimit: DAILY_LIMIT,
        percentUsed: ((tokensUsed / DAILY_LIMIT) * 100).toFixed(1),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to get usage stats' });
  }
};

module.exports = { summarize, autoTag, analyzeSentiment, extractKeyPoints, analyzeAll, getUsage };
