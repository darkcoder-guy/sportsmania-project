import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAdminSport } from '../../contexts/AdminSportContext';
import { Calendar, MapPin, Edit, Trash2, ChevronDown, ChevronUp } from 'lucide-react';

interface Match {
  id: string;
  match_date: string;
  venue: string | null;
  status: string;
  team1_score: string | null;
  team2_score: string | null;
  team1_id: string;
  team2_id: string;
  team1: { id: string; name: string } | null;
  team2: { id: string; name: string } | null;
  winner_team_id: string | null;
}

interface GroupedMatches {
  date: string;
  day: string;
  matches: Match[];
}

export default function MatchesManagementPage() {
  const { selectedSport } = useAdminSport();
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingMatch, setEditingMatch] = useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [editData, setEditData] = useState<{
    status: string;
    team1_score: string;
    team2_score: string;
    winner_team_id: string;
  }>({
    status: 'scheduled',
    team1_score: '',
    team2_score: '',
    winner_team_id: '',
  });

  useEffect(() => {
    fetchMatches();
  }, [selectedSport]);

  const fetchMatches = async () => {
    try {
      const { data: sportData } = await supabase
        .from('sports')
        .select('id')
        .eq('name', selectedSport)
        .single();

      if (!sportData) {
        setMatches([]);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('matches')
        .select(`
          id,
          match_date,
          venue,
          status,
          team1_score,
          team2_score,
          team1_id,
          team2_id,
          winner_team_id,
          team1:team1_id(id, name),
          team2:team2_id(id, name)
        `)
        .eq('sport_id', sportData.id)
        .order('match_date', { ascending: false });

      if (error) throw error;
      setMatches((data as Match[]) || []);
    } catch (error) {
      console.error('Error fetching matches:', error);
    } finally {
      setLoading(false);
    }
  };

  const groupMatchesByDate = (): GroupedMatches[] => {
    const grouped = new Map<string, GroupedMatches>();

    matches.forEach(match => {
      const date = new Date(match.match_date);
      const dateKey = date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
      const day = date.toLocaleDateString('en-US', { weekday: 'long' });

      if (!grouped.has(dateKey)) {
        grouped.set(dateKey, {
          date: dateKey,
          day,
          matches: []
        });
      }

      grouped.get(dateKey)!.matches.push(match);
    });

    return Array.from(grouped.values()).sort((a, b) => {
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
  };

  const toggleGroup = (groupKey: string) => {
    const newExpanded = new Set(expandedGroups);
    if (newExpanded.has(groupKey)) {
      newExpanded.delete(groupKey);
    } else {
      newExpanded.add(groupKey);
    }
    setExpandedGroups(newExpanded);
  };

  const startEdit = (match: Match) => {
    setEditingMatch(match.id);
    setEditData({
      status: match.status,
      team1_score: match.team1_score || '',
      team2_score: match.team2_score || '',
      winner_team_id: match.winner_team_id || '',
    });
  };

  const handleUpdate = async (matchId: string) => {
    try {
      const { error } = await supabase
        .from('matches')
        .update({
          status: editData.status,
          team1_score: editData.team1_score || null,
          team2_score: editData.team2_score || null,
          winner_team_id: editData.winner_team_id || null,
        })
        .eq('id', matchId);

      if (error) throw error;

      setEditingMatch(null);
      fetchMatches();
    } catch (error) {
      console.error('Error updating match:', error);
      alert('Failed to update match');
    }
  };

  const handleDelete = async (matchId: string) => {
    if (!confirm('Are you sure you want to delete this match?')) return;

    try {
      const { error } = await supabase.from('matches').delete().eq('id', matchId);

      if (error) throw error;

      setMatches(matches.filter((m) => m.id !== matchId));
    } catch (error) {
      console.error('Error deleting match:', error);
      alert('Failed to delete match');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
      case 'live':
        return 'bg-red-500/20 text-red-400 border-red-500/50';
      case 'finished':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50';
      case 'cancelled':
        return 'bg-slate-500/20 text-slate-400 border-slate-500/50';
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/50';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  const groupedMatches = groupMatchesByDate();

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-6">All Matches</h2>

      {matches.length === 0 ? (
        <div className="text-center py-12 bg-slate-700 rounded-lg border border-slate-600">
          <Calendar className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400 text-lg">No matches scheduled yet</p>
          <p className="text-slate-500 text-sm mt-2">Go to Scheduling to create matches</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedMatches.map((group) => {
            const groupKey = group.date;
            const isExpanded = expandedGroups.has(groupKey);

            return (
              <div key={groupKey} className="bg-slate-800 rounded-lg border border-slate-600">
                <button
                  onClick={() => toggleGroup(groupKey)}
                  className="w-full flex items-center justify-between p-6 hover:bg-slate-700 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <Calendar className="w-6 h-6 text-emerald-400" />
                    <div className="text-left">
                      <h3 className="text-white font-bold text-lg">{group.date}</h3>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-slate-400 text-sm">{group.day}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-slate-400 bg-slate-700 px-3 py-1 rounded-full text-sm font-medium">
                      {group.matches.length} {group.matches.length === 1 ? 'match' : 'matches'}
                    </span>
                    {isExpanded ?
                      <ChevronUp className="w-5 h-5 text-slate-400" /> :
                      <ChevronDown className="w-5 h-5 text-slate-400" />
                    }
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-700 p-4 space-y-4">
                    {group.matches.map((match) => (
                      <div
                        key={match.id}
                        className="bg-slate-700 rounded-lg p-6 border border-slate-600"
                      >
                        {editingMatch === match.id ? (
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                  Status
                                </label>
                                <select
                                  value={editData.status}
                                  onChange={(e) =>
                                    setEditData({ ...editData, status: e.target.value })
                                  }
                                  className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                >
                                  <option value="scheduled">Scheduled</option>
                                  <option value="live">Live</option>
                                  <option value="finished">Finished</option>
                                  <option value="cancelled">Cancelled</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                  Winner
                                </label>
                                <select
                                  value={editData.winner_team_id}
                                  onChange={(e) =>
                                    setEditData({ ...editData, winner_team_id: e.target.value })
                                  }
                                  className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                >
                                  <option value="">No winner yet</option>
                                  <option value={match.team1_id}>{match.team1?.name}</option>
                                  <option value={match.team2_id}>{match.team2?.name}</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                  {match.team1?.name} Score
                                </label>
                                <input
                                  type="text"
                                  value={editData.team1_score}
                                  onChange={(e) =>
                                    setEditData({ ...editData, team1_score: e.target.value })
                                  }
                                  placeholder="e.g., 185/7"
                                  className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                              </div>

                              <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                  {match.team2?.name} Score
                                </label>
                                <input
                                  type="text"
                                  value={editData.team2_score}
                                  onChange={(e) =>
                                    setEditData({ ...editData, team2_score: e.target.value })
                                  }
                                  placeholder="e.g., 178/9"
                                  className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <button
                                onClick={() => handleUpdate(match.id)}
                                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors"
                              >
                                Save Changes
                              </button>
                              <button
                                onClick={() => setEditingMatch(null)}
                                className="px-4 py-2 bg-slate-600 hover:bg-slate-500 text-white rounded-lg transition-colors"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center justify-between mb-4">
                              <span
                                className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(
                                  match.status
                                )}`}
                              >
                                {match.status.toUpperCase()}
                              </span>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => startEdit(match)}
                                  className="p-2 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-lg transition-colors"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDelete(match.id)}
                                  className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                              <div className="text-center">
                                <p className="text-slate-400 text-sm mb-1">Team 1</p>
                                <p className="text-white font-bold text-lg">
                                  {match.team1?.name || 'TBA'}
                                </p>
                                {match.team1_score && (
                                  <p className="text-emerald-400 text-xl font-bold mt-2">
                                    {match.team1_score}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center justify-center">
                                <span className="text-slate-500 font-bold text-xl">VS</span>
                              </div>

                              <div className="text-center">
                                <p className="text-slate-400 text-sm mb-1">Team 2</p>
                                <p className="text-white font-bold text-lg">
                                  {match.team2?.name || 'TBA'}
                                </p>
                                {match.team2_score && (
                                  <p className="text-emerald-400 text-xl font-bold mt-2">
                                    {match.team2_score}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-4 text-sm text-slate-400 pt-4 border-t border-slate-600">
                              {match.venue && (
                                <div className="flex items-center gap-2">
                                  <MapPin className="w-4 h-4" />
                                  <span>{match.venue}</span>
                                </div>
                              )}
                              <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4" />
                                <span>{new Date(match.match_date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
