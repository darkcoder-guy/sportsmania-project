/*
  # Add Multi-Sport Support to SportsMania
  
  ## Overview
  Transforms the application from cricket-only to support multiple sports (Cricket, Football, Basketball).
  
  ## New Tables
  1. `sports` - Master table for all sports
    - `id` (uuid, primary key)
    - `name` (text, unique) - Sport name (Cricket, Football, Basketball)
    - `description` (text)
    - `created_at` (timestamptz)
  
  2. `team_follows` - Track which spectators follow which teams
    - `id` (uuid, primary key)
    - `user_id` (uuid, references auth.users) - Spectator
    - `team_id` (uuid, references teams)
    - `created_at` (timestamptz)
  
  ## Modified Tables
  1. `teams` - Add sport_id to categorize teams by sport
  2. `players` - Add sport field to support multi-sport players
  3. `matches` - Add sport_id, start_time, end_time for clash detection
  4. `notifications` - Add match_id reference
  
  ## Security
  - Enable RLS on new tables
  - Add policies for team follows (spectators can manage their follows)
  
  ## Notes
  - Existing cricket data will be linked to the Cricket sport
  - Clash detection will work across all sports using start_time and end_time
*/

-- Create sports table
CREATE TABLE IF NOT EXISTS sports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE sports ENABLE ROW LEVEL SECURITY;

-- Public read access for sports
CREATE POLICY "Anyone can view sports"
  ON sports FOR SELECT
  USING (true);

-- Only admins can modify sports
CREATE POLICY "Admins can insert sports"
  ON sports FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Insert default sports
INSERT INTO sports (name, description) VALUES
  ('Cricket', 'Bat and ball sport played between two teams'),
  ('Football', 'Team sport played with a spherical ball'),
  ('Basketball', 'Team sport with hoops and dribbling')
ON CONFLICT (name) DO NOTHING;

-- Add sport_id to teams table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'teams' AND column_name = 'sport_id'
  ) THEN
    ALTER TABLE teams ADD COLUMN sport_id uuid REFERENCES sports(id);
    
    -- Set default to Cricket for existing teams
    UPDATE teams 
    SET sport_id = (SELECT id FROM sports WHERE name = 'Cricket' LIMIT 1)
    WHERE sport_id IS NULL;
    
    -- Make it NOT NULL after setting defaults
    ALTER TABLE teams ALTER COLUMN sport_id SET NOT NULL;
  END IF;
END $$;

-- Add sport field to players (they already play cricket, but can play multiple sports)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'players' AND column_name = 'sport'
  ) THEN
    ALTER TABLE players ADD COLUMN sport text DEFAULT 'Cricket';
  END IF;
END $$;

-- Add sport_id, start_time, end_time to matches for clash detection
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'matches' AND column_name = 'sport_id'
  ) THEN
    ALTER TABLE matches ADD COLUMN sport_id uuid REFERENCES sports(id);
    
    -- Set default to Cricket for existing matches
    UPDATE matches 
    SET sport_id = (SELECT id FROM sports WHERE name = 'Cricket' LIMIT 1)
    WHERE sport_id IS NULL;
    
    ALTER TABLE matches ALTER COLUMN sport_id SET NOT NULL;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'matches' AND column_name = 'start_time'
  ) THEN
    ALTER TABLE matches ADD COLUMN start_time timestamptz;
    -- Copy match_date to start_time for existing matches
    UPDATE matches SET start_time = match_date WHERE start_time IS NULL;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'matches' AND column_name = 'end_time'
  ) THEN
    ALTER TABLE matches ADD COLUMN end_time timestamptz;
    -- Set end_time to 3 hours after start for existing matches
    UPDATE matches SET end_time = match_date + INTERVAL '3 hours' WHERE end_time IS NULL;
  END IF;
END $$;

-- Add match_id to notifications for better tracking
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'notifications' AND column_name = 'match_id'
  ) THEN
    ALTER TABLE notifications ADD COLUMN match_id uuid REFERENCES matches(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Create team_follows table for spectators
CREATE TABLE IF NOT EXISTS team_follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, team_id)
);

-- Enable RLS
ALTER TABLE team_follows ENABLE ROW LEVEL SECURITY;

-- Users can view their own follows
CREATE POLICY "Users can view own follows"
  ON team_follows FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can create their own follows
CREATE POLICY "Users can create own follows"
  ON team_follows FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own follows
CREATE POLICY "Users can delete own follows"
  ON team_follows FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_teams_sport_id ON teams(sport_id);
CREATE INDEX IF NOT EXISTS idx_matches_sport_id ON matches(sport_id);
CREATE INDEX IF NOT EXISTS idx_matches_start_time ON matches(start_time);
CREATE INDEX IF NOT EXISTS idx_matches_end_time ON matches(end_time);
CREATE INDEX IF NOT EXISTS idx_team_follows_user_id ON team_follows(user_id);
CREATE INDEX IF NOT EXISTS idx_team_follows_team_id ON team_follows(team_id);
CREATE INDEX IF NOT EXISTS idx_notifications_match_id ON notifications(match_id);

-- Function to detect match clashes for players
CREATE OR REPLACE FUNCTION check_match_clash(
  p_player_ids uuid[],
  p_start_time timestamptz,
  p_end_time timestamptz,
  p_exclude_match_id uuid DEFAULT NULL
)
RETURNS TABLE(
  player_id uuid,
  player_name text,
  conflicting_match_id uuid,
  match_start timestamptz,
  match_end timestamptz,
  team1_name text,
  team2_name text,
  sport_name text
) AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT
    tm.player_id,
    p.player_name,
    m.id AS conflicting_match_id,
    m.start_time AS match_start,
    m.end_time AS match_end,
    t1.name AS team1_name,
    t2.name AS team2_name,
    s.name AS sport_name
  FROM team_members tm
  JOIN players p ON p.id = tm.player_id
  JOIN matches m ON (m.team1_id = tm.team_id OR m.team2_id = tm.team_id)
  JOIN teams t1 ON t1.id = m.team1_id
  JOIN teams t2 ON t2.id = m.team2_id
  JOIN sports s ON s.id = m.sport_id
  WHERE tm.player_id = ANY(p_player_ids)
    AND m.status IN ('scheduled', 'live')
    AND (p_exclude_match_id IS NULL OR m.id != p_exclude_match_id)
    AND (
      (m.start_time, m.end_time) OVERLAPS (p_start_time, p_end_time)
    )
  ORDER BY m.start_time;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to suggest next available time slot
CREATE OR REPLACE FUNCTION suggest_next_available_slot(
  p_player_ids uuid[],
  p_start_time timestamptz,
  p_duration_hours integer DEFAULT 3,
  p_max_attempts integer DEFAULT 24
)
RETURNS TABLE(
  suggested_start timestamptz,
  suggested_end timestamptz,
  has_clash boolean
) AS $$
DECLARE
  v_current_start timestamptz;
  v_current_end timestamptz;
  v_clash_count integer;
  v_attempt integer := 0;
BEGIN
  v_current_start := p_start_time;
  v_current_end := p_start_time + (p_duration_hours || ' hours')::interval;
  
  LOOP
    -- Check for clashes at current time
    SELECT COUNT(*) INTO v_clash_count
    FROM check_match_clash(p_player_ids, v_current_start, v_current_end);
    
    -- If no clash, return this slot
    IF v_clash_count = 0 THEN
      RETURN QUERY SELECT v_current_start, v_current_end, false;
      RETURN;
    END IF;
    
    -- Move to next hour
    v_attempt := v_attempt + 1;
    v_current_start := v_current_start + INTERVAL '1 hour';
    v_current_end := v_current_end + INTERVAL '1 hour';
    
    -- Give up after max attempts
    IF v_attempt >= p_max_attempts THEN
      RETURN QUERY SELECT p_start_time, p_start_time + (p_duration_hours || ' hours')::interval, true;
      RETURN;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
