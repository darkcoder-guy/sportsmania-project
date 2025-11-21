import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Calendar, Trash2 } from 'lucide-react';

interface Team {
  id: string;
  name: string;
  section: string;
}

interface Match {
  id: string;
  team1_id: string;
  team2_id: string;
  match_date: string;
  venue: string;
  status: string;
  match_format?: string;
  team1: { name: string };
  team2: { name: string };
}

type SchedulingMode = 'single' | 'batch';

interface MatchInput {
  team1Id: string;
  team2Id: string;
  matchDate: string;
  venue: string;
}

export default function BasketballSchedulePage() {
  const [schedulingMode, setSchedulingMode] = useState<SchedulingMode>('single');
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [message, setMessage] = useState('');
  const [basketballSportId, setBasketballSportId] = useState<string>('');
  const [matchFormat, setMatchFormat] = useState<string>('4x12');
  const [customFormat, setCustomFormat] = useState<string>('');

  const [singleMatch, setSingleMatch] = useState<MatchInput>({
    team1Id: '',
    team2Id: '',
    matchDate: '',
    venue: 'College Ground'
  });

  const [batchMatches, setBatchMatches] = useState<MatchInput[]>([
    { team1Id: '', team2Id: '', matchDate: '', venue: 'College Ground' },
    { team1Id: '', team2Id: '', matchDate: '', venue: 'College Ground' },
    { team1Id: '', team2Id: '', matchDate: '', venue: 'College Ground' }
  ]);

  useEffect(() => {
    initializeAndLoadData();
  }, []);

  const initializeAndLoadData = async () => {
    await ensureBasketballSport();
    await loadTeams();
    await loadMatches();
  };

  const ensureBasketballSport = async () => {
    try {
      let { data: sport } = await supabase
        .from('sports')
        .select('id')
        .eq('name', 'Basketball')
        .maybeSingle();

      if (!sport) {
        const { data: newSport } = await supabase
          .from('sports')
          .insert({ name: 'Basketball', description: 'Basketball sport' })
          .select('id')
          .single();
        sport = newSport;
      }

      if (sport) {
        setBasketballSportId(sport.id);
      }
    } catch (error) {
      console.error('Error ensuring Basketball sport:', error);
    }
  };

  const loadTeams = async () => {
    setLoading(true);
    try {
      const { data: sportData } = await supabase
        .from('sports')
        .select('id')
        .eq('name', 'Basketball')
        .maybeSingle();

      if (!sportData) {
        setTeams([]);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('teams')
        .select('id, name, section')
        .eq('sport_id', sportData.id)
        .eq('section', 'college_basketball')
        .order('name');

      if (error) throw error;
      setTeams(data || []);
    } catch (error) {
      console.error('Error loading teams:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMatches = async () => {
    try {
      const { data: sportData } = await supabase
        .from('sports')
        .select('id')
        .eq('name', 'Basketball')
        .maybeSingle();

      if (!sportData) return;

      const { data, error } = await supabase
        .from('matches')
        .select(`
          id,
          team1_id,
          team2_id,
          match_date,
          venue,
          status,
          match_format,
          team1:teams!matches_team1_id_fkey(name),
          team2:teams!matches_team2_id_fkey(name)
        `)
        .eq('sport_id', sportData.id)
        .eq('section', 'college_basketball')
        .order('match_date');

      if (error) throw error;
      setMatches(data || []);
    } catch (error) {
      console.error('Error loading matches:', error);
    }
  };

  const getFormatValue = (): string => {
    if (matchFormat === 'custom') {
      return customFormat || '4x12';
    }
    return matchFormat;
  };

  const handleScheduleSingleMatch = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!singleMatch.team1Id || !singleMatch.team2Id) {
      alert('Please select both teams');
      return;
    }

    if (singleMatch.team1Id === singleMatch.team2Id) {
      alert('Please select different teams');
      return;
    }

    if (!singleMatch.matchDate) {
      alert('Please select match date and time');
      return;
    }

    setScheduling(true);
    setMessage('');

    try {
      const matchDateTime = new Date(singleMatch.matchDate);
      const startTime = new Date(matchDateTime);
      const endTime = new Date(startTime);
      endTime.setHours(endTime.getHours() + 2);

      const { error } = await supabase
        .from('matches')
        .insert({
          team1_id: singleMatch.team1Id,
          team2_id: singleMatch.team2Id,
          match_date: matchDateTime.toISOString().split('T')[0],
          venue: singleMatch.venue,
          status: 'scheduled',
          sport_id: basketballSportId,
          section: 'college_basketball',
          start_time: startTime.toISOString(),
          end_time: endTime.toISOString(),
          match_format: getFormatValue()
        });

      if (error) throw error;

      setMessage('Match scheduled successfully!');
      setSingleMatch({ team1Id: '', team2Id: '', matchDate: '', venue: 'College Ground' });
      await loadMatches();
      setTimeout(() => setMessage(''), 5000);
    } catch (error: any) {
      console.error('Error scheduling match:', error);
      alert(`Failed to schedule match: ${error.message}`);
    } finally {
      setScheduling(false);
    }
  };

  const handleScheduleBatchMatches = async (e: React.FormEvent) => {
    e.preventDefault();

    const validMatches = batchMatches.filter(
      m => m.team1Id && m.team2Id && m.matchDate && m.team1Id !== m.team2Id
    );

    if (validMatches.length === 0) {
      alert('Please fill in at least one valid match');
      return;
    }

    setScheduling(true);
    setMessage('');

    try {
      const matchesToInsert = validMatches.map(match => {
        const matchDateTime = new Date(match.matchDate);
        const startTime = new Date(matchDateTime);
        const endTime = new Date(startTime);
        endTime.setHours(endTime.getHours() + 2);

        return {
          team1_id: match.team1Id,
          team2_id: match.team2Id,
          match_date: matchDateTime.toISOString().split('T')[0],
          venue: match.venue,
          status: 'scheduled',
          sport_id: basketballSportId,
          section: 'college_basketball',
          start_time: startTime.toISOString(),
          end_time: endTime.toISOString(),
          match_format: getFormatValue()
        };
      });

      const { error } = await supabase
        .from('matches')
        .insert(matchesToInsert);

      if (error) throw error;

      setMessage(`${validMatches.length} matches scheduled successfully!`);
      setBatchMatches([
        { team1Id: '', team2Id: '', matchDate: '', venue: 'College Ground' },
        { team1Id: '', team2Id: '', matchDate: '', venue: 'College Ground' },
        { team1Id: '', team2Id: '', matchDate: '', venue: 'College Ground' }
      ]);
      await loadMatches();
      setTimeout(() => setMessage(''), 5000);
    } catch (error: any) {
      console.error('Error scheduling batch matches:', error);
      alert(`Failed to schedule matches: ${error.message}`);
    } finally {
      setScheduling(false);
    }
  };

  const deleteMatch = async (matchId: string) => {
    if (!confirm('Delete this match?')) return;

    try {
      const { error } = await supabase
        .from('matches')
        .delete()
        .eq('id', matchId);

      if (error) throw error;

      await loadMatches();
    } catch (error) {
      console.error('Error deleting match:', error);
      alert('Failed to delete match');
    }
  };

  const addBatchMatchRow = () => {
    if (batchMatches.length >= 5) {
      alert('Maximum 5 matches can be scheduled at once');
      return;
    }
    setBatchMatches([...batchMatches, { team1Id: '', team2Id: '', matchDate: '', venue: 'College Ground' }]);
  };

  const removeBatchMatchRow = (index: number) => {
    if (batchMatches.length <= 1) return;
    const newBatchMatches = batchMatches.filter((_, i) => i !== index);
    setBatchMatches(newBatchMatches);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const updateBatchMatch = (index: number, field: keyof MatchInput, value: string) => {
    const newBatchMatches = [...batchMatches];
    newBatchMatches[index] = { ...newBatchMatches[index], [field]: value };
    setBatchMatches(newBatchMatches);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Calendar className="w-8 h-8 text-blue-400" />
          College Basketball Scheduling
        </h2>
        <p className="text-gray-400 mt-1">Schedule matches between college basketball teams</p>
      </div>

      {message && (
        <div className="bg-green-900/30 border border-green-500 text-green-300 px-4 py-3 rounded-lg">
          {message}
        </div>
      )}

      <div className="bg-slate-700 rounded-lg shadow-md p-6 border border-slate-600">
        <h3 className="text-lg font-bold text-white mb-4">Schedule Match</h3>

        <div className="mb-6">
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="schedulingMode"
                checked={schedulingMode === 'single'}
                onChange={() => setSchedulingMode('single')}
                className="w-4 h-4 text-blue-600"
              />
              <span className="text-white font-medium">Single Match</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="schedulingMode"
                checked={schedulingMode === 'batch'}
                onChange={() => setSchedulingMode('batch')}
                className="w-4 h-4 text-blue-600"
              />
              <span className="text-white font-medium">Batch (up to 5 matches)</span>
            </label>
          </div>
        </div>

        {schedulingMode === 'single' && (
          <form onSubmit={handleScheduleSingleMatch} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Team 1 *</label>
                <select
                  value={singleMatch.team1Id}
                  onChange={(e) => setSingleMatch({ ...singleMatch, team1Id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-600 border border-slate-500 text-white rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Team 1</option>
                  {teams.map((team) => (
                    <option key={team.id} value={team.id}>{team.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Team 2 *</label>
                <select
                  value={singleMatch.team2Id}
                  onChange={(e) => setSingleMatch({ ...singleMatch, team2Id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-600 border border-slate-500 text-white rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Team 2</option>
                  {teams.map((team) => (
                    <option key={team.id} value={team.id} disabled={team.id === singleMatch.team1Id}>
                      {team.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Match Date & Time *</label>
                <input
                  type="datetime-local"
                  value={singleMatch.matchDate}
                  onChange={(e) => setSingleMatch({ ...singleMatch, matchDate: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-600 border border-slate-500 text-white rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Match Format *</label>
                <div className="flex gap-2">
                  <select
                    value={matchFormat}
                    onChange={(e) => setMatchFormat(e.target.value)}
                    className="flex-1 px-3 py-2 bg-slate-600 border border-slate-500 text-white rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="4x10">4 Quarters × 10 Min (FIBA)</option>
                    <option value="4x12">4 Quarters × 12 Min (NBA)</option>
                    <option value="2x20">2 Halves × 20 Min (College)</option>
                    <option value="custom">Custom</option>
                  </select>
                  {matchFormat === 'custom' && (
                    <input
                      type="text"
                      value={customFormat}
                      onChange={(e) => setCustomFormat(e.target.value)}
                      placeholder="e.g., 4x8"
                      className="w-20 px-2 py-2 bg-slate-600 border border-slate-500 text-white rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  )}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Venue</label>
                <input
                  type="text"
                  value={singleMatch.venue}
                  onChange={(e) => setSingleMatch({ ...singleMatch, venue: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-600 border border-slate-500 text-white rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter venue"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={scheduling}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {scheduling ? 'Scheduling...' : 'AI Schedule'}
            </button>
          </form>
        )}

        {schedulingMode === 'batch' && (
          <form onSubmit={handleScheduleBatchMatches} className="space-y-4">
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-300 mb-1">Match Format (applies to all) *</label>
              <div className="flex gap-2">
                <select
                  value={matchFormat}
                  onChange={(e) => setMatchFormat(e.target.value)}
                  className="flex-1 px-3 py-2 bg-slate-600 border border-slate-500 text-white rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="4x10">4 Quarters × 10 Minutes (FIBA)</option>
                  <option value="4x12">4 Quarters × 12 Minutes (NBA)</option>
                  <option value="2x20">2 Halves × 20 Minutes (College)</option>
                  <option value="custom">Custom</option>
                </select>
                {matchFormat === 'custom' && (
                  <input
                    type="text"
                    value={customFormat}
                    onChange={(e) => setCustomFormat(e.target.value)}
                    placeholder="e.g., 4x8"
                    className="w-24 px-3 py-2 bg-slate-600 border border-slate-500 text-white rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                )}
              </div>
            </div>
            {batchMatches.map((match, index) => (
              <div key={index} className="p-4 bg-slate-600 rounded-lg space-y-3 border border-slate-500">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-white font-medium">Match {index + 1}</h4>
                  {batchMatches.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeBatchMatchRow(index)}
                      className="text-red-400 hover:text-red-300 text-sm"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Team 1 *</label>
                    <select
                      value={match.team1Id}
                      onChange={(e) => updateBatchMatch(index, 'team1Id', e.target.value)}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-500 text-white rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select Team 1</option>
                      {teams.map((team) => (
                        <option key={team.id} value={team.id}>{team.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Team 2 *</label>
                    <select
                      value={match.team2Id}
                      onChange={(e) => updateBatchMatch(index, 'team2Id', e.target.value)}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-500 text-white rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select Team 2</option>
                      {teams.map((team) => (
                        <option key={team.id} value={team.id} disabled={team.id === match.team1Id}>
                          {team.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Match Date & Time *</label>
                    <input
                      type="datetime-local"
                      value={match.matchDate}
                      onChange={(e) => updateBatchMatch(index, 'matchDate', e.target.value)}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-500 text-white rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Venue</label>
                    <input
                      type="text"
                      value={match.venue}
                      onChange={(e) => updateBatchMatch(index, 'venue', e.target.value)}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-500 text-white rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter venue"
                    />
                  </div>
                </div>
              </div>
            ))}
            <div className="flex gap-3">
              {batchMatches.length < 5 && (
                <button
                  type="button"
                  onClick={addBatchMatchRow}
                  className="flex-1 bg-slate-600 hover:bg-slate-500 text-white font-medium py-2 px-4 rounded-lg transition-colors border border-slate-500"
                >
                  Add Another Match
                </button>
              )}
              <button
                type="submit"
                disabled={scheduling}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {scheduling ? 'Scheduling...' : 'AI Schedule'}
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="bg-slate-700 rounded-lg shadow-md border border-slate-600">
        <div className="px-6 py-4 border-b border-slate-600">
          <h3 className="text-xl font-bold text-white">Scheduled Fixtures ({matches.length})</h3>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
              <p className="text-gray-400 mt-4">Loading matches...</p>
            </div>
          ) : matches.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No matches scheduled yet</p>
              <p className="text-sm mt-1">Schedule matches using the options above</p>
            </div>
          ) : (
            <div className="space-y-3">
              {matches.map((match) => (
                <div key={match.id} className="bg-slate-600 rounded-lg p-4 border border-slate-500">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-4">
                        <div className="flex-1 text-right">
                          <span className="text-white font-medium">{match.team1.name}</span>
                        </div>
                        <span className="text-gray-400 font-bold">vs</span>
                        <div className="flex-1">
                          <span className="text-white font-medium">{match.team2.name}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-center gap-4 mt-2 text-sm text-gray-300">
                        <span>{formatDate(match.match_date)}</span>
                        <span>•</span>
                        <span>{match.venue}</span>
                        {match.match_format && (
                          <>
                            <span>•</span>
                            <span>{match.match_format}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => deleteMatch(match.id)}
                      className="ml-4 p-2 text-red-400 hover:bg-red-900/30 rounded-lg transition-colors"
                      title="Delete match"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
