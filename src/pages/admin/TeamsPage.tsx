import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAdminSport } from '../../contexts/AdminSportContext';
import { Plus, Trash2, Users as UsersIcon, Globe, GraduationCap } from 'lucide-react';
import {
  getCricketTeams,
  getFootballTeams,
  getBasketballTeams,
  getCricketPlayersByTeam,
  getFootballPlayersByTeam,
  getBasketballPlayersByTeam
} from '../../lib/csvParsers';

interface Team {
  id: string;
  name: string;
  section: string;
  country: string | null;
  created_at: string;
  player_count?: number;
}

interface Player {
  player_id: string;
  player_name: string;
  batting_style: string | null;
  bowling_style: string | null;
}

type Section = 'international_t20' | 'college_cricket' | 'international' | 'club';

export default function TeamsPage() {
  const { selectedSport } = useAdminSport();
  const [activeSection, setActiveSection] = useState<Section>(
    selectedSport === 'Cricket' ? 'international_t20' : 'international'
  );
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [availableTeams, setAvailableTeams] = useState<string[]>([]);
  const [selectedTeamName, setSelectedTeamName] = useState('');
  const [teamName, setTeamName] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredTeams, setFilteredTeams] = useState<string[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [squad, setSquad] = useState<Player[]>([]);
  const [loadingSquad, setLoadingSquad] = useState(false);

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
    loadAvailableTeams();
  }, [selectedSport, activeSection]);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredTeams(availableTeams);
    } else {
      const filtered = availableTeams.filter(team =>
        team.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredTeams(filtered);
    }
  }, [searchQuery, availableTeams]);

  const loadAvailableTeams = () => {
    const isInternational = activeSection === 'international_t20' || activeSection === 'international';
    if (!isInternational) {
      setAvailableTeams([]);
      setFilteredTeams([]);
      return;
    }

    let teams: string[] = [];
    if (selectedSport === 'Cricket') {
      teams = getCricketTeams();
      console.log('Loaded Cricket Teams:', teams.length, teams.slice(0, 5));
    } else if (selectedSport === 'Football') {
      teams = getFootballTeams();
      console.log('Loaded Football Teams:', teams.length);
    } else if (selectedSport === 'Basketball') {
      teams = getBasketballTeams();
      console.log('Loaded Basketball Teams:', teams.length);
    }
    setAvailableTeams(teams);
    setFilteredTeams(teams);
  };

  const fetchTeams = async () => {
    setLoading(true);
    try {
      const { data: sportData } = await supabase
        .from('sports')
        .select('id')
        .eq('name', selectedSport)
        .single();

      if (!sportData) {
        setTeams([]);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('teams')
        .select('id, name, section, country, created_at, sport_id')
        .eq('sport_id', sportData.id)
        .eq('section', activeSection)
        .order('name');

      if (error) throw error;

      const teamsWithCount = await Promise.all(
        (data || []).map(async (team) => {
          const { count } = await supabase
            .from('squad_assignments')
            .select('*', { count: 'exact', head: true })
            .eq('team_id', team.id);
          return { ...team, player_count: count || 0 };
        })
      );

      setTeams(teamsWithCount);
    } catch (err) {
      console.error('Error fetching teams:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSquad = async (teamId: string) => {
    setLoadingSquad(true);
    try {
      const { data, error } = await supabase
        .from('squad_assignments')
        .select('player_id, players(id, player_name, batting_style, bowling_style)')
        .eq('team_id', teamId);

      if (error) throw error;

      const squadPlayers = (data || []).map(item => ({
        player_id: item.players?.id || '',
        player_name: item.players?.player_name || '',
        batting_style: item.players?.batting_style || null,
        bowling_style: item.players?.bowling_style || null
      }));

      setSquad(squadPlayers);
    } catch (err) {
      console.error('Error fetching squad:', err);
      setSquad([]);
    } finally {
      setLoadingSquad(false);
    }
  };

  const handleTeamClick = async (team: Team) => {
    setSelectedTeam(team);
    await fetchSquad(team.id);
  };

  const handleCreateTeamFromCSV = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setCreating(true);

    try {
      const { data: sportData } = await supabase
        .from('sports')
        .select('id')
        .eq('name', selectedSport)
        .single();

      if (!sportData) throw new Error('Sport not found');

      const { data: existingTeam } = await supabase
        .from('teams')
        .select('id')
        .eq('name', selectedTeamName)
        .eq('sport_id', sportData.id)
        .eq('section', activeSection)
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
            section: activeSection,
            sport_id: sportData.id,
            country: selectedTeamName,
            created_by: 'csv'
          })
          .select()
          .single();

        if (teamError) throw teamError;
        teamId = newTeam.id;
      }

      let players: any[] = [];
      if (selectedSport === 'Cricket') {
        players = getCricketPlayersByTeam(selectedTeamName);
      } else if (selectedSport === 'Football') {
        players = getFootballPlayersByTeam(selectedTeamName);
      } else if (selectedSport === 'Basketball') {
        players = getBasketballPlayersByTeam(selectedTeamName);
      }

      const requiredPlayers = selectedSport === 'Basketball' ? 5 : 11;
      const selectedPlayers = players.slice(0, requiredPlayers);

      for (const player of selectedPlayers) {
        const playerName = player.name || player.fullName || `${player.firstName} ${player.lastName}`;

        const { data: existingPlayer } = await supabase
          .from('players')
          .select('id')
          .eq('player_name', playerName)
          .eq('sport', selectedSport)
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
              sport: selectedSport,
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

      setSuccess(`Team ${selectedTeamName} created with ${selectedPlayers.length} players!`);
      setShowCreateForm(false);
      setSelectedTeamName('');
      setSearchQuery('');
      fetchTeams();

      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to create team');
    } finally {
      setCreating(false);
    }
  };

  const handleCreateCustomTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setCreating(true);

    try {
      const sportData = await supabase
        .from('sports')
        .select('id')
        .eq('name', selectedSport)
        .single();

      const { error } = await supabase.from('teams').insert({
        name: teamName,
        section: activeSection,
        country: null,
        sport_id: sportData.data?.id,
        created_by: 'manual',
      });

      if (error) throw error;

      setSuccess('Team created successfully!');
      setTeamName('');
      setShowCreateForm(false);
      fetchTeams();

      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to create team');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteTeam = async (teamId: string) => {
    if (!confirm('Are you sure you want to delete this team?')) return;

    try {
      const { error } = await supabase.from('teams').delete().eq('id', teamId);

      if (error) throw error;

      setTeams(teams.filter((t) => t.id !== teamId));
      setSuccess('Team deleted successfully!');
      if (selectedTeam?.id === teamId) {
        setSelectedTeam(null);
        setSquad([]);
      }
      setTimeout(() => setSuccess(''), 3000);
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
  const isInternational = activeSection === 'international_t20' || activeSection === 'international';

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white">Manage Teams</h2>
        <button
          onClick={() => setShowCreateForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Create Team
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500 text-red-500 px-4 py-3 rounded-lg text-sm mb-4">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-emerald-500/10 border border-emerald-500 text-emerald-500 px-4 py-3 rounded-lg text-sm mb-4">
          {success}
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
                  setSelectedTeam(null);
                  setSquad([]);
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

      {showCreateForm && (
        <div className="bg-slate-700 rounded-lg p-6 border border-slate-600 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-white">
              {isInternational ? 'Create Team from CSV' : 'Create Custom Team'}
            </h3>
          </div>

          {isInternational ? (
            <form onSubmit={handleCreateTeamFromCSV} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Search and Select Team
                </label>

                <div className="mb-2 p-2 bg-blue-900 rounded text-xs text-blue-200">
                  DEBUG: Available={availableTeams.length} | Filtered={filteredTeams.length} | Sport={selectedSport} | Section={activeSection}
                </div>

                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    console.log('Search query:', e.target.value);
                    setSearchQuery(e.target.value);
                  }}
                  placeholder="Search for a team... (e.g., India, Pakistan, Australia)"
                  className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 mb-2"
                />

                {availableTeams.length === 0 ? (
                  <div className="w-full px-4 py-8 bg-red-900 border border-red-600 rounded-lg text-center">
                    <p className="text-red-200 font-bold">
                      NO TEAMS LOADED! Check console for errors.
                    </p>
                  </div>
                ) : filteredTeams.length === 0 ? (
                  <div className="w-full px-4 py-8 bg-yellow-900 border border-yellow-600 rounded-lg text-center">
                    <p className="text-yellow-200">
                      No teams match "{searchQuery}"
                    </p>
                  </div>
                ) : (
                  <div>
                    <select
                      value={selectedTeamName}
                      onChange={(e) => {
                        console.log('Selected team:', e.target.value);
                        setSelectedTeamName(e.target.value);
                      }}
                      className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      required
                      size={Math.min(filteredTeams.length + 1, 10)}
                    >
                      <option value="">-- Select a team ({filteredTeams.length} available) --</option>
                      {filteredTeams.map((team) => (
                        <option key={team} value={team}>
                          {team}
                        </option>
                      ))}
                    </select>
                    <div className="mt-2 p-2 bg-green-900 rounded text-xs text-green-200">
                      ✓ {filteredTeams.length} teams in dropdown: {filteredTeams.slice(0, 5).join(', ')}...
                    </div>
                  </div>
                )}
                <p className="text-slate-400 text-xs mt-2">
                  Total: {availableTeams.length} teams | Showing: {filteredTeams.length} teams
                </p>
              </div>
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
                    setSelectedTeamName('');
                    setSearchQuery('');
                    setError('');
                  }}
                  className="flex-1 bg-slate-600 hover:bg-slate-500 text-white font-medium py-2 px-4 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleCreateCustomTeam} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Team Name
                </label>
                <input
                  type="text"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder={`e.g., ${selectedSport === 'Cricket' ? 'MIT Warriors' : selectedSport === 'Football' ? 'City FC' : 'Lakers Academy'}`}
                  required
                />
              </div>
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
                    setError('');
                  }}
                  className="flex-1 bg-slate-600 hover:bg-slate-500 text-white font-medium py-2 px-4 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            {teams.length === 0 ? (
              <div className="text-center py-12 bg-slate-700 rounded-lg border border-slate-600">
                <UsersIcon className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400 text-lg mb-2">No teams yet</p>
                <p className="text-slate-500 text-sm">Create teams to start scheduling matches</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {teams.map((team) => (
                  <div
                    key={team.id}
                    className={`bg-slate-700 rounded-lg p-6 border transition-all cursor-pointer ${
                      selectedTeam?.id === team.id
                        ? 'border-emerald-500 shadow-lg'
                        : 'border-slate-600 hover:border-slate-500'
                    }`}
                    onClick={() => handleTeamClick(team)}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-white mb-1">{team.name}</h3>
                        {team.country && (
                          <p className="text-slate-400 text-sm mb-2">{team.country}</p>
                        )}
                        <p className={`text-xs font-medium ${
                          team.player_count && team.player_count > 0
                            ? 'text-emerald-400'
                            : 'text-slate-500'
                        }`}>
                          {team.player_count && team.player_count > 0
                            ? `Squad: ${team.player_count}`
                            : 'No squad'}
                        </p>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteTeam(team.id);
                        }}
                        className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-1">
            <div className="bg-slate-700 rounded-lg p-6 border border-slate-600 sticky top-6">
              {selectedTeam ? (
                <>
                  <h3 className="text-xl font-bold text-white mb-4">
                    {selectedTeam.name} Squad
                  </h3>
                  {loadingSquad ? (
                    <div className="flex items-center justify-center h-32">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
                    </div>
                  ) : squad.length === 0 ? (
                    <div className="text-center py-8">
                      <UsersIcon className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                      <p className="text-slate-400 text-sm">No players in squad</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[600px] overflow-y-auto">
                      {squad.map((player, index) => (
                        <div
                          key={player.player_id}
                          className="bg-slate-800 rounded-lg p-4 border border-slate-600"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-white font-bold text-sm">
                              {index + 1}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-white truncate">
                                {player.player_name}
                              </p>
                              {player.batting_style && (
                                <p className="text-slate-400 text-xs mt-1">
                                  {selectedSport === 'Cricket' ? 'Bat: ' : 'Position: '}{player.batting_style}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-8">
                  <UsersIcon className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                  <p className="text-slate-400 text-sm">Select a team to view squad</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
