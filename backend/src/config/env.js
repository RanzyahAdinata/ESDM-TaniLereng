import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend/.env first, then fallback to root .env (Vercel injects env vars directly)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 3001),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',

  // MAGMA Indonesia API (PVMBG) — SERVER-SIDE ONLY
  magmaApiBaseUrl: process.env.MAGMA_API_BASE_URL || 'https://vsi.esdm.go.id/data/api',
  magmaAppId: process.env.MAGMA_APP_ID || '',
  magmaSecretKey: process.env.MAGMA_SECRET_KEY || '',
  magmaBearerToken: process.env.MAGMA_BEARER_TOKEN || '',
  magmaCacheTtlSeconds: Math.max(30, Number(process.env.MAGMA_CACHE_TTL_SECONDS || 300)),

  // Supabase (PostgreSQL open-source BaaS)
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',

  // Auth / JWT (SERVER-SIDE ONLY)
  jwtSecret: process.env.JWT_SECRET || '',
};

export const isMagmaConfigured = () =>
  Boolean(env.magmaBearerToken || (env.magmaAppId && env.magmaSecretKey));

export const isSupabaseConfigured = () =>
  Boolean(env.supabaseUrl && (env.supabaseServiceRoleKey || env.supabaseAnonKey));

export const isAuthConfigured = () =>
  Boolean(env.supabaseUrl && env.supabaseServiceRoleKey && env.jwtSecret);
