/*
  # Add INSERT policy for players table

  1. Changes
    - Add policy to allow anyone to insert players (for data import)
    
  2. Security Note
    - This is needed for initial data import
    - In production, you may want to restrict this to admin users only
*/

CREATE POLICY "Anyone can insert players"
  ON players FOR INSERT
  TO public
  WITH CHECK (true);
