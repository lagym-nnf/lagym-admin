-- Additional Features: Quotes, Habits, Notifications, Shop, Subscriptions, Content Scheduler
-- Run this in Supabase Dashboard → SQL Editor

-- ============================================
-- 1. MOTIVATIONAL QUOTES
-- ============================================
CREATE TABLE IF NOT EXISTS quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_text text NOT NULL,
  author text DEFAULT 'LA GYM',
  category text DEFAULT 'motivation', -- motivation, fitness, nutrition, mindset
  scheduled_date date, -- If set, show on this specific date
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE quotes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read quotes" ON quotes
  FOR SELECT TO public USING (is_active = true);

CREATE POLICY "Auth manage quotes" ON quotes
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ============================================
-- 2. DAILY HABITS CONFIGURATION
-- ============================================
CREATE TABLE IF NOT EXISTS habit_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL, -- e.g., "Water Intake", "Steps"
  description text,
  icon text DEFAULT 'activity', -- icon name
  target_value integer NOT NULL, -- e.g., 2000 for 2L water, 10000 for steps
  target_unit text NOT NULL, -- 'ml', 'steps', 'minutes', etc.
  display_unit text, -- How to display: "2L Water", "10k Steps"
  color text DEFAULT '#3B82F6',
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE habit_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read habits" ON habit_configs
  FOR SELECT TO public USING (is_active = true);

CREATE POLICY "Auth manage habits" ON habit_configs
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Insert default habits
INSERT INTO habit_configs (name, description, target_value, target_unit, display_unit, icon, color, sort_order) VALUES
  ('Water Intake', 'Stay hydrated throughout the day', 2000, 'ml', '2L Water', 'droplet', '#3B82F6', 1),
  ('Daily Steps', 'Keep moving and stay active', 10000, 'steps', '10k Steps', 'footprints', '#10B981', 2)
ON CONFLICT DO NOTHING;

-- ============================================
-- 3. PUSH NOTIFICATIONS
-- ============================================
CREATE TABLE IF NOT EXISTS push_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL,
  image_url text,
  action_url text, -- Deep link in app
  target_audience text DEFAULT 'all', -- 'all', 'premium', 'free', 'inactive'
  scheduled_at timestamptz, -- When to send (null = immediately)
  sent_at timestamptz,
  status text DEFAULT 'draft', -- 'draft', 'scheduled', 'sent', 'failed'
  sent_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

ALTER TABLE push_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Auth manage notifications" ON push_notifications
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ============================================
-- 4. SHOP / MERCHANDISE
-- ============================================
CREATE TABLE IF NOT EXISTS shop_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  price decimal(10,2) NOT NULL,
  sale_price decimal(10,2),
  currency text DEFAULT 'EUR',
  category text DEFAULT 'apparel', -- apparel, equipment, supplements, accessories
  sizes text[], -- ['XS', 'S', 'M', 'L', 'XL']
  colors text[], -- ['Black', 'White', 'Pink']
  images text[], -- Array of image URLs
  stock_quantity integer DEFAULT 0,
  is_featured boolean DEFAULT false,
  is_active boolean DEFAULT true,
  external_url text, -- Link to external shop if needed
  created_at timestamptz DEFAULT now()
);

ALTER TABLE shop_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read products" ON shop_products
  FOR SELECT TO public USING (is_active = true);

CREATE POLICY "Auth manage products" ON shop_products
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ============================================
-- 5. SUBSCRIPTION PLANS
-- ============================================
CREATE TABLE IF NOT EXISTS subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL, -- 'Monthly', 'Yearly', 'Lifetime'
  description text,
  price decimal(10,2) NOT NULL,
  currency text DEFAULT 'EUR',
  interval text NOT NULL, -- 'month', 'year', 'lifetime'
  interval_count integer DEFAULT 1, -- 1 month, 3 months, etc.
  features text[], -- List of features included
  is_popular boolean DEFAULT false, -- Highlight as "Most Popular"
  is_active boolean DEFAULT true,
  stripe_price_id text, -- For Stripe integration
  apple_product_id text, -- For App Store
  google_product_id text, -- For Play Store
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read plans" ON subscription_plans
  FOR SELECT TO public USING (is_active = true);

CREATE POLICY "Auth manage plans" ON subscription_plans
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Insert default plans
INSERT INTO subscription_plans (name, description, price, interval, features, is_popular, sort_order) VALUES
  ('Monthly', 'Full access, billed monthly', 14.99, 'month', ARRAY['All workouts', 'All programs', 'All recipes', 'Daily challenges', 'Progress tracking'], false, 1),
  ('Yearly', 'Best value - Save 40%', 107.88, 'year', ARRAY['All workouts', 'All programs', 'All recipes', 'Daily challenges', 'Progress tracking', 'Priority support'], true, 2),
  ('Lifetime', 'One-time payment, forever access', 299.00, 'lifetime', ARRAY['All workouts', 'All programs', 'All recipes', 'Daily challenges', 'Progress tracking', 'Priority support', 'Early access to new features'], false, 3)
ON CONFLICT DO NOTHING;

-- ============================================
-- 6. CONTENT SCHEDULER (Featured Content)
-- ============================================
CREATE TABLE IF NOT EXISTS featured_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type text NOT NULL, -- 'workout', 'recipe', 'program', 'challenge'
  content_id uuid NOT NULL, -- Reference to the actual content
  title text, -- Override title if needed
  scheduled_date date NOT NULL,
  position text DEFAULT 'home', -- 'home', 'workouts', 'nutrition'
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE featured_content ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read featured" ON featured_content
  FOR SELECT TO public USING (is_active = true);

CREATE POLICY "Auth manage featured" ON featured_content
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_quotes_scheduled ON quotes(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_notifications_scheduled ON push_notifications(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON push_notifications(status);
CREATE INDEX IF NOT EXISTS idx_featured_date ON featured_content(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_featured_type ON featured_content(content_type);
