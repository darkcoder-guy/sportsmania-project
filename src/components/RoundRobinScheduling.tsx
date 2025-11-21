import { useState, useEffect } from 'react';
import { Calendar, MapPin, Layers, Loader } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { generateRoundRobinMatches } from '../lib/tournamentAlgorithms';

interface Team {
  id: string;
  name: string;
}

interface RoundRobinSchedulingProps {
  sportId: string;
  section: string;
}

export default function RoundRobinScheduling({ sportId, section }: RoundRobinSchedulingProps) {
  const [teams, setTeams] = useState<Team[]>([]);
  const [baseDate, setBaseDate] = useState('');
  const [baseTime, setBaseTime] = useState('14:00');
  const [venue, setVenue] = useState('');
  const [hoursBetweenMatches, setHoursBetweenMatches] = useState(2);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchTeams();
  }, [sportId, section]);

  const fetchTeams = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('teams')
        .select('id, name')
        .eq('sport_id', sportId)
        .eq('section', section)
        .order('name');

      if (error) throw error;
      setTeams(data || []);
    } catch (err) {
      console.error('Error fetching teams:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (teams.length < 2) {
      setError('Need at least 2 teams to generate fixtures');
      return;
    }

    setCreating(true);
    setError('');
    setSuccess('');

    try {
      const matches = generateRoundRobinMatches(teams);

      const matchesWithDates = matches.map((match, index) => {
        const matchDate = new Date(baseDate);
        const [hours, minutes] = baseTime.split(':');
        matchDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        matchDate.setHours(matchDate.getHours() + (index * hoursBetweenMatches));

        return {
          team1_id: match.team1_id,
          team2_id: match.team2_id,
          match_date: matchDate.toISOString(),
          venue: venue || `Venue ${Math.floor(index / 2) + 1}`,
          status: 'scheduled',
          sport_id: sportId,
          section: section
        };
      });

      const { error: insertError } = await supabase
        .from('matches')
        .insert(matchesWithDates);

      if (insertError) throw insertError;

      setSuccess(`Successfully created ${matches.length} matches in Round-Robin format!`);
      setBaseDate('');
      setVenue('');
    } catch (err: any) {
      setError(err.message || 'Failed to create matches');
    } finally {
      setCreating(false);
    }
  };

  const totalMatches = teams.length > 1 ? (teams.length * (teams.length - 1)) / 2 : 0;

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      <div className="mb-6">
        <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
          <Layers className="w-6 h-6 text-emerald-500" />
          Round-Robin Tournament
        </h3>
        <p className="text-sm text-slate-400">
          Generate fixtures where every team plays every other team once
        </p>
      </div>

      {loading ? (
        <div className="text-center py-8 text-slate-400">
          <Loader className="w-8 h-8 animate-spin mx-auto mb-2" />
          Loading teams...
        </div>
      ) : teams.length === 0 ? (
        <div className="text-center py-8 text-slate-400">
          No teams available in this section. Please create teams first.
        </div>
      ) : (
        <>
          <div className="mb-6 p-4 bg-emerald-900/20 border border-emerald-700 rounded-lg">
            <div className="text-sm space-y-2 text-slate-300">
              <div className="flex justify-between">
                <span>Available Teams:</span>
                <span className="font-bold text-white">{teams.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Total Matches:</span>
                <span className="font-bold text-white">{totalMatches}</span>
              </div>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-900/20 border border-red-700 rounded-lg text-red-400">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 p-4 bg-green-900/20 border border-green-700 rounded-lg text-green-400">
              {success}
            </div>
          )}

          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  <Calendar className="w-4 h-4 inline mr-2" />
                  Start Date
                </label>
                <input
                  type="date"
                  value={baseDate}
                  onChange={(e) => setBaseDate(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Start Time
                </label>
                <input
                  type="time"
                  value={baseTime}
                  onChange={(e) => setBaseTime(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Hours Between Matches
              </label>
              <input
                type="number"
                value={hoursBetweenMatches}
                onChange={(e) => setHoursBetweenMatches(parseInt(e.target.value) || 2)}
                min="1"
                max="24"
                className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
              <p className="text-xs text-slate-500 mt-1">
                Tournament will span approximately {Math.ceil((totalMatches * hoursBetweenMatches) / 24)} days
              </p>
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
                placeholder="Default venues will be assigned"
                className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={creating || teams.length < 2}
              className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-semibold rounded-lg hover:from-emerald-700 hover:to-teal-700 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {creating ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  Generating Round-Robin...
                </>
              ) : (
                <>
                  <Layers className="w-5 h-5" />
                  Generate Round-Robin Tournament
                </>
              )}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
