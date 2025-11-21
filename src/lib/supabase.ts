import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Player {
  id: string;
  player_id: number;
  player_object_id: number | null;
  player_name: string;
  dob: string | null;
  dod: string | null;
  gender: string | null;
  batting_style: string | null;
  bowling_style: string | null;
  country_id: number | null;
  image_url: string | null;
  created_at: string;
}

export interface Team {
  id: string;
  name: string;
  description: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface TeamMember {
  id: string;
  team_id: string;
  player_id: string;
  position: number;
  created_at: string;
}

export interface TeamWithPlayers extends Team {
  players: Player[];
}
