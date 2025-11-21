import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { RefreshCw, Calendar, MapPin } from 'lucide-react';

interface Team {
  id: string;
  name: string;
  members?: { player_id: string }[];
}

export default function AIScheduling() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamIds, setSelectedTeamIds] = useState<Set<string>>(new Set());
  const [startDate, setStartDate] = useState('');
  const [venue, setVenue] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchTeams();
  }, []);

  const fetchTeams = async () => {
    try {
      const { data, error } = await supabase
        .from('teams')
        .select('id, name, team_members(player_id)')
        .order('name');

      if (error) throw error;
      const teamsList = data || [];
      setTeams(teamsList);
      setSelectedTeamIds(new Set(teamsList.map(t => t.id)));
    } catch (err) {
      console.error('Error fetching teams:', err);
    }
  };

  const toggleTeamSelection = (teamId: string) => {
    const newSelected = new Set(selectedTeamIds);
    if (newSelected.has(teamId)) {
      newSelected.delete(teamId);
    } else {
      newSelected.add(teamId);
    }
    setSelectedTeamIds(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedTeamIds.size === teams.length) {
      setSelectedTeamIds(new Set());
    } else {
      setSelectedTeamIds(new Set(teams.map(t => t.id)));
    }
  };

  const generateRandomScore = () => {
    const runs = Math.floor(Math.random() * 150) + 100;
    const wickets = Math.floor(Math.random() * 10);
    return `${runs}/${wickets}`;
  };

  const selectRandomPlayers = (teamMembers: any[], count: number) => {
    const shuffled = [...teamMembers].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.min(count, shuffled.length));
  };

  const generateBallByBallData = async (matchId: string, team1: Team, team2: Team) => {
    const { data: team1Players, error: t1Error } = await supabase
      .from('team_members')
      .select('player_id')
      .eq('team_id', team1.id);

    const { data: team2Players, error: t2Error } = await supabase
      .from('team_members')
      .select('player_id')
      .eq('team_id', team2.id);

    if (t1Error || t2Error || !team1Players?.length || !team2Players?.length) {
      return;
    }

    const ballData = [];
    const overs = 20;

    for (let innings = 1; innings <= 2; innings++) {
      const battingTeam = innings === 1 ? team1 : team2;
      const bowlingTeam = innings === 1 ? team2 : team1;
      const battingPlayers = innings === 1 ? team1Players : team2Players;
      const bowlingPlayers = innings === 1 ? team2Players : team1Players;

      const batsmen = selectRandomPlayers(battingPlayers, 11);
      const bowlers = selectRandomPlayers(bowlingPlayers, 6);

      let currentBatsmanIndex = 0;
      let currentBowlerIndex = 0;

      for (let over = 1; over <= overs; over++) {
        currentBowlerIndex = (currentBowlerIndex + 1) % bowlers.length;

        for (let ball = 1; ball <= 6; ball++) {
          const runs = Math.random() < 0.7 ? Math.floor(Math.random() * 7) : 0;
          const isWicket = Math.random() < 0.15;
          const extras = Math.random() < 0.1 ? Math.floor(Math.random() * 3) : 0;

          const wicketTypes = ['bowled', 'caught', 'lbw', 'run out', 'stumped', 'caught and bowled'];
          const wicketType = isWicket ? wicketTypes[Math.floor(Math.random() * wicketTypes.length)] : null;

          ballData.push({
            match_id: matchId,
            innings,
            over_number: over,
            ball_number: ball,
            batting_team_id: battingTeam.id,
            bowling_team_id: bowlingTeam.id,
            batsman_id: batsmen[currentBatsmanIndex]?.player_id || batsmen[0]?.player_id,
            bowler_id: bowlers[currentBowlerIndex]?.player_id || bowlers[0]?.player_id,
            runs_scored: runs,
            extras,
            is_wicket: isWicket,
            wicket_type: wicketType,
          });

          if (isWicket && currentBatsmanIndex < batsmen.length - 1) {
            currentBatsmanIndex++;
          }
        }
      }
    }

    if (ballData.length > 0) {
      await supabase.from('ball_by_ball').insert(ballData);
    }
  };

  const generateMatches = async () => {
    setError('');
    setSuccess(false);
    setLoading(true);

    if (selectedTeamIds.size < 2) {
      setError('Need at least 2 selected teams to generate matches');
      setLoading(false);
      return;
    }

    const selectedTeams = teams.filter(t => selectedTeamIds.has(t.id));

    try {
      const matches = [];
      const baseDate = new Date(startDate);
      let matchCounter = 0;

      for (let i = 0; i < selectedTeams.length; i++) {
        for (let j = i + 1; j < selectedTeams.length; j++) {
          const matchDate = new Date(baseDate);
          matchDate.setDate(matchDate.getDate() + matchCounter * 2);

          const team1Score = generateRandomScore();
          const team2Score = generateRandomScore();

          const team1Runs = parseInt(team1Score.split('/')[0]);
          const team2Runs = parseInt(team2Score.split('/')[0]);
          const winnerId = team1Runs > team2Runs ? selectedTeams[i].id : selectedTeams[j].id;

          matches.push({
            team1_id: selectedTeams[i].id,
            team2_id: selectedTeams[j].id,
            match_date: matchDate.toISOString(),
            venue: venue || null,
            status: 'finished',
            team1_score: team1Score,
            team2_score: team2Score,
            winner_team_id: winnerId,
          });

          matchCounter++;
        }
      }

      const { data: insertedMatches, error } = await supabase
        .from('matches')
        .insert(matches)
        .select();

      if (error) throw error;

      if (insertedMatches && insertedMatches.length > 0) {
        for (let i = 0; i < insertedMatches.length; i++) {
          const match = insertedMatches[i];
          const teamIndex1 = selectedTeams.findIndex(t => t.id === match.team1_id);
          const teamIndex2 = selectedTeams.findIndex(t => t.id === match.team2_id);

          if (teamIndex1 !== -1 && teamIndex2 !== -1) {
            await generateBallByBallData(match.id, selectedTeams[teamIndex1], selectedTeams[teamIndex2]);
          }
        }
      }

      setSuccess(true);
      setStartDate('');
      setVenue('');

      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to generate matches');
    } finally {
      setLoading(false);
    }
  };

  const calculateTotalMatches = () => {
    const n = selectedTeamIds.size;
    return n * (n - 1) / 2;
  };

  if (teams.length < 2) {
    return (
      <div className="text-center py-8">
        <p className="text-slate-400 mb-4">
          Need at least 2 teams to use Round-Robin scheduling. Create more teams first.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h3 className="text-xl font-bold text-white mb-4">Round-Robin Tournament Scheduling</h3>
      <p className="text-slate-400 mb-6">
        Generate a complete round-robin tournament where every team plays every other team once
      </p>

      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="block text-sm font-medium text-slate-300">
              Select Teams for Tournament
            </label>
            <button
              onClick={toggleSelectAll}
              className="text-sm text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              {selectedTeamIds.size === teams.length ? 'Deselect All' : 'Select All'}
            </button>
          </div>
          <div className="bg-slate-800 rounded-lg p-4 border border-slate-600 max-h-60 overflow-y-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {teams.map((team) => (
                <label
                  key={team.id}
                  className="flex items-center gap-3 p-3 bg-slate-700 rounded-lg cursor-pointer hover:bg-slate-600 transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={selectedTeamIds.has(team.id)}
                    onChange={() => toggleTeamSelection(team.id)}
                    className="w-4 h-4 text-emerald-500 bg-slate-800 border-slate-600 rounded focus:ring-emerald-500 focus:ring-2"
                  />
                  <span className="text-slate-300 text-sm">{team.name}</span>
                </label>
              ))}
            </div>
          </div>
          <p className="text-slate-500 text-xs mt-2">
            {selectedTeamIds.size} of {teams.length} teams selected
          </p>
        </div>

        <div className="bg-slate-800 rounded-lg p-4 border border-slate-600">
          <p className="text-slate-300 text-sm">
            <strong className="text-white">{selectedTeamIds.size} teams</strong> will generate{' '}
            <strong className="text-emerald-400">{calculateTotalMatches()} matches</strong>
          </p>
          <p className="text-slate-500 text-xs mt-1">
            {selectedTeamIds.size > 0 && `Each team plays ${selectedTeamIds.size - 1} matches`}
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            <Calendar className="w-4 h-4 inline mr-2" />
            Start Date
          </label>
          <input
            type="datetime-local"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            required
          />
          <p className="text-slate-500 text-sm mt-1">
            Matches will be scheduled 2 days apart starting from this date
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            <MapPin className="w-4 h-4 inline mr-2" />
            Default Venue (Optional)
          </label>
          <input
            type="text"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="Enter default venue for all matches"
            className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500 text-red-500 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-emerald-500/10 border border-emerald-500 text-emerald-500 px-4 py-3 rounded-lg text-sm">
            {calculateTotalMatches()} matches generated successfully using Round-Robin algorithm!
          </div>
        )}

        <button
          onClick={generateMatches}
          disabled={loading || !startDate || selectedTeamIds.size < 2}
          className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-medium py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw className="w-5 h-5" />
          {loading ? 'Generating...' : 'Generate Round-Robin Tournament'}
        </button>
      </div>
    </div>
  );
}
