import { useState, useEffect } from 'react';
import { X, Check, Search, Users } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Player {
  id: string;
  player_name: string;
  batting_style: string | null;
  bowling_style: string | null;
  country_id: number | null;
  image_url: string | null;
}

interface PlayerSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  teamId: string;
  teamName: string;
  onSave: (selectedPlayerIds: string[]) => void;
}

export default function PlayerSelectionModal({
  isOpen,
  onClose,
  teamId,
  teamName,
  onSave
}: PlayerSelectionModalProps) {
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen && teamId) {
      fetchTeamPlayers();
      fetchExistingSquad();
    }
  }, [isOpen, teamId]);

  const fetchTeamPlayers = async () => {
    setLoading(true);
    try {
      const { data: teamMembersData, error: teamError } = await supabase
        .from('team_members')
        .select('player_id')
        .eq('team_id', teamId);

      if (teamError) throw teamError;

      const playerIds = teamMembersData?.map(tm => tm.player_id) || [];

      if (playerIds.length === 0) {
        setAllPlayers([]);
        setLoading(false);
        return;
      }

      const { data: playersData, error: playersError } = await supabase
        .from('players')
        .select('id, player_name, batting_style, bowling_style, country_id, image_url')
        .in('id', playerIds)
        .order('player_name');

      if (playersError) throw playersError;

      setAllPlayers(playersData || []);
    } catch (error) {
      console.error('Error fetching players:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchExistingSquad = async () => {
    try {
      const { data, error } = await supabase
        .from('squad_assignments')
        .select('player_id')
        .eq('team_id', teamId);

      if (error) throw error;

      setSelectedPlayers(data?.map(s => s.player_id) || []);
    } catch (error) {
      console.error('Error fetching existing squad:', error);
    }
  };

  const togglePlayer = (playerId: string) => {
    if (selectedPlayers.includes(playerId)) {
      setSelectedPlayers(selectedPlayers.filter(id => id !== playerId));
    } else {
      setSelectedPlayers([...selectedPlayers, playerId]);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      await supabase
        .from('squad_assignments')
        .delete()
        .eq('team_id', teamId);

      if (selectedPlayers.length > 0) {
        const assignments = selectedPlayers.map(playerId => ({
          team_id: teamId,
          player_id: playerId,
          assigned_by: userData.user.id
        }));

        const { error: insertError } = await supabase
          .from('squad_assignments')
          .insert(assignments);

        if (insertError) throw insertError;
      }

      onSave(selectedPlayers);
      onClose();
    } catch (error) {
      console.error('Error saving squad:', error);
      alert('Failed to save squad. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const filteredPlayers = allPlayers.filter(player =>
    player.player_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-slate-700">
          <div>
            <h3 className="text-2xl font-bold text-white flex items-center gap-2">
              <Users className="w-6 h-6" />
              Select Squad for {teamName}
            </h3>
            <p className="text-sm text-slate-400 mt-1">
              Choose players for this team ({selectedPlayers.length} selected)
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-4 flex-1 overflow-hidden flex flex-col">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search players..."
              className="w-full pl-10 pr-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-slate-400">Loading players...</div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-2">
              {filteredPlayers.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  No players available for this team
                </div>
              ) : (
                filteredPlayers.map(player => (
                  <button
                    key={player.id}
                    onClick={() => togglePlayer(player.id)}
                    className={`w-full p-4 rounded-lg border transition-all text-left ${
                      selectedPlayers.includes(player.id)
                        ? 'bg-blue-900/30 border-blue-600'
                        : 'bg-slate-900 border-slate-700 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-white font-medium">{player.player_name}</span>
                          {selectedPlayers.includes(player.id) && (
                            <Check className="w-5 h-5 text-blue-400" />
                          )}
                        </div>
                        <div className="text-sm text-slate-400 mt-1 space-y-0.5">
                          {player.batting_style && (
                            <div>Batting: {player.batting_style}</div>
                          )}
                          {player.bowling_style && (
                            <div>Bowling: {player.bowling_style}</div>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="p-6 border-t border-slate-700 flex items-center justify-between">
          <div className="text-sm text-slate-400">
            {selectedPlayers.length} player{selectedPlayers.length !== 1 ? 's' : ''} selected
          </div>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-6 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Saving...' : 'Save Squad'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
