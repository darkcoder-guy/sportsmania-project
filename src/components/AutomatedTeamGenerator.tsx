import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { supabase, Player } from '../lib/supabase';

interface AutomatedTeamGeneratorProps {
  onTeamCreated: () => void;
  onClose: () => void;
}

export function AutomatedTeamGenerator({ onTeamCreated, onClose }: AutomatedTeamGeneratorProps) {
  const [teamCount, setTeamCount] = useState(2);
  const [playersPerTeam, setPlayersPerTeam] = useState(11);
  const [balanceBy, setBalanceBy] = useState<'country' | 'style'>('style');
  const [generating, setGenerating] = useState(false);

  const generateTeams = async () => {
    setGenerating(true);
    try {
      const { data: allPlayers, error: playersError } = await supabase
        .from('players')
        .select('*')
        .not('player_name', 'is', null)
        .limit(1000);

      if (playersError) throw playersError;
      if (!allPlayers || allPlayers.length < teamCount * playersPerTeam) {
        alert('Not enough players in database to generate teams');
        return;
      }

      const shuffled = [...allPlayers].sort(() => Math.random() - 0.5);

      const teams: Player[][] = Array.from({ length: teamCount }, () => []);

      if (balanceBy === 'country') {
        const playersByCountry = new Map<number, Player[]>();
        shuffled.forEach((player) => {
          const country = player.country_id || 0;
          if (!playersByCountry.has(country)) {
            playersByCountry.set(country, []);
          }
          playersByCountry.get(country)!.push(player);
        });

        let teamIndex = 0;
        for (const countryPlayers of playersByCountry.values()) {
          for (const player of countryPlayers) {
            if (teams[teamIndex].length < playersPerTeam) {
              teams[teamIndex].push(player);
              if (teams[teamIndex].length === playersPerTeam) {
                teamIndex++;
                if (teamIndex >= teamCount) break;
              }
            }
          }
          if (teamIndex >= teamCount) break;
        }
      } else {
        const batsmen = shuffled.filter((p) => p.batting_style && !p.bowling_style);
        const bowlers = shuffled.filter((p) => p.bowling_style && !p.batting_style);
        const allRounders = shuffled.filter((p) => p.batting_style && p.bowling_style);
        const others = shuffled.filter((p) => !p.batting_style && !p.bowling_style);

        const allCategories = [
          ...batsmen,
          ...bowlers,
          ...allRounders,
          ...others,
        ].sort(() => Math.random() - 0.5);

        let playerIndex = 0;
        for (let i = 0; i < teamCount; i++) {
          for (let j = 0; j < playersPerTeam && playerIndex < allCategories.length; j++) {
            teams[i].push(allCategories[playerIndex++]);
          }
        }
      }

      for (let i = 0; i < teams.length; i++) {
        if (teams[i].length > 0) {
          const { data: team, error: teamError } = await supabase
            .from('teams')
            .insert({
              name: `Auto Team ${i + 1}`,
              description: `Automatically generated team (balanced by ${balanceBy})`,
              created_by: 'auto',
            })
            .select()
            .single();

          if (teamError) throw teamError;

          const teamMembers = teams[i].map((player, index) => ({
            team_id: team.id,
            player_id: player.id,
            position: index + 1,
          }));

          const { error: membersError } = await supabase
            .from('team_members')
            .insert(teamMembers);

          if (membersError) throw membersError;
        }
      }

      onTeamCreated();
      onClose();
    } catch (error) {
      console.error('Error generating teams:', error);
      alert('Failed to generate teams. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sparkles className="w-6 h-6 text-amber-500" />
            <h2 className="text-2xl font-bold text-gray-900">Generate Teams Automatically</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-gray-600" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Number of Teams
            </label>
            <input
              type="number"
              value={teamCount}
              onChange={(e) => setTeamCount(Math.max(1, parseInt(e.target.value) || 1))}
              min="1"
              max="10"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Players Per Team
            </label>
            <input
              type="number"
              value={playersPerTeam}
              onChange={(e) => setPlayersPerTeam(Math.max(1, parseInt(e.target.value) || 1))}
              min="1"
              max="15"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Balance Strategy
            </label>
            <div className="space-y-2">
              <label className="flex items-center gap-3 p-3 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="radio"
                  name="balance"
                  value="style"
                  checked={balanceBy === 'style'}
                  onChange={() => setBalanceBy('style')}
                  className="w-4 h-4 text-amber-500"
                />
                <div>
                  <div className="font-medium text-gray-900">Playing Style</div>
                  <div className="text-sm text-gray-600">Balance batsmen, bowlers, and all-rounders</div>
                </div>
              </label>
              <label className="flex items-center gap-3 p-3 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="radio"
                  name="balance"
                  value="country"
                  checked={balanceBy === 'country'}
                  onChange={() => setBalanceBy('country')}
                  className="w-4 h-4 text-amber-500"
                />
                <div>
                  <div className="font-medium text-gray-900">Country Distribution</div>
                  <div className="text-sm text-gray-600">Mix players from different countries</div>
                </div>
              </label>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <p className="text-sm text-amber-800">
              This will create {teamCount} team{teamCount > 1 ? 's' : ''} with {playersPerTeam} players each,
              balanced by {balanceBy === 'style' ? 'playing style' : 'country distribution'}.
            </p>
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
            onClick={generateTeams}
            disabled={generating}
            className="px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-lg hover:from-amber-600 hover:to-orange-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium"
          >
            <Sparkles className="w-5 h-5" />
            {generating ? 'Generating...' : 'Generate Teams'}
          </button>
        </div>
      </div>
    </div>
  );
}
