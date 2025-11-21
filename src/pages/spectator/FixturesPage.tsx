import { useState, useEffect } from 'react';
import { Calendar, Filter, MapPin, Clock } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Match {
  id: string;
  match_date: string;
  venue: string | null;
  status: string;
  team1_id: string;
  team2_id: string;
  team1: { name: string } | null;
  team2: { name: string } | null;
}

interface Team {
  id: string;
  name: string;
}

export default function FixturesPage() {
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
            id, match_date, venue, status, team1_id, team2_id,
            team1:team1_id(name), team2:team2_id(name)
          `)
          .in('status', ['scheduled', 'live'])
          .order('match_date', { ascending: true }),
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

  const groupMatchesByDate = (matchList: Match[]) => {
    const groups: Record<string, Match[]> = {};

    matchList.forEach(match => {
      const date = new Date(match.match_date).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(match);
    });

    return groups;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  const filteredMatches = getFilteredMatches();
  const groupedMatches = groupMatchesByDate(filteredMatches);

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">Fixtures</h2>
        <p className="text-slate-400">Browse all upcoming and live matches</p>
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
          <Calendar className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400 text-lg mb-2">No matches found</p>
          <p className="text-slate-500 text-sm">Try adjusting your filters</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-blue-500/10 border border-blue-500 rounded-lg p-4">
            <p className="text-blue-400 font-medium">
              Showing {filteredMatches.length} match{filteredMatches.length !== 1 ? 'es' : ''}
            </p>
          </div>

          {Object.entries(groupedMatches).map(([date, dayMatches]) => (
            <div key={date} className="bg-slate-800 rounded-lg border border-slate-700 p-6">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-500" />
                {date}
              </h3>

              <div className="space-y-3">
                {dayMatches.map((match) => (
                  <div
                    key={match.id}
                    className="bg-slate-700 rounded-lg p-4 border border-slate-600"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex-1">
                        <p className="text-white font-medium text-lg">
                          {match.team1?.name} vs {match.team2?.name}
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          match.status === 'live'
                            ? 'bg-red-500/20 text-red-400'
                            : 'bg-blue-500/20 text-blue-400'
                        }`}
                      >
                        {match.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-4 text-sm text-slate-400">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        {new Date(match.match_date).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                      {match.venue && (
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          {match.venue}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
