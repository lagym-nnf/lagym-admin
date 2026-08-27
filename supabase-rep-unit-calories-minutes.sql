-- Add 'calories' and 'minutes' as rep_units (cardio machines: burn X calories,
-- or work for X minutes). Follows supabase-rep-unit-meters.sql, which last
-- recreated these constraints. Run this in the Supabase SQL editor.

ALTER TABLE workout_exercises
  DROP CONSTRAINT IF EXISTS workout_exercises_rep_unit_check;
ALTER TABLE workout_exercises
  ADD CONSTRAINT workout_exercises_rep_unit_check
    CHECK (rep_unit IN ('reps', 'seconds', 'meters', 'calories', 'minutes'));

ALTER TABLE program_day_exercises
  DROP CONSTRAINT IF EXISTS program_day_exercises_rep_unit_check;
ALTER TABLE program_day_exercises
  ADD CONSTRAINT program_day_exercises_rep_unit_check
    CHECK (rep_unit IN ('reps', 'seconds', 'meters', 'calories', 'minutes'));
