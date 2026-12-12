import { Router } from 'express';
import { isAuthConfigured, isMagmaConfigured, isSupabaseConfigured } from '../config/env.js';
import { MAGMA_ATTRIBUTION } from '../services/magmaService.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'TaniLereng Backend API',
    timestamp: new Date().toISOString(),
    integrations: {
      magmaConfigured: isMagmaConfigured(),
      supabaseConfigured: isSupabaseConfigured(),
      authConfigured: isAuthConfigured(),
    },
    attribution: MAGMA_ATTRIBUTION,
  });
});

export default router;
