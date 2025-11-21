import { useState, useEffect } from 'react';
import { Play, Calendar, CheckCircle, Trophy } from 'lucide-react';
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

export default function SpectatorHome() {
  const [liveMatches, setLiveMatches] = useState<Match[]>([]);
  const [upcomingMatches, setUpcomingMatches] = useState<Match[]>([]);
  const [recentMatches, setRecentMatches] = useState<Match[]>([]);
  const [stats, setStats] = useState({ totalMatches: 0, liveMatches: 0, totalTeams: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [live, upcoming, recent, matchesCount, teamsCount] = await Promise.all([
        supabase
          .from('matches')
          .select(`
            id, match_date, venue, status, team1_score, team2_score, winner_team_id, team1_id, team2_id,
            team1:team1_id(name), team2:team2_id(name)
          `)
          .eq('status', 'live')
          .order('match_date'),
        supabase
          .from('matches')
          .select(`
            id, match_date, venue, status, team1_id, team2_id,
            team1:team1_id(name), team2:team2_id(name)
          `)
          .eq('status', 'scheduled')
          .gte('match_date', new Date().toISOString())
          .order('match_date')
          .limit(5),
        supabase
          .from('matches')
          .select(`
            id, match_date, venue, status, team1_score, team2_score, winner_team_id, team1_id, team2_id,
            team1:team1_id(name), team2:team2_id(name)
          `)
          .eq('status', 'finished')
          .order('match_date', { ascending: false })
          .limit(5),
        supabase
          .from('matches')
          .select('id', { count: 'exact', head: true }),
        supabase
          .from('teams')
          .select('id', { count: 'exact', head: true })
      ]);

      setLiveMatches(live.data || []);
      setUpcomingMatches(upcoming.data || []);
      setRecentMatches(recent.data || []);
      setStats({
        totalMatches: matchesCount.count || 0,
        liveMatches: live.data?.length || 0,
        totalTeams: teamsCount.count || 0
      });
    } catch (error) {
      console.error('Error fetching data:', error);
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
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">Welcome to SportsMania!</h2>
        <p className="text-slate-400">Watch live matches and stay updated with all the action</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 rounded-lg p-6 border border-emerald-500/30">
          <Trophy className="w-8 h-8 text-emerald-400 mb-3" />
          <p className="text-slate-400 text-sm mb-1">Total Matches</p>
          <p className="text-3xl font-bold text-white">{stats.totalMatches}</p>
        </div>

        <div className="bg-gradient-to-br from-red-500/20 to-red-600/10 rounded-lg p-6 border border-red-500/30">
          <Play className="w-8 h-8 text-red-400 mb-3" />
          <p className="text-slate-400 text-sm mb-1">Live Now</p>
          <p className="text-3xl font-bold text-white">{stats.liveMatches}</p>
        </div>

        <div className="bg-gradient-to-br from-blue-500/20 to-blue-600/10 rounded-lg p-6 border border-blue-500/30">
          <Trophy className="w-8 h-8 text-blue-400 mb-3" />
          <p className="text-slate-400 text-sm mb-1">Total Teams</p>
          <p className="text-3xl font-bold text-white">{stats.totalTeams}</p>
        </div>
      </div>

      <div className="space-y-6">
        {liveMatches.length > 0 && (
          <div className="bg-slate-800 rounded-lg border border-red-500/50 p-6 shadow-lg shadow-red-500/10">
            <div className="flex items-center gap-2 mb-4">
              <Play className="w-5 h-5 text-red-500" />
              <h3 className="text-xl font-bold text-white">Live Matches</h3>
              <span className="relative flex h-3 w-3 ml-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
              </span>
            </div>
            <div className="space-y-4">
              {liveMatches.map((match) => (
                <div key={match.id} className="bg-slate-700 rounded-lg p-5 border border-slate-600">
                  <div className="grid grid-cols-3 gap-4 items-center text-center">
                    <div>
                      <p className="text-white font-bold text-lg mb-2">{match.team1?.name}</p>
                      <p className="text-emerald-400 text-2xl font-bold">
                        {match.team1_score || '0/0'}
                      </p>
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="text-slate-500 font-bold text-lg mb-2">VS</span>
                      <span className="px-3 py-1 bg-red-500/20 text-red-400 text-xs font-medium rounded-full">
                        LIVE
                      </span>
                    </div>
                    <div>
                      <p className="text-white font-bold text-lg mb-2">{match.team2?.name}</p>
                      <p className="text-emerald-400 text-2xl font-bold">
                        {match.team2_score || '0/0'}
                      </p>
                    </div>
                  </div>
                  {match.venue && (
                    <p className="text-slate-400 text-sm text-center mt-3">{match.venue}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-5 h-5 text-blue-500" />
            <h3 className="text-xl font-bold text-white">Upcoming Matches</h3>
          </div>
          {upcomingMatches.length > 0 ? (
            <div className="space-y-3">
              {upcomingMatches.map((match) => (
                <div key={match.id} className="bg-slate-700 rounded-lg p-4 border border-slate-600">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <p className="text-white font-medium text-lg">
                        {match.team1?.name} vs {match.team2?.name}
                      </p>
                      <p className="text-slate-400 text-sm mt-1">
                        {new Date(match.match_date).toLocaleString()}
                      </p>
                      {match.venue && (
                        <p className="text-slate-500 text-sm">{match.venue}</p>
                      )}
                    </div>
                    <span className="px-3 py-1 bg-blue-500/20 text-blue-400 text-xs font-medium rounded-full">
                      SCHEDULED
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-center py-8">No upcoming matches scheduled</p>
          )}
        </div>

        <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
          <div className="flex items-center gap-2 mb-4">
            <CheckCircle className="w-5 h-5 text-emerald-500" />
            <h3 className="text-xl font-bold text-white">Recent Results</h3>
          </div>
          {recentMatches.length > 0 ? (
            <div className="space-y-3">
              {recentMatches.map((match) => (
                <div key={match.id} className="bg-slate-700 rounded-lg p-4 border border-slate-600">
                  <div className="grid grid-cols-3 gap-4 text-center items-center">
                    <div className={match.winner_team_id === match.team1_id ? 'ring-2 ring-emerald-500 rounded-lg p-2' : 'p-2'}>
                      <p className="text-white font-medium">{match.team1?.name}</p>
                      <p className={`font-bold text-lg ${match.winner_team_id === match.team1_id ? 'text-emerald-400' : 'text-slate-300'}`}>
                        {match.team1_score || 'N/A'}
                      </p>
                    </div>
                    <div className="flex items-center justify-center">
                      <span className="text-slate-500 font-bold">VS</span>
                    </div>
                    <div className={match.winner_team_id === match.team2_id ? 'ring-2 ring-emerald-500 rounded-lg p-2' : 'p-2'}>
                      <p className="text-white font-medium">{match.team2?.name}</p>
                      <p className={`font-bold text-lg ${match.winner_team_id === match.team2_id ? 'text-emerald-400' : 'text-slate-300'}`}>
                        {match.team2_score || 'N/A'}
                      </p>
                    </div>
                  </div>
                  <p className="text-slate-400 text-xs text-center mt-2">
                    {new Date(match.match_date).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-center py-8">No recent matches</p>
          )}
        </div>
      </div>
    </div>
  );
}
