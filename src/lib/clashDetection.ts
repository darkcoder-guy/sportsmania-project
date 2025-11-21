import { supabase } from './supabase';

export interface ClashInfo {
  player_id: string;
  player_name: string;
  conflicting_match_id: string;
  match_start: string;
  match_end: string;
  team1_name: string;
  team2_name: string;
  sport_name: string;
}

export interface TimeSlot {
  suggested_start: string;
  suggested_end: string;
  has_clash: boolean;
}

export async function checkMatchClash(
  playerIds: string[],
  startTime: string,
  endTime: string,
  excludeMatchId?: string
): Promise<ClashInfo[]> {
  const { data, error } = await supabase.rpc('check_match_clash', {
    p_player_ids: playerIds,
    p_start_time: startTime,
    p_end_time: endTime,
    p_exclude_match_id: excludeMatchId || null
  });

  if (error) {
    console.error('Error checking clash:', error);
    throw error;
  }

  return data || [];
}

export async function suggestNextAvailableSlot(
  playerIds: string[],
  startTime: string,
  durationHours: number = 3,
  maxAttempts: number = 24
): Promise<TimeSlot> {
  const { data, error } = await supabase.rpc('suggest_next_available_slot', {
    p_player_ids: playerIds,
    p_start_time: startTime,
    p_duration_hours: durationHours,
    p_max_attempts: maxAttempts
  });

  if (error) {
    console.error('Error suggesting slot:', error);
    throw error;
  }

  return data[0];
}

export async function getPlayersFromTeams(team1Id: string, team2Id: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('team_members')
    .select('player_id')
    .or(`team_id.eq.${team1Id},team_id.eq.${team2Id}`);

  if (error) {
    console.error('Error fetching players:', error);
    throw error;
  }

  const uniquePlayerIds = [...new Set(data.map(tm => tm.player_id))];
  return uniquePlayerIds;
}

export function formatClashMessage(clash: ClashInfo): string {
  const startTime = new Date(clash.match_start).toLocaleString();
  return `${clash.player_name} has a conflict with ${clash.sport_name} match: ${clash.team1_name} vs ${clash.team2_name} at ${startTime}`;
}

export function calculateDuration(startTime: string, endTime: string): number {
  const start = new Date(startTime).getTime();
  const end = new Date(endTime).getTime();
  return (end - start) / (1000 * 60 * 60);
}
