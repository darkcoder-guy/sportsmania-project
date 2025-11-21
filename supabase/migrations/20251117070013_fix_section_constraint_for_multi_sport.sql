/*
  # Fix Section Constraint for Multi-Sport Support

  ## Problem
  The current `section_check` constraint on the teams table only allows:
  - 'international_t20'
  - 'college_cricket'
  
  This prevents creating teams for other sports like Football and Basketball.

  ## Solution
  1. Drop the existing section_check constraint
  2. Add a new constraint that supports all sports sections:
     - 'international_t20', 'college_cricket' (Cricket)
     - 'college_football' (Football)
     - 'college_basketball' (Basketball)

  ## Changes
  - Drop old constraint: section_check
  - Add new constraint: section_check with extended values

  ## Notes
  - Existing cricket teams are unaffected
  - New football and basketball teams can now be created
  - All sections follow the same naming pattern
*/

-- Drop the old restrictive constraint
ALTER TABLE teams DROP CONSTRAINT IF EXISTS section_check;

-- Add new constraint supporting all sports sections
ALTER TABLE teams ADD CONSTRAINT section_check 
  CHECK (section IN (
    'international_t20',
    'college_cricket',
    'college_football',
    'college_basketball'
  ));
