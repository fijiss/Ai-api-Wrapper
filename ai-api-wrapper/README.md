# 🤖 AI API Wrapper

A production-ready AI-powered REST API that wraps OpenAI with smart caching, daily token quotas, per-IP rate limiting, and four NLP capabilities: summarization, auto-tagging, sentiment analysis, and key point extraction.

## ✨ Features

- **4 NLP endpoints** — summarize, tag, sentiment, extract
- **Full analysis** endpoint (all 4 in parallel)
- **Redis caching** with in-memory fallback (identical inputs never hit OpenAI twice)
- **Daily token quota** tracking
- **Per-IP rate limiting** (50 req/hour default)
- **Optional API key** protection
- **GPT-4o-mini** by default (fast + cheap)

## 🛠️ Tech Stack

| | |
|-|-|
| Runtime | Node.js 18+ |
| Framework | Express 4 |
| AI | OpenAI API (GPT-4o-mini) |
| Cache | Redis (ioredis) + in-memory fallback |
| Validation | express-validator |

## 🚀 Getting Started

```bash
git clone https://github.com/yourusername/ai-api-wrapper.git
cd ai-api-wrapper
npm install
cp .env.example .env
# Add your OPENAI_API_KEY to .env
npm run dev
```

> **Redis is optional** — the server starts fine without it using in-memory cache.

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ai/summarize` | Summarize text (4 styles) |
| POST | `/api/ai/tag` | Auto-tag and categorize text |
| POST | `/api/ai/sentiment` | Sentiment analysis |
| POST | `/api/ai/extract` | Extract key points, entities, actions |
| POST | `/api/ai/analyze` | All 4 analyses in parallel |
| GET | `/api/ai/usage` | Today's token usage stats |
| GET | `/health` | Health check |

## 📋 Request Examples

### Summarize
```bash
curl -X POST http://localhost:3000/api/ai/summarize \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Your long article or document text here...",
    "style": "bullet"
  }'
```

**Style options:** `concise` | `detailed` | `bullet` | `eli5`

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": "• Point one\n• Point two\n• Point three",
    "wordCount": 120,
    "readingTimeMinutes": 1,
    "style": "bullet",
    "tokensUsed": 312,
    "cached": false
  }
}
```

### Auto-Tag
```bash
curl -X POST http://localhost:3000/api/ai/tag \
  -H "Content-Type: application/json" \
  -d '{"text": "OpenAI released GPT-4 with major improvements in reasoning...", "maxTags": 5}'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "tags": ["openai", "gpt-4", "artificial intelligence", "language models", "reasoning"],
    "category": "Technology",
    "confidence": 0.95,
    "tokensUsed": 180,
    "cached": false
  }
}
```

### Sentiment
```bash
curl -X POST http://localhost:3000/api/ai/sentiment \
  -H "Content-Type: application/json" \
  -d '{"text": "This product is absolutely amazing! Best purchase I have ever made."}'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "sentiment": "positive",
    "score": 0.92,
    "confidence": 0.98,
    "emotions": ["joy", "enthusiasm", "satisfaction"],
    "reasoning": "Strong positive language with superlatives and exclamation.",
    "tokensUsed": 145,
    "cached": true
  }
}
```

### Full Analysis (Parallel)
```bash
curl -X POST http://localhost:3000/api/ai/analyze \
  -H "Content-Type: application/json" \
  -d '{"text": "Your text here..."}'
```

Returns all 4 analyses simultaneously.

### Usage Stats
```bash
curl http://localhost:3000/api/ai/usage
```

```json
{
  "success": true,
  "data": {
    "date": "2024-03-15",
    "tokensUsed": 4821,
    "tokensRemaining": 95179,
    "dailyLimit": 100000,
    "percentUsed": "4.8"
  }
}
```

## ⚙️ Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `OPENAI_API_KEY` | required | Your OpenAI key |
| `OPENAI_MODEL` | `gpt-4o-mini` | Model to use |
| `REDIS_URL` | none | Redis connection (optional) |
| `DAILY_TOKEN_LIMIT` | `100000` | Max tokens/day |
| `REQUEST_QUOTA_PER_HOUR` | `50` | Max requests/hour/IP |
| `CACHE_TTL_SECONDS` | `3600` | Cache duration |
| `API_SECRET_KEY` | none | Enable API key auth (optional) |

## 🧠 Caching Strategy

- Identical text inputs always return cached results
- Cache key = SHA-256 hash of (text prefix + options)
- Redis when available, in-memory Map as fallback
- Each cached response shows `"cached": true`

## 📁 Project Structure

```
ai-api-wrapper/
├── src/
│   ├── config/
│   │   └── openai.js        # OpenAI client
│   ├── controllers/
│   │   └── ai.controller.js # Request handling + validation
│   ├── middleware/
│   │   ├── quota.middleware.js   # Token + request quotas
│   │   └── apiKey.middleware.js  # Optional API key auth
│   ├── routes/
│   │   └── ai.routes.js
│   └── services/
│       ├── ai.service.js    # Core AI logic
│       └── cache.service.js # Redis + fallback cache
├── app.js
├── server.js
└── .env.example
```

## 💰 Cost Estimate

Using GPT-4o-mini: ~$0.15/1M input tokens, ~$0.60/1M output tokens.
100K daily token limit ≈ **~$0.02–0.05/day** for typical usage.

## 🚢 Deploy

Deploy on [Railway](https://railway.app) (add a Redis plugin for production caching).

## 📜 License

MIT
