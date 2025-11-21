import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Calendar, Users, Bell, Trophy, AlertTriangle } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Match {
  id: string;
  match_date: string;
  venue: string | null;
  status: string;
  team1: { name: string } | null;
  team2: { name: string } | null;
  team1_id: string;
  team2_id: string;
}

interface Team {
  id: string;
  name: string;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

export default function PlayerHome() {
  const { profile } = useAuth();
  const [upcomingMatches, setUpcomingMatches] = useState<Match[]>([]);
  const [myTeams, setMyTeams] = useState<Team[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasConflict, setHasConflict] = useState(false);

  useEffect(() => {
    fetchPlayerData();
  }, [profile]);

  const fetchPlayerData = async () => {
    if (!profile?.linked_player_id) {
      setLoading(false);
      return;
    }

    try {
      const [teamsData, notificationsData] = await Promise.all([
        supabase
          .from('team_members')
          .select('team_id, teams(id, name)')
          .eq('player_id', profile.linked_player_id),
        supabase
          .from('notifications')
          .select('*')
          .eq('user_id', profile.id)
          .order('created_at', { ascending: false })
          .limit(5)
      ]);

      if (teamsData.data) {
        const teams = teamsData.data.map(tm => tm.teams).filter(Boolean) as Team[];
        setMyTeams(teams);

        const teamIds = teams.map(t => t.id);
        if (teamIds.length > 0) {
          const { data: matchesData } = await supabase
            .from('matches')
            .select(`
              id,
              match_date,
              venue,
              status,
              team1_id,
              team2_id,
              team1:team1_id(name),
              team2:team2_id(name)
            `)
            .or(`team1_id.in.(${teamIds.join(',')}),team2_id.in.(${teamIds.join(',')})`)
            .in('status', ['scheduled', 'live'])
            .gte('match_date', new Date().toISOString())
            .order('match_date', { ascending: true })
            .limit(10);

          if (matchesData) {
            setUpcomingMatches(matchesData);
            checkForConflicts(matchesData);
          }
        }
      }

      if (notificationsData.data) {
        setNotifications(notificationsData.data);
      }
    } catch (error) {
      console.error('Error fetching player data:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkForConflicts = (matches: Match[]) => {
    const matchTimes = matches.map(m => new Date(m.match_date).getTime());
    const oneHour = 3600000;

    for (let i = 0; i < matchTimes.length; i++) {
      for (let j = i + 1; j < matchTimes.length; j++) {
        if (Math.abs(matchTimes[i] - matchTimes[j]) < oneHour) {
          setHasConflict(true);
          return;
        }
      }
    }
  };

  const getTodayMatches = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return upcomingMatches.filter(match => {
      const matchDate = new Date(match.match_date);
      return matchDate >= today && matchDate < tomorrow;
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  const todayMatches = getTodayMatches();
  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">
          Welcome, {profile?.full_name || 'Player'}!
        </h2>
        <p className="text-slate-400">Here's your sports activity overview</p>
      </div>

      {!profile?.linked_player_id && (
        <div className="bg-yellow-500/10 border border-yellow-500 text-yellow-500 px-4 py-3 rounded-lg mb-6">
          <p className="font-medium">Profile Incomplete</p>
          <p className="text-sm mt-1">Go to My Profile to link your player account and view your teams.</p>
        </div>
      )}

      {hasConflict && (
        <div className="bg-yellow-500/10 border border-yellow-500 rounded-lg p-4 mb-6 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-500 mt-0.5" />
          <div>
            <p className="text-yellow-500 font-medium">Match Overlap Detected</p>
            <p className="text-yellow-400 text-sm mt-1">
              You have overlapping matches. Contact the admin to resolve the conflict.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-500/20 to-blue-600/10 rounded-lg p-6 border border-blue-500/30">
          <Users className="w-8 h-8 text-blue-400 mb-3" />
          <p className="text-slate-400 text-sm mb-1">My Teams</p>
          <p className="text-3xl font-bold text-white">{myTeams.length}</p>
        </div>

        <div className="bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 rounded-lg p-6 border border-emerald-500/30">
          <Calendar className="w-8 h-8 text-emerald-400 mb-3" />
          <p className="text-slate-400 text-sm mb-1">Upcoming Matches</p>
          <p className="text-3xl font-bold text-white">{upcomingMatches.length}</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500/20 to-orange-600/10 rounded-lg p-6 border border-orange-500/30">
          <Trophy className="w-8 h-8 text-orange-400 mb-3" />
          <p className="text-slate-400 text-sm mb-1">Today's Matches</p>
          <p className="text-3xl font-bold text-white">{todayMatches.length}</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500/20 to-purple-600/10 rounded-lg p-6 border border-purple-500/30">
          <Bell className="w-8 h-8 text-purple-400 mb-3" />
          <p className="text-slate-400 text-sm mb-1">Notifications</p>
          <p className="text-3xl font-bold text-white">{unreadCount}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
          <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-500" />
            Today's Matches
          </h3>

          {todayMatches.length > 0 ? (
            <div className="space-y-3">
              {todayMatches.map((match) => (
                <div
                  key={match.id}
                  className="bg-slate-700 rounded-lg p-4 border border-slate-600"
                >
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-white font-medium">
                      {match.team1?.name} vs {match.team2?.name}
                    </p>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        match.status === 'live'
                          ? 'bg-red-500/20 text-red-400'
                          : 'bg-blue-500/20 text-blue-400'
                      }`}
                    >
                      {match.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-slate-400 text-sm">
                    {new Date(match.match_date).toLocaleTimeString()}
                  </p>
                  {match.venue && (
                    <p className="text-slate-500 text-sm">{match.venue}</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-center py-8">No matches scheduled for today</p>
          )}
        </div>

        <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
          <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <Bell className="w-5 h-5 text-purple-500" />
            Recent Notifications
          </h3>

          {notifications.length > 0 ? (
            <div className="space-y-3">
              {notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`bg-slate-700 rounded-lg p-4 border ${
                    notif.is_read ? 'border-slate-600' : 'border-blue-500/50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-white font-medium">{notif.title}</p>
                      <p className="text-slate-400 text-sm mt-1">{notif.message}</p>
                      <p className="text-slate-500 text-xs mt-2">
                        {new Date(notif.created_at).toLocaleString()}
                      </p>
                    </div>
                    {!notif.is_read && (
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-center py-8">No notifications yet</p>
          )}
        </div>
      </div>
    </div>
  );
}
