/*
  # Fix Matches Section Constraint for Multi-Sport Support

  ## Problem
  The current `matches_section_check` constraint only allows:
  - 'international_t20', 'college_cricket', 'international', 'club'
  
  This prevents creating matches for Football and Basketball sections.

  ## Solution
  1. Drop the existing matches_section_check constraint
  2. Add a new constraint that supports all sports sections:
     - Cricket: 'international_t20', 'college_cricket'
     - Football: 'college_football'
     - Basketball: 'college_basketball'
     - Generic: 'international', 'club'

  ## Changes
  - Drop old constraint: matches_section_check
  - Add new constraint: matches_section_check with extended values

  ## Notes
  - Existing cricket matches are unaffected
  - New football and basketball matches can now be created
  - All sections follow the same naming pattern
*/

-- Drop the old restrictive constraint
ALTER TABLE matches DROP CONSTRAINT IF EXISTS matches_section_check;

-- Add new constraint supporting all sports sections
ALTER TABLE matches ADD CONSTRAINT matches_section_check 
  CHECK (section IN (
    'international_t20',
    'college_cricket',
    'college_football',
    'college_basketball',
    'international',
    'club'
  ));
