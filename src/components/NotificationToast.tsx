import { useEffect, useState } from 'react';
import { X, Bell, AlertTriangle, Info, CheckCircle } from 'lucide-react';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
}

interface NotificationToastProps {
  notifications: Notification[];
  onDismiss: (id: string) => void;
}

export function NotificationToast({ notifications, onDismiss }: NotificationToastProps) {
  const [visible, setVisible] = useState<Record<string, boolean>>({});

  useEffect(() => {
    notifications.forEach(notif => {
      setVisible(prev => ({ ...prev, [notif.id]: true }));

      const timer = setTimeout(() => {
        setVisible(prev => ({ ...prev, [notif.id]: false }));
        setTimeout(() => onDismiss(notif.id), 300);
      }, 5000);

      return () => clearTimeout(timer);
    });
  }, [notifications]);

  const getIcon = (type: string) => {
    switch (type) {
      case 'alert':
      case 'clash':
        return <AlertTriangle className="w-5 h-5" />;
      case 'match':
      case 'update':
        return <Bell className="w-5 h-5" />;
      case 'success':
        return <CheckCircle className="w-5 h-5" />;
      default:
        return <Info className="w-5 h-5" />;
    }
  };

  const getColor = (type: string) => {
    switch (type) {
      case 'alert':
      case 'clash':
        return 'bg-yellow-500/90 border-yellow-600 text-yellow-50';
      case 'success':
        return 'bg-emerald-500/90 border-emerald-600 text-emerald-50';
      case 'match':
      case 'update':
        return 'bg-blue-500/90 border-blue-600 text-blue-50';
      default:
        return 'bg-slate-700/90 border-slate-600 text-slate-50';
    }
  };

  return (
    <div className="fixed top-4 right-4 z-50 space-y-3 max-w-sm">
      {notifications.map((notif) => (
        <div
          key={notif.id}
          className={`${getColor(notif.type)} rounded-lg border-2 shadow-lg p-4 transition-all duration-300 ${
            visible[notif.id] ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-full'
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5">{getIcon(notif.type)}</div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-sm mb-1">{notif.title}</p>
              <p className="text-sm opacity-90">{notif.message}</p>
            </div>
            <button
              onClick={() => {
                setVisible(prev => ({ ...prev, [notif.id]: false }));
                setTimeout(() => onDismiss(notif.id), 300);
              }}
              className="hover:opacity-70 transition-opacity"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
