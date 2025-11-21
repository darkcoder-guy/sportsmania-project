import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Users, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Player {
  id: string;
  player_name: string;
  batting_style: string | null;
  bowling_style: string | null;
}

interface TeamMember {
  player_id: string;
  players: Player;
}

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

interface Team {
  id: string;
  name: string;
  description: string | null;
  team_members: TeamMember[];
}

export default function MyTeamsPage() {
  const { profile } = useAuth();
  const [teams, setTeams] = useState<Team[]>([]);
  const [expandedTeam, setExpandedTeam] = useState<string | null>(null);
  const [teamMatches, setTeamMatches] = useState<Record<string, Match[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyTeams();
  }, [profile]);

  const fetchMyTeams = async () => {
    if (!profile?.linked_player_id) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('team_members')
        .select(`
          team_id,
          teams (
            id,
            name,
            description,
            team_members (
              player_id,
              players (
                id,
                player_name,
                batting_style,
                bowling_style
              )
            )
          )
        `)
        .eq('player_id', profile.linked_player_id);

      if (error) throw error;

      const teamsData = data?.map(tm => tm.teams).filter(Boolean) as Team[];
      setTeams(teamsData);

      teamsData.forEach(team => {
        if (team) fetchTeamMatches(team.id);
      });
    } catch (error) {
      console.error('Error fetching teams:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTeamMatches = async (teamId: string) => {
    const { data } = await supabase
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
      .or(`team1_id.eq.${teamId},team2_id.eq.${teamId}`)
      .order('match_date', { ascending: true });

    if (data) {
      setTeamMatches(prev => ({ ...prev, [teamId]: data }));
    }
  };

  const toggleTeam = (teamId: string) => {
    setExpandedTeam(expandedTeam === teamId ? null : teamId);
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
        <Users className="w-16 h-16 text-slate-600 mx-auto mb-4" />
        <p className="text-slate-400 text-lg mb-2">Player Account Not Linked</p>
        <p className="text-slate-500 text-sm mb-4">
          Go to My Profile to link your cricket player account
        </p>
      </div>
    );
  }

  if (teams.length === 0) {
    return (
      <div className="text-center py-12">
        <Users className="w-16 h-16 text-slate-600 mx-auto mb-4" />
        <p className="text-slate-400 text-lg mb-2">Not Assigned to Any Teams Yet</p>
        <p className="text-slate-500 text-sm">
          Contact your admin to be added to a team
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">My Teams</h2>
        <p className="text-slate-400">View your teams, squad members, and match schedules</p>
      </div>

      <div className="space-y-4">
        {teams.map((team) => {
          const isExpanded = expandedTeam === team.id;
          const matches = teamMatches[team.id] || [];
          const upcomingMatches = matches.filter(m => m.status !== 'finished');
          const pastMatches = matches.filter(m => m.status === 'finished');

          return (
            <div
              key={team.id}
              className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden"
            >
              <div
                onClick={() => toggleTeam(team.id)}
                className="p-6 cursor-pointer hover:bg-slate-750 transition-colors flex items-center justify-between"
              >
                <div>
                  <h3 className="text-xl font-bold text-white mb-1">{team.name}</h3>
                  {team.description && (
                    <p className="text-slate-400 text-sm">{team.description}</p>
                  )}
                  <p className="text-slate-500 text-sm mt-2">
                    {team.team_members?.length || 0} players • {matches.length} matches
                  </p>
                </div>
                {isExpanded ? (
                  <ChevronUp className="w-6 h-6 text-slate-400" />
                ) : (
                  <ChevronDown className="w-6 h-6 text-slate-400" />
                )}
              </div>

              {isExpanded && (
                <div className="border-t border-slate-700 p-6 space-y-6">
                  <div>
                    <h4 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                      <Users className="w-5 h-5 text-emerald-500" />
                      Squad ({team.team_members?.length || 0} players)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {team.team_members?.map((member) => (
                        <div
                          key={member.player_id}
                          className="bg-slate-700 rounded-lg p-4 border border-slate-600"
                        >
                          <p className="text-white font-medium">{member.players.player_name}</p>
                          <div className="text-slate-400 text-sm mt-1">
                            {member.players.batting_style && (
                              <p>Bat: {member.players.batting_style}</p>
                            )}
                            {member.players.bowling_style && (
                              <p>Bowl: {member.players.bowling_style}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-blue-500" />
                      Match Schedule
                    </h4>

                    {upcomingMatches.length > 0 && (
                      <div className="mb-4">
                        <p className="text-sm font-medium text-slate-300 mb-2">Upcoming Matches</p>
                        <div className="space-y-2">
                          {upcomingMatches.map((match) => (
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
                                {new Date(match.match_date).toLocaleString()}
                              </p>
                              {match.venue && (
                                <p className="text-slate-500 text-sm">{match.venue}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {pastMatches.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-slate-300 mb-2">Past Matches</p>
                        <div className="space-y-2">
                          {pastMatches.slice(0, 3).map((match) => (
                            <div
                              key={match.id}
                              className="bg-slate-700 rounded-lg p-4 border border-slate-600"
                            >
                              <p className="text-white font-medium mb-1">
                                {match.team1?.name} vs {match.team2?.name}
                              </p>
                              {match.team1_score && match.team2_score && (
                                <p className="text-emerald-400 text-sm mb-1">
                                  {match.team1?.name}: {match.team1_score} | {match.team2?.name}: {match.team2_score}
                                </p>
                              )}
                              <p className="text-slate-400 text-sm">
                                {new Date(match.match_date).toLocaleDateString()}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {matches.length === 0 && (
                      <p className="text-slate-400 text-center py-4">No matches scheduled yet</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
