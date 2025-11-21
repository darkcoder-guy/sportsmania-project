import { supabase } from './supabase';

export interface CSVTeam {
  name: string;
  country?: string;
}

export interface CSVPlayer {
  name: string;
  team: string;
  [key: string]: any;
}

export async function parseCricketCSV(csvText: string): Promise<{ teams: CSVTeam[]; players: CSVPlayer[] }> {
  const lines = csvText.trim().split('\n');

  const players: CSVPlayer[] = [];
  const teamSet = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',');
    const playerName = values[1]?.trim();

    if (!playerName) continue;

    const countryMatch = playerName.match(/\(([^)]+)\)/);
    const country = countryMatch ? countryMatch[1] : '';
    const cleanName = playerName.replace(/\s*\([^)]+\)\s*/g, '').trim();

    if (country) {
      teamSet.add(country);
      players.push({
        name: cleanName,
        team: country
      });
    }
  }

  const teams: CSVTeam[] = Array.from(teamSet).map(country => ({
    name: country,
    country: country
  }));

  return { teams, players };
}

export async function parseFootballCSV(csvText: string): Promise<{ teams: CSVTeam[]; players: CSVPlayer[] }> {
  const lines = csvText.trim().split('\n');

  const players: CSVPlayer[] = [];
  const teamSet = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',');
    const name = values[0]?.trim();
    const nationality = values[7]?.trim();

    if (!name || !nationality) continue;

    teamSet.add(nationality);
    players.push({
      name,
      team: nationality
    });
  }

  const teams: CSVTeam[] = Array.from(teamSet).map(country => ({
    name: country,
    country: country
  }));

  return { teams, players };
}

export async function parseBasketballCSV(csvText: string): Promise<{ teams: CSVTeam[]; players: CSVPlayer[] }> {
  const lines = csvText.trim().split('\n');

  const players: CSVPlayer[] = [];
  const teamSet = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',');
    const firstName = values[2]?.trim();
    const lastName = values[1]?.trim();
    const country = values[11]?.trim();

    if (!firstName || !lastName || !country) continue;

    const name = `${firstName} ${lastName}`;
    teamSet.add(country);
    players.push({
      name,
      team: country
    });
  }

  const teams: CSVTeam[] = Array.from(teamSet).map(country => ({
    name: country,
    country: country
  }));

  return { teams, players };
}

export async function importTeamsAndPlayers(
  sport: 'Cricket' | 'Football' | 'Basketball',
  section: string,
  teams: CSVTeam[],
  players: CSVPlayer[]
): Promise<void> {
  for (const team of teams) {
    const { data: existingTeam } = await supabase
      .from('teams')
      .select('id')
      .eq('name', team.name)
      .eq('sport', sport)
      .eq('section', section)
      .maybeSingle();

    let teamId: string;

    if (existingTeam) {
      teamId = existingTeam.id;
    } else {
      const { data: newTeam, error } = await supabase
        .from('teams')
        .insert({
          name: team.name,
          country: team.country,
          sport,
          section
        })
        .select('id')
        .single();

      if (error) throw error;
      teamId = newTeam.id;
    }

    const teamPlayers = players.filter(p => p.team === team.name);

    for (const player of teamPlayers) {
      const { data: existingPlayer } = await supabase
        .from('players')
        .select('id')
        .eq('name', player.name)
        .eq('team_id', teamId)
        .maybeSingle();

      if (!existingPlayer) {
        await supabase
          .from('players')
          .insert({
            name: player.name,
            team_id: teamId,
            sport
          });
      }
    }
  }
}
