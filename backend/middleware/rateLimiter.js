const rateLimit = require('express-rate-limit');

// Chat Limiter: Very relaxed limits for messaging to support real-time interaction
const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5000, // Extremely high limit for development/testing
  message: {
    success: false,
    message: 'Message rate limit exceeded, please slow down'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// General Limiter: Per user request, making this very permissive
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 2000, // Increased from 200 to 2000
  message: {
    success: false,
    message: 'Too many requests, please try again later'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  chatLimiter,
  generalLimiter
};
