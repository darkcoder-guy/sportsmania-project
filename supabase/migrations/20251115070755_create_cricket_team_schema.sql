/*
  # Cricket Team Management Schema

  1. New Tables
    - `players`
      - `id` (uuid, primary key) - Unique identifier
      - `player_id` (integer, unique) - Original player ID from dataset
      - `player_object_id` (integer) - Object ID from dataset
      - `player_name` (text) - Player's full name
      - `dob` (date) - Date of birth
      - `dod` (date, nullable) - Date of death
      - `gender` (text) - Gender (M/F)
      - `batting_style` (text) - Batting style description
      - `bowling_style` (text, nullable) - Bowling style description
      - `country_id` (integer) - Country identifier
      - `image_url` (text, nullable) - Player's image URL
      - `created_at` (timestamptz) - Record creation timestamp

    - `teams`
      - `id` (uuid, primary key) - Unique identifier
      - `name` (text) - Team name
      - `description` (text, nullable) - Team description
      - `created_by` (text) - Creator identifier (manual or auto)
      - `created_at` (timestamptz) - Record creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp

    - `team_members`
      - `id` (uuid, primary key) - Unique identifier
      - `team_id` (uuid, foreign key) - Reference to teams table
      - `player_id` (uuid, foreign key) - Reference to players table
      - `position` (integer) - Player position in team
      - `created_at` (timestamptz) - Record creation timestamp

  2. Security
    - Enable RLS on all tables
    - Public read access for all tables (cricket data is public)
    - Allow anyone to create teams and add members

  3. Indexes
    - Index on player_name for search functionality
    - Index on team_id in team_members for efficient queries
    - Index on player_id in players for quick lookups
*/

-- Create players table
CREATE TABLE IF NOT EXISTS players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id integer UNIQUE NOT NULL,
  player_object_id integer,
  player_name text NOT NULL,
  dob date,
  dod date,
  gender text,
  batting_style text,
  bowling_style text,
  country_id integer,
  image_url text,
  created_at timestamptz DEFAULT now()
);

-- Create teams table
CREATE TABLE IF NOT EXISTS teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  created_by text DEFAULT 'manual',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create team_members table
CREATE TABLE IF NOT EXISTS team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  position integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  UNIQUE(team_id, player_id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_players_name ON players(player_name);
CREATE INDEX IF NOT EXISTS idx_players_player_id ON players(player_id);
CREATE INDEX IF NOT EXISTS idx_team_members_team_id ON team_members(team_id);
CREATE INDEX IF NOT EXISTS idx_team_members_player_id ON team_members(player_id);

-- Enable RLS
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;

-- Players policies (public read access)
CREATE POLICY "Anyone can view players"
  ON players FOR SELECT
  TO public
  USING (true);

-- Teams policies (public can read and create)
CREATE POLICY "Anyone can view teams"
  ON teams FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Anyone can create teams"
  ON teams FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Anyone can update teams"
  ON teams FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete teams"
  ON teams FOR DELETE
  TO public
  USING (true);

-- Team members policies (public can read and manage)
CREATE POLICY "Anyone can view team members"
  ON team_members FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Anyone can add team members"
  ON team_members FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Anyone can remove team members"
  ON team_members FOR DELETE
  TO public
  USING (true);
