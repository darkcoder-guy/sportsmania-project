import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAdminSport } from '../contexts/AdminSportContext';
import { Calendar, MapPin, Plus, Trash2, AlertCircle } from 'lucide-react';

interface Team {
  id: string;
  name: string;
  section: string;
  player_count?: number;
}

interface Match {
  team1_id: string;
  team2_id: string;
  date: string;
  start_time: string;
  end_time: string;
  venue: string;
}

interface BatchSchedulingProps {
  section: 'international_t20' | 'college_cricket' | 'international' | 'club';
  sportName?: string;
}

export default function BatchScheduling({ section, sportName = 'Cricket' }: BatchSchedulingProps) {
  const { selectedSport } = useAdminSport();
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([
    { team1_id: '', team2_id: '', date: '', start_time: '', end_time: '', venue: '' },
    { team1_id: '', team2_id: '', date: '', start_time: '', end_time: '', venue: '' },
    { team1_id: '', team2_id: '', date: '', start_time: '', end_time: '', venue: '' },
    { team1_id: '', team2_id: '', date: '', start_time: '', end_time: '', venue: '' },
    { team1_id: '', team2_id: '', date: '', start_time: '', end_time: '', venue: '' },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedTeams, setSelectedTeams] = useState<Record<number, { team1: Team | null; team2: Team | null }>>({});

  useEffect(() => {
    fetchTeams();
  }, [section]);

  const fetchTeams = async () => {
    try {
      const isInternational = section === 'international_t20' || section === 'international';
      const { data: sportData } = await supabase
        .from('sports')
        .select('id')
        .eq('name', sportName)
        .single();

      if (!sportData) {
        setTeams([]);
        return;
      }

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
              .from('team_members')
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

  const updateMatch = (index: number, field: keyof Match, value: string) => {
    const newMatches = [...matches];
    newMatches[index] = { ...newMatches[index], [field]: value };
    setMatches(newMatches);

    if (field === 'team1_id' || field === 'team2_id') {
      const team = teams.find(t => t.id === value);
      setSelectedTeams(prev => ({
        ...prev,
        [index]: {
          ...prev[index],
          [field === 'team1_id' ? 'team1' : 'team2']: team || null
        }
      }));
    }
  };

  const removeMatch = (index: number) => {
    if (matches.length <= 1) return;
    const newMatches = matches.filter((_, i) => i !== index);
    setMatches(newMatches);
    const newSelected = { ...selectedTeams };
    delete newSelected[index];
    setSelectedTeams(newSelected);
  };

  const addMatch = () => {
    if (matches.length >= 10) return;
    setMatches([...matches, { team1_id: '', team2_id: '', date: '', start_time: '', end_time: '', venue: '' }]);
  };

  const validate = (): boolean => {
    for (let i = 0; i < matches.length; i++) {
      const match = matches[i];

      if (!match.team1_id || !match.team2_id || !match.date || !match.start_time || !match.end_time) {
        setError(`Match ${i + 1}: All fields are required`);
        return false;
      }

      if (match.team1_id === match.team2_id) {
        setError(`Match ${i + 1}: Cannot select the same team twice`);
        return false;
      }

      if (match.start_time >= match.end_time) {
        setError(`Match ${i + 1}: End time must be after start time`);
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validate()) return;

    setLoading(true);

    try {
      const sportData = await supabase
        .from('sports')
        .select('id')
        .eq('name', selectedSport)
        .single();

      const matchesToInsert = matches.map(match => ({
        team1_id: match.team1_id,
        team2_id: match.team2_id,
        match_date: `${match.date}T${match.start_time}:00`,
        start_time: `${match.date}T${match.start_time}:00`,
        end_time: `${match.date}T${match.end_time}:00`,
        venue: match.venue || null,
        status: 'scheduled',
        sport_id: sportData.data?.id,
        section: section
      }));

      const { error } = await supabase
        .from('matches')
        .insert(matchesToInsert);

      if (error) throw error;

      setSuccess(`Successfully created ${matches.length} matches!`);

      setMatches([
        { team1_id: '', team2_id: '', date: '', start_time: '', end_time: '', venue: '' },
        { team1_id: '', team2_id: '', date: '', start_time: '', end_time: '', venue: '' },
        { team1_id: '', team2_id: '', date: '', start_time: '', end_time: '', venue: '' },
        { team1_id: '', team2_id: '', date: '', start_time: '', end_time: '', venue: '' },
        { team1_id: '', team2_id: '', date: '', start_time: '', end_time: '', venue: '' },
      ]);
      setSelectedTeams({});

      setTimeout(() => setSuccess(''), 5000);
    } catch (err: any) {
      setError(err.message || 'Failed to create matches');
    } finally {
      setLoading(false);
    }
  };

  if (teams.length === 0) {
    return (
      <div className="bg-yellow-500/10 border border-yellow-500 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-500 mt-0.5" />
          <div>
            <p className="text-yellow-500 font-medium">No teams available in this section</p>
            <p className="text-slate-400 text-sm mt-1">
              Create teams in the {section === 'international_t20' ? 'International T20' : 'College Cricket'} section first
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-bold text-white">Batch Schedule Matches</h3>
        <button
          onClick={addMatch}
          disabled={matches.length >= 10}
          className="flex items-center gap-2 px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white text-sm rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4" />
          Add Match
        </button>
      </div>

      <p className="text-slate-400 mb-6 text-sm">
        Schedule multiple matches at once. You can create up to 10 matches in a single batch.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="bg-slate-800 rounded-lg overflow-hidden border border-slate-600">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-300 uppercase">#</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-300 uppercase">Team 1</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-300 uppercase">Team 2</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-300 uppercase">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-300 uppercase">Start</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-300 uppercase">End</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-300 uppercase">Venue</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-600">
                {matches.map((match, index) => (
                  <tr key={index} className="hover:bg-slate-750">
                    <td className="px-4 py-3 text-white font-medium">{index + 1}</td>
                    <td className="px-4 py-3">
                      <select
                        value={match.team1_id}
                        onChange={(e) => updateMatch(index, 'team1_id', e.target.value)}
                        className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        required
                      >
                        <option value="">Select Team</option>
                        {teams.map((team) => (
                          <option key={team.id} value={team.id}>
                            {team.name}
                          </option>
                        ))}
                      </select>
                      {selectedTeams[index]?.team1 && (
                        <p className="text-xs text-slate-400 mt-1">
                          {selectedTeams[index].team1!.player_count || 0} players
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={match.team2_id}
                        onChange={(e) => updateMatch(index, 'team2_id', e.target.value)}
                        className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        required
                      >
                        <option value="">Select Team</option>
                        {teams.map((team) => (
                          <option key={team.id} value={team.id}>
                            {team.name}
                          </option>
                        ))}
                      </select>
                      {selectedTeams[index]?.team2 && (
                        <p className="text-xs text-slate-400 mt-1">
                          {selectedTeams[index].team2!.player_count || 0} players
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="date"
                        value={match.date}
                        onChange={(e) => updateMatch(index, 'date', e.target.value)}
                        className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        required
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="time"
                        value={match.start_time}
                        onChange={(e) => updateMatch(index, 'start_time', e.target.value)}
                        className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        required
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="time"
                        value={match.end_time}
                        onChange={(e) => updateMatch(index, 'end_time', e.target.value)}
                        className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        required
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={match.venue}
                        onChange={(e) => updateMatch(index, 'venue', e.target.value)}
                        placeholder="Venue"
                        className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => removeMatch(index)}
                        disabled={matches.length <= 1}
                        className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500 text-red-500 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-emerald-500/10 border border-emerald-500 text-emerald-500 px-4 py-3 rounded-lg text-sm">
            {success}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Calendar className="w-5 h-5" />
          {loading ? `Creating ${matches.length} Matches...` : `Create ${matches.length} Matches`}
        </button>
      </form>

      <div className="mt-4 bg-blue-500/10 border border-blue-500 rounded-lg p-4">
        <p className="text-blue-400 font-medium text-sm mb-1">
          Current section: {section === 'international_t20' ? 'International T20' : 'College Cricket'}
        </p>
        <p className="text-slate-300 text-xs">
          Only teams from this section are shown. Switch sections in the dropdown above to schedule matches for different sections.
        </p>
      </div>
    </div>
  );
}
