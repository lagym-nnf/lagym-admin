-- Rep ranges: allow "10-15" style entries wherever reps are configured.
-- reps stays the single value / lower bound; reps_max is the optional upper bound.
-- Run this in the Supabase SQL editor.

-- rep_unit says what the reps value counts: repetitions ('reps') or a timed
-- hold in seconds ('seconds', e.g. planks).

ALTER TABLE workout_exercises
  ADD COLUMN IF NOT EXISTS reps_max integer,
  ADD COLUMN IF NOT EXISTS rep_unit text NOT NULL DEFAULT 'reps'
    CHECK (rep_unit IN ('reps', 'seconds'));

ALTER TABLE program_day_exercises
  ADD COLUMN IF NOT EXISTS reps_max integer,
  ADD COLUMN IF NOT EXISTS rep_unit text NOT NULL DEFAULT 'reps'
    CHECK (rep_unit IN ('reps', 'seconds'));
