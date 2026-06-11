-- Program Workouts Schema Upgrade
-- Run this in Supabase Dashboard → SQL Editor

-- 1. Make workout_id nullable (for rest days)
ALTER TABLE program_workouts
ALTER COLUMN workout_id DROP NOT NULL;

-- 2. Add notes/instructions field
ALTER TABLE program_workouts
ADD COLUMN IF NOT EXISTS notes text;

-- 3. Add custom sets/reps override (JSONB for flexibility)
ALTER TABLE program_workouts
ADD COLUMN IF NOT EXISTS custom_config jsonb DEFAULT '{}';

-- 4. Add rest day flag
ALTER TABLE program_workouts
ADD COLUMN IF NOT EXISTS is_rest_day boolean DEFAULT false;

-- 5. Add title for custom/inline workouts
ALTER TABLE program_workouts
ADD COLUMN IF NOT EXISTS custom_title text;

-- 6. Create table for custom exercises within a program day
-- This allows adding exercises directly to a program day without creating a full workout
CREATE TABLE IF NOT EXISTS program_day_exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_workout_id uuid REFERENCES program_workouts(id) ON DELETE CASCADE,
  exercise_id uuid REFERENCES exercises(id) ON DELETE CASCADE,
  sequence_order integer NOT NULL DEFAULT 1,
  sets integer DEFAULT 3,
  reps integer DEFAULT 12,
  duration_seconds integer,
  rest_seconds integer DEFAULT 60,
  notes text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE program_day_exercises ENABLE ROW LEVEL SECURITY;

-- RLS Policies for program_day_exercises
CREATE POLICY "Allow all for authenticated users" ON program_day_exercises
  FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);
