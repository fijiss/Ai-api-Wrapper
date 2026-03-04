const cache = require('../services/cache.service');

const DAILY_TOKEN_LIMIT = parseInt(process.env.DAILY_TOKEN_LIMIT) || 100000;
const REQUEST_QUOTA = parseInt(process.env.REQUEST_QUOTA_PER_HOUR) || 50;

const checkQuota = async (req, res, next) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const tokensUsed = await cache.getInt(`tokens:${today}`);

    if (tokensUsed >= DAILY_TOKEN_LIMIT) {
      return res.status(429).json({
        success: false,
        message: 'Daily token quota exceeded. Resets at midnight UTC.',
        quota: { used: tokensUsed, limit: DAILY_TOKEN_LIMIT, resetsAt: 'midnight UTC' },
      });
    }

    req.quotaInfo = { tokensUsed, limit: DAILY_TOKEN_LIMIT };
    next();
  } catch (err) {
    // Don't block requests if quota check fails
    next();
  }
};

const trackRequestQuota = async (req, res, next) => {
  try {
    const hour = new Date().toISOString().slice(0, 13);
    const ip = req.ip || 'unknown';
    const key = `req-quota:${ip}:${hour}`;
    const count = await cache.increment(key, 3600);

    if (count > REQUEST_QUOTA) {
      return res.status(429).json({
        success: false,
        message: `Rate limit exceeded. Max ${REQUEST_QUOTA} requests per hour per IP.`,
      });
    }

    res.setHeader('X-RateLimit-Limit', REQUEST_QUOTA);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, REQUEST_QUOTA - count));
    next();
  } catch (err) {
    next();
  }
};

module.exports = { checkQuota, trackRequestQuota };
