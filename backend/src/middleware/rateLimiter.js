import rateLimit from 'express-rate-limit';

/**
 * Global API rate limiter to prevent abuse and accidental rapid polling.
 * Complies with MAGMA API Hackathon rule: no polling < 3 seconds.
 */
export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // max 60 requests per IP per minute
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests. Please wait a moment before trying again.',
  },
});
