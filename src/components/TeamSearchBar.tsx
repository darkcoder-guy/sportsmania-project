import { useState, useEffect } from 'react';
import { Search, X, Check } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Team {
  id: string;
  name: string;
  country: string | null;
  player_count?: number;
}

interface TeamSearchBarProps {
  sportId: string;
  section: string;
  onTeamsSelected: (teams: Team[]) => void;
  maxSelection?: number;
}

export default function TeamSearchBar({
  sportId,
  section,
  onTeamsSelected,
  maxSelection = 5
}: TeamSearchBarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [allTeams, setAllTeams] = useState<Team[]>([]);
  const [filteredTeams, setFilteredTeams] = useState<Team[]>([]);
  const [selectedTeams, setSelectedTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    fetchAllTeams();
  }, [sportId, section]);

  useEffect(() => {
    if (searchQuery.trim()) {
      const filtered = allTeams.filter(team =>
        team.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredTeams(filtered);
      setShowDropdown(true);
    } else {
      setFilteredTeams([]);
      setShowDropdown(false);
    }
  }, [searchQuery, allTeams]);

  const fetchAllTeams = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('teams')
        .select('id, name, country, sport_id, section')
        .eq('sport_id', sportId)
        .eq('section', section)
        .order('name');

      if (error) throw error;

      const teamsWithCount = await Promise.all(
        (data || []).map(async (team) => {
          const { count } = await supabase
            .from('team_members')
            .select('*', { count: 'exact', head: true })
            .eq('team_id', team.id);
          return { ...team, player_count: count || 0 };
        })
      );

      setAllTeams(teamsWithCount);
    } catch (error) {
      console.error('Error fetching teams:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTeam = (team: Team) => {
    if (selectedTeams.find(t => t.id === team.id)) {
      const newSelected = selectedTeams.filter(t => t.id !== team.id);
      setSelectedTeams(newSelected);
      onTeamsSelected(newSelected);
    } else {
      if (selectedTeams.length < maxSelection) {
        const newSelected = [...selectedTeams, team];
        setSelectedTeams(newSelected);
        onTeamsSelected(newSelected);
      }
    }
    setSearchQuery('');
    setShowDropdown(false);
  };

  const handleRemoveTeam = (teamId: string) => {
    const newSelected = selectedTeams.filter(t => t.id !== teamId);
    setSelectedTeams(newSelected);
    onTeamsSelected(newSelected);
  };

  const isTeamSelected = (teamId: string) => {
    return selectedTeams.some(t => t.id === teamId);
  };

  return (
    <div className="space-y-4">
      <div className="relative">
        <div className="flex items-center">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => searchQuery && setShowDropdown(true)}
            placeholder={`Search teams... (${selectedTeams.length}/${maxSelection} selected)`}
            className="w-full pl-10 pr-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={selectedTeams.length >= maxSelection}
          />
        </div>

        {showDropdown && filteredTeams.length > 0 && (
          <div className="absolute z-50 w-full mt-2 bg-slate-800 border border-slate-600 rounded-lg shadow-xl max-h-64 overflow-y-auto">
            {filteredTeams.map(team => (
              <button
                key={team.id}
                onClick={() => handleSelectTeam(team)}
                disabled={isTeamSelected(team.id) || (selectedTeams.length >= maxSelection && !isTeamSelected(team.id))}
                className={`w-full px-4 py-3 text-left hover:bg-slate-700 transition-colors flex items-center justify-between ${
                  isTeamSelected(team.id) ? 'bg-blue-900/30' : ''
                } ${selectedTeams.length >= maxSelection && !isTeamSelected(team.id) ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div>
                  <div className="text-white font-medium">{team.name}</div>
                  <div className="text-sm text-slate-400">
                    {team.player_count || 0} players available
                  </div>
                </div>
                {isTeamSelected(team.id) && (
                  <Check className="w-5 h-5 text-blue-400" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedTeams.length > 0 && (
        <div className="space-y-2">
          <div className="text-sm font-medium text-slate-300">
            Selected Teams ({selectedTeams.length}/{maxSelection})
          </div>
          <div className="flex flex-wrap gap-2">
            {selectedTeams.map(team => (
              <div
                key={team.id}
                className="flex items-center gap-2 px-3 py-2 bg-blue-900/30 border border-blue-700 rounded-lg"
              >
                <div>
                  <div className="text-white text-sm font-medium">{team.name}</div>
                  <div className="text-xs text-slate-400">{team.player_count || 0} players</div>
                </div>
                <button
                  onClick={() => handleRemoveTeam(team.id)}
                  className="ml-2 text-slate-400 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
