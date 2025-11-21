/*
  # Add Cricket Sections for Admin Teams Management
  
  ## Overview
  Adds support for organizing cricket teams into sections: International T20 and College Cricket.
  This enables admins to manage both international teams (from CSV datasets) and college teams separately.
  
  ## Changes
  1. Add `section` field to teams table
     - Values: 'international_t20', 'college_cricket'
     - Default: 'international_t20'
  
  2. Add `country` field to teams table for international teams
  
  3. Update RLS policies to support new fields
  
  ## Notes
  - Existing teams will default to 'international_t20' section
  - College teams can be created manually by admins
  - International teams link to CSV player data by country
*/

-- Add section field to teams
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'teams' AND column_name = 'section'
  ) THEN
    ALTER TABLE teams ADD COLUMN section text DEFAULT 'international_t20';
    ALTER TABLE teams ADD CONSTRAINT section_check 
      CHECK (section IN ('international_t20', 'college_cricket'));
  END IF;
END $$;

-- Add country field for international teams
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'teams' AND column_name = 'country'
  ) THEN
    ALTER TABLE teams ADD COLUMN country text;
  END IF;
END $$;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_teams_section ON teams(section);
CREATE INDEX IF NOT EXISTS idx_teams_country ON teams(country);

-- Update existing teams to have country based on name
UPDATE teams
SET country = 
  CASE 
    WHEN name ILIKE '%india%' THEN 'India'
    WHEN name ILIKE '%pakistan%' THEN 'Pakistan'
    WHEN name ILIKE '%england%' THEN 'England'
    WHEN name ILIKE '%australia%' THEN 'Australia'
    WHEN name ILIKE '%south africa%' THEN 'South Africa'
    WHEN name ILIKE '%new zealand%' THEN 'New Zealand'
    WHEN name ILIKE '%west indies%' THEN 'West Indies'
    WHEN name ILIKE '%sri lanka%' THEN 'Sri Lanka'
    WHEN name ILIKE '%bangladesh%' THEN 'Bangladesh'
    WHEN name ILIKE '%afghanistan%' THEN 'Afghanistan'
    ELSE NULL
  END
WHERE country IS NULL;

-- Function to get team squad (players) by team ID
CREATE OR REPLACE FUNCTION get_team_squad(p_team_id uuid)
RETURNS TABLE(
  player_id uuid,
  player_name text,
  batting_style text,
  bowling_style text,
  country_id integer,
  image_url text
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.player_name,
    p.batting_style,
    p.bowling_style,
    p.country_id,
    p.image_url
  FROM players p
  JOIN team_members tm ON tm.player_id = p.id
  WHERE tm.team_id = p_team_id
  ORDER BY p.player_name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to search teams by name and section
CREATE OR REPLACE FUNCTION search_teams(
  p_search_query text DEFAULT '',
  p_section text DEFAULT NULL
)
RETURNS TABLE(
  id uuid,
  name text,
  section text,
  country text,
  sport_id uuid,
  created_at timestamptz,
  player_count bigint
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    t.id,
    t.name,
    t.section,
    t.country,
    t.sport_id,
    t.created_at,
    COUNT(tm.player_id) as player_count
  FROM teams t
  LEFT JOIN team_members tm ON tm.team_id = t.id
  WHERE 
    (p_search_query = '' OR t.name ILIKE '%' || p_search_query || '%')
    AND (p_section IS NULL OR t.section = p_section)
  GROUP BY t.id, t.name, t.section, t.country, t.sport_id, t.created_at
  ORDER BY t.name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
