-- Daily Challenges & Recipes Tables
-- Run this in Supabase Dashboard → SQL Editor

-- Daily Challenges Table
CREATE TABLE IF NOT EXISTS daily_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  challenge_type text NOT NULL DEFAULT 'reps', -- 'reps', 'time', 'distance'
  target_value integer NOT NULL, -- e.g., 100 for "100 squats"
  target_unit text NOT NULL DEFAULT 'reps', -- 'reps', 'seconds', 'minutes', 'meters', 'km'
  difficulty text DEFAULT 'intermediate', -- 'beginner', 'intermediate', 'advanced'
  points integer DEFAULT 10,
  thumbnail_url text,
  exercise_id uuid REFERENCES exercises(id) ON DELETE SET NULL,
  scheduled_date date, -- If set, this challenge is for a specific date
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE daily_challenges ENABLE ROW LEVEL SECURITY;

-- RLS Policies for daily_challenges
CREATE POLICY "Public read access for challenges" ON daily_challenges
  FOR SELECT TO public
  USING (is_active = true);

CREATE POLICY "Authenticated users can manage challenges" ON daily_challenges
  FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);

-- Recipes Table
CREATE TABLE IF NOT EXISTS recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  ingredients jsonb NOT NULL DEFAULT '[]', -- Array of {name, amount, unit}
  instructions jsonb NOT NULL DEFAULT '[]', -- Array of step strings
  prep_time_minutes integer DEFAULT 10,
  cook_time_minutes integer DEFAULT 20,
  servings integer DEFAULT 2,
  calories_per_serving integer,
  protein_grams integer,
  carbs_grams integer,
  fat_grams integer,
  category text DEFAULT 'main', -- 'breakfast', 'lunch', 'dinner', 'snack', 'smoothie', 'dessert'
  dietary_tags text[] DEFAULT '{}', -- 'vegan', 'vegetarian', 'gluten-free', 'dairy-free', 'keto', 'high-protein'
  thumbnail_url text,
  is_premium boolean DEFAULT false,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;

-- RLS Policies for recipes
CREATE POLICY "Public read access for recipes" ON recipes
  FOR SELECT TO public
  USING (is_active = true);

CREATE POLICY "Authenticated users can manage recipes" ON recipes
  FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_daily_challenges_scheduled_date ON daily_challenges(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_daily_challenges_is_active ON daily_challenges(is_active);
CREATE INDEX IF NOT EXISTS idx_recipes_category ON recipes(category);
CREATE INDEX IF NOT EXISTS idx_recipes_is_active ON recipes(is_active);
