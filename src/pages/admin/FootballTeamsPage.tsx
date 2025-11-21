import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Users, Plus, Trash2, ChevronDown, ChevronUp, Search } from 'lucide-react';

interface Player {
  id: string;
  player_name: string;
  role: string;
}

interface Team {
  id: string;
  name: string;
  country: string;
  sport_id: string;
  section: string;
  created_at: string;
}

interface SquadPlayer {
  id: string;
  team_id: string;
  player_id: string;
  player: Player;
}

interface CSVPlayer {
  name: string;
  role: string;
  teamCode: string;
}

const MAX_PLAYERS_PER_TEAM = 10;

const COUNTRY_CODES: { [key: string]: string } = {
  'Argentina': 'ARG',
  'Brazil': 'BRA',
  'England': 'ENG',
  'France': 'FRA',
  'Germany': 'GER',
  'Italy': 'ITA',
  'Spain': 'ESP',
  'Portugal': 'POR',
  'Netherlands': 'NED',
  'Belgium': 'BEL',
  'Warriors': 'WAR',
  'Knights': 'KNI',
  'Thunder': 'THU',
  'Lions': 'LIO',
  'Eagles': 'EAG',
  'Tigers': 'TIG'
};

export default function FootballTeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamCountry, setNewTeamCountry] = useState('');
  const [creating, setCreating] = useState(false);
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);
  const [squadPlayers, setSquadPlayers] = useState<{ [teamId: string]: SquadPlayer[] }>({});
  const [savingPlayer, setSavingPlayer] = useState(false);
  const [footballSportId, setFootballSportId] = useState<string>('');
  const [csvPlayers, setCsvPlayers] = useState<CSVPlayer[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState<string | null>(null);
  const [customPlayerName, setCustomPlayerName] = useState('');
  const [customPlayerRole, setCustomPlayerRole] = useState('Forward');

  useEffect(() => {
    initializeAndFetchData();
    loadFootballPlayersFromCSV();
  }, []);

  const loadFootballPlayersFromCSV = async () => {
    try {
      const response = await fetch('/src/data/fifa_players.csv');
      const text = await response.text();
      const lines = text.split('\n').slice(1);

      const players: CSVPlayer[] = [];
      lines.forEach(line => {
        if (line.trim()) {
          const parts = line.split(',');
          if (parts.length > 1 && parts[1]) {
            const playerName = parts[1].trim();
            const match = playerName.match(/(.+?)\s*\(([^)]+)\)/);

            let cleanName = '';
            let teamCode = '';

            if (match) {
              cleanName = match[1].trim();
              const teamFull = match[2].trim();
              teamCode = COUNTRY_CODES[teamFull] || teamFull;
            } else {
              cleanName = playerName;
            }

            let role = 'Forward';

            if (cleanName && cleanName.length > 2) {
              players.push({
                name: cleanName,
                role: role,
                teamCode: teamCode
              });
            }
          }
        }
      });

      setCsvPlayers(players);
    } catch (error) {
      console.error('Error loading CSV:', error);
    }
  };

  const initializeAndFetchData = async () => {
    await ensureFootballSport();
    await fetchTeams();
  };

  const ensureFootballSport = async () => {
    try {
      let { data: sport, error: fetchError } = await supabase
        .from('sports')
        .select('id')
        .eq('name', 'Football')
        .maybeSingle();

      if (fetchError) {
        console.error('Error fetching Football sport:', fetchError);
        alert('Error initializing Football sport. Please refresh the page.');
        return;
      }

      if (!sport) {
        console.log('Football sport not found, creating...');
        const { data: newSport, error: insertError } = await supabase
          .from('sports')
          .insert({ name: 'Football', description: 'Football sport' })
          .select('id')
          .single();

        if (insertError) {
          console.error('Error creating Football sport:', insertError);
          alert(`Error creating Football sport: ${insertError.message}`);
          return;
        }
        sport = newSport;
        console.log('Football sport created:', sport);
      }

      if (sport && sport.id) {
        setFootballSportId(sport.id);
        console.log('Football sport ID set:', sport.id);
      } else {
        console.error('Sport object is invalid:', sport);
        alert('Failed to initialize Football sport');
      }
    } catch (error) {
      console.error('Error ensuring Football sport:', error);
      alert('Unexpected error initializing Football sport');
    }
  };

  const fetchTeams = async () => {
    setLoading(true);
    try {
      const { data: sportData } = await supabase
        .from('sports')
        .select('id')
        .eq('name', 'Football')
        .maybeSingle();

      if (!sportData) {
        setTeams([]);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('teams')
        .select('*')
        .eq('sport_id', sportData.id)
        .eq('section', 'college_football')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTeams(data || []);

      if (data) {
        for (const team of data) {
          await fetchSquadPlayers(team.id);
        }
      }
    } catch (error) {
      console.error('Error fetching teams:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSquadPlayers = async (teamId: string) => {
    try {
      const { data, error } = await supabase
        .from('squad_assignments')
        .select(`
          id,
          team_id,
          player_id,
          player:players(id, player_name, batting_style)
        `)
        .eq('team_id', teamId);

      if (error) throw error;

      const playersWithRoles = (data || []).map(item => ({
        ...item,
        player: {
          ...item.player,
          role: item.player.batting_style || 'Forward'
        }
      }));

      setSquadPlayers(prev => ({ ...prev, [teamId]: playersWithRoles }));
    } catch (error) {
      console.error('Error fetching squad players:', error);
    }
  };

  const createTeam = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newTeamName.trim()) {
      alert('Please enter a team name');
      return;
    }

    if (!footballSportId) {
      alert('Football sport not initialized. Please refresh the page and try again.');
      console.error('footballSportId is empty');
      return;
    }

    console.log('Creating team with sport ID:', footballSportId);

    setCreating(true);
    try {
      const { data, error } = await supabase
        .from('teams')
        .insert({
          name: newTeamName.trim(),
          country: newTeamCountry.trim() || newTeamName.trim(),
          sport_id: footballSportId,
          section: 'college_football'
        })
        .select()
        .single();

      if (error) throw error;

      setTeams([data, ...teams]);
      setNewTeamName('');
      setNewTeamCountry('');
      setShowCreateForm(false);
      alert('Team created successfully!');
    } catch (error: any) {
      console.error('Error creating team:', error);
      alert(`Failed to create team: ${error.message}`);
    } finally {
      setCreating(false);
    }
  };

  const deleteTeam = async (id: string) => {
    if (!confirm('Delete this team? This will also remove all squad assignments.')) return;

    try {
      const { error } = await supabase
        .from('teams')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setTeams(teams.filter(t => t.id !== id));
      alert('Team deleted successfully!');
    } catch (error: any) {
      console.error('Error deleting team:', error);
      alert(`Failed to delete team: ${error.message}`);
    }
  };

  const addPlayerFromCSV = async (teamId: string, csvPlayer: CSVPlayer) => {
    const currentSquadSize = (squadPlayers[teamId] || []).length;
    if (currentSquadSize >= MAX_PLAYERS_PER_TEAM) {
      alert(`Maximum ${MAX_PLAYERS_PER_TEAM} players allowed per team`);
      return;
    }

    setSavingPlayer(true);
    try {
      let { data: existingPlayer } = await supabase
        .from('players')
        .select('id, player_name, batting_style')
        .eq('player_name', csvPlayer.name)
        .eq('sport', 'Football')
        .maybeSingle();

      if (!existingPlayer) {
        const { data: newPlayer, error: playerError } = await supabase
          .from('players')
          .insert({
            player_id: Math.floor(Math.random() * 1000000),
            player_name: csvPlayer.name,
            batting_style: csvPlayer.role,
            sport: 'Football'
          })
          .select()
          .single();

        if (playerError) throw playerError;
        existingPlayer = newPlayer;
      }

      const { data: existingAssignment } = await supabase
        .from('squad_assignments')
        .select('id')
        .eq('team_id', teamId)
        .eq('player_id', existingPlayer.id)
        .maybeSingle();

      if (existingAssignment) {
        alert('Player already in squad!');
        setSavingPlayer(false);
        return;
      }

      const { error: squadError } = await supabase
        .from('squad_assignments')
        .insert({
          team_id: teamId,
          player_id: existingPlayer.id
        });

      if (squadError) throw squadError;

      setSearchTerm('');
      setShowDropdown(null);
      await fetchSquadPlayers(teamId);
      alert('Player added successfully!');
    } catch (error: any) {
      console.error('Error adding player:', error);
      alert(`Failed to add player: ${error.message}`);
    } finally {
      setSavingPlayer(false);
    }
  };

  const removePlayerFromSquad = async (teamId: string, squadAssignmentId: string) => {
    if (!confirm('Remove this player from squad?')) return;

    try {
      const { error } = await supabase
        .from('squad_assignments')
        .delete()
        .eq('id', squadAssignmentId);

      if (error) throw error;

      await fetchSquadPlayers(teamId);
      alert('Player removed from squad!');
    } catch (error: any) {
      console.error('Error removing player from squad:', error);
      alert(`Failed to remove player: ${error.message}`);
    }
  };

  const addCustomPlayer = async (teamId: string) => {
    if (!customPlayerName.trim()) {
      alert('Please enter player name');
      return;
    }

    const currentSquadSize = (squadPlayers[teamId] || []).length;
    if (currentSquadSize >= MAX_PLAYERS_PER_TEAM) {
      alert(`Maximum ${MAX_PLAYERS_PER_TEAM} players allowed per team`);
      return;
    }

    setSavingPlayer(true);
    try {
      const { data: newPlayer, error: playerError } = await supabase
        .from('players')
        .insert({
          player_id: Math.floor(Math.random() * 1000000),
          player_name: customPlayerName.trim(),
          batting_style: customPlayerRole,
          sport: 'Football'
        })
        .select()
        .single();

      if (playerError) throw playerError;

      const { error: squadError } = await supabase
        .from('squad_assignments')
        .insert({
          team_id: teamId,
          player_id: newPlayer.id
        });

      if (squadError) throw squadError;

      setCustomPlayerName('');
      setCustomPlayerRole('Forward');
      await fetchSquadPlayers(teamId);
      alert('Custom player added successfully!');
    } catch (error: any) {
      console.error('Error adding custom player:', error);
      alert(`Failed to add player: ${error.message}`);
    } finally {
      setSavingPlayer(false);
    }
  };

  const toggleExpand = (teamId: string) => {
    setExpandedTeamId(expandedTeamId === teamId ? null : teamId);
    setSearchTerm('');
    setShowDropdown(null);
    setCustomPlayerName('');
    setCustomPlayerRole('Forward');
  };

  const getTeamCode = (team: Team): string => {
    const country = team.country || team.name;
    return COUNTRY_CODES[country] || country.substring(0, 3).toUpperCase();
  };

  const getFilteredPlayers = () => {
    if (!searchTerm.trim()) return [];

    return csvPlayers.filter(player =>
      player.name.toLowerCase().includes(searchTerm.toLowerCase())
    ).slice(0, 10);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Users className="w-8 h-8 text-blue-400" />
            College Football Teams
          </h2>
          <p className="text-gray-400 mt-1">Manage your college football teams (max {MAX_PLAYERS_PER_TEAM} players per team)</p>
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Create Team
        </button>
      </div>

      {showCreateForm && (
        <div className="bg-slate-700 rounded-lg shadow-lg p-6 border-2 border-blue-500">
          <h3 className="text-xl font-bold text-white mb-4">Create New Team</h3>
          <form onSubmit={createTeam} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Team Name *
              </label>
              <input
                type="text"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-600 border border-slate-500 text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="e.g., Warriors FC"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Country/Region (optional)
              </label>
              <input
                type="text"
                value={newTeamCountry}
                onChange={(e) => setNewTeamCountry(e.target.value)}
                className="w-full px-3 py-2 bg-slate-600 border border-slate-500 text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="e.g., Brazil, Warriors"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={creating}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-600 transition-colors"
              >
                {creating ? 'Creating...' : 'Create Team'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setNewTeamName('');
                  setNewTeamCountry('');
                }}
                className="flex-1 px-4 py-2 bg-slate-600 text-gray-300 rounded-lg hover:bg-slate-500 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto"></div>
          <p className="mt-4 text-gray-400">Loading teams...</p>
        </div>
      ) : teams.length === 0 ? (
        <div className="text-center py-12 bg-slate-700 rounded-lg">
          <Users className="w-16 h-16 text-gray-500 mx-auto mb-4" />
          <p className="text-gray-400">No teams yet. Create your first team!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {teams.map((team) => {
            const teamCode = getTeamCode(team);
            const currentSquadSize = (squadPlayers[team.id] || []).length;

            return (
              <div key={team.id} className="bg-slate-700 rounded-lg shadow-md border border-slate-600 overflow-hidden">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <div className="bg-blue-600 text-white font-bold px-3 py-1 rounded text-sm">
                          {teamCode}
                        </div>
                        <h3 className="text-xl font-bold text-white">{team.name}</h3>
                      </div>
                      <p className="text-sm text-gray-400 mt-1">
                        Squad: {currentSquadSize}/{MAX_PLAYERS_PER_TEAM} players
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleExpand(team.id)}
                        className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2 transition-colors"
                      >
                        {expandedTeamId === team.id ? (
                          <>
                            <ChevronUp className="w-4 h-4" />
                            Hide
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-4 h-4" />
                            Manage Squad
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => deleteTeam(team.id)}
                        className="p-2 text-red-400 hover:bg-red-900/30 rounded-lg transition-colors"
                        title="Delete team"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {expandedTeamId === team.id && (
                    <div className="mt-4 pt-4 border-t border-slate-600">
                      <h4 className="font-semibold text-white mb-3 flex items-center gap-2">
                        <Search className="w-5 h-5 text-blue-400" />
                        Add Player from CSV ({currentSquadSize}/{MAX_PLAYERS_PER_TEAM})
                      </h4>
                      <div className="relative mb-4">
                        <input
                          type="text"
                          placeholder="Search football players from CSV..."
                          value={searchTerm}
                          onChange={(e) => {
                            setSearchTerm(e.target.value);
                            setShowDropdown(team.id);
                          }}
                          onFocus={() => setShowDropdown(team.id)}
                          className="w-full px-3 py-2 bg-slate-600 border border-slate-500 text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          disabled={savingPlayer || currentSquadSize >= MAX_PLAYERS_PER_TEAM}
                        />
                        {showDropdown === team.id && searchTerm && getFilteredPlayers().length > 0 && (
                          <div className="absolute z-10 w-full mt-1 bg-slate-600 border border-slate-500 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                            {getFilteredPlayers().map((player, index) => (
                              <button
                                key={index}
                                onClick={() => addPlayerFromCSV(team.id, player)}
                                disabled={savingPlayer}
                                className="w-full px-4 py-2 text-left hover:bg-slate-500 transition-colors flex items-center justify-between disabled:opacity-50"
                              >
                                <span className="text-white">
                                  {player.name} {player.teamCode && `(${player.teamCode})`}
                                </span>
                                <span className="text-sm text-gray-400">{player.role}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      {currentSquadSize >= MAX_PLAYERS_PER_TEAM && (
                        <p className="text-sm text-yellow-400 mb-3">
                          Maximum {MAX_PLAYERS_PER_TEAM} players reached
                        </p>
                      )}

                      <div className="mt-6 pt-4 border-t border-slate-500">
                        <h4 className="font-semibold text-white mb-3">Add Custom Player</h4>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Player name"
                            value={customPlayerName}
                            onChange={(e) => setCustomPlayerName(e.target.value)}
                            className="flex-1 px-3 py-2 bg-slate-600 border border-slate-500 text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            disabled={savingPlayer || currentSquadSize >= MAX_PLAYERS_PER_TEAM}
                          />
                          <select
                            value={customPlayerRole}
                            onChange={(e) => setCustomPlayerRole(e.target.value)}
                            className="px-3 py-2 bg-slate-600 border border-slate-500 text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            disabled={savingPlayer || currentSquadSize >= MAX_PLAYERS_PER_TEAM}
                          >
                            <option value="Forward">Forward</option>
                            <option value="Midfielder">Midfielder</option>
                            <option value="Defender">Defender</option>
                            <option value="Goalkeeper">Goalkeeper</option>
                          </select>
                          <button
                            onClick={() => addCustomPlayer(team.id)}
                            disabled={savingPlayer || currentSquadSize >= MAX_PLAYERS_PER_TEAM}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-600 transition-colors"
                          >
                            {savingPlayer ? '...' : 'Add'}
                          </button>
                        </div>
                      </div>

                      <h4 className="font-semibold text-white mb-3 mt-6">Current Squad ({currentSquadSize})</h4>
                      {currentSquadSize === 0 ? (
                        <p className="text-gray-400 text-sm italic">No players in squad yet</p>
                      ) : (
                        <div className="space-y-2">
                          {(squadPlayers[team.id] || []).map((squadPlayer, index) => (
                            <div
                              key={squadPlayer.id}
                              className="flex items-center justify-between bg-slate-600 px-4 py-3 rounded-lg hover:bg-slate-500 transition-colors"
                            >
                              <div className="flex items-center gap-3">
                                <span className="text-gray-400 text-sm w-6">{index + 1}.</span>
                                <div>
                                  <span className="font-medium text-white">{squadPlayer.player.player_name}</span>
                                  <span className="ml-3 text-sm text-gray-400">({squadPlayer.player.role})</span>
                                </div>
                              </div>
                              <button
                                onClick={() => removePlayerFromSquad(team.id, squadPlayer.id)}
                                disabled={savingPlayer}
                                className="text-red-400 hover:text-red-300 disabled:text-gray-500 transition-colors"
                                title="Remove from squad"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
