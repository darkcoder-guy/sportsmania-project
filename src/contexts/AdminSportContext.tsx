import { createContext, useContext, useState, ReactNode, useEffect } from 'react';

export type Sport = 'Cricket' | 'Football' | 'Basketball';

interface AdminSportContextType {
  selectedSport: Sport;
  setSelectedSport: (sport: Sport) => void;
  sportId: string | null;
}

const AdminSportContext = createContext<AdminSportContextType | undefined>(undefined);

export function AdminSportProvider({ children }: { children: ReactNode }) {
  const [selectedSport, setSelectedSport] = useState<Sport>('Cricket');
  const [sportId, setSportId] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('adminSelectedSport');
    if (saved && (saved === 'Cricket' || saved === 'Football' || saved === 'Basketball')) {
      setSelectedSport(saved as Sport);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('adminSelectedSport', selectedSport);
  }, [selectedSport]);

  return (
    <AdminSportContext.Provider value={{ selectedSport, setSelectedSport, sportId }}>
      {children}
    </AdminSportContext.Provider>
  );
}

export function useAdminSport() {
  const context = useContext(AdminSportContext);
  if (context === undefined) {
    throw new Error('useAdminSport must be used within AdminSportProvider');
  }
  return context;
}
