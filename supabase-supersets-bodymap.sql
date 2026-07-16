-- =============================================================
-- Supersets, dropsets & muscle-group normalization
-- Run this in the Supabase SQL editor.
-- =============================================================

-- Supersets & dropsets on program day exercises (structured gym days / custom program days)
ALTER TABLE program_day_exercises
  ADD COLUMN IF NOT EXISTS superset_group integer,
  ADD COLUMN IF NOT EXISTS set_type text NOT NULL DEFAULT 'normal'
    CHECK (set_type IN ('normal', 'dropset')),
  ADD COLUMN IF NOT EXISTS dropset_count integer
    CHECK (dropset_count IS NULL OR dropset_count >= 1);

COMMENT ON COLUMN program_day_exercises.superset_group IS
  'NULL = standalone exercise; rows sharing the same value with consecutive sequence_order form one superset';
COMMENT ON COLUMN program_day_exercises.dropset_count IS
  'Number of weight drops; only meaningful when set_type = dropset';

-- Same columns on workout_exercises (setsReps workout editor)
ALTER TABLE workout_exercises
  ADD COLUMN IF NOT EXISTS superset_group integer,
  ADD COLUMN IF NOT EXISTS set_type text NOT NULL DEFAULT 'normal'
    CHECK (set_type IN ('normal', 'dropset')),
  ADD COLUMN IF NOT EXISTS dropset_count integer
    CHECK (dropset_count IS NULL OR dropset_count >= 1);

COMMENT ON COLUMN workout_exercises.superset_group IS
  'NULL = standalone exercise; rows sharing the same value with consecutive sequence_order form one superset';
COMMENT ON COLUMN workout_exercises.dropset_count IS
  'Number of weight drops; only meaningful when set_type = dropset';

-- =============================================================
-- One-time normalization of free-text exercises.target_muscles
-- to the 13 canonical slugs used by the admin multiselect and
-- the app body map:
--   chest, shoulders, traps, lats, lower_back, biceps, triceps,
--   forearms, abs, glutes, quads, hamstrings, calves
-- Unmapped values are dropped (re-tag via the admin multiselect).
-- =============================================================
UPDATE exercises SET target_muscles = (
  SELECT COALESCE(array_agg(DISTINCT slug) FILTER (WHERE slug IS NOT NULL), '{}')
  FROM unnest(target_muscles) AS m,
  LATERAL (SELECT CASE
    WHEN lower(trim(m)) IN ('chest', 'pecs', 'pectorals', 'pectoral', 'prsa') THEN 'chest'
    WHEN lower(trim(m)) IN ('shoulders', 'shoulder', 'delts', 'deltoids', 'deltoid', 'ramena') THEN 'shoulders'
    WHEN lower(trim(m)) IN ('traps', 'trapezius', 'upper traps') THEN 'traps'
    WHEN lower(trim(m)) IN ('lats', 'back', 'upper back', 'latissimus', 'lat', 'mid back', 'leđa') THEN 'lats'
    WHEN lower(trim(m)) IN ('lower back', 'lower_back', 'erectors', 'lumbar') THEN 'lower_back'
    WHEN lower(trim(m)) IN ('biceps', 'bicep') THEN 'biceps'
    WHEN lower(trim(m)) IN ('triceps', 'tricep') THEN 'triceps'
    WHEN lower(trim(m)) IN ('forearms', 'forearm', 'grip', 'podlaktica') THEN 'forearms'
    WHEN lower(trim(m)) IN ('abs', 'core', 'abdominals', 'obliques', 'six pack', 'trbušnjaci', 'trbuh') THEN 'abs'
    WHEN lower(trim(m)) IN ('glutes', 'glute', 'butt', 'gluteus', 'stražnjica') THEN 'glutes'
    WHEN lower(trim(m)) IN ('quads', 'quadriceps', 'quad', 'legs', 'thighs', 'noge', 'kvadriceps') THEN 'quads'
    WHEN lower(trim(m)) IN ('hamstrings', 'hamstring', 'hams') THEN 'hamstrings'
    WHEN lower(trim(m)) IN ('calves', 'calf', 'listovi') THEN 'calves'
    ELSE NULL END AS slug) s
)
WHERE target_muscles IS NOT NULL AND array_length(target_muscles, 1) > 0;
