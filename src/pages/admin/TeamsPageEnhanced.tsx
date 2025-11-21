import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useAdminSport } from '../../contexts/AdminSportContext';
import { Plus, Trash2, Users as UsersIcon, Search, ChevronDown, ChevronUp, Globe, GraduationCap, Check, X } from 'lucide-react';

interface Team {
  id: string;
  name: string;
  section: string;
  country: string | null;
  created_at: string;
  player_count?: number;
  squad_count?: number;
  is_selected?: boolean;
}

interface Player {
  id: string;
  player_name: string;
  batting_style: string | null;
  bowling_style: string | null;
  country_id: number | null;
  image_url: string | null;
}

type Section = 'international_t20' | 'college_cricket' | 'international' | 'club';

const MAX_TEAM_SELECTION = 6;

export default function TeamsPageEnhanced() {
  const { user } = useAuth();
  const { selectedSport } = useAdminSport();
  const [activeSection, setActiveSection] = useState<Section>(
    selectedSport === 'Cricket' ? 'international_t20' : 'international'
  );
  const [teams, setTeams] = useState<Team[]>([]);
  const [filteredTeams, setFilteredTeams] = useState<Team[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamCountry, setTeamCountry] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);
  const [teamPlayers, setTeamPlayers] = useState<Player[]>([]);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([]);
  const [loadingPlayers, setLoadingPlayers] = useState(false);
  const [sportId, setSportId] = useState<string>('');

  const isInternationalSection = activeSection === 'international_t20' || activeSection === 'international';

  useEffect(() => {
    if (selectedSport === 'Cricket') {
      if (activeSection !== 'international_t20' && activeSection !== 'college_cricket') {
        setActiveSection('international_t20');
      }
    } else {
      if (activeSection !== 'international' && activeSection !== 'club') {
        setActiveSection('international');
      }
    }
  }, [selectedSport]);

  useEffect(() => {
    fetchTeams();
  }, [activeSection, selectedSport]);

  useEffect(() => {
    filterTeams();
  }, [searchQuery, teams]);

  const fetchTeams = async () => {
    setLoading(true);
    setExpandedTeamId(null);
    try {
      const { data: sportData } = await supabase
        .from('sports')
        .select('id')
        .eq('name', selectedSport)
        .single();

      if (!sportData) {
        setTeams([]);
        setFilteredTeams([]);
        setLoading(false);
        return;
      }

      setSportId(sportData.id);

      const { data, error } = await supabase
        .from('teams')
        .select('id, name, section, country, created_at, sport_id')
        .eq('sport_id', sportData.id)
        .eq('section', activeSection)
        .order('name');

      if (error) throw error;

      const teamsWithCounts = await Promise.all(
        (data || []).map(async (team) => {
          const { count: playerCount } = await supabase
            .from('team_members')
            .select('*', { count: 'exact', head: true })
            .eq('team_id', team.id);

          const { count: squadCount } = await supabase
            .from('squad_assignments')
            .select('*', { count: 'exact', head: true })
            .eq('team_id', team.id);

          const { data: selectionData } = await supabase
            .from('selected_teams')
            .select('id')
            .eq('team_id', team.id)
            .eq('section', activeSection)
            .maybeSingle();

          return {
            ...team,
            player_count: playerCount || 0,
            squad_count: squadCount || 0,
            is_selected: !!selectionData
          };
        })
      );

      setTeams(teamsWithCounts);
      setFilteredTeams(teamsWithCounts);
    } catch (err: any) {
      setError(err.message || 'Failed to load teams');
    } finally {
      setLoading(false);
    }
  };

  const filterTeams = () => {
    if (!searchQuery.trim()) {
      setFilteredTeams(teams);
      return;
    }

    const filtered = teams.filter(team =>
      team.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      team.country?.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredTeams(filtered);
  };

  const handleSelectTeamForTournament = async (team: Team) => {
    try {
      const selectedCount = teams.filter(t => t.is_selected).length;

      if (team.is_selected) {
        await supabase
          .from('selected_teams')
          .delete()
          .eq('team_id', team.id)
          .eq('section', activeSection);

        setSuccess(`${team.name} removed from tournament selection`);
      } else {
        if (selectedCount >= MAX_TEAM_SELECTION) {
          setError(`Maximum ${MAX_TEAM_SELECTION} teams can be selected for tournaments`);
          return;
        }

        await supabase
          .from('selected_teams')
          .insert({
            team_id: team.id,
            sport_id: sportId,
            section: activeSection,
            selected_by: user?.id
          });

        setSuccess(`${team.name} added to tournament selection`);
      }

      fetchTeams();
    } catch (err: any) {
      setError(err.message || 'Failed to toggle team selection');
    }
  };

  const handleExpandTeam = async (team: Team) => {
    if (expandedTeamId === team.id) {
      setExpandedTeamId(null);
      setTeamPlayers([]);
      setSelectedPlayerIds([]);
      return;
    }

    setExpandedTeamId(team.id);
    setLoadingPlayers(true);

    try {
      let playersData = [];

      if (isInternationalSection && team.country) {
        const { data, error } = await supabase
          .from('players')
          .select('id, player_name, batting_style, bowling_style, country_id, image_url')
          .ilike('player_name', `%${team.country.split(' ')[0]}%`)
          .order('player_name')
          .limit(100);

        if (!error && data && data.length === 0) {
          const countryMappings: Record<string, number> = {
            'India': 6,
            'Pakistan': 25,
            'England': 1,
            'Australia': 2,
            'South Africa': 3,
            'New Zealand': 5,
            'West Indies': 4,
            'Sri Lanka': 8,
            'Bangladesh': 25,
            'Afghanistan': 40
          };

          const countryId = countryMappings[team.country];
          if (countryId) {
            const { data: countryData } = await supabase
              .from('players')
              .select('id, player_name, batting_style, bowling_style, country_id, image_url')
              .eq('country_id', countryId)
              .order('player_name')
              .limit(200);
            playersData = countryData || [];
          }
        } else {
          playersData = data || [];
        }
      } else {
        const { data: teamMembersData } = await supabase
          .from('team_members')
          .select('player_id')
          .eq('team_id', team.id);

        const playerIds = teamMembersData?.map(tm => tm.player_id) || [];

        if (playerIds.length > 0) {
          const { data } = await supabase
            .from('players')
            .select('id, player_name, batting_style, bowling_style, country_id, image_url')
            .in('id', playerIds)
            .order('player_name');
          playersData = data || [];
        }
      }

      setTeamPlayers(playersData);

      const { data: squadData } = await supabase
        .from('squad_assignments')
        .select('player_id')
        .eq('team_id', team.id);

      setSelectedPlayerIds(squadData?.map(s => s.player_id) || []);
    } catch (err) {
      console.error('Error loading players:', err);
    } finally {
      setLoadingPlayers(false);
    }
  };

  const getSquadSizeLimit = () => {
    if (selectedSport === 'Cricket') return 11;
    if (selectedSport === 'Football') return 11;
    if (selectedSport === 'Basketball') return 5;
    return 15;
  };

  const togglePlayerSelection = (playerId: string) => {
    const squadLimit = getSquadSizeLimit();

    if (selectedPlayerIds.includes(playerId)) {
      setSelectedPlayerIds(selectedPlayerIds.filter(id => id !== playerId));
    } else {
      if (selectedPlayerIds.length >= squadLimit) {
        setError(`Squad limit reached! Maximum ${squadLimit} players for ${selectedSport}.`);
        setTimeout(() => setError(''), 3000);
        return;
      }
      setSelectedPlayerIds([...selectedPlayerIds, playerId]);
    }
  };

  const handleSaveSquad = async (teamId: string) => {
    const squadLimit = getSquadSizeLimit();

    if (isInternationalSection && selectedPlayerIds.length !== squadLimit) {
      setError(`International teams require exactly ${squadLimit} players. Currently selected: ${selectedPlayerIds.length}`);
      return;
    }

    try {
      await supabase
        .from('squad_assignments')
        .delete()
        .eq('team_id', teamId);

      if (selectedPlayerIds.length > 0) {
        const assignments = selectedPlayerIds.map(playerId => ({
          team_id: teamId,
          player_id: playerId,
          assigned_by: user?.id
        }));

        await supabase
          .from('squad_assignments')
          .insert(assignments);
      }

      setSuccess(`Squad saved! ${selectedPlayerIds.length} players assigned.`);
      fetchTeams();
    } catch (err: any) {
      setError(err.message || 'Failed to save squad');
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError('');

    try {
      const { data: sportData } = await supabase
        .from('sports')
        .select('id')
        .eq('name', selectedSport)
        .single();

      if (!sportData) throw new Error('Sport not found');

      const { error: insertError } = await supabase
        .from('teams')
        .insert({
          name: teamName,
          sport_id: sportData.id,
          section: activeSection,
          country: isInternationalSection ? teamCountry : null,
        });

      if (insertError) throw insertError;

      setSuccess(`Team "${teamName}" created successfully!`);
      setShowCreateForm(false);
      setTeamName('');
      setTeamCountry('');
      fetchTeams();
    } catch (err: any) {
      setError(err.message || 'Failed to create team');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteTeam = async (teamId: string, teamName: string) => {
    if (!confirm(`Are you sure you want to delete "${teamName}"?`)) return;

    try {
      const { error } = await supabase
        .from('teams')
        .delete()
        .eq('id', teamId);

      if (error) throw error;

      setSuccess(`Team "${teamName}" deleted successfully`);
      fetchTeams();
    } catch (err: any) {
      setError(err.message || 'Failed to delete team');
    }
  };

  const getSections = (): { id: Section; label: string; icon: typeof Globe; color: string }[] => {
    if (selectedSport === 'Cricket') {
      return [
        { id: 'international_t20', label: 'International T20', icon: Globe, color: 'blue' },
        { id: 'college_cricket', label: 'College Cricket', icon: GraduationCap, color: 'emerald' }
      ];
    } else if (selectedSport === 'Football') {
      return [
        { id: 'international', label: 'International League', icon: Globe, color: 'blue' },
        { id: 'club', label: 'College Football', icon: GraduationCap, color: 'emerald' }
      ];
    } else {
      return [
        { id: 'international', label: 'International League', icon: Globe, color: 'blue' },
        { id: 'club', label: 'College Basketball', icon: GraduationCap, color: 'emerald' }
      ];
    }
  };

  const sections = getSections();
  const selectedTeamsCount = teams.filter(t => t.is_selected).length;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white">Manage Teams</h2>
        {!isInternationalSection && (
          <button
            onClick={() => setShowCreateForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create Team
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500 text-red-500 px-4 py-3 rounded-lg text-sm mb-4 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {success && (
        <div className="bg-emerald-500/10 border border-emerald-500 text-emerald-500 px-4 py-3 rounded-lg text-sm mb-4 flex items-center justify-between">
          <span>{success}</span>
          <button onClick={() => setSuccess('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      <div className="mb-4">
        <h3 className="text-lg font-medium text-slate-300 mb-3">{selectedSport} Sections</h3>
        <div className="flex gap-2">
          {sections.map((section) => {
            const Icon = section.icon;
            const isActive = activeSection === section.id;
            return (
              <button
                key={section.id}
                onClick={() => {
                  setActiveSection(section.id);
                  setSearchQuery('');
                }}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                  isActive
                    ? section.color === 'blue' ? 'bg-blue-500 text-white shadow-lg' : 'bg-emerald-500 text-white shadow-lg'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                <Icon className="w-5 h-5" />
                {section.label}
              </button>
            );
          })}
        </div>
      </div>

      {isInternationalSection && (
        <div className="mb-6 p-4 bg-blue-900/20 border border-blue-700 rounded-lg">
          <div className="text-sm text-slate-300">
            <strong className="text-white">{selectedTeamsCount}/{MAX_TEAM_SELECTION} teams selected</strong> for tournament scheduling.
            Select teams below, then expand each team to choose playing squad.
          </div>
        </div>
      )}

      {showCreateForm && (
        <div className="bg-slate-700 rounded-lg p-6 border border-slate-600 mb-6">
          <h3 className="text-xl font-bold text-white mb-4">
            Create New Team - {sections.find(s => s.id === activeSection)?.label}
          </h3>
          <form onSubmit={handleCreateTeam} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Team Name
              </label>
              <input
                type="text"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="Enter team name"
                required
              />
            </div>
            {isInternationalSection && (
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Country
                </label>
                <input
                  type="text"
                  value={teamCountry}
                  onChange={(e) => setTeamCountry(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="e.g., India"
                  required
                />
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={creating}
                className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-medium py-2 px-4 rounded-lg transition-colors disabled:opacity-50"
              >
                {creating ? 'Creating...' : 'Create Team'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setTeamName('');
                  setTeamCountry('');
                  setError('');
                }}
                className="flex-1 bg-slate-600 hover:bg-slate-500 text-white font-medium py-2 px-4 rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${isInternationalSection ? 'international' : 'college'} teams...`}
            className="w-full pl-12 pr-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading teams...</div>
      ) : filteredTeams.length === 0 ? (
        <div className="text-center py-12 text-slate-400">
          {isInternationalSection
            ? 'No international teams found. Import teams from CSV dataset.'
            : 'No college teams found. Create your first team!'}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTeams.map((team) => (
            <div
              key={team.id}
              className={`bg-slate-800 border rounded-xl transition-all ${
                team.is_selected ? 'border-blue-500 bg-blue-900/20' : 'border-slate-700'
              }`}
            >
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h3 className="text-lg font-bold text-white">{team.name}</h3>
                      {team.country && (
                        <span className="text-sm text-slate-400">({team.country})</span>
                      )}
                    </div>
                    <div className="flex gap-4 mt-2 text-sm text-slate-400">
                      <span>Available: <strong className="text-white">{team.player_count}</strong></span>
                      <span>Squad: <strong className="text-white">{team.squad_count}</strong></span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {isInternationalSection && (
                      <button
                        onClick={() => handleSelectTeamForTournament(team)}
                        disabled={!team.is_selected && selectedTeamsCount >= MAX_TEAM_SELECTION}
                        className={`p-3 rounded-lg transition-colors ${
                          team.is_selected
                            ? 'bg-blue-600 text-white'
                            : selectedTeamsCount >= MAX_TEAM_SELECTION
                            ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                            : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                        }`}
                        title={team.is_selected ? 'Selected for tournament' : 'Select for tournament'}
                      >
                        {team.is_selected ? <Check className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                      </button>
                    )}

                    <button
                      onClick={() => handleExpandTeam(team)}
                      className="p-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
                      title="View and select players"
                    >
                      {expandedTeamId === team.id ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </button>

                    {!isInternationalSection && (
                      <button
                        onClick={() => handleDeleteTeam(team.id, team.name)}
                        className="p-3 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {expandedTeamId === team.id && (
                <div className="border-t border-slate-700 bg-slate-900/50 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4 className="text-lg font-bold text-white flex items-center gap-2">
                        <UsersIcon className="w-5 h-5" />
                        Select Playing Squad
                      </h4>
                      <p className={`text-sm mt-1 ${selectedPlayerIds.length === getSquadSizeLimit() ? 'text-green-400' : 'text-slate-400'}`}>
                        {selectedPlayerIds.length}/{getSquadSizeLimit()} players selected
                        {isInternationalSection && selectedPlayerIds.length !== getSquadSizeLimit() &&
                          ` (Need exactly ${getSquadSizeLimit()} for ${selectedSport})`
                        }
                      </p>
                    </div>
                    <button
                      onClick={() => handleSaveSquad(team.id)}
                      disabled={isInternationalSection && selectedPlayerIds.length !== getSquadSizeLimit()}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Save Squad
                    </button>
                  </div>

                  {loadingPlayers ? (
                    <div className="text-center py-8 text-slate-400">Loading players...</div>
                  ) : teamPlayers.length === 0 ? (
                    <div className="text-center py-8 text-slate-400">No players available for this team</div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-96 overflow-y-auto">
                      {teamPlayers.map((player) => (
                        <button
                          key={player.id}
                          onClick={() => togglePlayerSelection(player.id)}
                          className={`p-3 rounded-lg border text-left transition-all ${
                            selectedPlayerIds.includes(player.id)
                              ? 'bg-blue-900/30 border-blue-600'
                              : 'bg-slate-800 border-slate-700 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="text-white font-medium truncate">{player.player_name}</div>
                              <div className="text-xs text-slate-400 mt-1 space-y-0.5">
                                {player.batting_style && <div>Bat: {player.batting_style}</div>}
                                {player.bowling_style && <div>Bowl: {player.bowling_style}</div>}
                              </div>
                            </div>
                            {selectedPlayerIds.includes(player.id) && (
                              <Check className="w-5 h-5 text-blue-400 ml-2 flex-shrink-0" />
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
