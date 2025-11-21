/*
  # Create Ball-by-Ball Data Table

  ## Overview
  Creates the ball_by_ball table for storing detailed ball-by-ball match data.

  ## New Tables
  1. `ball_by_ball` - Ball-by-ball match data
    - `id` (uuid, primary key) - Unique identifier
    - `match_id` (uuid, foreign key) - Reference to matches table
    - `innings` (integer) - Innings number (1 or 2)
    - `over_number` (integer) - Over number
    - `ball_number` (integer) - Ball number within the over (1-6)
    - `batting_team_id` (uuid, foreign key) - Reference to teams table
    - `bowling_team_id` (uuid, foreign key) - Reference to teams table
    - `batsman_id` (uuid, foreign key) - Reference to players table
    - `bowler_id` (uuid, foreign key) - Reference to players table
    - `runs_scored` (integer) - Runs scored on this ball
    - `extras` (integer) - Extra runs (wides, no-balls, etc.)
    - `is_wicket` (boolean) - Whether a wicket fell
    - `wicket_type` (text) - Type of dismissal (bowled, caught, lbw, etc.)
    - `created_at` (timestamptz) - Record creation timestamp

  ## Security
  - Enable RLS on ball_by_ball table
  - Public can view all ball-by-ball data
  - Authenticated users can insert ball-by-ball data
  - Authenticated users can update ball-by-ball data
  - Authenticated users can delete ball-by-ball data

  ## Indexes
  - Index on match_id for efficient match queries
  - Index on innings for filtering by innings
  - Index on over_number for over-based queries
  - Composite index on (match_id, innings, over_number, ball_number) for unique ball identification

  ## Notes
  - Each ball in cricket can have runs_scored (0-6) or extras
  - Extras include wides, no-balls, byes, leg-byes
  - Wicket types: bowled, caught, lbw, run out, stumped, hit wicket
  - Over number starts from 1, ball number is 1-6
*/

-- Create ball_by_ball table
CREATE TABLE IF NOT EXISTS ball_by_ball (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  innings integer NOT NULL CHECK (innings IN (1, 2)),
  over_number integer NOT NULL CHECK (over_number >= 1),
  ball_number integer NOT NULL CHECK (ball_number >= 1 AND ball_number <= 6),
  batting_team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  bowling_team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  batsman_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  bowler_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  runs_scored integer DEFAULT 0 NOT NULL CHECK (runs_scored >= 0),
  extras integer DEFAULT 0 NOT NULL CHECK (extras >= 0),
  is_wicket boolean DEFAULT false NOT NULL,
  wicket_type text CHECK (wicket_type IS NULL OR wicket_type IN ('bowled', 'caught', 'lbw', 'run out', 'stumped', 'hit wicket', 'caught and bowled')),
  created_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_ball_by_ball_match ON ball_by_ball(match_id);
CREATE INDEX IF NOT EXISTS idx_ball_by_ball_innings ON ball_by_ball(innings);
CREATE INDEX IF NOT EXISTS idx_ball_by_ball_over ON ball_by_ball(over_number);
CREATE UNIQUE INDEX IF NOT EXISTS idx_ball_by_ball_unique ON ball_by_ball(match_id, innings, over_number, ball_number);

-- Enable RLS
ALTER TABLE ball_by_ball ENABLE ROW LEVEL SECURITY;

-- Policies for ball_by_ball table
CREATE POLICY "Anyone can view ball by ball data"
  ON ball_by_ball FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can insert ball by ball data"
  ON ball_by_ball FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update ball by ball data"
  ON ball_by_ball FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete ball by ball data"
  ON ball_by_ball FOR DELETE
  TO authenticated
  USING (true);