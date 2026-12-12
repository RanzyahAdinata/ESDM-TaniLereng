-- Add optional profile photo (compressed base64 data URL, EXIF stripped) to public.users
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS avatar_url TEXT;
