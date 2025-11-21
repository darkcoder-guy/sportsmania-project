import { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { supabase, Player } from '../lib/supabase';

interface PlayerSearchProps {
  onSelectPlayer: (player: Player) => void;
  selectedPlayerIds: string[];
}

export function PlayerSearch({ onSelectPlayer, selectedPlayerIds }: PlayerSearchProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const searchPlayers = async () => {
      if (searchTerm.length < 2) {
        setPlayers([]);
        return;
      }

      setLoading(true);
      const { data, error } = await supabase
        .from('players')
        .select('*')
        .ilike('player_name', `%${searchTerm}%`)
        .limit(50);

      if (!error && data) {
        setPlayers(data);
      }
      setLoading(false);
    };

    const debounce = setTimeout(searchPlayers, 300);
    return () => clearTimeout(debounce);
  }, [searchTerm]);

  return (
    <div className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          placeholder="Search players by name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {searchTerm.length >= 2 && (
        <div className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-lg shadow-lg max-h-96 overflow-y-auto">
          {loading ? (
            <div className="p-4 text-center text-gray-500">Searching...</div>
          ) : players.length === 0 ? (
            <div className="p-4 text-center text-gray-500">No players found</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {players.map((player) => {
                const isSelected = selectedPlayerIds.includes(player.id);
                return (
                  <button
                    key={player.id}
                    onClick={() => !isSelected && onSelectPlayer(player)}
                    disabled={isSelected}
                    className={`w-full p-4 text-left hover:bg-blue-50 transition-colors flex items-center gap-4 ${
                      isSelected ? 'opacity-50 cursor-not-allowed bg-gray-50' : ''
                    }`}
                  >
                    {player.image_url ? (
                      <img
                        src={player.image_url}
                        alt={player.player_name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-semibold">
                        {player.player_name.charAt(0)}
                      </div>
                    )}
                    <div className="flex-1">
                      <div className="font-semibold text-gray-900">{player.player_name}</div>
                      <div className="text-sm text-gray-600">
                        {player.batting_style && <span>{player.batting_style}</span>}
                        {player.bowling_style && <span> • {player.bowling_style}</span>}
                      </div>
                    </div>
                    {isSelected && (
                      <span className="text-sm text-gray-500 font-medium">Selected</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
