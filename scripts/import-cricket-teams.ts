import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

const COUNTRY_ID_MAP: Record<string, string> = {
  '1.0': 'England',
  '2.0': 'Australia',
  '3.0': 'South Africa',
  '4.0': 'West Indies',
  '5.0': 'New Zealand',
  '6.0': 'India',
  '7.0': 'Pakistan',
  '8.0': 'Sri Lanka',
  '9.0': 'Zimbabwe',
  '10.0': 'Bangladesh',
  '11.0': 'Kenya',
  '12.0': 'Netherlands',
  '25.0': 'Afghanistan',
  '29.0': 'Ireland',
  '30.0': 'Scotland',
  '40.0': 'United Arab Emirates',
};

interface Player {
  player_id: string;
  player_name: string;
  batting_style: string;
  bowling_style: string;
  country_id: string;
  image_url: string;
}

async function importCricketTeams() {
  console.log('🏏 Starting Cricket Teams Import...\n');

  try {
    // 1. Get Cricket sport ID
    const { data: cricketSport, error: sportError } = await supabase
      .from('sports')
      .select('id')
      .eq('name', 'Cricket')
      .single();

    if (sportError || !cricketSport) {
      console.error('❌ Cricket sport not found');
      return;
    }

    console.log('✅ Found Cricket sport:', cricketSport.id);

    // 2. Read players CSV
    const csvPath = path.join(__dirname, '../src/data/players_info.csv');
    const csvContent = fs.readFileSync(csvPath, 'utf-8');
    const lines = csvContent.split('\n').slice(1); // Skip header

    const players: Player[] = [];
    const playersByCountry: Record<string, Player[]> = {};

    for (const line of lines) {
      if (!line.trim()) continue;

      const parts = line.split(',');
      if (parts.length < 11) continue;

      const player: Player = {
        player_id: parts[0],
        player_name: parts[2],
        batting_style: parts[6] || '',
        bowling_style: parts[7] || '',
        country_id: parts[8],
        image_url: parts[9] || '',
      };

      const countryName = COUNTRY_ID_MAP[player.country_id];
      if (countryName) {
        players.push(player);
        if (!playersByCountry[countryName]) {
          playersByCountry[countryName] = [];
        }
        playersByCountry[countryName].push(player);
      }
    }

    console.log(`✅ Parsed ${players.length} players from CSV\n`);

    // 3. Create teams for each country
    const teamCountries = Object.keys(playersByCountry);
    console.log(`📋 Creating teams for ${teamCountries.length} countries...\n`);

    for (const countryName of teamCountries) {
      const countryPlayers = playersByCountry[countryName];

      console.log(`\n🌍 Processing ${countryName} (${countryPlayers.length} players)...`);

      // Check if team already exists
      const { data: existingTeam } = await supabase
        .from('teams')
        .select('id')
        .eq('name', countryName)
        .eq('sport_id', cricketSport.id)
        .eq('section', 'international_t20')
        .single();

      let teamId: string;

      if (existingTeam) {
        console.log(`  ℹ️  Team already exists, using existing team`);
        teamId = existingTeam.id;
      } else {
        // Create new team
        const { data: newTeam, error: teamError } = await supabase
          .from('teams')
          .insert({
            name: countryName,
            sport_id: cricketSport.id,
            section: 'international_t20',
            country: countryName,
          })
          .select('id')
          .single();

        if (teamError || !newTeam) {
          console.error(`  ❌ Failed to create team for ${countryName}:`, teamError);
          continue;
        }

        teamId = newTeam.id;
        console.log(`  ✅ Created team: ${countryName}`);
      }

      // 4. Insert players into database
      let insertedCount = 0;
      let skippedCount = 0;

      for (const player of countryPlayers) {
        // Check if player exists
        const { data: existingPlayer } = await supabase
          .from('players')
          .select('id')
          .eq('player_name', player.player_name)
          .eq('country_id', parseInt(player.country_id))
          .single();

        let playerId: string;

        if (existingPlayer) {
          playerId = existingPlayer.id;
          skippedCount++;
        } else {
          const { data: newPlayer, error: playerError } = await supabase
            .from('players')
            .insert({
              player_name: player.player_name,
              batting_style: player.batting_style || null,
              bowling_style: player.bowling_style || null,
              country_id: parseInt(player.country_id),
              image_url: player.image_url || null,
              sport: 'Cricket',
            })
            .select('id')
            .single();

          if (playerError || !newPlayer) {
            continue;
          }

          playerId = newPlayer.id;
          insertedCount++;
        }

        // 5. Link player to team
        const { error: memberError } = await supabase
          .from('team_members')
          .upsert({
            team_id: teamId,
            player_id: playerId,
          }, {
            onConflict: 'team_id,player_id'
          });

        if (memberError) {
          console.error(`    ⚠️  Failed to link player ${player.player_name}`);
        }
      }

      console.log(`  ✅ ${countryName}: ${insertedCount} new players, ${skippedCount} existing, ${countryPlayers.length} total linked`);
    }

    console.log('\n\n🎉 Cricket Teams Import Complete!');
    console.log(`\n📊 Summary:`);
    console.log(`   - Teams created: ${teamCountries.length}`);
    console.log(`   - Total players: ${players.length}`);
    console.log(`\n✨ You can now view teams in Admin → Teams → Cricket → International T20`);

  } catch (error) {
    console.error('❌ Import failed:', error);
  }
}

importCricketTeams();
