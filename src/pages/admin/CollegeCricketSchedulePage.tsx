import { useState, useEffect } from 'react';
import { Calendar, Play, Trash2, CheckSquare, Zap } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

interface Team {
  _id: string;
  name: string;
  level: string;
  players: any[];
}

interface Match {
  _id: string;
  teamA: { _id: string; name: string; level: string };
  teamB: { _id: string; name: string; level: string };
  date: string;
  time: string;
  status: string;
  sport: string;
}

type SchedulingMode = 'single' | 'batch';

export default function CollegeCricketSchedulePage() {
  const [schedulingMode, setSchedulingMode] = useState<SchedulingMode>('single');
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [team1Id, setTeam1Id] = useState('');
  const [team2Id, setTeam2Id] = useState('');
  const [matchDate, setMatchDate] = useState('');
  const [venue, setVenue] = useState('College Ground');
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadTeams();
    loadMatches();
  }, []);

  const loadTeams = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/teams?sport=Cricket&level=college_cricket`);
      const data = await response.json();
      if (data.success) {
        setTeams(data.data);
      }
    } catch (error) {
      console.error('Error loading teams:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMatches = async () => {
    try {
      const response = await fetch(`${API_URL}/api/schedule/matches?sport=Cricket&level=college_cricket`);
      const data = await response.json();
      if (data.success) {
        setMatches(data.data);
      }
    } catch (error) {
      console.error('Error loading matches:', error);
    }
  };

  const handleScheduleSingleMatch = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!team1Id || !team2Id) {
      alert('Please select both teams');
      return;
    }

    if (team1Id === team2Id) {
      alert('Please select different teams');
      return;
    }

    if (!matchDate) {
      alert('Please select a date');
      return;
    }

    setScheduling(true);
    setMessage('');

    try {
      const response = await fetch(`${API_URL}/api/schedule/single`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team1Id,
          team2Id,
          date: matchDate,
          venue,
          level: 'college_cricket',
          sport: 'Cricket'
        })
      });

      const data = await response.json();
      if (data.success) {
        setMessage('Match scheduled successfully!');
        setTeam1Id('');
        setTeam2Id('');
        setMatchDate('');
        setVenue('College Ground');
        loadMatches();
        setTimeout(() => setMessage(''), 3000);
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (error) {
      console.error('Error scheduling match:', error);
      alert('Failed to schedule match');
    } finally {
      setScheduling(false);
    }
  };

  const toggleTeamSelection = (teamId: string) => {
    setSelectedTeamIds(prev =>
      prev.includes(teamId)
        ? prev.filter(id => id !== teamId)
        : [...prev, teamId]
    );
  };

  const selectAllTeams = () => {
    setSelectedTeamIds(teams.map(t => t._id));
  };

  const clearSelection = () => {
    setSelectedTeamIds([]);
  };

  const generateRoundRobin = async () => {
    if (selectedTeamIds.length < 2) {
      alert('Please select at least 2 teams for round-robin scheduling');
      return;
    }

    setGenerating(true);
    setMessage('');

    try {
      const response = await fetch(`${API_URL}/api/schedule/round-robin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamIds: selectedTeamIds,
          level: 'college_cricket',
          startDate: new Date().toISOString()
        })
      });

      const data = await response.json();
      if (data.success) {
        setMessage(`✓ ${data.count} matches generated successfully!`);
        setSelectedTeamIds([]);
        loadMatches();
        setTimeout(() => setMessage(''), 5000);
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (error) {
      console.error('Error generating schedule:', error);
      alert('Failed to generate schedule');
    } finally {
      setGenerating(false);
    }
  };

  const deleteMatch = async (matchId: string) => {
    if (!confirm('Delete this match?')) return;

    try {
      const response = await fetch(`${API_URL}/api/schedule/matches/${matchId}`, {
        method: 'DELETE'
      });

      const data = await response.json();
      if (data.success) {
        setMatches(matches.filter(m => m._id !== matchId));
        alert('Match deleted successfully!');
      }
    } catch (error) {
      console.error('Error deleting match:', error);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Calendar className="w-8 h-8 text-blue-600" />
          College Cricket Scheduling
        </h2>
        <p className="text-gray-600 mt-1">Schedule matches between college cricket teams</p>
      </div>

      {message && (
        <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg">
          {message}
        </div>
      )}

      <div className="flex gap-2">
        <button
          onClick={() => setSchedulingMode('single')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            schedulingMode === 'single'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Single Match
        </button>
        <button
          onClick={() => setSchedulingMode('batch')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            schedulingMode === 'batch'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Batch
        </button>
      </div>

      {schedulingMode === 'single' && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Schedule Single Match</h3>
          <form onSubmit={handleScheduleSingleMatch} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Team 1 *
                </label>
                <select
                  value={team1Id}
                  onChange={(e) => setTeam1Id(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Select Team 1</option>
                  {teams.map((team) => (
                    <option key={team._id} value={team._id}>
                      {team.name} ({team.players.length} players)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Team 2 *
                </label>
                <select
                  value={team2Id}
                  onChange={(e) => setTeam2Id(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Select Team 2</option>
                  {teams.map((team) => (
                    <option key={team._id} value={team._id} disabled={team._id === team1Id}>
                      {team.name} ({team.players.length} players)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Match Date *
                </label>
                <input
                  type="date"
                  value={matchDate}
                  onChange={(e) => setMatchDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Venue
                </label>
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="College Ground"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={scheduling}
              className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-400 transition-colors flex items-center justify-center gap-2"
            >
              {scheduling ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Scheduling...
                </>
              ) : (
                <>
                  <Play className="w-5 h-5" />
                  Schedule Match
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {schedulingMode === 'batch' && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">
            Batch Scheduling - Round-Robin Tournament
          </h3>

          <div className="mb-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-gray-700">
                Select Teams ({selectedTeamIds.length} selected)
              </p>
              <div className="flex gap-2">
                <button
                  onClick={selectAllTeams}
                  className="px-3 py-1 text-sm bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-colors"
                >
                  Select All
                </button>
                <button
                  onClick={clearSelection}
                  className="px-3 py-1 text-sm bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-colors"
                >
                  Clear
                </button>
              </div>
            </div>

            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : teams.length === 0 ? (
              <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
                No teams available. Create teams first.
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-64 overflow-y-auto bg-gray-50 p-4 rounded-lg">
                {teams.map((team) => (
                  <button
                    key={team._id}
                    onClick={() => toggleTeamSelection(team._id)}
                    className={`p-3 rounded-lg border-2 text-left transition-all ${
                      selectedTeamIds.includes(team._id)
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {selectedTeamIds.includes(team._id) && (
                        <CheckSquare className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="font-medium text-gray-900">{team.name}</div>
                        <div className="text-xs text-gray-600 mt-1">
                          {team.players.length} players
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={generateRoundRobin}
            disabled={selectedTeamIds.length < 2 || generating}
            className="w-full px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:bg-gray-400 transition-colors flex items-center justify-center gap-2"
          >
            {generating ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                Generating...
              </>
            ) : (
              <>
                <Zap className="w-5 h-5" />
                Generate Round-Robin for Selected Teams
              </>
            )}
          </button>
          {selectedTeamIds.length < 2 && (
            <p className="text-sm text-red-600 mt-2 text-center">
              Select at least 2 teams to generate round-robin schedule
            </p>
          )}
        </div>
      )}

      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">
          Generated Fixtures ({matches.length})
        </h3>

        {matches.length === 0 ? (
          <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
            No matches scheduled yet. Create matches above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">#</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Team A</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Team B</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Date</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Time</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {matches.map((match, index) => (
                  <tr key={match._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-sm text-gray-900">{index + 1}</td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                      {match.teamA.name}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                      {match.teamB.name}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {formatDate(match.date)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{match.time}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800 capitalize">
                        {match.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => deleteMatch(match._id)}
                        className="text-red-600 hover:text-red-800 transition-colors"
                        title="Delete match"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
