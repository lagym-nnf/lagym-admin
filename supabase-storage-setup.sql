-- Supabase Storage Buckets Setup for LA Gym Admin
-- Run this SQL in Supabase Dashboard → SQL Editor

-- Create storage buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('coaches', 'coaches', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('programs', 'programs', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('workouts', 'workouts', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('exercises', 'exercises', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4'])
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- RLS Policies: Allow authenticated users to upload/read
-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Authenticated users can upload" ON storage.objects;
DROP POLICY IF EXISTS "Public read access" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update own uploads" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete" ON storage.objects;

-- Create policies
CREATE POLICY "Authenticated users can upload" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id IN ('coaches', 'programs', 'workouts', 'exercises'));

CREATE POLICY "Public read access" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id IN ('coaches', 'programs', 'workouts', 'exercises'));

CREATE POLICY "Authenticated users can update own uploads" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id IN ('coaches', 'programs', 'workouts', 'exercises'));

CREATE POLICY "Authenticated users can delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id IN ('coaches', 'programs', 'workouts', 'exercises'));
