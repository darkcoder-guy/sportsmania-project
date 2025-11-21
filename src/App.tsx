import { useAuth } from './contexts/AuthContext';
import LoginPage from './pages/LoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import PlayerDashboard from './pages/player/PlayerDashboard';
import SpectatorDashboard from './pages/spectator/SpectatorDashboard';

function App() {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  if (!user || !profile) {
    return <LoginPage />;
  }

  switch (profile.role) {
    case 'admin':
      return <AdminDashboard />;
    case 'player':
      return <PlayerDashboard />;
    case 'spectator':
      return <SpectatorDashboard />;
    default:
      return <LoginPage />;
  }
}

export default App;
