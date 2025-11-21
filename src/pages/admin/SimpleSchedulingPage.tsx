import React, { useState, useEffect } from 'react';
import { useAdminSport } from '../../contexts/AdminSportContext';
import { supabase } from '../../lib/supabase';
import { generateSwissSchedule, generateRoundRobinSchedule } from '../../lib/simpleScheduling';
import { Calendar, Zap } from 'lucide-react';

interface Team {
  id: string;
  name: string;
  country?: string;
}

type Section = 'international_t20' | 'college_cricket' | 'international' | 'club';
type SchedulingMode = 'single' | 'batch' | 'round-robin';

export default function SimpleSchedulingPage() {
  const { selectedSport } = useAdminSport();
  const [activeSection, setActiveSection] = useState<Section>('international_t20');
  const [schedulingMode, setSchedulingMode] = useState<SchedulingMode>('single');
  const [teams, setTeams] = useState<Team[]>([]);
  const [team1Id, setTeam1Id] = useState('');
  const [team2Id, setTeam2Id] = useState('');
  const [matchDate, setMatchDate] = useState('');
  const [venue, setVenue] = useState('');
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadTeams();
  }, [selectedSport, activeSection]);

  useEffect(() => {
    if (selectedSport === 'Cricket') {
      setActiveSection('international_t20');
    } else {
      setActiveSection('international');
    }
  }, [selectedSport]);

  const loadTeams = async () => {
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
        .select('id, name, country')
        .eq('sport_id', sportData.id)
        .eq('section', activeSection)
        .order('name');

      if (error) throw error;
      setTeams(data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };


  const handleScheduleSingleMatch = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!team1Id || !team2Id) {
      setError('Please select both teams');
      return;
    }

    if (team1Id === team2Id) {
      setError('Please select different teams');
      return;
    }

    setScheduling(true);
    setError('');
    setMessage('');

    try {
      const { data: sportData } = await supabase
        .from('sports')
        .select('id')
        .eq('name', selectedSport)
        .single();

      if (!sportData) {
        setError('Sport not found');
        setScheduling(false);
        return;
      }

      const scheduledAt = matchDate ? new Date(matchDate).toISOString() : new Date().toISOString();

      const { error } = await supabase.from('matches').insert({
        team1_id: team1Id,
        team2_id: team2Id,
        sport_id: sportData.id,
        section: activeSection,
        status: 'scheduled',
        match_date: scheduledAt,
        venue: venue || null
      });

      if (error) throw error;

      setMessage('Match scheduled successfully!');
      setTeam1Id('');
      setTeam2Id('');
      setMatchDate('');
      setVenue('');
    } catch (err: any) {
      setError(err.message || 'Failed to schedule match');
    } finally {
      setScheduling(false);
    }
  };

  const handleBatchSchedule = async () => {
    if (selectedTeamIds.length < 2) {
      setError('Please select at least 2 teams');
      return;
    }

    setScheduling(true);
    setError('');
    setMessage('');

    try {
      await generateSwissSchedule(selectedSport, activeSection, selectedTeamIds);
      setMessage(`Batch schedule created! ${selectedTeamIds.length} teams scheduled.`);
      setSelectedTeamIds([]);
    } catch (err: any) {
      setError(err.message || 'Failed to create batch schedule');
    } finally {
      setScheduling(false);
    }
  };

  const handleRoundRobinSchedule = async () => {
    if (selectedTeamIds.length < 2) {
      setError('Please select at least 2 teams');
      return;
    }

    setScheduling(true);
    setError('');
    setMessage('');

    try {
      await generateRoundRobinSchedule(selectedSport, activeSection, selectedTeamIds);
      const numMatches = (selectedTeamIds.length * (selectedTeamIds.length - 1)) / 2;
      setMessage(`Round-Robin tournament created! ${numMatches} matches scheduled.`);
      setSelectedTeamIds([]);
    } catch (err: any) {
      setError(err.message || 'Failed to create Round-Robin tournament');
    } finally {
      setScheduling(false);
    }
  };

  const toggleTeamSelection = (teamId: string) => {
    setSelectedTeamIds(prev =>
      prev.includes(teamId)
        ? prev.filter(id => id !== teamId)
        : [...prev, teamId]
    );
  };

  const getSections = () => {
    if (selectedSport === 'Cricket') {
      return [
        { id: 'international_t20' as Section, label: 'International T20', description: 'Teams from CSV dataset (India, Pakistan, England, etc.)' },
        { id: 'college_cricket' as Section, label: 'College Cricket', description: 'Manually created college teams and student players' }
      ];
    } else if (selectedSport === 'Football') {
      return [
        { id: 'international' as Section, label: 'International League', description: 'Teams from CSV dataset' },
        { id: 'club' as Section, label: 'College Football', description: 'Manually created college teams' }
      ];
    } else {
      return [
        { id: 'international' as Section, label: 'International League', description: 'Teams from CSV dataset' },
        { id: 'club' as Section, label: 'College Basketball', description: 'Manually created college teams' }
      ];
    }
  };

  const sections = getSections();
  const isInternational = activeSection === 'international_t20' || activeSection === 'international';

  return (
    <div className="max-w-7xl mx-auto">
      <h2 className="text-2xl font-bold text-white mb-6">Match Scheduling</h2>

      {message && (
        <div className="bg-emerald-500/10 border border-emerald-500 text-emerald-500 px-4 py-3 rounded-lg mb-4">
          {message}
        </div>
      )}

      {error && (
        <div className="bg-red-500/10 border border-red-500 text-red-500 px-4 py-3 rounded-lg mb-4">
          {error}
        </div>
      )}

      <div className="bg-slate-700 rounded-lg p-6 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="w-5 h-5 text-emerald-400" />
          <h3 className="text-lg font-semibold text-white">{selectedSport} Section</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sections.map(section => (
            <button
              key={section.id}
              onClick={() => {
                setActiveSection(section.id);
                setTeam1Id('');
                setTeam2Id('');
                setSelectedTeamIds([]);
              }}
              className={`p-4 rounded-lg border-2 text-left transition-all ${
                activeSection === section.id
                  ? 'border-blue-500 bg-blue-500/20'
                  : 'border-slate-600 bg-slate-800 hover:border-slate-500'
              }`}
            >
              <div className="font-semibold text-white text-lg mb-1">{section.label}</div>
              <div className="text-sm text-slate-300">{section.description}</div>
            </button>
          ))}
        </div>

      </div>

      <div className="bg-slate-700 rounded-lg p-6 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="w-5 h-5 text-emerald-400" />
          <h3 className="text-lg font-semibold text-white">Scheduling Mode</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            onClick={() => setSchedulingMode('single')}
            className={`px-6 py-3 rounded-lg font-medium transition-all ${
              schedulingMode === 'single'
                ? 'bg-emerald-500 text-white shadow-lg'
                : 'bg-slate-600 text-slate-300 hover:bg-slate-500'
            }`}
          >
            Single Match
          </button>
          <button
            onClick={() => setSchedulingMode('batch')}
            className={`px-6 py-3 rounded-lg font-medium transition-all ${
              schedulingMode === 'batch'
                ? 'bg-emerald-500 text-white shadow-lg'
                : 'bg-slate-600 text-slate-300 hover:bg-slate-500'
            }`}
          >
            Batch (Up to 5 Matches)
          </button>
          <button
            onClick={() => setSchedulingMode('round-robin')}
            className={`px-6 py-3 rounded-lg font-medium transition-all ${
              schedulingMode === 'round-robin'
                ? 'bg-emerald-500 text-white shadow-lg'
                : 'bg-slate-600 text-slate-300 hover:bg-slate-500'
            }`}
          >
            Round-Robin Tournament
          </button>
        </div>
      </div>

      <div className="bg-slate-700 rounded-lg p-6">
        <h3 className="text-xl font-semibold text-white mb-4">Schedule Matches</h3>

        {schedulingMode === 'single' && (
          <form onSubmit={handleScheduleSingleMatch}>
            <p className="text-slate-300 mb-6">
              Schedule a single match or generate a complete Round-Robin tournament for all teams.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Team 1
                </label>
                <select
                  value={team1Id}
                  onChange={(e) => setTeam1Id(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                >
                  <option value="">Select Team 1</option>
                  {teams.map(team => (
                    <option key={team.id} value={team.id}>{team.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Team 2
                </label>
                <select
                  value={team2Id}
                  onChange={(e) => setTeam2Id(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                >
                  <option value="">Select Team 2</option>
                  {teams.map(team => (
                    <option key={team.id} value={team.id}>{team.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-300 mb-2">
                <Calendar className="w-4 h-4 inline mr-2" />
                Match Date & Time
              </label>
              <input
                type="datetime-local"
                value={matchDate}
                onChange={(e) => setMatchDate(e.target.value)}
                className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Venue (Optional)
              </label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Enter venue name"
                className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={scheduling}
              className="w-full px-6 py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-lg transition-colors disabled:opacity-50"
            >
              {scheduling ? 'Scheduling...' : 'Schedule Match'}
            </button>
          </form>
        )}

        {schedulingMode === 'batch' && (
          <div>
            <p className="text-slate-300 mb-6">
              Select teams and create multiple matches using Swiss algorithm (up to 5 rounds).
            </p>

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <p className="text-slate-400 text-sm mb-3">
                    {selectedTeamIds.length} of {teams.length} teams selected
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-80 overflow-y-auto">
                    {teams.map(team => (
                      <button
                        key={team.id}
                        onClick={() => toggleTeamSelection(team.id)}
                        className={`p-3 rounded-lg border-2 transition-all text-left ${
                          selectedTeamIds.includes(team.id)
                            ? 'border-emerald-500 bg-emerald-500/10'
                            : 'border-slate-600 bg-slate-800 hover:border-slate-500'
                        }`}
                      >
                        <div className="font-medium text-white text-sm">{team.name}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleBatchSchedule}
                  disabled={scheduling || selectedTeamIds.length < 2}
                  className="w-full px-6 py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {scheduling ? 'Creating Schedule...' : 'Create Batch Schedule (Swiss)'}
                </button>
              </>
            )}
          </div>
        )}

        {schedulingMode === 'round-robin' && (
          <div>
            <p className="text-slate-300 mb-6">
              Select teams and generate a complete Round-Robin tournament where every team plays every other team.
            </p>

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <p className="text-slate-400 text-sm mb-3">
                    {selectedTeamIds.length} of {teams.length} teams selected
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-80 overflow-y-auto">
                    {teams.map(team => (
                      <button
                        key={team.id}
                        onClick={() => toggleTeamSelection(team.id)}
                        className={`p-3 rounded-lg border-2 transition-all text-left ${
                          selectedTeamIds.includes(team.id)
                            ? 'border-emerald-500 bg-emerald-500/10'
                            : 'border-slate-600 bg-slate-800 hover:border-slate-500'
                        }`}
                      >
                        <div className="font-medium text-white text-sm">{team.name}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleRoundRobinSchedule}
                  disabled={scheduling || selectedTeamIds.length < 2}
                  className="w-full px-6 py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {scheduling ? 'Creating Tournament...' : 'Create Round-Robin Tournament'}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
