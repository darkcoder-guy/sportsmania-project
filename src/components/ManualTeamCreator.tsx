import { useState } from 'react';
import { Users, X, Save } from 'lucide-react';
import { Player, supabase } from '../lib/supabase';
import { PlayerSearch } from './PlayerSearch';

interface ManualTeamCreatorProps {
  onTeamCreated: () => void;
  onClose: () => void;
}

export function ManualTeamCreator({ onTeamCreated, onClose }: ManualTeamCreatorProps) {
  const [teamName, setTeamName] = useState('');
  const [teamDescription, setTeamDescription] = useState('');
  const [selectedPlayers, setSelectedPlayers] = useState<Player[]>([]);
  const [saving, setSaving] = useState(false);

  const handleSelectPlayer = (player: Player) => {
    if (selectedPlayers.length < 11) {
      setSelectedPlayers([...selectedPlayers, player]);
    }
  };

  const handleRemovePlayer = (playerId: string) => {
    setSelectedPlayers(selectedPlayers.filter((p) => p.id !== playerId));
  };

  const handleSaveTeam = async () => {
    if (!teamName.trim() || selectedPlayers.length === 0) return;

    setSaving(true);
    try {
      const { data: team, error: teamError } = await supabase
        .from('teams')
        .insert({
          name: teamName,
          description: teamDescription || null,
          created_by: 'manual',
        })
        .select()
        .single();

      if (teamError) throw teamError;

      const teamMembers = selectedPlayers.map((player, index) => ({
        team_id: team.id,
        player_id: player.id,
        position: index + 1,
      }));

      const { error: membersError } = await supabase
        .from('team_members')
        .insert(teamMembers);

      if (membersError) throw membersError;

      onTeamCreated();
      onClose();
    } catch (error) {
      console.error('Error creating team:', error);
      alert('Failed to create team. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Users className="w-6 h-6 text-blue-600" />
            <h2 className="text-2xl font-bold text-gray-900">Create Manual Team</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-gray-600" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Team Name *
              </label>
              <input
                type="text"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Enter team name..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Description
              </label>
              <textarea
                value={teamDescription}
                onChange={(e) => setTeamDescription(e.target.value)}
                placeholder="Enter team description..."
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Add Players ({selectedPlayers.length}/11)
              </label>
              <PlayerSearch
                onSelectPlayer={handleSelectPlayer}
                selectedPlayerIds={selectedPlayers.map((p) => p.id)}
              />
            </div>

            {selectedPlayers.length > 0 && (
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 mb-3">Selected Players</h3>
                <div className="grid grid-cols-1 gap-2">
                  {selectedPlayers.map((player, index) => (
                    <div
                      key={player.id}
                      className="bg-white rounded-lg p-3 flex items-center gap-3 shadow-sm"
                    >
                      <span className="text-sm font-bold text-gray-500 w-6">
                        #{index + 1}
                      </span>
                      {player.image_url ? (
                        <img
                          src={player.image_url}
                          alt={player.player_name}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-semibold text-sm">
                          {player.player_name.charAt(0)}
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="font-semibold text-gray-900 text-sm">
                          {player.player_name}
                        </div>
                        <div className="text-xs text-gray-600">
                          {player.batting_style || 'Unknown batting'}
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemovePlayer(player.id)}
                        className="p-1 hover:bg-red-50 rounded transition-colors"
                      >
                        <X className="w-4 h-4 text-red-600" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleSaveTeam}
            disabled={!teamName.trim() || selectedPlayers.length === 0 || saving}
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium"
          >
            <Save className="w-5 h-5" />
            {saving ? 'Saving...' : 'Save Team'}
          </button>
        </div>
      </div>
    </div>
  );
}
