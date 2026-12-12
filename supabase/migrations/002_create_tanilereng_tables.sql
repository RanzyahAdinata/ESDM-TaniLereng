-- ============================================================================
-- TaniLereng — Migration 002: Core Domain Tables & Persistent MAGMA Cache
-- ============================================================================
-- Complies with Supabase Postgres Best Practices & MAGMA Hackathon Security:
-- - RLS enabled on every table in public schema
-- - Direct public/anon/authenticated Data API access revoked; all reads/writes
--   go through our authenticated Node.js backend enforcing user ownership.
-- ============================================================================

-- 1. Persistent MAGMA API Cache & Token Store (prevents exceeding 1 login/hour
--    across serverless cold starts and caches official PVMBG responses)
create table if not exists public.magma_cache (
  cache_key text primary key,
  payload jsonb not null,
  fetched_at timestamptz not null default now(),
  ttl_seconds integer not null default 3600
);

alter table public.magma_cache enable row level security;
revoke all on table public.magma_cache from anon, authenticated;

-- 2. Kartu Kebun & Profil Kelompok Tani per Koordinator
create table if not exists public.farm_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  group_name text not null default 'Kelompok Tani Harapan',
  province_id text,
  province_name text default 'Jawa Barat',
  city_id text,
  city_name text default 'Kab. Bandung',
  district_id text,
  district_name text default 'Kec. Pangalengan',
  bpbd_contact text default '(022) 589-xxxx',
  ppl_contact text default 'Pak Hendra',
  village_head_contact text default '',
  assembly_point text default 'Balai Dusun 2',
  emergency_number text default '112 / BPBD Setempat',
  filled_by text default 'Pengelola Setempat',
  verified_date date default current_date,
  updated_at timestamptz not null default now()
);

create index if not exists idx_farm_cards_user_id on public.farm_cards (user_id);

drop trigger if exists trg_farm_cards_updated_at on public.farm_cards;
create trigger trg_farm_cards_updated_at
  before update on public.farm_cards
  for each row execute function public.set_updated_at();

alter table public.farm_cards enable row level security;
revoke all on table public.farm_cards from anon, authenticated;

-- 3. Daftar Blok / Petak Lahan Lereng
create table if not exists public.farm_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  owner_name text default '',
  land_type text not null default 'Terasering',
  lat double precision not null check (lat between -11.5 and 6.5),
  lng double precision not null check (lng between 94.5 and 141.5),
  polygon jsonb default '[]'::jsonb,
  area_ha numeric(8, 2) default 1.0,
  last_zona jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_farm_blocks_user_id on public.farm_blocks (user_id);

drop trigger if exists trg_farm_blocks_updated_at on public.farm_blocks;
create trigger trg_farm_blocks_updated_at
  before update on public.farm_blocks
  for each row execute function public.set_updated_at();

alter table public.farm_blocks enable row level security;
revoke all on table public.farm_blocks from anon, authenticated;

-- 4. Pemeriksaan Lahan (Rutin Mingguan & Tambahan)
create table if not exists public.field_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  block_id uuid not null references public.farm_blocks(id) on delete cascade,
  check_type text not null default 'rutin' check (check_type in ('rutin', 'hujan_lebat', 'tanda_baru')),
  week_number integer not null default 1 check (week_number between 1 and 5),
  month_key text not null default to_char(now(), 'YYYY-MM'),
  inspector text default 'Koordinator',
  items jsonb not null default '[]'::jsonb,
  checked_at timestamptz not null default now()
);

create index if not exists idx_field_checks_user_block on public.field_checks (user_id, block_id);

alter table public.field_checks enable row level security;
revoke all on table public.field_checks from anon, authenticated;

-- 5. Catatan Observasi Lapangan (Jurnal Kebun — non-skor, belum diverifikasi)
create table if not exists public.field_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  block_id uuid not null references public.farm_blocks(id) on delete cascade,
  observed_at date not null default current_date,
  reporter text default 'Koordinator',
  tags jsonb not null default '[]'::jsonb,
  note_text text not null check (char_length(trim(note_text)) between 1 and 1000),
  crack_width_mm numeric(8, 1),
  lat double precision,
  lng double precision,
  accuracy_m numeric(8, 1),
  photo_data_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_field_notes_user_block on public.field_notes (user_id, block_id);

alter table public.field_notes enable row level security;
revoke all on table public.field_notes from anon, authenticated;
