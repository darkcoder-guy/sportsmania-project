import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { LogOut, Trophy, Home, User, Users, Calendar, Bell } from 'lucide-react';
import PlayerHome from './PlayerHome';
import MyProfilePage from './MyProfilePage';
import MyTeamsPage from './MyTeamsPage';
import MySchedulePage from './MySchedulePage';
import NotificationsPage from './NotificationsPage';

type Page = 'home' | 'profile' | 'teams' | 'schedule' | 'notifications';

export default function PlayerDashboard() {
  const { profile, signOut } = useAuth();
  const [currentPage, setCurrentPage] = useState<Page>('home');

  const navigation = [
    { id: 'home', name: 'Home', icon: Home },
    { id: 'profile', name: 'My Profile', icon: User },
    { id: 'teams', name: 'My Teams', icon: Users },
    { id: 'schedule', name: 'My Schedule', icon: Calendar },
    { id: 'notifications', name: 'Notifications', icon: Bell },
  ];

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <PlayerHome />;
      case 'profile':
        return <MyProfilePage />;
      case 'teams':
        return <MyTeamsPage />;
      case 'schedule':
        return <MySchedulePage />;
      case 'notifications':
        return <NotificationsPage />;
      default:
        return <PlayerHome />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-900">
      <nav className="bg-slate-800 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Trophy className="w-8 h-8 text-emerald-500 mr-3" />
              <div>
                <h1 className="text-xl font-bold text-white">SportsMania</h1>
                <p className="text-xs text-slate-400">Player Panel</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm font-medium text-white">{profile?.full_name || 'Player'}</p>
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-6">
          <aside className="lg:w-64">
            <nav className="bg-slate-800 rounded-lg border border-slate-700 p-4 space-y-2 sticky top-8">
              {navigation.map((item) => {
                const Icon = item.icon;
                const isActive = currentPage === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => setCurrentPage(item.id as Page)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                      isActive
                        ? 'bg-emerald-500 text-white'
                        : 'text-slate-400 hover:bg-slate-700 hover:text-white'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {item.name}
                  </button>
                );
              })}
            </nav>
          </aside>

          <main className="flex-1">
            {renderPage()}
          </main>
        </div>
      </div>
    </div>
  );
}
