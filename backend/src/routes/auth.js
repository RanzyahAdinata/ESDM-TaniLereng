import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env.js';
import { getSupabaseClient } from '../config/supabase.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

const BCRYPT_SALT_ROUNDS = 12;

const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter')
    .max(100, 'Nama lengkap maksimal 100 karakter'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Format email tidak valid')
    .max(150, 'Email terlalu panjang'),
  password: z
    .string()
    .min(8, 'Kata sandi minimal 8 karakter')
    .max(72, 'Kata sandi maksimal 72 karakter')
    .regex(/[A-Za-z]/, 'Kata sandi harus mengandung huruf')
    .regex(/[0-9]/, 'Kata sandi harus mengandung angka'),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{8,20}$/, 'Nomor telepon tidak valid')
    .optional()
    .or(z.literal('')),
  farmLocation: z
    .string()
    .trim()
    .max(150, 'Lokasi lahan maksimal 150 karakter')
    .optional()
    .or(z.literal('')),
  acceptTerms: z.literal(true, {
    error: 'Anda harus menyetujui Syarat dan Ketentuan',
  }),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Format email tidak valid'),
  password: z.string().min(1, 'Kata sandi wajib diisi').max(72),
  rememberMe: z.boolean().optional().default(false),
});

const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter')
    .max(100, 'Nama lengkap maksimal 100 karakter'),
  avatarUrl: z
    .string()
    .max(850000, 'Ukuran foto profil terlalu besar (maksimal ~600 KB)')
    .refine(
      (val) =>
        val === '' ||
        /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(val),
      'Format foto profil harus berupa gambar JPEG, PNG, atau WebP.'
    )
    .nullable()
    .optional(),
});

const updatePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Kata sandi saat ini wajib diisi').max(72),
  newPassword: z
    .string()
    .min(8, 'Kata sandi baru minimal 8 karakter')
    .max(72, 'Kata sandi baru maksimal 72 karakter')
    .regex(/[A-Za-z]/, 'Kata sandi baru harus mengandung huruf')
    .regex(/[0-9]/, 'Kata sandi baru harus mengandung angka'),
});

function serializeUser(u) {
  return {
    id: u.id,
    fullName: u.full_name,
    email: u.email,
    phone: u.phone,
    farmLocation: u.farm_location,
    avatarUrl: u.avatar_url || '',
    role: u.role,
    createdAt: u.created_at,
  };
}

function formatZodError(error) {
  const firstIssue = error.issues?.[0];
  return firstIssue?.message || 'Data masukan tidak valid.';
}

function signAccessToken(user, rememberMe = false) {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET belum dikonfigurasi pada server.');
  }

  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: rememberMe ? '30d' : '1d' }
  );
}

/**
 * POST /api/auth/register
 * Registers a new user with bcrypt-hashed password stored in Supabase.
 */
router.post('/register', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      return res.status(503).json({
        error:
          'Database Supabase belum dikonfigurasi. Lengkapi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di environment server.',
      });
    }

    const { fullName, email, password, phone, farmLocation } = parsed.data;

    // Check if email already exists
    const { data: existingUser, error: lookupError } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    if (lookupError) {
      throw lookupError;
    }

    if (existingUser) {
      return res.status(409).json({
        error: 'Email sudah terdaftar. Silakan masuk menggunakan akun Anda.',
      });
    }

    // Securely hash password with bcrypt (salt rounds = 12)
    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    const { data: createdUser, error: insertError } = await supabase
      .from('users')
      .insert({
        full_name: fullName,
        email,
        password_hash: passwordHash,
        phone: phone || null,
        farm_location: farmLocation || null,
        role: 'petani',
      })
      .select('id, full_name, email, phone, farm_location, avatar_url, role, created_at')
      .single();

    if (insertError) {
      if (insertError.code === '23505') {
        return res.status(409).json({ error: 'Email sudah terdaftar.' });
      }
      throw insertError;
    }

    const token = signAccessToken(createdUser, false);

    return res.status(201).json({
      message: 'Registrasi berhasil! Selamat datang di TaniLereng.',
      token,
      user: serializeUser(createdUser),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/auth/login
 * Verifies credentials against bcrypt hash in Supabase and returns a signed JWT.
 */
router.post('/login', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      return res.status(503).json({
        error:
          'Database Supabase belum dikonfigurasi. Lengkapi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di environment server.',
      });
    }

    const { email, password, rememberMe } = parsed.data;

    const { data: user, error: lookupError } = await supabase
      .from('users')
      .select('id, full_name, email, password_hash, phone, farm_location, avatar_url, role, created_at')
      .eq('email', email)
      .maybeSingle();

    if (lookupError) {
      throw lookupError;
    }

    // Constant-time-style check: always compare hash or dummy hash to reduce timing leaks
    const dummyHash = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO1J5hK4E1Q7L5n9X6w3Q4J8V7z9v9k8m';
    const isPasswordValid = await bcrypt.compare(password, user?.password_hash || dummyHash);

    if (!user || !isPasswordValid) {
      return res.status(401).json({ error: 'Email atau kata sandi salah.' });
    }

    const token = signAccessToken(user, rememberMe);

    return res.json({
      message: 'Berhasil masuk.',
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile (never includes password_hash).
 */
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return res.status(503).json({ error: 'Database Supabase belum dikonfigurasi.' });
    }

    const { data: user, error } = await supabase
      .from('users')
      .select('id, full_name, email, phone, farm_location, avatar_url, role, created_at')
      .eq('id', req.user.sub)
      .maybeSingle();

    if (error) throw error;
    if (!user) {
      return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    }

    return res.json({
      user: serializeUser(user),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PUT /api/auth/profile
 * Updates authenticated user's full_name and optional avatar_url in Supabase.
 */
router.put('/profile', requireAuth, async (req, res, next) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      return res.status(503).json({ error: 'Database Supabase belum dikonfigurasi.' });
    }

    const patch = {
      full_name: parsed.data.fullName,
    };
    if (parsed.data.avatarUrl !== undefined) {
      patch.avatar_url = parsed.data.avatarUrl || null;
    }

    const { data: updatedUser, error } = await supabase
      .from('users')
      .update(patch)
      .eq('id', req.user.sub)
      .select('id, full_name, email, phone, farm_location, avatar_url, role, created_at')
      .single();

    if (error) throw error;
    if (!updatedUser) {
      return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    }

    return res.json({
      message: 'Profil berhasil diperbarui.',
      user: serializeUser(updatedUser),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PUT /api/auth/password
 * Verifies current password and securely updates bcrypt password_hash in Supabase.
 */
router.put('/password', requireAuth, authRateLimiter, async (req, res, next) => {
  try {
    const parsed = updatePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      return res.status(503).json({ error: 'Database Supabase belum dikonfigurasi.' });
    }

    const { currentPassword, newPassword } = parsed.data;

    const { data: user, error: lookupError } = await supabase
      .from('users')
      .select('id, password_hash')
      .eq('id', req.user.sub)
      .maybeSingle();

    if (lookupError) throw lookupError;
    if (!user) {
      return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    }

    const isCurrentValid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isCurrentValid) {
      return res.status(400).json({ error: 'Kata sandi saat ini tidak sesuai.' });
    }

    const isSame = await bcrypt.compare(newPassword, user.password_hash);
    if (isSame) {
      return res
        .status(400)
        .json({ error: 'Kata sandi baru harus berbeda dari kata sandi saat ini.' });
    }

    const newHash = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);

    const { error: updateError } = await supabase
      .from('users')
      .update({ password_hash: newHash })
      .eq('id', req.user.sub);

    if (updateError) throw updateError;

    return res.json({
      message: 'Kata sandi berhasil diperbarui.',
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
