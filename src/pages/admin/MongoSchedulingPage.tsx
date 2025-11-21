import { useState, useEffect } from 'react';
import { Calendar, Play, Trash2, CheckSquare } from 'lucide-react';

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

export default function MongoSchedulingPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);
  const [level, setLevel] = useState<'international_t20' | 'college_cricket'>('college_cricket');
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchTeams();
    fetchMatches();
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

  const fetchMatches = async () => {
    try {
      const response = await fetch(`${API_URL}/api/schedule/matches?sport=Cricket&level=${level}`);
      const data = await response.json();
      if (data.success) {
        setMatches(data.data);
      }
    } catch (error) {
      console.error('Error fetching matches:', error);
    }
  };

  const toggleTeamSelection = (teamId: string) => {
    setSelectedTeamIds(prev =>
      prev.includes(teamId)
        ? prev.filter(id => id !== teamId)
        : [...prev, teamId]
    );
  };

  const generateRoundRobin = async () => {
    if (selectedTeamIds.length < 2) {
      alert('Please select at least 2 teams');
      return;
    }

    setGenerating(true);
    try {
      const response = await fetch(`${API_URL}/api/schedule/round-robin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamIds: selectedTeamIds,
          level,
          startDate: new Date().toISOString()
        })
      });

      const data = await response.json();
      if (data.success) {
        alert(`${data.count} matches scheduled successfully!`);
        setSelectedTeamIds([]);
        fetchMatches();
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

  const selectAllTeams = () => {
    setSelectedTeamIds(teams.map(t => t._id));
  };

  const clearSelection = () => {
    setSelectedTeamIds([]);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Calendar className="w-8 h-8 text-blue-600" />
          MongoDB Round-Robin Scheduling
        </h2>
        <p className="text-gray-600 mt-1">Generate matches from MongoDB teams</p>
      </div>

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

      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">
            Select Teams ({selectedTeamIds.length} selected)
          </h3>
          <div className="flex gap-2">
            <button
              onClick={selectAllTeams}
              className="px-3 py-1 text-sm bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
            >
              Select All
            </button>
            <button
              onClick={clearSelection}
              className="px-3 py-1 text-sm bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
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
          <div className="text-center py-8 text-gray-500">
            No teams available. Create teams first in the MongoDB Teams page.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-64 overflow-y-auto">
            {teams.map((team) => (
              <button
                key={team._id}
                onClick={() => toggleTeamSelection(team._id)}
                className={`p-3 rounded-lg border-2 text-left transition-all ${
                  selectedTeamIds.includes(team._id)
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-start gap-2">
                  {selectedTeamIds.includes(team._id) && (
                    <CheckSquare className="w-5 h-5 text-blue-600 flex-shrink-0" />
                  )}
                  <div>
                    <div className="font-medium text-gray-900">{team.name}</div>
                    <div className="text-xs text-gray-600">
                      {team.players.length} players
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        <div className="mt-6">
          <button
            onClick={generateRoundRobin}
            disabled={selectedTeamIds.length < 2 || generating}
            className="w-full px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {generating ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                Generating...
              </>
            ) : (
              <>
                <Play className="w-5 h-5" />
                Generate Round-Robin Schedule
              </>
            )}
          </button>
          {selectedTeamIds.length < 2 && (
            <p className="text-sm text-red-600 mt-2 text-center">
              Select at least 2 teams to generate schedule
            </p>
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">
          Generated Matches ({matches.length})
        </h3>

        {matches.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No matches scheduled yet. Select teams and generate a schedule above.
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {matches.map((match) => (
              <div
                key={match._id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200"
              >
                <div className="flex-1">
                  <div className="font-medium text-gray-900">
                    {match.teamA.name} vs {match.teamB.name}
                  </div>
                  <div className="text-sm text-gray-600">
                    {new Date(match.date).toLocaleDateString()} at {match.time}
                  </div>
                  <div className="text-xs text-gray-500 capitalize">
                    {match.status}
                  </div>
                </div>
                <button
                  onClick={() => deleteMatch(match._id)}
                  className="text-red-600 hover:text-red-800"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
