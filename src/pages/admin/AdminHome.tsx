import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAdminSport } from '../../contexts/AdminSportContext';
import { Calendar, Users, Play, Trophy } from 'lucide-react';

interface Stats {
  totalMatches: number;
  liveMatches: number;
  totalTeams: number;
  finishedMatches: number;
}

export default function AdminHome() {
  const { selectedSport } = useAdminSport();
  const [stats, setStats] = useState<Stats>({
    totalMatches: 0,
    liveMatches: 0,
    totalTeams: 0,
    finishedMatches: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, [selectedSport]);

  const fetchStats = async () => {
    try {
      const { data: sportData } = await supabase
        .from('sports')
        .select('id')
        .eq('name', selectedSport)
        .single();

      if (!sportData) return;

      const [matchesResult, teamsResult] = await Promise.all([
        supabase
          .from('matches')
          .select('status', { count: 'exact' })
          .eq('sport_id', sportData.id),
        supabase
          .from('teams')
          .select('id', { count: 'exact' })
          .eq('sport_id', sportData.id),
      ]);

      const matches = matchesResult.data || [];
      const liveCount = matches.filter((m) => m.status === 'live').length;
      const finishedCount = matches.filter((m) => m.status === 'finished').length;

      setStats({
        totalMatches: matchesResult.count || 0,
        liveMatches: liveCount,
        totalTeams: teamsResult.count || 0,
        finishedMatches: finishedCount,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Total Matches',
      value: stats.totalMatches,
      icon: Calendar,
      color: 'bg-blue-500',
    },
    {
      title: 'Live Matches',
      value: stats.liveMatches,
      icon: Play,
      color: 'bg-red-500',
    },
    {
      title: 'Total Teams',
      value: stats.totalTeams,
      icon: Users,
      color: 'bg-emerald-500',
    },
    {
      title: 'Finished Matches',
      value: stats.finishedMatches,
      icon: Trophy,
      color: 'bg-amber-500',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-6">Dashboard Overview</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.title}
              className="bg-slate-700 rounded-lg p-6 border border-slate-600"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-lg ${stat.color}`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-slate-400 text-sm mb-1">{stat.title}</p>
              <p className="text-3xl font-bold text-white">{stat.value}</p>
            </div>
          );
        })}
      </div>

      <div className="bg-slate-700 rounded-lg p-6 border border-slate-600">
        <h3 className="text-xl font-bold text-white mb-4">Welcome to SportsMania - {selectedSport}</h3>
        <p className="text-slate-300 mb-4">
          Manage your {selectedSport.toLowerCase()} league with ease. Schedule matches, track live games, and view results all in one place.
        </p>
        <div className="space-y-2 text-slate-400">
          <p>• Use the Scheduling tab to create matches</p>
          <p>• Monitor ongoing games in the Live Matches section</p>
          <p>• Review completed games in the Finished Matches section</p>
        </div>
      </div>
    </div>
  );
}
