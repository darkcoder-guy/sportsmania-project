import { supabase } from './supabase';

interface Match {
  team1_id: string;
  team2_id: string;
  sport_id: string;
  section: string;
  status: 'scheduled';
  match_date: string;
}

export async function generateSwissSchedule(
  sport: 'Cricket' | 'Football' | 'Basketball',
  section: string,
  teamIds: string[]
): Promise<void> {
  if (teamIds.length < 2) {
    throw new Error('At least 2 teams are required for Swiss scheduling');
  }

  const { data: sportData } = await supabase
    .from('sports')
    .select('id')
    .eq('name', sport)
    .single();

  if (!sportData) throw new Error('Sport not found');

  const { data: teams } = await supabase
    .from('teams')
    .select('id, name')
    .in('id', teamIds);

  if (!teams) throw new Error('Teams not found');

  const matches: Match[] = [];
  const baseDate = new Date();
  baseDate.setHours(10, 0, 0, 0);

  const numRounds = Math.ceil(Math.log2(teams.length));

  for (let round = 0; round < numRounds; round++) {
    const shuffled = [...teams].sort(() => Math.random() - 0.5);

    for (let i = 0; i < shuffled.length - 1; i += 2) {
      if (shuffled[i + 1]) {
        const matchDate = new Date(baseDate);
        matchDate.setDate(matchDate.getDate() + round * 7);

        matches.push({
          team1_id: shuffled[i].id,
          team2_id: shuffled[i + 1].id,
          sport_id: sportData.id,
          section,
          status: 'scheduled',
          match_date: matchDate.toISOString()
        });
      }
    }
  }

  const { error } = await supabase.from('matches').insert(matches);
  if (error) throw error;
}

export async function generateRoundRobinSchedule(
  sport: 'Cricket' | 'Football' | 'Basketball',
  section: string,
  teamIds: string[]
): Promise<void> {
  if (teamIds.length < 2) {
    throw new Error('At least 2 teams are required for Round-Robin scheduling');
  }

  const { data: sportData } = await supabase
    .from('sports')
    .select('id')
    .eq('name', sport)
    .single();

  if (!sportData) throw new Error('Sport not found');

  const { data: teams } = await supabase
    .from('teams')
    .select('id, name')
    .in('id', teamIds);

  if (!teams) throw new Error('Teams not found');

  const matches: Match[] = [];
  const baseDate = new Date();
  baseDate.setHours(10, 0, 0, 0);

  let matchCounter = 0;

  for (let i = 0; i < teams.length; i++) {
    for (let j = i + 1; j < teams.length; j++) {
      const matchDate = new Date(baseDate);
      matchDate.setDate(matchDate.getDate() + matchCounter * 3);

      matches.push({
        team1_id: teams[i].id,
        team2_id: teams[j].id,
        sport_id: sportData.id,
        section,
        status: 'scheduled',
        match_date: matchDate.toISOString()
      });

      matchCounter++;
    }
  }

  const { error } = await supabase.from('matches').insert(matches);
  if (error) throw error;
}
