require('dotenv').config();
const app = require('./app');
const { initRedis } = require('./src/services/cache.service');

const PORT = process.env.PORT || 3000;

const start = async () => {
  try {
    await initRedis();
    app.listen(PORT, () => {
      console.log(`🤖 AI API Wrapper running at http://localhost:${PORT}`);
      console.log(`🔑 OpenAI Model: ${process.env.OPENAI_MODEL || 'gpt-4o-mini'}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

start();
