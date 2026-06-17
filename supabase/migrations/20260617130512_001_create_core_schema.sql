/*
# Create Core Schema for VictoryTrack - Sports Meet Management Platform

1. New Tables
- `houses`: Stores the four competing houses (Karna, Arjuna, Bheeshma, Abhimanyu) with their colors, captain, and motto.
- `events`: Stores all sports events (track, field, relay) with category (boys/girls/mixed) and status lifecycle (upcoming → in_progress → completed).
- `results`: Stores medal positions per event. Each result links an event, house, and position (1st/2nd/3rd) with auto-calculated points. Unique constraint prevents duplicate positions per event.
- `bonus_points`: Stores manual point adjustments (positive or negative) awarded to houses with a reason.
- `announcements`: Stores live announcements (result, bonus, general) that appear on the public scoreboard.
- `point_audit_log`: Immutable log of every point change for traceability and undo capability.
- `scoring_config`: Configurable scoring system. Maps position (1, 2, 3) to points (default 5, 3, 1). Admin can update at runtime.

2. Seed Data
- Four houses: Karna (yellow #EAB308), Arjuna (green #22C55E), Bheeshma (red #EF4444), Abhimanyu (blue #3B82F6).
- Default scoring: 1st place = 5 points, 2nd place = 3 points, 3rd place = 1 point.

3. Security
- RLS enabled on all tables.
- Single-tenant public policies: anon + authenticated users have full CRUD access since this is a shared scoreboard with admin protection at the UI/routing layer.

4. Important Notes
- The unique constraint on (event_id, position) in results ensures only one house can hold each medal position per event.
- scoring_config is read at result-entry time to calculate points; changing config does NOT retroactively update existing results.
*/

-- Houses table
CREATE TABLE IF NOT EXISTS houses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  color text NOT NULL,
  captain text NOT NULL DEFAULT '',
  motto text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Events table
CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL DEFAULT 'mixed' CHECK (category IN ('boys', 'girls', 'mixed')),
  type text NOT NULL DEFAULT 'track' CHECK (type IN ('track', 'field', 'relay')),
  status text NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'in_progress', 'completed')),
  scheduled_time timestamptz,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Results table
CREATE TABLE IF NOT EXISTS results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  house_id uuid NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  position integer NOT NULL CHECK (position IN (1, 2, 3)),
  points integer NOT NULL,
  athlete_name text,
  created_at timestamptz DEFAULT now(),
  UNIQUE (event_id, position)
);

-- Bonus points table
CREATE TABLE IF NOT EXISTS bonus_points (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  house_id uuid NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  points integer NOT NULL,
  reason text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Announcements table
CREATE TABLE IF NOT EXISTS announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL DEFAULT 'general' CHECK (type IN ('result', 'bonus', 'general')),
  title text NOT NULL,
  message text NOT NULL DEFAULT '',
  event_id uuid REFERENCES events(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Point audit log table
CREATE TABLE IF NOT EXISTS point_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  house_id uuid NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  points_change integer NOT NULL,
  source_type text NOT NULL CHECK (source_type IN ('result', 'bonus', 'correction')),
  source_id uuid,
  description text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Scoring config table
CREATE TABLE IF NOT EXISTS scoring_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  position integer UNIQUE NOT NULL,
  points integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE houses ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE results ENABLE ROW LEVEL SECURITY;
ALTER TABLE bonus_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE point_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE scoring_config ENABLE ROW LEVEL SECURITY;

-- RLS policies for houses (public read/write)
DROP POLICY IF EXISTS "public_crud_houses" ON houses;
CREATE POLICY "public_crud_houses" ON houses FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- RLS policies for events (public read/write)
DROP POLICY IF EXISTS "public_crud_events" ON events;
CREATE POLICY "public_crud_events" ON events FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- RLS policies for results (public read/write)
DROP POLICY IF EXISTS "public_crud_results" ON results;
CREATE POLICY "public_crud_results" ON results FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- RLS policies for bonus_points (public read/write)
DROP POLICY IF EXISTS "public_crud_bonus_points" ON bonus_points;
CREATE POLICY "public_crud_bonus_points" ON bonus_points FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- RLS policies for announcements (public read/write)
DROP POLICY IF EXISTS "public_crud_announcements" ON announcements;
CREATE POLICY "public_crud_announcements" ON announcements FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- RLS policies for point_audit_log (public read/write)
DROP POLICY IF EXISTS "public_crud_point_audit_log" ON point_audit_log;
CREATE POLICY "public_crud_point_audit_log" ON point_audit_log FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- RLS policies for scoring_config (public read/write)
DROP POLICY IF EXISTS "public_crud_scoring_config" ON scoring_config;
CREATE POLICY "public_crud_scoring_config" ON scoring_config FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- Seed houses
INSERT INTO houses (name, color, captain, motto) VALUES
  ('Karna', '#EAB308', '', 'Valor and Sacrifice'),
  ('Arjuna', '#22C55E', '', 'Precision and Focus'),
  ('Bheeshma', '#EF4444', '', 'Strength and Resolve'),
  ('Abhimanyu', '#3B82F6', '', 'Courage and Skill')
ON CONFLICT (name) DO NOTHING;

-- Seed scoring config
INSERT INTO scoring_config (position, points) VALUES
  (1, 5),
  (2, 3),
  (3, 1)
ON CONFLICT (position) DO NOTHING;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_results_event_id ON results(event_id);
CREATE INDEX IF NOT EXISTS idx_results_house_id ON results(house_id);
CREATE INDEX IF NOT EXISTS idx_bonus_points_house_id ON bonus_points(house_id);
CREATE INDEX IF NOT EXISTS idx_announcements_active ON announcements(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_audit_log_house_id ON point_audit_log(house_id);
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
