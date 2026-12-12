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
    error: 'Terlalu banyak permintaan. Mohon tunggu sebentar sebelum mencoba lagi.',
  },
});

/**
 * Stricter rate limiter for authentication endpoints (login/register)
 * to prevent brute-force & credential stuffing attacks.
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // max 15 auth attempts per IP per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Terlalu banyak percobaan autentikasi. Silakan coba lagi dalam 15 menit.',
  },
});
