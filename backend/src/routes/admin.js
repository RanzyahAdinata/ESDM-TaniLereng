import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { getSupabaseClient } from '../config/supabase.js';
import { requireAdmin, requireAuth } from '../middleware/authMiddleware.js';

const router = Router();
const BCRYPT_SALT_ROUNDS = 12;

const USER_SELECT_COLUMNS =
  'id, full_name, email, phone, farm_location, avatar_url, role, created_at, updated_at';

const uuidSchema = z.string().uuid('ID pengguna tidak valid.');

const createUserSchema = z.object({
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
    .regex(/^[0-9+\-\s]{8,20}$/, 'Nomor telepon harus 8–20 karakter angka/simbol valid')
    .optional()
    .or(z.literal('')),
  farmLocation: z
    .string()
    .trim()
    .max(150, 'Lokasi lahan maksimal 150 karakter')
    .optional()
    .or(z.literal('')),
  role: z.enum(['petani', 'relawan', 'admin']).default('petani'),
});

const updateUserSchema = z.object({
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
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{8,20}$/, 'Nomor telepon harus 8–20 karakter angka/simbol valid')
    .optional()
    .nullable()
    .or(z.literal('')),
  farmLocation: z
    .string()
    .trim()
    .max(150, 'Lokasi lahan maksimal 150 karakter')
    .optional()
    .nullable()
    .or(z.literal('')),
  role: z.enum(['petani', 'relawan', 'admin']),
  newPassword: z
    .string()
    .min(8, 'Kata sandi baru minimal 8 karakter')
    .max(72, 'Kata sandi baru maksimal 72 karakter')
    .regex(/[A-Za-z]/, 'Kata sandi baru harus mengandung huruf')
    .regex(/[0-9]/, 'Kata sandi baru harus mengandung angka')
    .optional()
    .or(z.literal('')),
});

function serializeUser(u) {
  return {
    id: u.id,
    fullName: u.full_name,
    email: u.email,
    phone: u.phone || '',
    farmLocation: u.farm_location || '',
    avatarUrl: u.avatar_url || '',
    role: u.role,
    createdAt: u.created_at,
    updatedAt: u.updated_at,
  };
}

function formatZodError(error) {
  return error.issues?.[0]?.message || 'Data masukan tidak valid.';
}

// Protect ALL /api/admin/* endpoints: authenticated + live database role === 'admin'
router.use(requireAuth, requireAdmin);

/**
 * GET /api/admin/users
 * Lists all registered users (never exposes password_hash) with role counts.
 */
router.get('/users', async (req, res, next) => {
  try {
    const supabase = getSupabaseClient();
    const [{ data, error }, { data: notesRows, error: notesError }] = await Promise.all([
      supabase.from('users').select(USER_SELECT_COLUMNS).order('created_at', { ascending: false }),
      supabase.from('field_notes').select('id, user_id'),
    ]);

    if (error) throw error;
    if (notesError) throw notesError;

    const noteCountByUser = {};
    (notesRows || []).forEach((n) => {
      noteCountByUser[n.user_id] = (noteCountByUser[n.user_id] || 0) + 1;
    });

    const allUsers = (data || []).map((u) => ({
      ...serializeUser(u),
      notesCount: noteCountByUser[u.id] || 0,
    }));
    const stats = {
      total: allUsers.length,
      admin: allUsers.filter((u) => u.role === 'admin').length,
      petani: allUsers.filter((u) => u.role === 'petani').length,
      relawan: allUsers.filter((u) => u.role === 'relawan').length,
      totalNotes: (notesRows || []).length,
    };

    const q = String(req.query.q || '').trim().toLowerCase();
    const roleFilter = String(req.query.role || '').trim().toLowerCase();

    const filtered = allUsers.filter((u) => {
      if (roleFilter && roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (q) {
        const hay = `${u.fullName} ${u.email} ${u.phone} ${u.farmLocation}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return res.json({ users: filtered, stats });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/admin/users
 * Creates a new user account with bcrypt-hashed password.
 */
router.post('/users', async (req, res, next) => {
  try {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }

    const supabase = getSupabaseClient();
    const { fullName, email, password, phone, farmLocation, role } = parsed.data;

    const { data: existing, error: lookupError } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    if (lookupError) throw lookupError;
    if (existing) {
      return res.status(409).json({ error: 'Email sudah terdaftar pada akun lain.' });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    const { data: created, error: insertError } = await supabase
      .from('users')
      .insert({
        full_name: fullName,
        email,
        password_hash: passwordHash,
        phone: phone || null,
        farm_location: farmLocation || null,
        role,
      })
      .select(USER_SELECT_COLUMNS)
      .single();

    if (insertError) {
      if (insertError.code === '23505') {
        return res.status(409).json({ error: 'Email sudah terdaftar pada akun lain.' });
      }
      throw insertError;
    }

    return res.status(201).json({
      message: 'Akun pengguna berhasil dibuat.',
      user: serializeUser(created),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PUT /api/admin/users/:id
 * Updates a user's details, role, and optional reset password.
 */
router.put('/users/:id', async (req, res, next) => {
  try {
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({ error: 'ID pengguna tidak valid.' });
    }
    const targetId = idCheck.data;

    const parsed = updateUserSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }

    const { fullName, email, phone, farmLocation, role, newPassword } = parsed.data;

    // Prevent admin from accidentally revoking their own admin access
    if (targetId === req.user.sub && role !== 'admin') {
      return res.status(400).json({
        error: 'Anda tidak dapat menurunkan peran Admin dari akun Anda sendiri.',
      });
    }

    const supabase = getSupabaseClient();

    // Check email collision with another user
    const { data: conflict, error: conflictError } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .neq('id', targetId)
      .maybeSingle();

    if (conflictError) throw conflictError;
    if (conflict) {
      return res.status(409).json({ error: 'Email sudah digunakan oleh akun lain.' });
    }

    const patch = {
      full_name: fullName,
      email,
      phone: phone || null,
      farm_location: farmLocation || null,
      role,
    };

    if (newPassword) {
      patch.password_hash = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
    }

    const { data: updated, error: updateError } = await supabase
      .from('users')
      .update(patch)
      .eq('id', targetId)
      .select(USER_SELECT_COLUMNS)
      .maybeSingle();

    if (updateError) {
      if (updateError.code === '23505') {
        return res.status(409).json({ error: 'Email sudah digunakan oleh akun lain.' });
      }
      throw updateError;
    }

    if (!updated) {
      return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    }

    return res.json({
      message: 'Data pengguna berhasil diperbarui.',
      user: serializeUser(updated),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/admin/users/:id
 * Deletes a user account (self-deletion is blocked).
 */
router.delete('/users/:id', async (req, res, next) => {
  try {
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({ error: 'ID pengguna tidak valid.' });
    }
    const targetId = idCheck.data;

    if (targetId === req.user.sub) {
      return res.status(400).json({
        error: 'Anda tidak dapat menghapus akun Admin Anda sendiri.',
      });
    }

    const supabase = getSupabaseClient();

    const { data: deleted, error: deleteError } = await supabase
      .from('users')
      .delete()
      .eq('id', targetId)
      .select('id, email')
      .maybeSingle();

    if (deleteError) throw deleteError;
    if (!deleted) {
      return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    }

    return res.json({
      message: 'Akun pengguna berhasil dihapus.',
      deletedId: deleted.id,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/admin/notes
 * Lists all user field observation notes across all accounts with user, block, and region context.
 */
router.get('/notes', async (req, res, next) => {
  try {
    const supabase = getSupabaseClient();

    const [
      { data: notesRows, error: notesError },
      { data: usersRows, error: usersError },
      { data: blocksRows, error: blocksError },
      { data: cardsRows, error: cardsError },
    ] = await Promise.all([
      supabase
        .from('field_notes')
        .select(
          'id, user_id, block_id, observed_at, reporter, tags, note_text, crack_width_mm, lat, lng, accuracy_m, photo_data_url, created_at'
        )
        .order('created_at', { ascending: false })
        .limit(250),
      supabase.from('users').select('id, full_name, email, farm_location, avatar_url, role'),
      supabase.from('farm_blocks').select('id, name, land_type, lat, lng, area_ha'),
      supabase.from('farm_cards').select('user_id, district_name, city_name, province_name'),
    ]);

    if (notesError) throw notesError;
    if (usersError) throw usersError;
    if (blocksError) throw blocksError;
    if (cardsError) throw cardsError;

    const userMap = new Map((usersRows || []).map((u) => [u.id, u]));
    const blockMap = new Map((blocksRows || []).map((b) => [b.id, b]));
    const cardMap = new Map((cardsRows || []).map((c) => [c.user_id, c]));

    const allNotes = (notesRows || []).map((n) => {
      const u = userMap.get(n.user_id);
      const b = blockMap.get(n.block_id);
      const c = cardMap.get(n.user_id);
      const regionLabel = [c?.district_name, c?.city_name, c?.province_name]
        .filter(Boolean)
        .join(', ');

      return {
        id: n.id,
        userId: n.user_id,
        userName: u?.full_name || n.reporter || 'Pengguna',
        userEmail: u?.email || '',
        userAvatar: u?.avatar_url || '',
        regionLabel: regionLabel || u?.farm_location || '',
        blockId: n.block_id,
        blockName: b?.name || 'Blok Lahan',
        landType: b?.land_type || '',
        observedAt: n.observed_at,
        reporter: n.reporter || u?.full_name || 'Koordinator',
        tags: Array.isArray(n.tags) ? n.tags : [],
        noteText: n.note_text || '',
        crackWidthMm: n.crack_width_mm != null ? Number(n.crack_width_mm) : null,
        lat: n.lat ?? b?.lat ?? null,
        lng: n.lng ?? b?.lng ?? null,
        photoDataUrl: n.photo_data_url || '',
        createdAt: n.created_at,
      };
    });

    const stats = {
      totalNotes: allNotes.length,
      withPhotos: allNotes.filter((n) => Boolean(n.photoDataUrl)).length,
      reportingUsers: new Set(allNotes.map((n) => n.userId)).size,
    };

    const userIdFilter = String(req.query.userId || '').trim();
    const tagFilter = String(req.query.tag || '').trim().toLowerCase();
    const q = String(req.query.q || '').trim().toLowerCase();

    const filtered = allNotes.filter((n) => {
      if (userIdFilter && userIdFilter !== 'all' && n.userId !== userIdFilter) return false;
      if (tagFilter && tagFilter !== 'all') {
        const hasTag = n.tags.some((t) => String(t).toLowerCase() === tagFilter);
        if (!hasTag) return false;
      }
      if (q) {
        const hay = `${n.userName} ${n.userEmail} ${n.blockName} ${n.regionLabel} ${n.noteText} ${n.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return res.json({ notes: filtered, stats });
  } catch (err) {
    return next(err);
  }
});

export default router;
