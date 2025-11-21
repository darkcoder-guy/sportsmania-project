import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Sparkles, RefreshCw } from 'lucide-react';

interface Team {
  id: string;
  name: string;
  player_count?: number;
}

interface AISchedulingButtonsProps {
  teams: Team[];
  sportId: string;
  section: string;
  matchDate: string;
  venue: string;
  onSuccess: () => void;
}

export default function AISchedulingButtons({
  teams,
  sportId,
  section,
  matchDate,
  venue,
  onSuccess
}: AISchedulingButtonsProps) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const isInternational = section.includes('international');

  const generateSwissMatches = async () => {
    if (!matchDate) {
      setError('Please enter a match date and time first');
      return;
    }

    if (teams.length < 4) {
      setError('Need at least 4 teams for Swiss-style pairing');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const shuffledTeams = [...teams].sort(() => Math.random() - 0.5);
      const matches = [];
      const baseDate = new Date(matchDate);

      for (let i = 0; i < shuffledTeams.length; i += 2) {
        if (i + 1 < shuffledTeams.length) {
          const matchDateObj = new Date(baseDate);
          matchDateObj.setDate(matchDateObj.getDate() + Math.floor(i / 2));

          matches.push({
            team1_id: shuffledTeams[i].id,
            team2_id: shuffledTeams[i + 1].id,
            match_date: matchDateObj.toISOString(),
            start_time: matchDateObj.toISOString(),
            end_time: new Date(matchDateObj.getTime() + 3 * 60 * 60 * 1000).toISOString(),
            venue: venue || null,
            status: 'scheduled',
            sport_id: sportId,
            section
          });
        }
      }

      const { error: insertError } = await supabase
        .from('matches')
        .insert(matches);

      if (insertError) throw insertError;

      setMessage(`Successfully generated ${matches.length} Swiss-style matches!`);
      setTimeout(() => {
        setMessage('');
        onSuccess();
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to generate matches');
    } finally {
      setLoading(false);
    }
  };

  const generateRoundRobinMatches = async () => {
    if (!matchDate) {
      setError('Please enter a match date and time first');
      return;
    }

    if (teams.length < 2) {
      setError('Need at least 2 teams for Round-Robin tournament');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const matches = [];
      const baseDate = new Date(matchDate);
      let matchCounter = 0;

      for (let i = 0; i < teams.length; i++) {
        for (let j = i + 1; j < teams.length; j++) {
          const matchDateObj = new Date(baseDate);
          matchDateObj.setDate(matchDateObj.getDate() + matchCounter * 2);

          matches.push({
            team1_id: teams[i].id,
            team2_id: teams[j].id,
            match_date: matchDateObj.toISOString(),
            start_time: matchDateObj.toISOString(),
            end_time: new Date(matchDateObj.getTime() + 3 * 60 * 60 * 1000).toISOString(),
            venue: venue || null,
            status: 'scheduled',
            sport_id: sportId,
            section
          });

          matchCounter++;
        }
      }

      const { error: insertError } = await supabase
        .from('matches')
        .insert(matches);

      if (insertError) throw insertError;

      setMessage(`Successfully generated ${matches.length} Round-Robin matches!`);
      setTimeout(() => {
        setMessage('');
        onSuccess();
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to generate matches');
    } finally {
      setLoading(false);
    }
  };

  const calculateTotalMatches = () => {
    const n = teams.length;
    return n * (n - 1) / 2;
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-red-500/10 border border-red-500 text-red-500 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {message && (
        <div className="bg-emerald-500/10 border border-emerald-500 text-emerald-500 px-4 py-3 rounded-lg text-sm">
          {message}
        </div>
      )}

      <div className="bg-slate-800 rounded-lg p-6 border border-slate-600">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-yellow-400" />
          AI-Powered Scheduling
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {isInternational ? (
            <button
              onClick={generateSwissMatches}
              disabled={loading || teams.length < 4 || !matchDate}
              className="flex flex-col items-center justify-center gap-3 p-6 bg-gradient-to-br from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            >
              <Sparkles className="w-8 h-8" />
              <div className="text-center">
                <p className="font-bold text-lg">AI Swiss Schedule</p>
                <p className="text-sm opacity-90">
                  {teams.length >= 4
                    ? `Generate ${Math.floor(teams.length / 2)} balanced pairings`
                    : 'Need 4+ teams'}
                </p>
              </div>
            </button>
          ) : (
            <button
              onClick={generateRoundRobinMatches}
              disabled={loading || teams.length < 2 || !matchDate}
              className="flex flex-col items-center justify-center gap-3 p-6 bg-gradient-to-br from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            >
              <RefreshCw className={`w-8 h-8 ${loading ? 'animate-spin' : ''}`} />
              <div className="text-center">
                <p className="font-bold text-lg">AI Round-Robin Schedule</p>
                <p className="text-sm opacity-90">
                  {teams.length >= 2
                    ? `Generate all ${calculateTotalMatches()} matches`
                    : 'Need 2+ teams'}
                </p>
              </div>
            </button>
          )}

          <div className="flex items-center justify-center p-6 bg-slate-700 rounded-lg border border-slate-600">
            <div className="text-center">
              <p className="text-slate-300 font-medium mb-2">Available Teams</p>
              <p className="text-3xl font-bold text-white">{teams.length}</p>
              <p className="text-slate-400 text-sm mt-1">
                {teams.filter(t => (t.player_count || 0) > 0).length} with squads
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 p-4 bg-blue-500/10 border border-blue-500 rounded-lg">
          <p className="text-blue-400 text-sm">
            <strong>Tip:</strong> {isInternational
              ? 'Swiss-style pairing creates balanced matchups between international teams.'
              : 'Round-Robin ensures every team plays every other team once.'}
          </p>
        </div>
      </div>
    </div>
  );
}
