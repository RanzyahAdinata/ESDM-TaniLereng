import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/**
 * Verifies Bearer JWT token for protected endpoints.
 */
export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({ error: 'Autentikasi diperlukan. Silakan masuk terlebih dahulu.' });
  }

  if (!env.jwtSecret) {
    return res.status(500).json({ error: 'Konfigurasi autentikasi server belum lengkap.' });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.user = payload;
    return next();
  } catch {
    return res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir. Silakan masuk kembali.' });
  }
}
