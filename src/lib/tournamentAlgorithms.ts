interface Team {
  id: string;
  name: string;
}

interface Match {
  team1_id: string;
  team2_id: string;
  round?: number;
}

export function generateRoundRobinMatches(teams: Team[]): Match[] {
  const matches: Match[] = [];
  const n = teams.length;

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      matches.push({
        team1_id: teams[i].id,
        team2_id: teams[j].id
      });
    }
  }

  return matches;
}

export function generateSwissTournamentMatches(
  teams: Team[],
  rounds: number = 3
): Match[][] {
  const n = teams.length;

  if (n < 2) {
    return [];
  }

  const shuffledTeams = [...teams].sort(() => Math.random() - 0.5);

  const matchesByRound: Match[][] = [];
  const teamRecords = new Map<string, { wins: number; opponents: Set<string> }>();

  teams.forEach(team => {
    teamRecords.set(team.id, { wins: 0, opponents: new Set() });
  });

  for (let round = 0; round < rounds; round++) {
    const roundMatches: Match[] = [];
    const availableTeams = [...shuffledTeams];
    const paired = new Set<string>();

    availableTeams.sort((a, b) => {
      const aRecord = teamRecords.get(a.id)!;
      const bRecord = teamRecords.get(b.id)!;
      return bRecord.wins - aRecord.wins;
    });

    for (let i = 0; i < availableTeams.length; i++) {
      const team1 = availableTeams[i];
      if (paired.has(team1.id)) continue;

      let paired_team = null;
      for (let j = i + 1; j < availableTeams.length; j++) {
        const team2 = availableTeams[j];
        if (paired.has(team2.id)) continue;

        const team1Record = teamRecords.get(team1.id)!;
        if (!team1Record.opponents.has(team2.id)) {
          paired_team = team2;
          break;
        }
      }

      if (!paired_team && i + 1 < availableTeams.length) {
        for (let j = i + 1; j < availableTeams.length; j++) {
          const team2 = availableTeams[j];
          if (!paired.has(team2.id)) {
            paired_team = team2;
            break;
          }
        }
      }

      if (paired_team) {
        roundMatches.push({
          team1_id: team1.id,
          team2_id: paired_team.id,
          round: round + 1
        });

        paired.add(team1.id);
        paired.add(paired_team.id);

        teamRecords.get(team1.id)!.opponents.add(paired_team.id);
        teamRecords.get(paired_team.id)!.opponents.add(team1.id);
      }
    }

    matchesByRound.push(roundMatches);

    roundMatches.forEach((match, idx) => {
      if (idx % 2 === 0) {
        teamRecords.get(match.team1_id)!.wins++;
      } else {
        teamRecords.get(match.team2_id)!.wins++;
      }
    });
  }

  return matchesByRound;
}

export function calculateSwissRounds(teamCount: number): number {
  if (teamCount <= 4) return 3;
  if (teamCount <= 8) return 4;
  if (teamCount <= 16) return 5;
  return Math.ceil(Math.log2(teamCount)) + 1;
}
