/*
  # Add Team Selection and Squad Management

  1. New Tables
    - `selected_teams` - Admin's selected teams from CSV for tournaments
      - `id` (uuid, primary key)
      - `team_id` (uuid) → teams(id)
      - `sport_id` (uuid) → sports(id)
      - `section` (text) - 'international_t20', 'international', etc.
      - `selected_by` (uuid) → auth.users(id)
      - `selected_at` (timestamptz)
      - UNIQUE(team_id, section)
    
    - `squad_assignments` - Players assigned to teams by admin
      - `id` (uuid, primary key)
      - `team_id` (uuid) → teams(id)
      - `player_id` (uuid) → players(id)
      - `assigned_by` (uuid) → auth.users(id)
      - `assigned_at` (timestamptz)
      - UNIQUE(team_id, player_id)
  
  2. Security
    - Enable RLS on both tables
    - Admin can manage selections
    - Players/Spectators can view
  
  3. Important Notes
    - selected_teams tracks which teams admin chose for tournaments
    - squad_assignments tracks which players admin selected for each team
    - Separate from team_members (which is auto-populated from CSV)
*/

-- Create selected_teams table
CREATE TABLE IF NOT EXISTS selected_teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid REFERENCES teams(id) ON DELETE CASCADE NOT NULL,
  sport_id uuid REFERENCES sports(id) ON DELETE CASCADE NOT NULL,
  section text NOT NULL,
  selected_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  selected_at timestamptz DEFAULT now(),
  UNIQUE(team_id, section)
);

-- Create squad_assignments table
CREATE TABLE IF NOT EXISTS squad_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid REFERENCES teams(id) ON DELETE CASCADE NOT NULL,
  player_id uuid REFERENCES players(id) ON DELETE CASCADE NOT NULL,
  assigned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_at timestamptz DEFAULT now(),
  UNIQUE(team_id, player_id)
);

-- Enable RLS
ALTER TABLE selected_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE squad_assignments ENABLE ROW LEVEL SECURITY;

-- Policies for selected_teams
CREATE POLICY "Anyone can view selected teams"
  ON selected_teams FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert selected teams"
  ON selected_teams FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete selected teams"
  ON selected_teams FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policies for squad_assignments
CREATE POLICY "Anyone can view squad assignments"
  ON squad_assignments FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert squad assignments"
  ON squad_assignments FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete squad assignments"
  ON squad_assignments FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_selected_teams_sport_section ON selected_teams(sport_id, section);
CREATE INDEX IF NOT EXISTS idx_squad_assignments_team ON squad_assignments(team_id);
CREATE INDEX IF NOT EXISTS idx_squad_assignments_player ON squad_assignments(player_id);
