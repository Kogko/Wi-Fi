/**
 * Authentication Middleware
 * Checks for a valid API Key in the request headers.
 */
const apiKeyAuth = (req, res, next) => {
  const validApiKey = process.env.API_KEY;

  if (!validApiKey) {
    console.error('ERROR: API_KEY is not set in environment variables. Rejecting request.');
    return res.status(500).json({
      error: 'Server Configuration Error',
      message: 'API Key not configured on server'
    });
  }

  const apiKey = req.header('x-api-key');

  if (apiKey && apiKey === validApiKey) {
    next();
  } else {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid or missing API Key'
    });
  }
};

module.exports = apiKeyAuth;
