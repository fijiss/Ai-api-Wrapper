const crypto = require('crypto');

// In-memory fallback store
const memStore = new Map();
const memExpiry = new Map();

let redisClient = null;

const initRedis = async () => {
  if (!process.env.REDIS_URL) {
    console.log('No REDIS_URL set — using in-memory cache fallback');
    return;
  }
  try {
    const Redis = require('ioredis');
    redisClient = new Redis(process.env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 3,
    });
    await redisClient.connect();
    console.log('Redis connected');
  } catch (err) {
    console.warn('Redis connection failed, using in-memory fallback:', err.message);
    redisClient = null;
  }
};

const generateCacheKey = (prefix, data) => {
  const hash = crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex').slice(0, 16);
  return `ai-wrapper:${prefix}:${hash}`;
};

const get = async (key) => {
  if (redisClient) {
    const val = await redisClient.get(key);
    return val ? JSON.parse(val) : null;
  }
  // In-memory fallback
  if (memExpiry.has(key) && Date.now() > memExpiry.get(key)) {
    memStore.delete(key);
    memExpiry.delete(key);
    return null;
  }
  return memStore.has(key) ? JSON.parse(memStore.get(key)) : null;
};

const set = async (key, value, ttlSeconds = 3600) => {
  const serialized = JSON.stringify(value);
  if (redisClient) {
    await redisClient.setex(key, ttlSeconds, serialized);
  } else {
    memStore.set(key, serialized);
    memExpiry.set(key, Date.now() + ttlSeconds * 1000);
  }
};

const increment = async (key, ttlSeconds = 86400) => {
  if (redisClient) {
    const count = await redisClient.incr(key);
    if (count === 1) await redisClient.expire(key, ttlSeconds);
    return count;
  }
  const current = memStore.has(key) ? parseInt(memStore.get(key)) : 0;
  const newVal = current + 1;
  memStore.set(key, String(newVal));
  if (newVal === 1) memExpiry.set(key, Date.now() + ttlSeconds * 1000);
  return newVal;
};

const getInt = async (key) => {
  if (redisClient) {
    const val = await redisClient.get(key);
    return val ? parseInt(val) : 0;
  }
  return memStore.has(key) ? parseInt(memStore.get(key)) : 0;
};

module.exports = { initRedis, generateCacheKey, get, set, increment, getInt };
