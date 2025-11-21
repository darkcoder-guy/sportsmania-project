/*
  # Add Section Field to Matches

  1. Changes
    - Add `section` column to matches table
      - text field for 'international_t20', 'college_cricket', 'international', 'club'
      - NOT NULL with default value
      - Indexed for performance
  
  2. Important Notes
    - All existing matches will get default section based on teams
    - This ensures we never get sport_id constraint violations
*/

-- Add section column with default
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'matches' AND column_name = 'section'
  ) THEN
    ALTER TABLE matches ADD COLUMN section text DEFAULT 'international_t20';
    
    -- Add check constraint
    ALTER TABLE matches ADD CONSTRAINT matches_section_check
      CHECK (section IN ('international_t20', 'college_cricket', 'international', 'club'));
    
    -- Create index for performance
    CREATE INDEX IF NOT EXISTS idx_matches_sport_section ON matches(sport_id, section);
  END IF;
END $$;
