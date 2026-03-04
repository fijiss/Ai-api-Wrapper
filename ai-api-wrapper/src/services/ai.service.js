const { openai, MODEL } = require('../config/openai');
const cache = require('./cache.service');

const CACHE_TTL = parseInt(process.env.CACHE_TTL_SECONDS) || 3600;

const callAI = async (systemPrompt, userContent, cacheKey, responseFormat = null) => {
  // Check cache first
  const cached = await cache.get(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const params = {
    model: MODEL,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent },
    ],
    temperature: 0.3,
  };

  if (responseFormat) params.response_format = responseFormat;

  const completion = await openai.chat.completions.create(params);
  const content = completion.choices[0].message.content;
  const usage = completion.usage;

  const result = { content, usage, cached: false };
  await cache.set(cacheKey, result, CACHE_TTL);

  // Track token usage
  const today = new Date().toISOString().split('T')[0];
  await cache.increment(`tokens:${today}`, 86400);

  return result;
};

const summarize = async (text, style = 'concise') => {
  const styleGuides = {
    concise: 'Summarize in 2-3 sentences. Be direct and focus on key points only.',
    detailed: 'Provide a detailed summary with main points, key details, and conclusions.',
    bullet: 'Summarize as 3-5 bullet points. Each bullet should be one clear sentence.',
    eli5: 'Explain this like I am 5 years old. Use simple language and analogies.',
  };

  const systemPrompt = `You are an expert summarizer. ${styleGuides[style] || styleGuides.concise}
Return a JSON object: {"summary": "...", "wordCount": <number>, "readingTimeMinutes": <number>}`;

  const cacheKey = cache.generateCacheKey('summarize', { text: text.slice(0, 100), style });
  const result = await callAI(systemPrompt, text, cacheKey, { type: 'json_object' });

  return {
    ...JSON.parse(result.content),
    style,
    tokensUsed: result.usage?.total_tokens,
    cached: result.cached,
  };
};

const autoTag = async (text, maxTags = 5) => {
  const systemPrompt = `You are an expert content tagger. Analyze the text and return relevant tags.
Return ONLY a JSON object: {
  "tags": ["tag1", "tag2", ...],
  "category": "primary category",
  "confidence": <0-1 float>
}
Generate at most ${maxTags} tags. Tags should be lowercase, specific, and meaningful.`;

  const cacheKey = cache.generateCacheKey('autotag', { text: text.slice(0, 100), maxTags });
  const result = await callAI(systemPrompt, text, cacheKey, { type: 'json_object' });

  return {
    ...JSON.parse(result.content),
    tokensUsed: result.usage?.total_tokens,
    cached: result.cached,
  };
};

const analyzeSentiment = async (text) => {
  const systemPrompt = `You are a sentiment analysis expert. Analyze the emotional tone of the text.
Return ONLY a JSON object: {
  "sentiment": "positive" | "negative" | "neutral" | "mixed",
  "score": <-1 to 1 float>,
  "confidence": <0-1 float>,
  "emotions": ["emotion1", "emotion2"],
  "reasoning": "brief explanation"
}`;

  const cacheKey = cache.generateCacheKey('sentiment', { text: text.slice(0, 100) });
  const result = await callAI(systemPrompt, text, cacheKey, { type: 'json_object' });

  return {
    ...JSON.parse(result.content),
    tokensUsed: result.usage?.total_tokens,
    cached: result.cached,
  };
};

const extractKeyPoints = async (text) => {
  const systemPrompt = `You are an expert at extracting structured information from text.
Return ONLY a JSON object: {
  "keyPoints": ["point1", "point2", ...],
  "actionItems": ["action1", ...],
  "questions": ["open question1", ...],
  "entities": {
    "people": [],
    "organizations": [],
    "locations": [],
    "dates": []
  }
}`;

  const cacheKey = cache.generateCacheKey('extract', { text: text.slice(0, 100) });
  const result = await callAI(systemPrompt, text, cacheKey, { type: 'json_object' });

  return {
    ...JSON.parse(result.content),
    tokensUsed: result.usage?.total_tokens,
    cached: result.cached,
  };
};

const analyzeAll = async (text) => {
  const [summary, tags, sentiment, keyPoints] = await Promise.all([
    summarize(text, 'concise'),
    autoTag(text),
    analyzeSentiment(text),
    extractKeyPoints(text),
  ]);

  return {
    summary,
    tags,
    sentiment,
    keyPoints,
    totalTokensUsed: [summary, tags, sentiment, keyPoints]
      .reduce((sum, r) => sum + (r.tokensUsed || 0), 0),
  };
};

module.exports = { summarize, autoTag, analyzeSentiment, extractKeyPoints, analyzeAll };
