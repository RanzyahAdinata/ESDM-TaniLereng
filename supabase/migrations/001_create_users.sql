-- ============================================================================
-- TaniLereng — Migration 001: Users Table (Secure Server-Side Auth)
-- ============================================================================
-- Complies with:
-- 1. Supabase Postgres Best Practices (RLS enabled, locked down from public roles)
-- 2. MAGMA API Hackathon 2026 Security Requirements (bcrypt password hashing,
--    no credential/hash exposure to client-side)
-- ============================================================================

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) between 2 and 100),
  email text not null unique check (email = lower(trim(email))),
  password_hash text not null,
  phone text check (phone is null or char_length(phone) between 8 and 20),
  farm_location text check (farm_location is null or char_length(farm_location) <= 150),
  role text not null default 'petani' check (role in ('petani', 'relawan', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Index for fast case-insensitive email lookup during login
create index if not exists idx_users_email on public.users (email);

-- Trigger to keep updated_at fresh (SECURITY INVOKER with locked search_path)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_users_updated_at on public.users;
create trigger trg_users_updated_at
  before update on public.users
  for each row
  execute function public.set_updated_at();

-- Enable Row Level Security (mandatory in exposed public schema)
alter table public.users enable row level security;

-- Revoke direct Data API access from public/anon/authenticated roles so
-- password_hash and user records are ONLY accessible via the backend
-- server using SUPABASE_SERVICE_ROLE_KEY.
revoke all on table public.users from anon, authenticated;
