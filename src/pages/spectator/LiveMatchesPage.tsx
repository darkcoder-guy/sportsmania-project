import { useState, useEffect } from 'react';
import { Play, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Match {
  id: string;
  match_date: string;
  venue: string | null;
  status: string;
  team1_score: string | null;
  team2_score: string | null;
  team1: { name: string } | null;
  team2: { name: string } | null;
}

export default function LiveMatchesPage() {
  const [liveMatches, setLiveMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  useEffect(() => {
    fetchLiveMatches();
    const interval = setInterval(() => {
      fetchLiveMatches();
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchLiveMatches = async () => {
    try {
      const { data, error } = await supabase
        .from('matches')
        .select(`
          id,
          match_date,
          venue,
          status,
          team1_score,
          team2_score,
          team1:team1_id(name),
          team2:team2_id(name)
        `)
        .eq('status', 'live')
        .order('match_date', { ascending: true });

      if (error) throw error;
      setLiveMatches(data || []);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Error fetching live matches:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            Live Matches
            {liveMatches.length > 0 && (
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
              </span>
            )}
          </h2>
          <p className="text-slate-400">
            Watch live cricket action in real-time
          </p>
        </div>

        <div className="text-right">
          <button
            onClick={fetchLiveMatches}
            className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <p className="text-slate-500 text-xs mt-1">
            Updated {lastUpdated.toLocaleTimeString()}
          </p>
        </div>
      </div>

      {liveMatches.length === 0 ? (
        <div className="text-center py-16 bg-slate-800 rounded-lg border border-slate-700">
          <Play className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400 text-lg mb-2">No Live Matches Right Now</p>
          <p className="text-slate-500 text-sm">
            Check back later or view upcoming fixtures
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {liveMatches.map((match) => (
            <div
              key={match.id}
              className="bg-slate-800 rounded-lg border-2 border-red-500/50 p-8 shadow-lg shadow-red-500/20"
            >
              <div className="flex items-center justify-between mb-6">
                <span className="px-4 py-2 bg-red-500 text-white text-sm font-bold rounded-full flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
                  </span>
                  LIVE
                </span>
                <p className="text-slate-400 text-sm">
                  {new Date(match.match_date).toLocaleString()}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-6 items-center mb-6">
                <div className="text-center">
                  <p className="text-white font-bold text-2xl mb-3">{match.team1?.name}</p>
                  <div className="bg-slate-700 rounded-lg p-4 border border-slate-600">
                    <p className="text-emerald-400 text-4xl font-bold">
                      {match.team1_score || '0/0'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-center">
                  <span className="text-slate-500 font-bold text-2xl">VS</span>
                </div>

                <div className="text-center">
                  <p className="text-white font-bold text-2xl mb-3">{match.team2?.name}</p>
                  <div className="bg-slate-700 rounded-lg p-4 border border-slate-600">
                    <p className="text-emerald-400 text-4xl font-bold">
                      {match.team2_score || '0/0'}
                    </p>
                  </div>
                </div>
              </div>

              {match.venue && (
                <div className="text-center py-3 bg-slate-700 rounded-lg border border-slate-600">
                  <p className="text-slate-300 text-sm">
                    <span className="text-slate-500">Venue:</span> {match.venue}
                  </p>
                </div>
              )}
            </div>
          ))}

          <div className="bg-blue-500/10 border border-blue-500 rounded-lg p-4 text-center">
            <p className="text-blue-400 text-sm">
              Scores update automatically every 10 seconds
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
