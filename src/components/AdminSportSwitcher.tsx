import { useAdminSport, Sport } from '../contexts/AdminSportContext';
import { Trophy, CircleDot, Dribbble } from 'lucide-react';

export default function AdminSportSwitcher() {
  const { selectedSport, setSelectedSport } = useAdminSport();

  const sports: { name: Sport; icon: typeof Trophy; color: string }[] = [
    { name: 'Cricket', icon: Trophy, color: 'emerald' },
    { name: 'Football', icon: CircleDot, color: 'blue' },
    { name: 'Basketball', icon: Dribbble, color: 'orange' },
  ];

  return (
    <div className="bg-slate-700 rounded-lg p-1 inline-flex gap-1">
      {sports.map((sport) => {
        const Icon = sport.icon;
        const isActive = selectedSport === sport.name;
        return (
          <button
            key={sport.name}
            onClick={() => setSelectedSport(sport.name)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
              isActive
                ? `bg-${sport.color}-500 text-white shadow-lg`
                : 'text-slate-300 hover:bg-slate-600'
            }`}
          >
            <Icon className="w-4 h-4" />
            {sport.name}
          </button>
        );
      })}
    </div>
  );
}
