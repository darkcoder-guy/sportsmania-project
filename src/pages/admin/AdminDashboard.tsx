import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { AdminSportProvider, useAdminSport } from '../../contexts/AdminSportContext';
import { Home, Calendar, Play, CheckCircle, LogOut, Users, UsersRound, List } from 'lucide-react';
import AdminSportSwitcher from '../../components/AdminSportSwitcher';
import AdminHome from './AdminHome';
import SimpleCricketTeamsPage from './SimpleCricketTeamsPage';
import SimpleCricketSchedulePage from './SimpleCricketSchedulePage';
import FootballTeamsPage from './FootballTeamsPage';
import FootballSchedulePage from './FootballSchedulePage';
import BasketballTeamsPage from './BasketballTeamsPage';
import BasketballSchedulePage from './BasketballSchedulePage';
import LiveMatchesPage from './LiveMatchesPage';
import FinishedMatchesPage from './FinishedMatchesPage';
import MatchesManagementPage from './MatchesManagementPage';
// Commented out - using simple Supabase-only pages for College Cricket demo
// import CollegeCricketTeamsPage from './CollegeCricketTeamsPage';
// import CollegeCricketSchedulePage from './CollegeCricketSchedulePage';
// import TeamsPageEnhanced from './TeamsPageEnhanced';
// import SimpleSchedulingPage from './SimpleSchedulingPage';

type TabType = 'home' | 'teams' | 'scheduling' | 'matches' | 'live' | 'finished';

function AdminDashboardContent() {
  const [activeTab, setActiveTab] = useState<TabType>('home');
  const { profile, signOut } = useAuth();
  const { selectedSport } = useAdminSport();

  const tabs = [
    { id: 'home' as TabType, label: 'Home', icon: Home },
    { id: 'teams' as TabType, label: 'Teams', icon: UsersRound },
    { id: 'scheduling' as TabType, label: 'Schedule', icon: Calendar },
    { id: 'matches' as TabType, label: 'All Matches', icon: List },
    { id: 'live' as TabType, label: 'Live', icon: Play },
    { id: 'finished' as TabType, label: 'Finished', icon: CheckCircle },
  ];

  return (
    <div className="min-h-screen bg-slate-900">
      <nav className="bg-slate-800 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Users className="w-8 h-8 text-emerald-500 mr-3" />
              <div>
                <h1 className="text-xl font-bold text-white">SportsMania</h1>
                <p className="text-xs text-slate-400">Admin Dashboard</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm font-medium text-white">{profile?.full_name || 'Admin'}</p>
                <p className="text-xs text-slate-400 capitalize">{profile?.role}</p>
              </div>
              <button
                onClick={signOut}
                className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="mb-6">
          <AdminSportSwitcher />
        </div>

        <div className="flex gap-2 mb-6 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${
                  activeTab === tab.id
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
          {activeTab === 'home' && <AdminHome />}
          {activeTab === 'teams' && (
            selectedSport === 'Cricket' ? <SimpleCricketTeamsPage /> :
            selectedSport === 'Football' ? <FootballTeamsPage /> :
            <BasketballTeamsPage />
          )}
          {activeTab === 'scheduling' && (
            selectedSport === 'Cricket' ? <SimpleCricketSchedulePage /> :
            selectedSport === 'Football' ? <FootballSchedulePage /> :
            <BasketballSchedulePage />
          )}
          {activeTab === 'matches' && <MatchesManagementPage />}
          {activeTab === 'live' && <LiveMatchesPage />}
          {activeTab === 'finished' && <FinishedMatchesPage />}
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <AdminSportProvider>
      <AdminDashboardContent />
    </AdminSportProvider>
  );
}
