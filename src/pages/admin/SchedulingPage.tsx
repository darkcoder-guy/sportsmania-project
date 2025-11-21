import { useState, useEffect } from 'react';
import { useAdminSport } from '../../contexts/AdminSportContext';
import ManualScheduling from '../../components/ManualScheduling';
import BatchScheduling from '../../components/BatchScheduling';
import AISchedulingButtons from '../../components/AISchedulingButtons';
import { Calendar, Layers } from 'lucide-react';
import { supabase } from '../../lib/supabase';

type Section = 'international_t20' | 'college_cricket' | 'international' | 'club';
type ScheduleMode = 'single' | 'batch' | 'ai';

interface Team {
  id: string;
  name: string;
}

export default function SchedulingPage() {
  const { selectedSport } = useAdminSport();
  const [section, setSection] = useState<Section>('international_t20');
  const [mode, setMode] = useState<ScheduleMode>('single');
  const [matchDate, setMatchDate] = useState('');
  const [venue, setVenue] = useState('');
  const [selectedTeams, setSelectedTeams] = useState<Team[]>([]);
  const [sportId, setSportId] = useState<string>('');

  useEffect(() => {
    if (selectedSport === 'Cricket') {
      setSection('international_t20');
    } else {
      setSection('international');
    }
  }, [selectedSport]);

  useEffect(() => {
    fetchSportAndSelectedTeams();
  }, [selectedSport, section]);

  const fetchSportAndSelectedTeams = async () => {
    try {
      const { data: sportData } = await supabase
        .from('sports')
        .select('id')
        .eq('name', selectedSport)
        .single();

      if (!sportData) return;
      setSportId(sportData.id);

      const { data: selectedData } = await supabase
        .from('selected_teams')
        .select('team_id, teams(id, name)')
        .eq('sport_id', sportData.id)
        .eq('section', section);

      if (selectedData) {
        const teamsData = selectedData
          .filter(item => item.teams)
          .map(item => ({
            id: item.teams.id,
            name: item.teams.name
          }));

        const teamsWithCount = await Promise.all(
          teamsData.map(async (team: any) => {
            const { count } = await supabase
              .from('squad_assignments')
              .select('*', { count: 'exact', head: true })
              .eq('team_id', team.id);
            return { ...team, player_count: count || 0 };
          })
        );

        setSelectedTeams(teamsWithCount.filter(t => (t.player_count || 0) > 0) as Team[]);
      }
    } catch (error) {
      console.error('Error fetching teams:', error);
    }
  };

  const isInternationalSection = section === 'international_t20' || section === 'international';

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-6">Match Scheduling</h2>

      <div className="mb-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            <Layers className="w-4 h-4 inline mr-2" />
            {selectedSport} Section
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {selectedSport === 'Cricket' ? (
              <>
                <button
                  onClick={() => setSection('international_t20')}
                  className={`px-4 py-3 rounded-lg font-medium transition-all text-left ${
                    section === 'international_t20'
                      ? 'bg-blue-500 text-white shadow-lg'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600 border border-slate-600'
                  }`}
                >
                  <div className="font-bold mb-1">International T20</div>
                  <div className="text-sm opacity-80">Teams from CSV dataset (India, Pakistan, England, etc.)</div>
                </button>
                <button
                  onClick={() => setSection('college_cricket')}
                  className={`px-4 py-3 rounded-lg font-medium transition-all text-left ${
                    section === 'college_cricket'
                      ? 'bg-emerald-500 text-white shadow-lg'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600 border border-slate-600'
                  }`}
                >
                  <div className="font-bold mb-1">College Cricket</div>
                  <div className="text-sm opacity-80">Manually created college teams and student players</div>
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setSection('international')}
                  className={`px-4 py-3 rounded-lg font-medium transition-all text-left ${
                    section === 'international'
                      ? 'bg-blue-500 text-white shadow-lg'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600 border border-slate-600'
                  }`}
                >
                  <div className="font-bold mb-1">International League</div>
                  <div className="text-sm opacity-80">National teams (can add datasets later)</div>
                </button>
                <button
                  onClick={() => setSection('club')}
                  className={`px-4 py-3 rounded-lg font-medium transition-all text-left ${
                    section === 'club'
                      ? 'bg-emerald-500 text-white shadow-lg'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600 border border-slate-600'
                  }`}
                >
                  <div className="font-bold mb-1">College {selectedSport}</div>
                  <div className="text-sm opacity-80">College teams and players</div>
                </button>
              </>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            <Calendar className="w-4 h-4 inline mr-2" />
            Scheduling Mode
          </label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              onClick={() => setMode('single')}
              className={`px-4 py-3 rounded-lg font-medium transition-all text-left ${
                mode === 'single'
                  ? 'bg-emerald-500 text-white shadow-lg'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600 border border-slate-600'
              }`}
            >
              <div className="font-bold">Single Match</div>
              <div className="text-xs opacity-80">Schedule one match</div>
            </button>
            <button
              onClick={() => setMode('batch')}
              className={`px-4 py-3 rounded-lg font-medium transition-all text-left ${
                mode === 'batch'
                  ? 'bg-emerald-500 text-white shadow-lg'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600 border border-slate-600'
              }`}
            >
              <div className="font-bold">Batch</div>
              <div className="text-xs opacity-80">Up to 5 matches</div>
            </button>
            <button
              onClick={() => setMode('ai')}
              className={`px-4 py-3 rounded-lg font-medium transition-all text-left ${
                mode === 'ai'
                  ? 'bg-gradient-to-r from-blue-500 to-emerald-500 text-white shadow-lg'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600 border border-slate-600'
              }`}
            >
              <div className="font-bold">AI Scheduling</div>
              <div className="text-xs opacity-80">{isInternationalSection ? 'Swiss or Round-Robin' : 'Round-Robin'}</div>
            </button>
          </div>
        </div>
      </div>

      {mode === 'ai' && (
        <div className="mb-6 bg-slate-700 rounded-lg p-6 border border-slate-600">
          <h3 className="text-lg font-bold text-white mb-4">Set Base Date & Venue for AI Scheduling</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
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
            <div>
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
          </div>
        </div>
      )}

      <div className="bg-slate-700 rounded-lg p-6 border border-slate-600">
        {mode === 'single' && <ManualScheduling section={section} showRoundRobin={false} sportName={selectedSport} />}
        {mode === 'batch' && <BatchScheduling section={section} sportName={selectedSport} />}
        {mode === 'ai' && (
          <AISchedulingButtons
            teams={selectedTeams}
            sportId={sportId}
            section={section}
            matchDate={matchDate}
            venue={venue}
            onSuccess={() => {
              setMatchDate('');
              setVenue('');
            }}
          />
        )}
      </div>
    </div>
  );
}
