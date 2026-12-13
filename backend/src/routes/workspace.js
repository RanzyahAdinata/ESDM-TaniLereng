import { Router } from 'express';
import { z } from 'zod';
import { getSupabaseClient } from '../config/supabase.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

// All workspace sync routes require a valid authenticated JWT
router.use(requireAuth);

const farmCardSchema = z.object({
  group_name: z.string().trim().min(2).max(120),
  province_id: z.string().max(32).optional().nullable(),
  province_name: z.string().trim().max(100).optional().default(''),
  city_id: z.string().max(32).optional().nullable(),
  city_name: z.string().trim().max(100).optional().default(''),
  district_id: z.string().max(32).optional().nullable(),
  district_name: z.string().trim().max(100).optional().default(''),
  bpbd_contact: z.string().trim().max(100).optional().default(''),
  ppl_contact: z.string().trim().max(100).optional().default(''),
  village_head_contact: z.string().trim().max(100).optional().default(''),
  assembly_point: z.string().trim().max(160).optional().default(''),
  emergency_number: z.string().trim().max(80).optional().default(''),
  filled_by: z.string().trim().max(100).optional().default('Pengelola Setempat'),
  verified_date: z.string().max(20).optional().nullable(),
});

const blockSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(120),
  owner_name: z.string().trim().max(100).optional().default(''),
  land_type: z.string().trim().max(60).optional().default('Terasering'),
  lat: z.number().min(-11.5).max(6.5),
  lng: z.number().min(94.5).max(141.5),
  polygon: z.array(z.tuple([z.number(), z.number()])).max(50).optional().default([]),
  area_ha: z.number().min(0).max(10000).optional().default(1.0),
  last_zona: z.any().optional().nullable(),
});

const checkSchema = z.object({
  id: z.string().uuid().optional(),
  block_id: z.string().uuid(),
  check_type: z.enum(['rutin', 'hujan_lebat', 'tanda_baru']).default('rutin'),
  week_number: z.number().int().min(1).max(5).default(1),
  month_key: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  inspector: z.string().trim().max(100).optional().default('Koordinator'),
  items: z
    .array(
      z.object({
        kode: z.string().max(40),
        status: z.enum(['belum_dicek', 'tidak_ditemukan', 'ada_temuan']),
        tanggal: z.string().max(40).optional().nullable(),
      })
    )
    .max(10),
});

const noteSchema = z.object({
  id: z.string().uuid().optional(),
  block_id: z.string().uuid(),
  observed_at: z.string().max(20).optional(),
  reporter: z.string().trim().max(100).optional().default('Koordinator'),
  tags: z.array(z.string().max(60)).max(10).default([]),
  note_text: z.string().trim().min(1).max(1000),
  crack_width_mm: z.number().min(0).max(10000).optional().nullable(),
  lat: z.number().min(-11.5).max(6.5).optional().nullable(),
  lng: z.number().min(94.5).max(141.5).optional().nullable(),
  accuracy_m: z.number().min(0).max(10000).optional().nullable(),
  // Strict image data URL validation (JPEG/PNG/WebP only, max ~1.5MB base64)
  photo_data_url: z
    .string()
    .max(2_000_000, 'Ukuran foto terlalu besar (maksimal ~1.5 MB setelah kompresi)')
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, 'Format foto harus JPEG/PNG/WebP')
    .optional()
    .nullable()
    .or(z.literal('')),
});

/**
 * GET /api/workspace
 * Fetch all workspace data (farm card, blocks, checks, notes) for the signed-in user.
 */
router.get('/', async (req, res, next) => {
  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return res.status(503).json({ error: 'Database Supabase belum dikonfigurasi.' });
    }

    const userId = req.user.sub;

    const [cardRes, blocksRes, checksRes, notesRes] = await Promise.all([
      supabase.from('farm_cards').select('*').eq('user_id', userId).maybeSingle(),
      supabase
        .from('farm_blocks')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true }),
      supabase
        .from('field_checks')
        .select('*')
        .eq('user_id', userId)
        .order('checked_at', { ascending: false })
        .limit(100),
      supabase
        .from('field_notes')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(100),
    ]);

    if (cardRes.error) throw cardRes.error;
    if (blocksRes.error) throw blocksRes.error;
    if (checksRes.error) throw checksRes.error;
    if (notesRes.error) throw notesRes.error;

    return res.json({
      farmCard: cardRes.data || null,
      blocks: blocksRes.data || [],
      checks: checksRes.data || [],
      notes: notesRes.data || [],
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PUT /api/workspace/farm-card
 */
router.put('/farm-card', async (req, res, next) => {
  try {
    const parsed = farmCardSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data Kartu Kebun tidak valid.' });
    }

    const supabase = getSupabaseClient();
    if (!supabase) return res.status(503).json({ error: 'Supabase belum dikonfigurasi.' });

    const { data, error } = await supabase
      .from('farm_cards')
      .upsert(
        {
          user_id: req.user.sub,
          ...parsed.data,
        },
        { onConflict: 'user_id' }
      )
      .select('*')
      .single();

    if (error) throw error;
    return res.json({ farmCard: data });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/workspace/blocks (Upsert by id or insert new)
 */
router.post('/blocks', async (req, res, next) => {
  try {
    const parsed = blockSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data blok tidak valid.' });
    }

    const supabase = getSupabaseClient();
    if (!supabase) return res.status(503).json({ error: 'Supabase belum dikonfigurasi.' });

    const payload = {
      ...parsed.data,
      user_id: req.user.sub,
    };

    const { data, error } = await supabase
      .from('farm_blocks')
      .upsert(payload, { onConflict: 'id' })
      .select('*')
      .single();

    if (error) throw error;
    return res.status(201).json({ block: data });
  } catch (err) {
    return next(err);
  }
});

/**
 * PUT /api/workspace/blocks/replace
 * Atomically replaces ALL farm_blocks for the signed-in user (e.g. when switching regions).
 * Prevents old-region blocks from resurrecting after page refresh.
 */
router.put('/blocks/replace', async (req, res, next) => {
  try {
    const replaceSchema = z.object({
      blocks: z.array(blockSchema).max(50),
      clearActivity: z.boolean().optional().default(false),
    });
    const parsed = replaceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Daftar blok tidak valid.' });
    }

    const supabase = getSupabaseClient();
    if (!supabase) return res.status(503).json({ error: 'Supabase belum dikonfigurasi.' });

    const userId = req.user.sub;

    // 1. Delete all previous region's blocks for this user
    const { error: delBlocksErr } = await supabase
      .from('farm_blocks')
      .delete()
      .eq('user_id', userId);
    if (delBlocksErr) throw delBlocksErr;

    // Optionally clear old region's checks & notes so they don't resurface on reload
    if (parsed.data.clearActivity) {
      await Promise.all([
        supabase.from('field_checks').delete().eq('user_id', userId),
        supabase.from('field_notes').delete().eq('user_id', userId),
      ]);
    }

    // 2. Bulk insert the new region's blocks (if any)
    if (parsed.data.blocks.length === 0) {
      return res.json({ blocks: [] });
    }

    const rows = parsed.data.blocks.map((b) => ({
      ...b,
      user_id: userId,
    }));

    const { data, error: insErr } = await supabase
      .from('farm_blocks')
      .insert(rows)
      .select('*');

    if (insErr) throw insErr;
    return res.json({ blocks: data || [] });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/workspace/blocks
 * Deletes ALL saved blocks for the signed-in user in a single query.
 */
router.delete('/blocks', async (req, res, next) => {
  try {
    const supabase = getSupabaseClient();
    if (!supabase) return res.status(503).json({ error: 'Supabase belum dikonfigurasi.' });

    const { error } = await supabase
      .from('farm_blocks')
      .delete()
      .eq('user_id', req.user.sub);

    if (error) throw error;
    return res.json({ deletedAll: true });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/workspace/blocks/:id
 */
router.delete('/blocks/:id', async (req, res, next) => {
  try {
    const id = req.params.id;
    if (!z.string().uuid().safeParse(id).success) {
      return res.status(400).json({ error: 'ID blok tidak valid.' });
    }

    const supabase = getSupabaseClient();
    if (!supabase) return res.status(503).json({ error: 'Supabase belum dikonfigurasi.' });

    const { error } = await supabase
      .from('farm_blocks')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.sub);

    if (error) throw error;
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/workspace/checks
 */
router.post('/checks', async (req, res, next) => {
  try {
    const parsed = checkSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data pemeriksaan tidak valid.' });
    }

    const supabase = getSupabaseClient();
    if (!supabase) return res.status(503).json({ error: 'Supabase belum dikonfigurasi.' });

    const { data, error } = await supabase
      .from('field_checks')
      .upsert(
        {
          ...parsed.data,
          user_id: req.user.sub,
          checked_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();

    if (error) throw error;
    return res.status(201).json({ check: data });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/workspace/notes
 */
router.post('/notes', async (req, res, next) => {
  try {
    const parsed = noteSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data catatan tidak valid.' });
    }

    const supabase = getSupabaseClient();
    if (!supabase) return res.status(503).json({ error: 'Supabase belum dikonfigurasi.' });

    const payload = {
      ...parsed.data,
      photo_data_url: parsed.data.photo_data_url || null,
      user_id: req.user.sub,
    };

    const { data, error } = await supabase
      .from('field_notes')
      .upsert(payload, { onConflict: 'id' })
      .select('*')
      .single();

    if (error) throw error;
    return res.status(201).json({ note: data });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/workspace/notes/:id
 */
router.delete('/notes/:id', async (req, res, next) => {
  try {
    const id = req.params.id;
    if (!z.string().uuid().safeParse(id).success) {
      return res.status(400).json({ error: 'ID catatan tidak valid.' });
    }

    const supabase = getSupabaseClient();
    if (!supabase) return res.status(503).json({ error: 'Supabase belum dikonfigurasi.' });

    const { error } = await supabase
      .from('field_notes')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.sub);

    if (error) throw error;
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
