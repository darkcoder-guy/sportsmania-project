import cricketCSV from '../data/t20.csv?raw';
import footballCSV from '../data/fifa_players.csv?raw';
import basketballCSV from '../data/PlayerIndex_nba_stats.csv?raw';

export interface CricketPlayer {
  name: string;
  country: string;
  matches: number;
  innings: number;
  runs: number;
  average: number;
  strikeRate: number;
}

export interface FootballPlayer {
  name: string;
  fullName: string;
  nationality: string;
  age: number;
  positions: string;
  overallRating: number;
  nationalTeam: string;
}

export interface BasketballPlayer {
  name: string;
  firstName: string;
  lastName: string;
  teamName: string;
  teamAbbreviation: string;
  position: string;
  country: string;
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

export function getCricketTeams(): string[] {
  const lines = cricketCSV.split('\n').filter(line => line.trim());
  const teams = new Set<string>();

  const countryMap: { [key: string]: string } = {
    'INDIA': 'India',
    'PAK': 'Pakistan',
    'NZ': 'New Zealand',
    'AUS': 'Australia',
    'ENG': 'England',
    'AFG': 'Afghanistan',
    'SA': 'South Africa',
    'IRE': 'Ireland',
    'SL': 'Sri Lanka',
    'WI': 'West Indies',
    'ZIM': 'Zimbabwe',
    'BAN': 'Bangladesh',
    'SCO': 'Scotland',
    'UAE': 'UAE',
    'NED': 'Netherlands',
    'KEN': 'Kenya',
    'CAN': 'Canada',
    'OMA': 'Oman',
    'PNG': 'Papua New Guinea',
    'NAM': 'Namibia',
    'HKG': 'Hong Kong'
  };

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    if (cols.length > 1 && cols[1]) {
      const match = cols[1].match(/\(([^)]+)\)/);
      if (match) {
        const countryCode = match[1].trim();
        if (countryCode && !countryCode.includes('/')) {
          const fullCountryName = countryMap[countryCode] || countryCode;
          teams.add(fullCountryName);
        }
      }
    }
  }

  return Array.from(teams).sort();
}

export function getCricketPlayersByTeam(teamName: string): CricketPlayer[] {
  const lines = cricketCSV.split('\n').filter(line => line.trim());
  const players: CricketPlayer[] = [];

  const countryMap: { [key: string]: string } = {
    'India': 'INDIA',
    'Pakistan': 'PAK',
    'New Zealand': 'NZ',
    'Australia': 'AUS',
    'England': 'ENG',
    'Afghanistan': 'AFG',
    'South Africa': 'SA',
    'Ireland': 'IRE',
    'Sri Lanka': 'SL',
    'West Indies': 'WI',
    'Zimbabwe': 'ZIM',
    'Bangladesh': 'BAN',
    'Scotland': 'SCO',
    'UAE': 'UAE',
    'Netherlands': 'NED',
    'Kenya': 'KEN',
    'Canada': 'CAN',
    'Oman': 'OMA',
    'Papua New Guinea': 'PNG',
    'Namibia': 'NAM',
    'Hong Kong': 'HKG'
  };

  const countryCode = countryMap[teamName] || teamName.toUpperCase();

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    if (cols.length > 10) {
      const playerInfo = cols[1] || '';
      const match = playerInfo.match(/\(([^)]+)\)/);

      if (match) {
        const playerCountryCode = match[1].trim();

        if (playerCountryCode.toUpperCase() === countryCode) {
          const name = playerInfo.split('(')[0].trim();
          players.push({
            name,
            country: teamName,
            matches: parseInt(cols[3]) || 0,
            innings: parseInt(cols[4]) || 0,
            runs: parseInt(cols[6]) || 0,
            average: parseFloat(cols[8]) || 0,
            strikeRate: parseFloat(cols[10]) || 0
          });
        }
      }
    }
  }

  return players.sort((a, b) => b.runs - a.runs).slice(0, 15);
}

export function getFootballTeams(): string[] {
  const lines = footballCSV.split('\n').filter(line => line.trim());
  const teams = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    if (cols.length > 18 && cols[18]) {
      const nationalTeam = cols[18].trim();
      if (nationalTeam && nationalTeam !== '' && nationalTeam !== 'null') {
        teams.add(nationalTeam);
      }
    }
  }

  return Array.from(teams).sort();
}

export function getFootballPlayersByTeam(teamName: string): FootballPlayer[] {
  const lines = footballCSV.split('\n').filter(line => line.trim());
  const players: FootballPlayer[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    if (cols.length > 19) {
      const nationalTeam = cols[18] ? cols[18].trim() : '';

      if (nationalTeam.toUpperCase() === teamName.toUpperCase()) {
        players.push({
          name: cols[0] || '',
          fullName: cols[1] || cols[0] || '',
          nationality: cols[6] || '',
          age: parseInt(cols[3]) || 0,
          positions: cols[5] || '',
          overallRating: parseInt(cols[7]) || 0,
          nationalTeam
        });
      }
    }
  }

  return players.sort((a, b) => b.overallRating - a.overallRating).slice(0, 23);
}

export function getBasketballTeams(): string[] {
  const lines = basketballCSV.split('\n').filter(line => line.trim());
  const teams = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    if (cols.length > 8 && cols[8]) {
      const teamName = cols[8].trim();
      if (teamName) {
        teams.add(teamName);
      }
    }
  }

  return Array.from(teams).sort();
}

export function getBasketballPlayersByTeam(teamName: string): BasketballPlayer[] {
  const lines = basketballCSV.split('\n').filter(line => line.trim());
  const players: BasketballPlayer[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    if (cols.length > 11) {
      const playerTeamName = cols[8] ? cols[8].trim() : '';

      if (playerTeamName.toUpperCase() === teamName.toUpperCase()) {
        players.push({
          name: `${cols[2]} ${cols[1]}`.trim(),
          firstName: cols[2] || '',
          lastName: cols[1] || '',
          teamName: playerTeamName,
          teamAbbreviation: cols[9] || '',
          position: cols[11] || '',
          country: cols[12] || 'USA'
        });
      }
    }
  }

  return players.slice(0, 15);
}
