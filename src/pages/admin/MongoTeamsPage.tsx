import { useState, useEffect } from 'react';
import { Users, Plus, Trash2, Search } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

interface Player {
  _id?: string;
  name: string;
  role: 'Batsman' | 'Bowler' | 'All-Rounder' | 'Wicket-Keeper';
}

interface Team {
  _id: string;
  name: string;
  level: 'international_t20' | 'college_cricket';
  sport: string;
  players: Player[];
  createdAt: string;
}

export default function MongoTeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [level, setLevel] = useState<'international_t20' | 'college_cricket'>('college_cricket');
  const [searchQuery, setSearchQuery] = useState('');

  const [newTeam, setNewTeam] = useState({
    name: '',
    level: 'college_cricket' as 'international_t20' | 'college_cricket',
    players: [] as Player[]
  });

  const [newPlayer, setNewPlayer] = useState({
    name: '',
    role: 'Batsman' as Player['role']
  });

  useEffect(() => {
    fetchTeams();
  }, [level]);

  const fetchTeams = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/teams?sport=Cricket&level=${level}`);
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
    try {
      const response = await fetch(`${API_URL}/api/teams`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newTeam,
          sport: 'Cricket'
        })
      });

      const data = await response.json();
      if (data.success) {
        setTeams([...teams, data.data]);
        setNewTeam({ name: '', level: 'college_cricket', players: [] });
        setShowCreateForm(false);
        alert('Team created successfully!');
      }
    } catch (error) {
      console.error('Error creating team:', error);
      alert('Failed to create team');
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

  const addPlayerToNewTeam = () => {
    if (!newPlayer.name) {
      alert('Please enter player name');
      return;
    }

    setNewTeam({
      ...newTeam,
      players: [...newTeam.players, { ...newPlayer }]
    });

    setNewPlayer({ name: '', role: 'Batsman' });
  };

  const removePlayerFromNewTeam = (index: number) => {
    setNewTeam({
      ...newTeam,
      players: newTeam.players.filter((_, i) => i !== index)
    });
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
            MongoDB Teams (Cricket)
          </h2>
          <p className="text-gray-600 mt-1">Manage cricket teams stored in MongoDB</p>
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Create Team
        </button>
      </div>

      <div className="flex gap-4">
        <div className="flex gap-2">
          <button
            onClick={() => setLevel('international_t20')}
            className={`px-4 py-2 rounded-lg font-medium ${
              level === 'international_t20'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            International T20
          </button>
          <button
            onClick={() => setLevel('college_cricket')}
            className={`px-4 py-2 rounded-lg font-medium ${
              level === 'college_cricket'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            College Cricket
          </button>
        </div>

        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search teams..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg"
          />
        </div>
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
                value={newTeam.name}
                onChange={(e) => setNewTeam({ ...newTeam, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Level *
              </label>
              <select
                value={newTeam.level}
                onChange={(e) => setNewTeam({ ...newTeam, level: e.target.value as any })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              >
                <option value="college_cricket">College Cricket</option>
                <option value="international_t20">International T20</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Players (Optional)
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="Player name"
                  value={newPlayer.name}
                  onChange={(e) => setNewPlayer({ ...newPlayer, name: e.target.value })}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
                />
                <select
                  value={newPlayer.role}
                  onChange={(e) => setNewPlayer({ ...newPlayer, role: e.target.value as Player['role'] })}
                  className="px-3 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="Batsman">Batsman</option>
                  <option value="Bowler">Bowler</option>
                  <option value="All-Rounder">All-Rounder</option>
                  <option value="Wicket-Keeper">Wicket-Keeper</option>
                </select>
                <button
                  type="button"
                  onClick={addPlayerToNewTeam}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Add
                </button>
              </div>

              {newTeam.players.length > 0 && (
                <div className="space-y-1 mt-2">
                  {newTeam.players.map((player, index) => (
                    <div key={index} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded">
                      <span className="text-sm">
                        {player.name} - <span className="text-gray-600">{player.role}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => removePlayerFromNewTeam(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Create Team
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setNewTeam({ name: '', level: 'college_cricket', players: [] });
                }}
                className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading teams...</p>
        </div>
      ) : filteredTeams.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No teams found. Create your first team!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTeams.map((team) => (
            <div key={team._id} className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{team.name}</h3>
                  <p className="text-sm text-gray-600 capitalize">
                    {team.level.replace('_', ' ')}
                  </p>
                </div>
                <button
                  onClick={() => deleteTeam(team._id)}
                  className="text-red-600 hover:text-red-800"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-1">
                <p className="text-sm font-medium text-gray-700">
                  Players: {team.players.length}
                </p>
                {team.players.slice(0, 3).map((player, idx) => (
                  <div key={idx} className="text-xs text-gray-600 pl-2">
                    • {player.name} ({player.role})
                  </div>
                ))}
                {team.players.length > 3 && (
                  <p className="text-xs text-gray-500 pl-2">
                    + {team.players.length - 3} more
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
