import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { User, Mail, Building, Hash, Trophy, Save } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { PlayerSearch } from '../../components/PlayerSearch';

interface Player {
  id: string;
  player_name: string;
  batting_style: string | null;
  bowling_style: string | null;
}

export default function MyProfilePage() {
  const { profile, user } = useAuth();
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [sports, setSports] = useState<string[]>([]);
  const [linkedPlayer, setLinkedPlayer] = useState<Player | null>(null);
  const [showPlayerSearch, setShowPlayerSearch] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [stats, setStats] = useState({
    runs: 0,
    wickets: 0,
    matches: 0
  });

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setDepartment(profile.department || '');
      setRollNo(profile.roll_no || '');
      setSports(profile.sports || ['Cricket']);

      if (profile.linked_player_id) {
        fetchLinkedPlayer(profile.linked_player_id);
        fetchPlayerStats(profile.linked_player_id);
      }
    }
  }, [profile]);

  const fetchLinkedPlayer = async (playerId: string) => {
    const { data } = await supabase
      .from('players')
      .select('id, player_name, batting_style, bowling_style')
      .eq('id', playerId)
      .maybeSingle();

    if (data) setLinkedPlayer(data);
  };

  const fetchPlayerStats = async (playerId: string) => {
    const { data } = await supabase
      .from('ball_by_ball')
      .select('runs_scored, is_wicket, match_id')
      .or(`batsman_id.eq.${playerId},bowler_id.eq.${playerId}`);

    if (data) {
      const uniqueMatches = new Set(data.map(d => d.match_id));
      const totalRuns = data.filter(d => d.batsman_id === playerId)
        .reduce((sum, d) => sum + d.runs_scored, 0);
      const totalWickets = data.filter(d => d.is_wicket && d.bowler_id === playerId).length;

      setStats({
        runs: totalRuns,
        wickets: totalWickets,
        matches: uniqueMatches.size
      });
    }
  };

  const handleSave = async () => {
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          full_name: fullName,
          department,
          roll_no: rollNo,
          sports,
          updated_at: new Date().toISOString()
        })
        .eq('id', user?.id);

      if (updateError) throw updateError;

      setSuccess('Profile updated successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLinkPlayer = async (player: any) => {
    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          linked_player_id: player.id,
          updated_at: new Date().toISOString()
        })
        .eq('id', user?.id);

      if (updateError) throw updateError;

      setLinkedPlayer(player);
      setShowPlayerSearch(false);
      setSuccess('Player account linked successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to link player');
    }
  };

  const toggleSport = (sport: string) => {
    if (sports.includes(sport)) {
      setSports(sports.filter(s => s !== sport));
    } else {
      setSports([...sports, sport]);
    }
  };

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">My Profile</h2>
        <p className="text-slate-400">Manage your personal information and preferences</p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500 text-red-500 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-emerald-500/10 border border-emerald-500 text-emerald-500 px-4 py-3 rounded-lg mb-6">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
            <h3 className="text-xl font-bold text-white mb-6">Personal Information</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  <User className="w-4 h-4 inline mr-2" />
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Enter your full name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  <Mail className="w-4 h-4 inline mr-2" />
                  Email
                </label>
                <input
                  type="email"
                  value={profile?.email || ''}
                  disabled
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-slate-400 cursor-not-allowed"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    <Building className="w-4 h-4 inline mr-2" />
                    Department
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="e.g., Computer Science"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    <Hash className="w-4 h-4 inline mr-2" />
                    Roll Number
                  </label>
                  <input
                    type="text"
                    value={rollNo}
                    onChange={(e) => setRollNo(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="e.g., CS2024001"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-3">
                  <Trophy className="w-4 h-4 inline mr-2" />
                  Sports I Play
                </label>
                <div className="flex flex-wrap gap-3">
                  {['Cricket', 'Football', 'Basketball', 'Volleyball', 'Tennis', 'Badminton'].map(sport => (
                    <button
                      key={sport}
                      type="button"
                      onClick={() => toggleSport(sport)}
                      className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                        sports.includes(sport)
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                      }`}
                    >
                      {sport}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-medium py-3 px-4 rounded-lg transition-colors disabled:opacity-50"
              >
                <Save className="w-5 h-5" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>

          <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
            <h3 className="text-xl font-bold text-white mb-4">Link Cricket Player Account</h3>
            <p className="text-slate-400 mb-4">
              Link your profile to a cricket player in the database to view your teams and match statistics.
            </p>

            {linkedPlayer ? (
              <div className="bg-emerald-500/10 border border-emerald-500 rounded-lg p-4">
                <p className="text-emerald-400 font-medium mb-2">Linked to: {linkedPlayer.player_name}</p>
                <div className="text-sm text-slate-300 space-y-1">
                  {linkedPlayer.batting_style && (
                    <p>Batting: {linkedPlayer.batting_style}</p>
                  )}
                  {linkedPlayer.bowling_style && (
                    <p>Bowling: {linkedPlayer.bowling_style}</p>
                  )}
                </div>
                <button
                  onClick={() => setShowPlayerSearch(true)}
                  className="mt-3 text-sm text-blue-400 hover:text-blue-300"
                >
                  Change linked player
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowPlayerSearch(true)}
                className="w-full bg-blue-500 hover:bg-blue-600 text-white font-medium py-3 px-4 rounded-lg transition-colors"
              >
                Search & Link Player
              </button>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
            <h3 className="text-xl font-bold text-white mb-6">My Statistics</h3>
            {linkedPlayer ? (
              <div className="space-y-4">
                <div className="bg-slate-700 rounded-lg p-4">
                  <p className="text-slate-400 text-sm mb-1">Total Matches</p>
                  <p className="text-3xl font-bold text-white">{stats.matches}</p>
                </div>
                <div className="bg-slate-700 rounded-lg p-4">
                  <p className="text-slate-400 text-sm mb-1">Total Runs</p>
                  <p className="text-3xl font-bold text-emerald-400">{stats.runs}</p>
                </div>
                <div className="bg-slate-700 rounded-lg p-4">
                  <p className="text-slate-400 text-sm mb-1">Total Wickets</p>
                  <p className="text-3xl font-bold text-blue-400">{stats.wickets}</p>
                </div>
              </div>
            ) : (
              <p className="text-slate-400 text-sm text-center py-8">
                Link your player account to view statistics
              </p>
            )}
          </div>
        </div>
      </div>

      {showPlayerSearch && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-xl shadow-2xl max-w-2xl w-full p-6 border border-slate-600">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-white">Search Cricket Players</h3>
              <button
                onClick={() => setShowPlayerSearch(false)}
                className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
              >
                <span className="text-slate-400 text-2xl">&times;</span>
              </button>
            </div>
            <PlayerSearch
              onSelectPlayer={handleLinkPlayer}
              selectedPlayerIds={linkedPlayer ? [linkedPlayer.id] : []}
            />
          </div>
        </div>
      )}
    </div>
  );
}
