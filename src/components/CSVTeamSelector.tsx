import { useState, useEffect } from 'react';
import { Search, Plus, CheckCircle2 } from 'lucide-react';
import {
  getCricketTeams,
  getFootballTeams,
  getBasketballTeams,
  getCricketPlayersByTeam,
  getFootballPlayersByTeam,
  getBasketballPlayersByTeam
} from '../lib/csvParsers';
import { supabase } from '../lib/supabase';

interface CSVTeamSelectorProps {
  sport: string;
  section: string;
  onTeamCreated: () => void;
}

export default function CSVTeamSelector({ sport, section, onTeamCreated }: CSVTeamSelectorProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [availableTeams, setAvailableTeams] = useState<string[]>([]);
  const [filteredTeams, setFilteredTeams] = useState<string[]>([]);
  const [selectedTeamName, setSelectedTeamName] = useState<string | null>(null);
  const [players, setPlayers] = useState<any[]>([]);
  const [selectedPlayers, setSelectedPlayers] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadAvailableTeams();
  }, [sport]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredTeams(availableTeams);
    } else {
      const filtered = availableTeams.filter(team =>
        team.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredTeams(filtered);
    }
  }, [searchQuery, availableTeams]);

  const loadAvailableTeams = () => {
    let teams: string[] = [];
    if (sport === 'Cricket') {
      teams = getCricketTeams();
    } else if (sport === 'Football') {
      teams = getFootballTeams();
    } else if (sport === 'Basketball') {
      teams = getBasketballTeams();
    }
    setAvailableTeams(teams);
    setFilteredTeams(teams);
  };

  const loadPlayersForTeam = async (teamName: string) => {
    setLoading(true);
    setSelectedTeamName(teamName);
    setSelectedPlayers(new Set());

    let loadedPlayers: any[] = [];
    if (sport === 'Cricket') {
      loadedPlayers = getCricketPlayersByTeam(teamName);
    } else if (sport === 'Football') {
      loadedPlayers = getFootballPlayersByTeam(teamName);
    } else if (sport === 'Basketball') {
      loadedPlayers = getBasketballPlayersByTeam(teamName);
    }

    setPlayers(loadedPlayers);
    const defaultCount = sport === 'Basketball' ? 5 : 11;
    const defaultSelection = new Set(
      loadedPlayers.slice(0, defaultCount).map((_, idx) => idx)
    );
    setSelectedPlayers(defaultSelection);
    setLoading(false);
  };

  const togglePlayer = (index: number) => {
    const newSelection = new Set(selectedPlayers);
    if (newSelection.has(index)) {
      newSelection.delete(index);
    } else {
      newSelection.add(index);
    }
    setSelectedPlayers(newSelection);
  };

  const saveTeamAndSquad = async () => {
    if (!selectedTeamName || selectedPlayers.size === 0) return;

    setSaving(true);
    setMessage('');

    try {
      const { data: sportData } = await supabase
        .from('sports')
        .select('id')
        .eq('name', sport)
        .single();

      if (!sportData) throw new Error('Sport not found');

      const { data: existingTeam } = await supabase
        .from('teams')
        .select('id')
        .eq('name', selectedTeamName)
        .eq('sport_id', sportData.id)
        .eq('section', section)
        .maybeSingle();

      let teamId: string;

      if (existingTeam) {
        teamId = existingTeam.id;
        await supabase
          .from('squad_assignments')
          .delete()
          .eq('team_id', teamId);
      } else {
        const { data: newTeam, error: teamError } = await supabase
          .from('teams')
          .insert({
            name: selectedTeamName,
            section,
            sport_id: sportData.id,
            country: section.includes('international') ? selectedTeamName : null,
            created_by: 'csv'
          })
          .select()
          .single();

        if (teamError) throw teamError;
        teamId = newTeam.id;
      }

      const selectedPlayerList = Array.from(selectedPlayers)
        .map(idx => players[idx])
        .filter(Boolean);

      for (const player of selectedPlayerList) {
        const playerName = player.name || player.fullName || `${player.firstName} ${player.lastName}`;

        const { data: existingPlayer } = await supabase
          .from('players')
          .select('id')
          .eq('player_name', playerName)
          .eq('sport', sport)
          .maybeSingle();

        let playerId: string;

        if (existingPlayer) {
          playerId = existingPlayer.id;
        } else {
          const { data: newPlayer, error: playerError } = await supabase
            .from('players')
            .insert({
              player_id: Math.floor(Math.random() * 1000000),
              player_name: playerName,
              sport,
              country_id: null,
              batting_style: player.positions || player.position || null,
              bowling_style: null
            })
            .select()
            .single();

          if (playerError) throw playerError;
          playerId = newPlayer.id;
        }

        await supabase
          .from('squad_assignments')
          .insert({
            team_id: teamId,
            player_id: playerId
          });
      }

      setMessage(`Successfully saved ${selectedTeamName} with ${selectedPlayers.size} players!`);
      setSelectedTeamName(null);
      setPlayers([]);
      setSelectedPlayers(new Set());
      setSearchQuery('');
      onTeamCreated();

      setTimeout(() => setMessage(''), 3000);
    } catch (error: any) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const requiredPlayers = sport === 'Basketball' ? 5 : 11;

  return (
    <div className="space-y-4">
      {message && (
        <div className={`px-4 py-3 rounded-lg text-sm ${
          message.startsWith('Error')
            ? 'bg-red-500/10 border border-red-500 text-red-500'
            : 'bg-emerald-500/10 border border-emerald-500 text-emerald-500'
        }`}>
          {message}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Search CSV Teams
        </label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${sport} teams...`}
            className="w-full pl-10 pr-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {!selectedTeamName ? (
        <div className="max-h-96 overflow-y-auto space-y-2">
          {filteredTeams.length === 0 ? (
            <p className="text-slate-400 text-center py-8">
              {searchQuery ? 'No teams found' : 'No teams available'}
            </p>
          ) : (
            filteredTeams.map((team) => (
              <button
                key={team}
                onClick={() => loadPlayersForTeam(team)}
                className="w-full text-left px-4 py-3 bg-slate-700 hover:bg-slate-600 border border-slate-600 rounded-lg text-white transition-colors flex items-center justify-between"
              >
                <span className="font-medium">{team}</span>
                <Plus className="w-5 h-5 text-emerald-400" />
              </button>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white">
              {selectedTeamName} - Select Squad
            </h3>
            <button
              onClick={() => {
                setSelectedTeamName(null);
                setPlayers([]);
                setSelectedPlayers(new Set());
              }}
              className="text-slate-400 hover:text-white text-sm"
            >
              Cancel
            </button>
          </div>

          <p className="text-sm text-slate-400">
            Select {requiredPlayers} players for the squad (selected: {selectedPlayers.size})
          </p>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
            </div>
          ) : (
            <>
              <div className="max-h-96 overflow-y-auto space-y-2">
                {players.map((player, index) => {
                  const isSelected = selectedPlayers.has(index);
                  return (
                    <button
                      key={index}
                      onClick={() => togglePlayer(index)}
                      className={`w-full text-left px-4 py-3 border rounded-lg transition-all flex items-center justify-between ${
                        isSelected
                          ? 'bg-emerald-500/20 border-emerald-500 text-white'
                          : 'bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600'
                      }`}
                    >
                      <div>
                        <p className="font-medium">
                          {player.name || player.fullName || `${player.firstName} ${player.lastName}`}
                        </p>
                        {sport === 'Cricket' && (
                          <p className="text-xs opacity-75">
                            Runs: {player.runs}, Avg: {player.average?.toFixed(2)}, SR: {player.strikeRate?.toFixed(2)}
                          </p>
                        )}
                        {sport === 'Football' && (
                          <p className="text-xs opacity-75">
                            Rating: {player.overallRating}, Position: {player.positions}
                          </p>
                        )}
                        {sport === 'Basketball' && (
                          <p className="text-xs opacity-75">
                            Position: {player.position}, Team: {player.teamAbbreviation}
                          </p>
                        )}
                      </div>
                      {isSelected && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={saveTeamAndSquad}
                disabled={saving || selectedPlayers.size === 0}
                className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-medium py-3 px-4 rounded-lg transition-colors"
              >
                {saving ? 'Saving...' : `Save Team with ${selectedPlayers.size} Players`}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
