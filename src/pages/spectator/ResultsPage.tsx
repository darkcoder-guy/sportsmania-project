import { useState, useEffect } from 'react';
import { Trophy, Filter, Award } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Match {
  id: string;
  match_date: string;
  venue: string | null;
  status: string;
  team1_score: string | null;
  team2_score: string | null;
  winner_team_id: string | null;
  team1_id: string;
  team2_id: string;
  team1: { name: string } | null;
  team2: { name: string } | null;
}

interface Team {
  id: string;
  name: string;
}

export default function ResultsPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTeam, setSelectedTeam] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [matchesData, teamsData] = await Promise.all([
        supabase
          .from('matches')
          .select(`
            id, match_date, venue, status, team1_score, team2_score, winner_team_id, team1_id, team2_id,
            team1:team1_id(name), team2:team2_id(name)
          `)
          .eq('status', 'finished')
          .order('match_date', { ascending: false }),
        supabase
          .from('teams')
          .select('id, name')
          .order('name')
      ]);

      setMatches(matchesData.data || []);
      setTeams(teamsData.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredMatches = () => {
    return matches.filter(match => {
      if (selectedTeam !== 'all') {
        if (match.team1_id !== selectedTeam && match.team2_id !== selectedTeam) {
          return false;
        }
      }

      if (selectedDate) {
        const matchDate = new Date(match.match_date).toDateString();
        const filterDate = new Date(selectedDate).toDateString();
        if (matchDate !== filterDate) {
          return false;
        }
      }

      return true;
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  const filteredMatches = getFilteredMatches();

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">Match Results</h2>
        <p className="text-slate-400">Browse all completed matches and their results</p>
      </div>

      <div className="bg-slate-800 rounded-lg border border-slate-700 p-6 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-blue-500" />
          <h3 className="text-lg font-bold text-white">Filters</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Filter by Team
            </label>
            <select
              value={selectedTeam}
              onChange={(e) => setSelectedTeam(e.target.value)}
              className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Teams</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Filter by Date
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {(selectedTeam !== 'all' || selectedDate) && (
          <button
            onClick={() => {
              setSelectedTeam('all');
              setSelectedDate('');
            }}
            className="mt-4 text-sm text-blue-400 hover:text-blue-300"
          >
            Clear Filters
          </button>
        )}
      </div>

      {filteredMatches.length === 0 ? (
        <div className="text-center py-12 bg-slate-800 rounded-lg border border-slate-700">
          <Trophy className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400 text-lg mb-2">No results found</p>
          <p className="text-slate-500 text-sm">Try adjusting your filters</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-emerald-500/10 border border-emerald-500 rounded-lg p-4">
            <p className="text-emerald-400 font-medium">
              Showing {filteredMatches.length} result{filteredMatches.length !== 1 ? 's' : ''}
            </p>
          </div>

          {filteredMatches.map((match) => (
            <div
              key={match.id}
              className="bg-slate-800 rounded-lg border border-slate-700 p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <p className="text-slate-400 text-sm">
                  {new Date(match.match_date).toLocaleString()}
                </p>
                {match.venue && (
                  <p className="text-slate-500 text-sm">{match.venue}</p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-6 items-center">
                <div
                  className={`text-center p-4 rounded-lg transition-all ${
                    match.winner_team_id === match.team1_id
                      ? 'bg-emerald-500/10 ring-2 ring-emerald-500'
                      : 'bg-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <p className="text-white font-bold text-xl">{match.team1?.name}</p>
                    {match.winner_team_id === match.team1_id && (
                      <Award className="w-5 h-5 text-yellow-400" />
                    )}
                  </div>
                  <p
                    className={`text-2xl font-bold ${
                      match.winner_team_id === match.team1_id
                        ? 'text-emerald-400'
                        : 'text-slate-300'
                    }`}
                  >
                    {match.team1_score || 'N/A'}
                  </p>
                  {match.winner_team_id === match.team1_id && (
                    <p className="text-emerald-400 text-sm font-medium mt-2">WINNER</p>
                  )}
                </div>

                <div className="flex items-center justify-center">
                  <span className="text-slate-500 font-bold text-xl">VS</span>
                </div>

                <div
                  className={`text-center p-4 rounded-lg transition-all ${
                    match.winner_team_id === match.team2_id
                      ? 'bg-emerald-500/10 ring-2 ring-emerald-500'
                      : 'bg-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <p className="text-white font-bold text-xl">{match.team2?.name}</p>
                    {match.winner_team_id === match.team2_id && (
                      <Award className="w-5 h-5 text-yellow-400" />
                    )}
                  </div>
                  <p
                    className={`text-2xl font-bold ${
                      match.winner_team_id === match.team2_id
                        ? 'text-emerald-400'
                        : 'text-slate-300'
                    }`}
                  >
                    {match.team2_score || 'N/A'}
                  </p>
                  {match.winner_team_id === match.team2_id && (
                    <p className="text-emerald-400 text-sm font-medium mt-2">WINNER</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
