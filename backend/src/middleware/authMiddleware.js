import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { getSupabaseClient } from '../config/supabase.js';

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

/**
 * Verifies that the authenticated user currently holds the 'admin' role in Supabase.
 * Always checks live database state so role changes take effect immediately.
 */
export async function requireAdmin(req, res, next) {
  try {
    if (!req.user?.sub) {
      return res.status(401).json({ error: 'Autentikasi diperlukan.' });
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      return res.status(503).json({ error: 'Database Supabase belum dikonfigurasi.' });
    }

    const { data: actor, error } = await supabase
      .from('users')
      .select('id, role')
      .eq('id', req.user.sub)
      .maybeSingle();

    if (error) throw error;
    if (!actor || actor.role !== 'admin') {
      return res.status(403).json({
        error: 'Akses ditolak. Halaman ini hanya dapat diakses oleh akun Admin.',
      });
    }

    return next();
  } catch (err) {
    return next(err);
  }
}
