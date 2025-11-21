import { useState, useEffect } from 'react';
import { Users, Plus, Trash2, Search, ChevronDown, ChevronUp, UserPlus } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

interface Player {
  _id?: string;
  name: string;
  role: 'Batsman' | 'Bowler' | 'All-Rounder' | 'Wicket-Keeper';
}

interface Team {
  _id: string;
  name: string;
  level: string;
  sport: string;
  players: Player[];
  createdAt: string;
}

export default function CollegeCricketTeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [creating, setCreating] = useState(false);
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);
  const [newPlayer, setNewPlayer] = useState({ name: '', role: 'Batsman' as Player['role'] });
  const [savingSquad, setSavingSquad] = useState(false);

  useEffect(() => {
    fetchTeams();
  }, []);

  const fetchTeams = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/teams?sport=Cricket&level=college_cricket`);
      const data = await response.json();
      if (data.success) {
        setTeams(data.data);
      }
    } catch (error) {
      console.error('Error fetching teams:', error);
    } finally {
      setLoading(false);
    }
  };

  const createTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) {
      alert('Please enter a team name');
      return;
    }

    setCreating(true);
    try {
      const response = await fetch(`${API_URL}/api/teams`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newTeamName,
          level: 'college_cricket',
          sport: 'Cricket',
          players: []
        })
      });

      const data = await response.json();
      if (data.success) {
        setTeams([...teams, data.data]);
        setNewTeamName('');
        setShowCreateForm(false);
        alert('Team created successfully!');
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (error) {
      console.error('Error creating team:', error);
      alert('Failed to create team');
    } finally {
      setCreating(false);
    }
  };

  const deleteTeam = async (id: string) => {
    if (!confirm('Delete this team?')) return;

    try {
      const response = await fetch(`${API_URL}/api/teams/${id}`, {
        method: 'DELETE'
      });

      const data = await response.json();
      if (data.success) {
        setTeams(teams.filter(t => t._id !== id));
        alert('Team deleted successfully!');
      }
    } catch (error) {
      console.error('Error deleting team:', error);
    }
  };

  const addPlayerToTeam = async (teamId: string) => {
    if (!newPlayer.name.trim()) {
      alert('Please enter player name');
      return;
    }

    setSavingSquad(true);
    try {
      const team = teams.find(t => t._id === teamId);
      if (!team) return;

      const updatedPlayers = [...team.players, { ...newPlayer }];

      const response = await fetch(`${API_URL}/api/teams/${teamId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ players: updatedPlayers })
      });

      const data = await response.json();
      if (data.success) {
        setTeams(teams.map(t => t._id === teamId ? data.data : t));
        setNewPlayer({ name: '', role: 'Batsman' });
        alert('Player added successfully!');
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (error) {
      console.error('Error adding player:', error);
      alert('Failed to add player');
    } finally {
      setSavingSquad(false);
    }
  };

  const removePlayerFromTeam = async (teamId: string, playerIndex: number) => {
    if (!confirm('Remove this player?')) return;

    setSavingSquad(true);
    try {
      const team = teams.find(t => t._id === teamId);
      if (!team) return;

      const updatedPlayers = team.players.filter((_, i) => i !== playerIndex);

      const response = await fetch(`${API_URL}/api/teams/${teamId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ players: updatedPlayers })
      });

      const data = await response.json();
      if (data.success) {
        setTeams(teams.map(t => t._id === teamId ? data.data : t));
        alert('Player removed successfully!');
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (error) {
      console.error('Error removing player:', error);
      alert('Failed to remove player');
    } finally {
      setSavingSquad(false);
    }
  };

  const toggleExpand = (teamId: string) => {
    setExpandedTeamId(expandedTeamId === teamId ? null : teamId);
  };

  const filteredTeams = teams.filter(team =>
    team.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="w-8 h-8 text-blue-600" />
            College Cricket Teams
          </h2>
          <p className="text-gray-600 mt-1">Manage your college cricket teams and players</p>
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
        <div className="bg-white rounded-lg shadow-lg p-6 border-2 border-blue-500">
          <h3 className="text-xl font-bold mb-4">Create New Team</h3>
          <form onSubmit={createTeam} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Team Name *
              </label>
              <input
                type="text"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="e.g., Warriors CC"
                required
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={creating}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
              >
                {creating ? 'Creating...' : 'Create Team'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setNewTeamName('');
                }}
                className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          placeholder="Search teams..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading teams...</p>
        </div>
      ) : filteredTeams.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">
            {searchQuery ? 'No teams found matching your search.' : 'No teams yet. Create your first team!'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredTeams.map((team) => (
            <div key={team._id} className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-900">{team.name}</h3>
                    <p className="text-sm text-gray-600 mt-1">
                      Squad: {team.players.length} {team.players.length === 1 ? 'player' : 'players'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleExpand(team._id)}
                      className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2 transition-colors"
                    >
                      {expandedTeamId === team._id ? (
                        <>
                          <ChevronUp className="w-4 h-4" />
                          Hide Squad
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-4 h-4" />
                          Edit Squad
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => deleteTeam(team._id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete team"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {expandedTeamId === team._id && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <UserPlus className="w-5 h-5 text-blue-600" />
                      Add Player
                    </h4>
                    <div className="flex gap-2 mb-4">
                      <input
                        type="text"
                        placeholder="Player name"
                        value={newPlayer.name}
                        onChange={(e) => setNewPlayer({ ...newPlayer, name: e.target.value })}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        disabled={savingSquad}
                      />
                      <select
                        value={newPlayer.role}
                        onChange={(e) => setNewPlayer({ ...newPlayer, role: e.target.value as Player['role'] })}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        disabled={savingSquad}
                      >
                        <option value="Batsman">Batsman</option>
                        <option value="Bowler">Bowler</option>
                        <option value="All-Rounder">All-Rounder</option>
                        <option value="Wicket-Keeper">Wicket-Keeper</option>
                      </select>
                      <button
                        onClick={() => addPlayerToTeam(team._id)}
                        disabled={savingSquad}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
                      >
                        {savingSquad ? 'Adding...' : 'Add'}
                      </button>
                    </div>

                    <h4 className="font-semibold text-gray-900 mb-3">Current Squad ({team.players.length})</h4>
                    {team.players.length === 0 ? (
                      <p className="text-gray-500 text-sm italic">No players added yet</p>
                    ) : (
                      <div className="space-y-2">
                        {team.players.map((player, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between bg-gray-50 px-4 py-3 rounded-lg hover:bg-gray-100 transition-colors"
                          >
                            <div>
                              <span className="font-medium text-gray-900">{player.name}</span>
                              <span className="ml-3 text-sm text-gray-600">({player.role})</span>
                            </div>
                            <button
                              onClick={() => removePlayerFromTeam(team._id, index)}
                              disabled={savingSquad}
                              className="text-red-600 hover:text-red-800 disabled:text-gray-400 transition-colors"
                              title="Remove player"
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
          ))}
        </div>
      )}
    </div>
  );
}
