/*
  # Add Match Overs Field

  1. Changes
    - Add `overs` column to `matches` table to store cricket match overs (6, 10, 15, 20, 50, etc.)
    - Default value is 20 (T20 format)
    - This field is specifically for cricket matches

  2. Notes
    - Field is nullable to support non-cricket sports
    - For cricket matches, admins can specify overs when scheduling
*/

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'matches' AND column_name = 'overs'
  ) THEN
    ALTER TABLE matches ADD COLUMN overs integer;
  END IF;
END $$;
