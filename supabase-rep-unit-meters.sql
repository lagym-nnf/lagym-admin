-- Add 'meters' as a rep_unit (distance exercises, e.g. sled push, farmer's carry).
-- The CHECK constraints were created inline by supabase-reps-range.sql, so they
-- carry Postgres' auto-generated names. Run this in the Supabase SQL editor.

ALTER TABLE workout_exercises
  DROP CONSTRAINT IF EXISTS workout_exercises_rep_unit_check;
ALTER TABLE workout_exercises
  ADD CONSTRAINT workout_exercises_rep_unit_check
    CHECK (rep_unit IN ('reps', 'seconds', 'meters'));

ALTER TABLE program_day_exercises
  DROP CONSTRAINT IF EXISTS program_day_exercises_rep_unit_check;
ALTER TABLE program_day_exercises
  ADD CONSTRAINT program_day_exercises_rep_unit_check
    CHECK (rep_unit IN ('reps', 'seconds', 'meters'));
