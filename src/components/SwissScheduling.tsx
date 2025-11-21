import { useState, useEffect } from 'react';
import { Calendar, MapPin, Trophy, Loader } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { generateSwissTournamentMatches, calculateSwissRounds } from '../lib/tournamentAlgorithms';

interface Team {
  id: string;
  name: string;
}

interface SwissSchedulingProps {
  sportId: string;
  section: string;
  selectedTeams: Team[];
}

export default function SwissScheduling({ sportId, section, selectedTeams }: SwissSchedulingProps) {
  const [baseDate, setBaseDate] = useState('');
  const [baseTime, setBaseTime] = useState('14:00');
  const [venue, setVenue] = useState('');
  const [daysBetweenRounds, setDaysBetweenRounds] = useState(7);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const recommendedRounds = calculateSwissRounds(selectedTeams.length);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedTeams.length < 2) {
      setError('Please select at least 2 teams');
      return;
    }

    setCreating(true);
    setError('');
    setSuccess('');

    try {
      const matchesByRound = generateSwissTournamentMatches(selectedTeams, recommendedRounds);

      const allMatches = matchesByRound.flatMap((roundMatches, roundIndex) => {
        return roundMatches.map((match, matchIndex) => {
          const matchDate = new Date(baseDate);
          matchDate.setDate(matchDate.getDate() + (roundIndex * daysBetweenRounds));

          const [hours, minutes] = baseTime.split(':');
          matchDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);

          const hoursOffset = Math.floor(matchIndex * 2);
          matchDate.setHours(matchDate.getHours() + hoursOffset);

          return {
            team1_id: match.team1_id,
            team2_id: match.team2_id,
            match_date: matchDate.toISOString(),
            venue: venue || `Venue ${roundIndex + 1}`,
            status: 'scheduled',
            sport_id: sportId,
            section: section
          };
        });
      });

      const { error: insertError } = await supabase
        .from('matches')
        .insert(allMatches);

      if (insertError) throw insertError;

      setSuccess(`Successfully created ${allMatches.length} matches across ${recommendedRounds} rounds using Swiss tournament system!`);
      setBaseDate('');
      setVenue('');
    } catch (err: any) {
      setError(err.message || 'Failed to create matches');
    } finally {
      setCreating(false);
    }
  };

  if (selectedTeams.length === 0) {
    return (
      <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
        <div className="text-center text-slate-400">
          <Trophy className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>Please select teams to generate Swiss tournament fixtures</p>
        </div>
      </div>
    );
  }

  const totalMatches = selectedTeams.length * recommendedRounds / 2;

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      <div className="mb-6">
        <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
          <Trophy className="w-6 h-6 text-amber-500" />
          Swiss Tournament System
        </h3>
        <p className="text-sm text-slate-400">
          Generate balanced fixtures where teams with similar records play each other
        </p>
      </div>

      <div className="mb-6 p-4 bg-blue-900/20 border border-blue-700 rounded-lg">
        <div className="text-sm space-y-2 text-slate-300">
          <div className="flex justify-between">
            <span>Selected Teams:</span>
            <span className="font-bold text-white">{selectedTeams.length}</span>
          </div>
          <div className="flex justify-between">
            <span>Recommended Rounds:</span>
            <span className="font-bold text-white">{recommendedRounds}</span>
          </div>
          <div className="flex justify-between">
            <span>Total Matches:</span>
            <span className="font-bold text-white">{Math.floor(totalMatches)}</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-900/20 border border-red-700 rounded-lg text-red-400">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 p-4 bg-green-900/20 border border-green-700 rounded-lg text-green-400">
          {success}
        </div>
      )}

      <form onSubmit={handleGenerate} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              <Calendar className="w-4 h-4 inline mr-2" />
              Start Date
            </label>
            <input
              type="date"
              value={baseDate}
              onChange={(e) => setBaseDate(e.target.value)}
              className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Base Time
            </label>
            <input
              type="time"
              value={baseTime}
              onChange={(e) => setBaseTime(e.target.value)}
              className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Days Between Rounds
          </label>
          <input
            type="number"
            value={daysBetweenRounds}
            onChange={(e) => setDaysBetweenRounds(parseInt(e.target.value) || 7)}
            min="1"
            max="30"
            className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
          <p className="text-xs text-slate-500 mt-1">
            Round {recommendedRounds} will end {daysBetweenRounds * (recommendedRounds - 1)} days after start date
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            <MapPin className="w-4 h-4 inline mr-2" />
            Venue (Optional)
          </label>
          <input
            type="text"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="Default venues will be assigned"
            className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <button
          type="submit"
          disabled={creating}
          className="w-full py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {creating ? (
            <>
              <Loader className="w-5 h-5 animate-spin" />
              Generating Swiss Tournament...
            </>
          ) : (
            <>
              <Trophy className="w-5 h-5" />
              Generate Swiss Tournament
            </>
          )}
        </button>
      </form>
    </div>
  );
}
