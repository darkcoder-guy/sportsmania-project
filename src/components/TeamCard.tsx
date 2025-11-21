import { Trash2, Users } from 'lucide-react';
import { TeamWithPlayers } from '../lib/supabase';

interface TeamCardProps {
  team: TeamWithPlayers;
  onDelete: (teamId: string) => void;
}

export function TeamCard({ team, onDelete }: TeamCardProps) {
  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200 hover:shadow-xl transition-shadow">
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="text-2xl font-bold mb-2">{team.name}</h3>
            {team.description && (
              <p className="text-blue-100 text-sm">{team.description}</p>
            )}
          </div>
          <button
            onClick={() => onDelete(team.id)}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            title="Delete team"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm text-blue-100">
          <Users className="w-4 h-4" />
          <span>{team.players.length} players</span>
          <span className="mx-2">•</span>
          <span className="capitalize">{team.created_by} team</span>
        </div>
      </div>

      <div className="p-6">
        <div className="space-y-3">
          {team.players.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No players in this team
            </div>
          ) : (
            team.players.map((player, index) => (
              <div
                key={player.id}
                className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <span className="text-sm font-bold text-gray-500 w-8">
                  #{index + 1}
                </span>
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
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-gray-900 truncate">
                    {player.player_name}
                  </div>
                  <div className="text-sm text-gray-600 truncate">
                    {player.batting_style && <span>{player.batting_style}</span>}
                    {player.bowling_style && player.batting_style && <span> • </span>}
                    {player.bowling_style && <span>{player.bowling_style}</span>}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
