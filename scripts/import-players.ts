import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials in .env file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

interface PlayerRow {
  player_id: string;
  player_object_id: string;
  player_name: string;
  dob: string;
  dod: string;
  gender: string;
  batting_style: string;
  bowling_style: string;
  country_id: string;
  image_url: string;
  image_metadata: string;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  result.push(current.trim());
  return result;
}

async function importPlayers() {
  console.log('Starting player import...');

  const csvPath = path.join(process.cwd(), 'src', 'data', 'players_info.csv');
  const csvContent = fs.readFileSync(csvPath, 'utf-8');
  const lines = csvContent.split('\n');

  const headers = parseCSVLine(lines[0]);
  console.log(`Found ${lines.length - 1} player records`);

  const batchSize = 100;
  let imported = 0;
  let errors = 0;

  for (let i = 1; i < lines.length; i += batchSize) {
    const batch = lines.slice(i, Math.min(i + batchSize, lines.length));
    const players = batch
      .filter(line => line.trim())
      .map(line => {
        const values = parseCSVLine(line);
        return {
          player_id: parseInt(values[0]) || 0,
          player_object_id: parseInt(values[1]) || null,
          player_name: values[2] || 'Unknown',
          dob: values[3] || null,
          dod: values[4] || null,
          gender: values[5] || null,
          batting_style: values[6] || null,
          bowling_style: values[7] || null,
          country_id: parseFloat(values[8]) || null,
          image_url: values[9] || null,
        };
      });

    const { data, error } = await supabase
      .from('players')
      .upsert(players, { onConflict: 'player_id', ignoreDuplicates: false });

    if (error) {
      console.error(`Error importing batch ${i}-${i + batch.length}:`, error.message);
      errors += batch.length;
    } else {
      imported += players.length;
      console.log(`Imported ${imported} players...`);
    }
  }

  console.log(`\nImport complete!`);
  console.log(`Successfully imported: ${imported} players`);
  console.log(`Errors: ${errors}`);
}

importPlayers().catch(console.error);
