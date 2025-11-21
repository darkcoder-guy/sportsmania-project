/*
  # Create Matches Table

  ## Overview
  Creates the matches table for tracking cricket matches in the SportsMania system.

  ## New Tables
  1. `matches` - Match information and scheduling
    - `id` (uuid, primary key) - Unique identifier
    - `team1_id` (uuid, foreign key) - Reference to teams table
    - `team2_id` (uuid, foreign key) - Reference to teams table
    - `match_date` (timestamptz) - Scheduled date and time
    - `venue` (text) - Match venue location
    - `status` (text) - Match status: scheduled, live, finished, cancelled
    - `team1_score` (text) - Score for team 1 (e.g., "185/7")
    - `team2_score` (text) - Score for team 2 (e.g., "178/9")
    - `winner_team_id` (uuid, foreign key) - Reference to winning team
    - `created_at` (timestamptz) - Record creation timestamp
    - `updated_at` (timestamptz) - Last update timestamp

  ## Security
  - Enable RLS on matches table
  - Public can view all matches
  - Authenticated users can create matches
  - Authenticated users can update matches
  - Authenticated users can delete matches

  ## Indexes
  - Index on match_date for efficient date queries
  - Index on status for filtering by match status
  - Index on team IDs for team-specific queries

  ## Notes
  - Default status is 'scheduled'
  - Scores are stored as text to allow cricket notation (e.g., "185/7")
  - Winner is set when match status is 'finished'
*/

-- Create matches table
CREATE TABLE IF NOT EXISTS matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team1_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  team2_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  match_date timestamptz NOT NULL,
  venue text,
  status text DEFAULT 'scheduled' NOT NULL CHECK (status IN ('scheduled', 'live', 'finished', 'cancelled')),
  team1_score text,
  team2_score text,
  winner_team_id uuid REFERENCES teams(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT different_teams CHECK (team1_id != team2_id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_matches_date ON matches(match_date);
CREATE INDEX IF NOT EXISTS idx_matches_status ON matches(status);
CREATE INDEX IF NOT EXISTS idx_matches_team1 ON matches(team1_id);
CREATE INDEX IF NOT EXISTS idx_matches_team2 ON matches(team2_id);

-- Enable RLS
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;

-- Policies for matches table
CREATE POLICY "Anyone can view matches"
  ON matches FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can create matches"
  ON matches FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update matches"
  ON matches FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete matches"
  ON matches FOR DELETE
  TO authenticated
  USING (true);

-- Function to update updated_at timestamp for matches
CREATE OR REPLACE FUNCTION public.handle_matches_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update updated_at on matches
DROP TRIGGER IF EXISTS on_matches_updated ON matches;
CREATE TRIGGER on_matches_updated
  BEFORE UPDATE ON matches
  FOR EACH ROW EXECUTE FUNCTION public.handle_matches_updated_at();
