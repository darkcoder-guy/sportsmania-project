import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Calendar, MapPin, Plus, RefreshCw, Users } from 'lucide-react';

interface Team {
  id: string;
  name: string;
  section: string;
  player_count?: number;
  members?: { player_id: string }[];
}

interface Player {
  player_id: string;
  player_name: string;
  batting_style: string | null;
  bowling_style: string | null;
}

interface ManualSchedulingProps {
  section: 'international_t20' | 'college_cricket' | 'international' | 'club';
  showRoundRobin?: boolean;
  sportName?: string;
}

export default function ManualScheduling({ section, showRoundRobin = true, sportName = 'Cricket' }: ManualSchedulingProps) {
  const [teams, setTeams] = useState<Team[]>([]);
  const [team1Id, setTeam1Id] = useState('');
  const [team2Id, setTeam2Id] = useState('');
  const [team1Squad, setTeam1Squad] = useState<Player[]>([]);
  const [team2Squad, setTeam2Squad] = useState<Player[]>([]);
  const [loadingSquad, setLoadingSquad] = useState(false);
  const [matchDate, setMatchDate] = useState('');
  const [venue, setVenue] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [rrLoading, setRrLoading] = useState(false);
  const [rrSuccess, setRrSuccess] = useState(false);
  const [rrError, setRrError] = useState('');
  const [sportId, setSportId] = useState<string>('');

  useEffect(() => {
    fetchTeams();
  }, [section]);

  useEffect(() => {
    if (team1Id) fetchSquad(team1Id, 'team1');
    else setTeam1Squad([]);
  }, [team1Id]);

  useEffect(() => {
    if (team2Id) fetchSquad(team2Id, 'team2');
    else setTeam2Squad([]);
  }, [team2Id]);

  const fetchTeams = async () => {
    try {
      const isInternational = section === 'international_t20' || section === 'international';

      const { data: sportData } = await supabase
        .from('sports')
        .select('id')
        .eq('name', sportName)
        .single();

      if (!sportData) return;
      setSportId(sportData.id);

      if (isInternational) {
        const { data: selectedData } = await supabase
          .from('selected_teams')
          .select(`
            team_id,
            teams:team_id (
              id,
              name,
              section
            )
          `)
          .eq('sport_id', sportData.id)
          .eq('section', section);

        if (selectedData) {
          const teamsData = selectedData
            .filter(item => item.teams)
            .map(item => ({
              id: item.teams.id,
              name: item.teams.name,
              section: item.teams.section
            }));

          const teamsWithCount = await Promise.all(
            teamsData.map(async (team: any) => {
              const { count } = await supabase
                .from('squad_assignments')
                .select('*', { count: 'exact', head: true })
                .eq('team_id', team.id);
              return { ...team, player_count: count || 0 };
            })
          );

          setTeams(teamsWithCount);
        }
      } else {
        const { data, error } = await supabase
          .from('teams')
          .select('id, name, section')
          .eq('sport_id', sportData.id)
          .eq('section', section)
          .order('name');

        if (error) throw error;

        const teamsWithCount = await Promise.all(
          (data || []).map(async (team) => {
            const { count } = await supabase
              .from('squad_assignments')
              .select('*', { count: 'exact', head: true })
              .eq('team_id', team.id);
            return { ...team, player_count: count || 0 };
          })
        );

        setTeams(teamsWithCount);
      }
    } catch (err) {
      console.error('Error fetching teams:', err);
    }
  };

  const fetchSquad = async (teamId: string, squad: 'team1' | 'team2') => {
    setLoadingSquad(true);
    try {
      const { data, error } = await supabase
        .from('squad_assignments')
        .select('player_id, players(id, player_name, batting_style, bowling_style)')
        .eq('team_id', teamId);

      if (error) throw error;

      const squadPlayers = (data || []).map(item => ({
        player_id: item.players?.id || '',
        player_name: item.players?.player_name || '',
        batting_style: item.players?.batting_style || null,
        bowling_style: item.players?.bowling_style || null
      }));

      if (squad === 'team1') setTeam1Squad(squadPlayers);
      else setTeam2Squad(squadPlayers);
    } catch (err) {
      console.error('Error fetching squad:', err);
      if (squad === 'team1') setTeam1Squad([]);
      else setTeam2Squad([]);
    } finally {
      setLoadingSquad(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    setRrError('');
    setRrSuccess(false);
    setLoading(true);

    if (team1Id === team2Id) {
      setError('Please select two different teams');
      setLoading(false);
      return;
    }

    try {
      if (!sportId) {
        setError('Sport not found. Please refresh the page.');
        setLoading(false);
        return;
      }

      const matchDateTime = new Date(matchDate);
      const startTime = matchDateTime.toISOString();
      const endTime = new Date(matchDateTime.getTime() + 3 * 60 * 60 * 1000).toISOString();

      const { error } = await supabase.from('matches').insert({
        team1_id: team1Id,
        team2_id: team2Id,
        match_date: matchDate,
        start_time: startTime,
        end_time: endTime,
        venue: venue || null,
        status: 'scheduled',
        sport_id: sportId,
        section: section
      });

      if (error) throw error;

      setSuccess(true);
      setTeam1Id('');
      setTeam2Id('');
      setVenue('');

      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to schedule match');
    } finally {
      setLoading(false);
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

  const generateRoundRobinMatches = async () => {
    setRrError('');
    setRrSuccess(false);
    setError('');
    setSuccess(false);
    setRrLoading(true);

    if (teams.length < 2) {
      setRrError('Need at least 2 teams to generate Round-Robin tournament');
      setRrLoading(false);
      return;
    }

    if (!matchDate) {
      setRrError('Please enter match date and time above');
      setRrLoading(false);
      return;
    }

    try {
      const matches = [];
      const baseDate = new Date(matchDate);
      let matchCounter = 0;

      for (let i = 0; i < teams.length; i++) {
        for (let j = i + 1; j < teams.length; j++) {
          const matchDateObj = new Date(baseDate);
          matchDateObj.setDate(matchDateObj.getDate() + matchCounter * 2);

          const team1Score = generateRandomScore();
          const team2Score = generateRandomScore();

          const team1Runs = parseInt(team1Score.split('/')[0]);
          const team2Runs = parseInt(team2Score.split('/')[0]);
          const winnerId = team1Runs > team2Runs ? teams[i].id : teams[j].id;

          matches.push({
            team1_id: teams[i].id,
            team2_id: teams[j].id,
            match_date: matchDateObj.toISOString(),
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
          const teamIndex1 = teams.findIndex(t => t.id === match.team1_id);
          const teamIndex2 = teams.findIndex(t => t.id === match.team2_id);

          if (teamIndex1 !== -1 && teamIndex2 !== -1) {
            await generateBallByBallData(match.id, teams[teamIndex1], teams[teamIndex2]);
          }
        }
      }

      setRrSuccess(true);

      setTimeout(() => {
        setRrSuccess(false);
      }, 5000);
    } catch (err: any) {
      setRrError(err.message || 'Failed to generate matches');
    } finally {
      setRrLoading(false);
    }
  };

  const calculateTotalMatches = () => {
    const n = teams.length;
    return n * (n - 1) / 2;
  };

  if (teams.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-slate-400 mb-4">No teams available. Create teams first to schedule matches.</p>
      </div>
    );
  }

  return (
    <div>
      <h3 className="text-xl font-bold text-white mb-4">Schedule Matches</h3>
      <p className="text-slate-400 mb-6">
        Schedule a single match or generate a complete Round-Robin tournament for all teams.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Team 1
            </label>
            <select
              value={team1Id}
              onChange={(e) => setTeam1Id(e.target.value)}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              required
            >
              <option value="">Select Team 1</option>
              {teams
                .filter(team => (team.player_count || 0) > 0)
                .map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name} (Squad: {team.player_count})
                  </option>
              ))}
            </select>
            {team1Id && team1Squad.length > 0 && (
              <p className="text-xs text-slate-400 mt-2">
                ✓ {team1Squad.length} player{team1Squad.length !== 1 ? 's' : ''} available
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Team 2
            </label>
            <select
              value={team2Id}
              onChange={(e) => setTeam2Id(e.target.value)}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              required
            >
              <option value="">Select Team 2</option>
              {teams
                .filter(team => (team.player_count || 0) > 0)
                .map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name} (Squad: {team.player_count})
                  </option>
              ))}
            </select>
            {team2Id && team2Squad.length > 0 && (
              <p className="text-xs text-slate-400 mt-2">
                ✓ {team2Squad.length} player{team2Squad.length !== 1 ? 's' : ''} available
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            <Calendar className="w-4 h-4 inline mr-2" />
            Match Date & Time
          </label>
          <input
            type="datetime-local"
            value={matchDate}
            onChange={(e) => setMatchDate(e.target.value)}
            className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            <MapPin className="w-4 h-4 inline mr-2" />
            Venue (Optional)
          </label>
          <input
            type="text"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="Enter venue name"
            className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {(error || rrError) && (
          <div className="bg-red-500/10 border border-red-500 text-red-500 px-4 py-3 rounded-lg text-sm">
            {error || rrError}
          </div>
        )}

        {(success || rrSuccess) && (
          <div className="bg-emerald-500/10 border border-emerald-500 text-emerald-500 px-4 py-3 rounded-lg text-sm">
            {success && 'Match scheduled successfully!'}
            {rrSuccess && `${calculateTotalMatches()} Round-Robin matches generated successfully with ball-by-ball data!`}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-medium py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-5 h-5" />
            {loading ? 'Scheduling...' : 'Schedule Match'}
          </button>

          <button
            type="button"
            onClick={generateRoundRobinMatches}
            disabled={rrLoading || teams.length < 2 || !matchDate}
            className="w-full flex items-center justify-center gap-2 bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-5 h-5 ${rrLoading ? 'animate-spin' : ''}`} />
            {rrLoading ? 'Generating...' : 'Generate Round-Robin'}
          </button>
        </div>

        {(team1Squad.length > 0 || team2Squad.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            {team1Id && (
              <div className="bg-slate-800 rounded-lg p-4 border border-slate-600">
                <h4 className="font-bold text-white mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Team 1 Squad ({team1Squad.length})
                </h4>
                {loadingSquad ? (
                  <div className="flex items-center justify-center py-4">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-500"></div>
                  </div>
                ) : team1Squad.length === 0 ? (
                  <p className="text-slate-400 text-sm">No players in this team</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {team1Squad.slice(0, 11).map((player, idx) => (
                      <div key={player.player_id} className="text-sm text-slate-300 flex items-start gap-2">
                        <span className="text-slate-500 font-medium">{idx + 1}.</span>
                        <span className="flex-1">{player.player_name}</span>
                      </div>
                    ))}
                    {team1Squad.length > 11 && (
                      <p className="text-slate-500 text-xs">+{team1Squad.length - 11} more</p>
                    )}
                  </div>
                )}
              </div>
            )}

            {team2Id && (
              <div className="bg-slate-800 rounded-lg p-4 border border-slate-600">
                <h4 className="font-bold text-white mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Team 2 Squad ({team2Squad.length})
                </h4>
                {loadingSquad ? (
                  <div className="flex items-center justify-center py-4">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-500"></div>
                  </div>
                ) : team2Squad.length === 0 ? (
                  <p className="text-slate-400 text-sm">No players in this team</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {team2Squad.slice(0, 11).map((player, idx) => (
                      <div key={player.player_id} className="text-sm text-slate-300 flex items-start gap-2">
                        <span className="text-slate-500 font-medium">{idx + 1}.</span>
                        <span className="flex-1">{player.player_name}</span>
                      </div>
                    ))}
                    {team2Squad.length > 11 && (
                      <p className="text-slate-500 text-xs">+{team2Squad.length - 11} more</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </form>

      {showRoundRobin && (
        <div className="bg-blue-500/10 border border-blue-500 rounded-lg p-4 mt-6">
          <p className="text-blue-400 font-medium mb-1">
            Round-Robin: {teams.length} teams • Will generate {calculateTotalMatches()} matches
          </p>
          <p className="text-slate-300 text-sm">
            Uses the date/time and venue entered above. Matches will be scheduled 2 days apart.
          </p>
        </div>
      )}
    </div>
  );
}
