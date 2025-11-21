import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAdminSport } from '../../contexts/AdminSportContext';
import { Play, MapPin, Calendar } from 'lucide-react';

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
  const { selectedSport } = useAdminSport();
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLiveMatches();
    const interval = setInterval(fetchLiveMatches, 30000);
    return () => clearInterval(interval);
  }, [selectedSport]);

  const fetchLiveMatches = async () => {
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
          team1:team1_id(name),
          team2:team2_id(name)
        `)
        .eq('status', 'live')
        .eq('sport_id', sportData.id)
        .order('match_date', { ascending: true });

      if (error) throw error;
      setMatches(data || []);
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

  if (matches.length === 0) {
    return (
      <div className="text-center py-12">
        <Play className="w-16 h-16 text-slate-600 mx-auto mb-4" />
        <p className="text-slate-400 text-lg">No live matches at the moment</p>
        <p className="text-slate-500 text-sm mt-2">Check back later for live updates</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white">Live Matches</h2>
        <div className="flex items-center gap-2 px-3 py-1 bg-red-500/20 rounded-full">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
          </span>
          <span className="text-red-400 text-sm font-medium">Live</span>
        </div>
      </div>

      <div className="space-y-4">
        {matches.map((match) => (
          <div
            key={match.id}
            className="bg-slate-800 rounded-lg p-6 border border-slate-600 hover:border-slate-500 transition-colors"
          >
            <div className="flex items-center gap-2 mb-4">
              <Play className="w-4 h-4 text-red-500" />
              <span className="text-red-500 text-sm font-medium">LIVE</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div className="text-center">
                <p className="text-slate-400 text-sm mb-1">Team 1</p>
                <p className="text-white font-bold text-lg">{match.team1?.name || 'TBA'}</p>
                <p className="text-emerald-400 text-2xl font-bold mt-2">
                  {match.team1_score || '0/0'}
                </p>
              </div>

              <div className="flex items-center justify-center">
                <span className="text-slate-500 font-bold text-xl">VS</span>
              </div>

              <div className="text-center">
                <p className="text-slate-400 text-sm mb-1">Team 2</p>
                <p className="text-white font-bold text-lg">{match.team2?.name || 'TBA'}</p>
                <p className="text-emerald-400 text-2xl font-bold mt-2">
                  {match.team2_score || '0/0'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-sm text-slate-400 pt-4 border-t border-slate-700">
              {match.venue && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  <span>{match.venue}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                <span>{new Date(match.match_date).toLocaleString()}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
