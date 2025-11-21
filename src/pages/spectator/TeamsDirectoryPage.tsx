import { useState, useEffect } from 'react';
import { Users, Search, ChevronDown, ChevronUp, User } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Player {
  id: string;
  player_name: string;
  batting_style: string | null;
  bowling_style: string | null;
  dob: string | null;
  country_id: number | null;
}

interface TeamMember {
  player_id: string;
  players: Player;
}

interface Team {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  team_members: TeamMember[];
}

export default function TeamsDirectoryPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedTeam, setExpandedTeam] = useState<string | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTeams();
  }, []);

  const fetchTeams = async () => {
    try {
      const { data, error } = await supabase
        .from('teams')
        .select(`
          id,
          name,
          description,
          created_at,
          team_members (
            player_id,
            players (
              id,
              player_name,
              batting_style,
              bowling_style,
              dob,
              country_id
            )
          )
        `)
        .order('name');

      if (error) throw error;
      setTeams(data || []);
    } catch (error) {
      console.error('Error fetching teams:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredTeams = () => {
    if (!searchTerm) return teams;

    return teams.filter(team => {
      const teamNameMatch = team.name.toLowerCase().includes(searchTerm.toLowerCase());
      const playerMatch = team.team_members?.some(member =>
        member.players.player_name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      return teamNameMatch || playerMatch;
    });
  };

  const toggleTeam = (teamId: string) => {
    setExpandedTeam(expandedTeam === teamId ? null : teamId);
  };

  const showPlayerProfile = (player: Player) => {
    setSelectedPlayer(player);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  const filteredTeams = getFilteredTeams();

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">Teams & Players Directory</h2>
        <p className="text-slate-400">Browse all teams and player profiles</p>
      </div>

      <div className="bg-slate-800 rounded-lg border border-slate-700 p-6 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Search className="w-5 h-5 text-blue-500" />
          <h3 className="text-lg font-bold text-white">Search</h3>
        </div>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search teams or players..."
          className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      {filteredTeams.length === 0 ? (
        <div className="text-center py-12 bg-slate-800 rounded-lg border border-slate-700">
          <Users className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400 text-lg mb-2">No teams found</p>
          <p className="text-slate-500 text-sm">Try a different search term</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-blue-500/10 border border-blue-500 rounded-lg p-4">
            <p className="text-blue-400 font-medium">
              Found {filteredTeams.length} team{filteredTeams.length !== 1 ? 's' : ''}
            </p>
          </div>

          {filteredTeams.map((team) => {
            const isExpanded = expandedTeam === team.id;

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
                      <p className="text-slate-400 text-sm mb-2">{team.description}</p>
                    )}
                    <p className="text-slate-500 text-sm">
                      {team.team_members?.length || 0} players
                    </p>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-6 h-6 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-6 h-6 text-slate-400" />
                  )}
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-700 p-6 bg-slate-750">
                    <h4 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                      <Users className="w-5 h-5 text-emerald-500" />
                      Squad ({team.team_members?.length || 0} players)
                    </h4>

                    {team.team_members && team.team_members.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {team.team_members.map((member) => (
                          <div
                            key={member.player_id}
                            onClick={() => showPlayerProfile(member.players)}
                            className="bg-slate-700 rounded-lg p-4 border border-slate-600 cursor-pointer hover:border-emerald-500 transition-all"
                          >
                            <div className="flex items-start gap-3">
                              <div className="w-10 h-10 bg-slate-600 rounded-full flex items-center justify-center">
                                <User className="w-5 h-5 text-slate-400" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-white font-medium truncate">
                                  {member.players.player_name}
                                </p>
                                <div className="text-slate-400 text-xs mt-1 space-y-0.5">
                                  {member.players.batting_style && (
                                    <p>Bat: {member.players.batting_style}</p>
                                  )}
                                  {member.players.bowling_style && (
                                    <p>Bowl: {member.players.bowling_style}</p>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-400 text-center py-4">No players in this team</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {selectedPlayer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-xl shadow-2xl max-w-md w-full p-6 border border-slate-600">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-white">Player Profile</h3>
              <button
                onClick={() => setSelectedPlayer(null)}
                className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
              >
                <span className="text-slate-400 text-2xl">&times;</span>
              </button>
            </div>

            <div className="flex flex-col items-center mb-6">
              <div className="w-24 h-24 bg-slate-700 rounded-full flex items-center justify-center mb-4">
                <User className="w-12 h-12 text-slate-400" />
              </div>
              <h4 className="text-xl font-bold text-white text-center">
                {selectedPlayer.player_name}
              </h4>
            </div>

            <div className="space-y-3">
              {selectedPlayer.batting_style && (
                <div className="bg-slate-700 rounded-lg p-3 border border-slate-600">
                  <p className="text-slate-400 text-sm mb-1">Batting Style</p>
                  <p className="text-white font-medium">{selectedPlayer.batting_style}</p>
                </div>
              )}

              {selectedPlayer.bowling_style && (
                <div className="bg-slate-700 rounded-lg p-3 border border-slate-600">
                  <p className="text-slate-400 text-sm mb-1">Bowling Style</p>
                  <p className="text-white font-medium">{selectedPlayer.bowling_style}</p>
                </div>
              )}

              {selectedPlayer.dob && (
                <div className="bg-slate-700 rounded-lg p-3 border border-slate-600">
                  <p className="text-slate-400 text-sm mb-1">Date of Birth</p>
                  <p className="text-white font-medium">
                    {new Date(selectedPlayer.dob).toLocaleDateString()}
                  </p>
                </div>
              )}
            </div>

            <button
              onClick={() => setSelectedPlayer(null)}
              className="w-full mt-6 bg-slate-700 hover:bg-slate-600 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
