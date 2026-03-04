// Optional API key protection — set API_SECRET_KEY in .env to enable
const optionalApiKey = (req, res, next) => {
  const secret = process.env.API_SECRET_KEY;
  if (!secret) return next(); // No key configured = open access

  const provided = req.headers['x-api-key'] || req.query.api_key;
  if (!provided || provided !== secret) {
    return res.status(401).json({ success: false, message: 'Invalid or missing API key' });
  }
  next();
};

module.exports = { optionalApiKey };
