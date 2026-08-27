-- New set types: AMRAP, EMOM, ON TIME, and rep-scheme dropsets (21-15-9).
-- Field semantics per set_type (no new columns except rep_scheme):
--   amrap       - duration_seconds = time cap; do as many reps as possible
--   emom        - sets = number of minutes, reps = reps each minute (rest of
--                 the minute is rest)
--   on_time     - sets x reps done as fast as possible
--   rep_dropset - rep_scheme = descending reps like '21-15-9'; sets/reps unused
-- The set_type CHECK constraints were created inline by
-- supabase-supersets-bodymap.sql, so they carry auto-generated names.
-- Run this in the Supabase SQL editor.

ALTER TABLE workout_exercises
  DROP CONSTRAINT IF EXISTS workout_exercises_set_type_check;
ALTER TABLE workout_exercises
  ADD CONSTRAINT workout_exercises_set_type_check
    CHECK (set_type IN ('normal', 'dropset', 'amrap', 'emom', 'on_time', 'rep_dropset'));
ALTER TABLE workout_exercises
  ADD COLUMN IF NOT EXISTS rep_scheme text
    CHECK (rep_scheme IS NULL OR rep_scheme ~ '^\d+(-\d+)+$');

ALTER TABLE program_day_exercises
  DROP CONSTRAINT IF EXISTS program_day_exercises_set_type_check;
ALTER TABLE program_day_exercises
  ADD CONSTRAINT program_day_exercises_set_type_check
    CHECK (set_type IN ('normal', 'dropset', 'amrap', 'emom', 'on_time', 'rep_dropset'));
ALTER TABLE program_day_exercises
  ADD COLUMN IF NOT EXISTS rep_scheme text
    CHECK (rep_scheme IS NULL OR rep_scheme ~ '^\d+(-\d+)+$');

COMMENT ON COLUMN workout_exercises.rep_scheme IS
  'Descending rep scheme like 21-15-9; only meaningful when set_type = rep_dropset';
COMMENT ON COLUMN program_day_exercises.rep_scheme IS
  'Descending rep scheme like 21-15-9; only meaningful when set_type = rep_dropset';
