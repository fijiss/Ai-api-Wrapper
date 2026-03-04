const express = require('express');
const router = express.Router();
const controller = require('../controllers/ai.controller');
const { checkQuota, trackRequestQuota } = require('../middleware/quota.middleware');
const { optionalApiKey } = require('../middleware/apiKey.middleware');

router.use(optionalApiKey, checkQuota, trackRequestQuota);

/**
 * POST /api/ai/summarize
 * Body: { text: string, style?: "concise"|"detailed"|"bullet"|"eli5" }
 */
router.post('/summarize', controller.summarize);

/**
 * POST /api/ai/tag
 * Body: { text: string, maxTags?: number }
 */
router.post('/tag', controller.autoTag);

/**
 * POST /api/ai/sentiment
 * Body: { text: string }
 */
router.post('/sentiment', controller.analyzeSentiment);

/**
 * POST /api/ai/extract
 * Body: { text: string }
 */
router.post('/extract', controller.extractKeyPoints);

/**
 * POST /api/ai/analyze
 * Body: { text: string }
 * Runs all 4 analyses in parallel
 */
router.post('/analyze', controller.analyzeAll);

/**
 * GET /api/ai/usage
 * Returns today's token usage stats
 */
router.get('/usage', controller.getUsage);

module.exports = router;
