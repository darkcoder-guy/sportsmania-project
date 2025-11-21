import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAdminSport } from '../../contexts/AdminSportContext';
import { Trophy, MapPin, Calendar, CheckCircle, ChevronDown, ChevronUp } from 'lucide-react';

interface Match {
  id: string;
  match_date: string;
  venue: string | null;
  status: string;
  team1_score: string | null;
  team2_score: string | null;
  team1: { name: string } | null;
  team2: { name: string } | null;
  winner: { name: string } | null;
}

interface BallByBall {
  id: string;
  innings: number;
  over_number: number;
  ball_number: number;
  runs_scored: number;
  extras: number;
  is_wicket: boolean;
  wicket_type: string | null;
  batsman: { player_name: string } | null;
  bowler: { player_name: string } | null;
}

interface GroupedMatches {
  date: string;
  day: string;
  matches: Match[];
}

export default function FinishedMatchesPage() {
  const { selectedSport } = useAdminSport();
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [expandedMatch, setExpandedMatch] = useState<string | null>(null);
  const [ballByBallData, setBallByBallData] = useState<{ [key: string]: BallByBall[] }>({});
  const [loadingBallData, setLoadingBallData] = useState<string | null>(null);

  useEffect(() => {
    fetchFinishedMatches();
  }, [selectedSport]);

  const fetchFinishedMatches = async () => {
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
          team2:team2_id(name),
          winner:winner_team_id(name)
        `)
        .eq('status', 'finished')
        .eq('sport_id', sportData.id)
        .order('match_date', { ascending: false });

      if (error) throw error;
      setMatches(data as Match[] || []);
    } catch (error) {
      console.error('Error fetching finished matches:', error);
    } finally {
      setLoading(false);
    }
  };

  const groupMatchesByDate = (): GroupedMatches[] => {
    const grouped = new Map<string, GroupedMatches>();

    matches.forEach(match => {
      const date = new Date(match.match_date);
      const dateKey = date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
      const day = date.toLocaleDateString('en-US', { weekday: 'long' });

      if (!grouped.has(dateKey)) {
        grouped.set(dateKey, {
          date: dateKey,
          day,
          matches: []
        });
      }

      grouped.get(dateKey)!.matches.push(match);
    });

    return Array.from(grouped.values()).sort((a, b) => {
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
  };

  const toggleGroup = (groupKey: string) => {
    const newExpanded = new Set(expandedGroups);
    if (newExpanded.has(groupKey)) {
      newExpanded.delete(groupKey);
    } else {
      newExpanded.add(groupKey);
    }
    setExpandedGroups(newExpanded);
  };

  const fetchBallByBallData = async (matchId: string) => {
    if (ballByBallData[matchId]) {
      return;
    }

    setLoadingBallData(matchId);
    try {
      const { data, error } = await supabase
        .from('ball_by_ball')
        .select(`
          id,
          innings,
          over_number,
          ball_number,
          runs_scored,
          extras,
          is_wicket,
          wicket_type,
          batsman:batsman_id(player_name),
          bowler:bowler_id(player_name)
        `)
        .eq('match_id', matchId)
        .order('innings')
        .order('over_number')
        .order('ball_number');

      if (error) throw error;
      setBallByBallData(prev => ({ ...prev, [matchId]: (data as BallByBall[]) || [] }));
    } catch (error) {
      console.error('Error fetching ball by ball data:', error);
    } finally {
      setLoadingBallData(null);
    }
  };

  const toggleMatchExpand = (matchId: string) => {
    if (expandedMatch === matchId) {
      setExpandedMatch(null);
    } else {
      setExpandedMatch(matchId);
      fetchBallByBallData(matchId);
    }
  };

  const groupByOvers = (balls: BallByBall[]) => {
    const grouped: { [key: string]: BallByBall[] } = {};
    balls.forEach(ball => {
      const key = `${ball.innings}-${ball.over_number}`;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(ball);
    });
    return grouped;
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
        <CheckCircle className="w-16 h-16 text-slate-600 mx-auto mb-4" />
        <p className="text-slate-400 text-lg">No finished matches yet</p>
        <p className="text-slate-500 text-sm mt-2">Completed matches will appear here</p>
      </div>
    );
  }

  const groupedMatches = groupMatchesByDate();

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-6">Finished Matches</h2>

      <div className="space-y-4">
        {groupedMatches.map((group) => {
          const groupKey = group.date;
          const isGroupExpanded = expandedGroups.has(groupKey);

          return (
            <div key={groupKey} className="bg-slate-800 rounded-lg border border-slate-600">
              <button
                onClick={() => toggleGroup(groupKey)}
                className="w-full flex items-center justify-between p-6 hover:bg-slate-700 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <Calendar className="w-6 h-6 text-emerald-400" />
                  <div className="text-left">
                    <h3 className="text-white font-bold text-lg">{group.date}</h3>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-slate-400 text-sm">{group.day}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full text-sm font-medium">
                    {group.matches.length} {group.matches.length === 1 ? 'match' : 'matches'}
                  </span>
                  {isGroupExpanded ?
                    <ChevronUp className="w-5 h-5 text-slate-400" /> :
                    <ChevronDown className="w-5 h-5 text-slate-400" />
                  }
                </div>
              </button>

              {isGroupExpanded && (
                <div className="border-t border-slate-700 p-4 space-y-4">
                  {group.matches.map((match) => {
                    const isMatchExpanded = expandedMatch === match.id;
                    const ballData = ballByBallData[match.id] || [];
                    const groupedBalls = groupByOvers(ballData);

                    return (
                      <div key={match.id} className="bg-slate-700 rounded-lg border border-slate-600">
                        <div className="p-6">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                              <CheckCircle className="w-4 h-4 text-emerald-500" />
                              <span className="text-emerald-500 text-sm font-medium">FINISHED</span>
                            </div>
                            <button
                              onClick={() => toggleMatchExpand(match.id)}
                              className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors"
                            >
                              <span className="text-sm">Ball-by-Ball</span>
                              {isMatchExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                            </button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                            <div className="text-center">
                              <p className="text-slate-400 text-sm mb-1">Team 1</p>
                              <p className="text-white font-bold text-lg">{match.team1?.name || 'TBA'}</p>
                              <p className="text-slate-300 text-xl font-bold mt-2">
                                {match.team1_score || 'N/A'}
                              </p>
                              {match.winner?.name === match.team1?.name && (
                                <div className="flex items-center justify-center gap-1 mt-2">
                                  <Trophy className="w-4 h-4 text-amber-500" />
                                  <span className="text-amber-500 text-sm font-medium">Winner</span>
                                </div>
                              )}
                            </div>

                            <div className="flex items-center justify-center">
                              <span className="text-slate-500 font-bold text-xl">VS</span>
                            </div>

                            <div className="text-center">
                              <p className="text-slate-400 text-sm mb-1">Team 2</p>
                              <p className="text-white font-bold text-lg">{match.team2?.name || 'TBA'}</p>
                              <p className="text-slate-300 text-xl font-bold mt-2">
                                {match.team2_score || 'N/A'}
                              </p>
                              {match.winner?.name === match.team2?.name && (
                                <div className="flex items-center justify-center gap-1 mt-2">
                                  <Trophy className="w-4 h-4 text-amber-500" />
                                  <span className="text-amber-500 text-sm font-medium">Winner</span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-4 text-sm text-slate-400 pt-4 border-t border-slate-600">
                            {match.venue && (
                              <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4" />
                                <span>{match.venue}</span>
                              </div>
                            )}
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4" />
                              <span>{new Date(match.match_date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span>
                            </div>
                          </div>
                        </div>

                        {isMatchExpanded && (
                          <div className="border-t border-slate-600 p-6 bg-slate-800">
                            {loadingBallData === match.id ? (
                              <div className="flex items-center justify-center py-8">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
                              </div>
                            ) : ballData.length === 0 ? (
                              <p className="text-slate-400 text-center py-4">No ball-by-ball data available</p>
                            ) : (
                              <div className="space-y-6">
                                {[1, 2].map(innings => {
                                  const inningsBalls = ballData.filter(b => b.innings === innings);
                                  if (inningsBalls.length === 0) return null;

                                  return (
                                    <div key={innings}>
                                      <h4 className="text-white font-bold mb-4 text-lg">
                                        Innings {innings} - {innings === 1 ? match.team1?.name : match.team2?.name}
                                      </h4>
                                      <div className="space-y-3">
                                        {Object.entries(groupedBalls)
                                          .filter(([key]) => key.startsWith(`${innings}-`))
                                          .map(([key, balls]) => {
                                            const overNum = balls[0].over_number;
                                            const totalRuns = balls.reduce((sum, b) => sum + b.runs_scored + b.extras, 0);
                                            const wickets = balls.filter(b => b.is_wicket).length;

                                            return (
                                              <div key={key} className="bg-slate-700 rounded-lg p-4">
                                                <div className="flex items-center justify-between mb-3">
                                                  <h5 className="text-emerald-400 font-semibold">Over {overNum}</h5>
                                                  <span className="text-slate-300">
                                                    {totalRuns} run{totalRuns !== 1 ? 's' : ''}
                                                    {wickets > 0 && ` • ${wickets} wicket${wickets !== 1 ? 's' : ''}`}
                                                  </span>
                                                </div>
                                                <div className="grid grid-cols-6 gap-2">
                                                  {balls.map((ball) => (
                                                    <div
                                                      key={ball.id}
                                                      className={`text-center p-3 rounded text-sm font-medium ${
                                                        ball.is_wicket
                                                          ? 'bg-red-500/20 text-red-400 border border-red-500'
                                                          : ball.runs_scored === 6
                                                          ? 'bg-purple-500/20 text-purple-400 border border-purple-500'
                                                          : ball.runs_scored === 4
                                                          ? 'bg-blue-500/20 text-blue-400 border border-blue-500'
                                                          : 'bg-slate-600 text-slate-300'
                                                      }`}
                                                    >
                                                      {ball.is_wicket ? 'W' : ball.runs_scored + ball.extras}
                                                    </div>
                                                  ))}
                                                </div>
                                                <div className="mt-3 text-xs text-slate-400">
                                                  Bowler: {balls[0].bowler?.player_name || 'Unknown'}
                                                </div>
                                              </div>
                                            );
                                          })}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
