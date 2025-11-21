import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Calendar, MapPin, Clock, AlertTriangle } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Match {
  id: string;
  match_date: string;
  venue: string | null;
  status: string;
  team1_id: string;
  team2_id: string;
  team1: { name: string } | null;
  team2: { name: string } | null;
  team1_score: string | null;
  team2_score: string | null;
}

interface ConflictPair {
  match1: Match;
  match2: Match;
}

export default function MySchedulePage() {
  const { profile } = useAuth();
  const [matches, setMatches] = useState<Match[]>([]);
  const [conflicts, setConflicts] = useState<ConflictPair[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past'>('upcoming');

  useEffect(() => {
    fetchMySchedule();
  }, [profile]);

  const fetchMySchedule = async () => {
    if (!profile?.linked_player_id) {
      setLoading(false);
      return;
    }

    try {
      const { data: teamsData } = await supabase
        .from('team_members')
        .select('team_id')
        .eq('player_id', profile.linked_player_id);

      if (!teamsData || teamsData.length === 0) {
        setLoading(false);
        return;
      }

      const teamIds = teamsData.map(t => t.team_id);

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
          team2:team2_id(name),
          team1_score,
          team2_score
        `)
        .or(`team1_id.in.(${teamIds.join(',')}),team2_id.in.(${teamIds.join(',')})`)
        .order('match_date', { ascending: true });

      if (matchesData) {
        setMatches(matchesData);
        detectConflicts(matchesData);
      }
    } catch (error) {
      console.error('Error fetching schedule:', error);
    } finally {
      setLoading(false);
    }
  };

  const detectConflicts = (matchList: Match[]) => {
    const conflictPairs: ConflictPair[] = [];
    const oneHour = 3600000;

    for (let i = 0; i < matchList.length; i++) {
      for (let j = i + 1; j < matchList.length; j++) {
        const time1 = new Date(matchList[i].match_date).getTime();
        const time2 = new Date(matchList[j].match_date).getTime();

        if (Math.abs(time1 - time2) < oneHour) {
          conflictPairs.push({
            match1: matchList[i],
            match2: matchList[j]
          });
        }
      }
    }

    setConflicts(conflictPairs);
  };

  const getFilteredMatches = () => {
    const now = new Date();

    switch (filter) {
      case 'upcoming':
        return matches.filter(m => new Date(m.match_date) >= now || m.status !== 'finished');
      case 'past':
        return matches.filter(m => m.status === 'finished');
      default:
        return matches;
    }
  };

  const groupMatchesByDate = (matchList: Match[]) => {
    const groups: Record<string, Match[]> = {};

    matchList.forEach(match => {
      const date = new Date(match.match_date).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(match);
    });

    return groups;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  if (!profile?.linked_player_id) {
    return (
      <div className="text-center py-12">
        <Calendar className="w-16 h-16 text-slate-600 mx-auto mb-4" />
        <p className="text-slate-400 text-lg mb-2">Player Account Not Linked</p>
        <p className="text-slate-500 text-sm">
          Go to My Profile to link your cricket player account
        </p>
      </div>
    );
  }

  const filteredMatches = getFilteredMatches();
  const groupedMatches = groupMatchesByDate(filteredMatches);

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">My Schedule</h2>
        <p className="text-slate-400">View all your upcoming and past matches</p>
      </div>

      {conflicts.length > 0 && (
        <div className="bg-yellow-500/10 border border-yellow-500 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-500 mt-0.5" />
            <div className="flex-1">
              <p className="text-yellow-500 font-medium mb-2">Match Overlap Detected!</p>
              <p className="text-yellow-400 text-sm mb-3">
                You have {conflicts.length} match conflict(s). Contact the admin to resolve these issues.
              </p>
              <div className="space-y-2">
                {conflicts.map((conflict, idx) => (
                  <div key={idx} className="bg-yellow-500/5 rounded-lg p-3 text-sm">
                    <p className="text-yellow-300">
                      <strong>{conflict.match1.team1?.name} vs {conflict.match1.team2?.name}</strong>
                      {' '}at {new Date(conflict.match1.match_date).toLocaleTimeString()}
                    </p>
                    <p className="text-yellow-300">
                      overlaps with <strong>{conflict.match2.team1?.name} vs {conflict.match2.team2?.name}</strong>
                      {' '}at {new Date(conflict.match2.match_date).toLocaleTimeString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filter === 'all'
              ? 'bg-emerald-500 text-white'
              : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
          }`}
        >
          All ({matches.length})
        </button>
        <button
          onClick={() => setFilter('upcoming')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filter === 'upcoming'
              ? 'bg-emerald-500 text-white'
              : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
          }`}
        >
          Upcoming
        </button>
        <button
          onClick={() => setFilter('past')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filter === 'past'
              ? 'bg-emerald-500 text-white'
              : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
          }`}
        >
          Past
        </button>
      </div>

      {filteredMatches.length === 0 ? (
        <div className="text-center py-12 bg-slate-800 rounded-lg border border-slate-700">
          <Calendar className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400 text-lg mb-2">No matches found</p>
          <p className="text-slate-500 text-sm">
            {filter === 'upcoming' && 'No upcoming matches scheduled'}
            {filter === 'past' && 'No past matches found'}
            {filter === 'all' && 'You are not assigned to any matches yet'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedMatches).map(([date, dayMatches]) => (
            <div key={date} className="bg-slate-800 rounded-lg border border-slate-700 p-6">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-500" />
                {date}
              </h3>

              <div className="space-y-3">
                {dayMatches.map((match) => (
                  <div
                    key={match.id}
                    className="bg-slate-700 rounded-lg p-4 border border-slate-600"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex-1">
                        <p className="text-white font-medium text-lg">
                          {match.team1?.name} vs {match.team2?.name}
                        </p>
                        {match.status === 'finished' && match.team1_score && match.team2_score && (
                          <p className="text-emerald-400 text-sm mt-1">
                            {match.team1?.name}: {match.team1_score} | {match.team2?.name}: {match.team2_score}
                          </p>
                        )}
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          match.status === 'live'
                            ? 'bg-red-500/20 text-red-400'
                            : match.status === 'finished'
                            ? 'bg-slate-600 text-slate-300'
                            : 'bg-blue-500/20 text-blue-400'
                        }`}
                      >
                        {match.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-4 text-sm text-slate-400">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        {new Date(match.match_date).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                      {match.venue && (
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          {match.venue}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
