import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, RefreshCw, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { notificationService } from '../../services/notificationService';
import { NotificationResponse } from '../../types/api';

interface NotificationBellProps {
  buttonClassName: string;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({ buttonClassName }) => {
  const { user, role, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (!isAuthenticated || !user) return;
    setIsLoading(true);
    try {
      let data: NotificationResponse[] = [];
      if (role === 'RESTAURANT' && user.restaurantId) {
        data = await notificationService.getByRestaurant(user.restaurantId);
      } else if (user.userId) {
        data = await notificationService.getByUser(user.userId);
      }
      setNotifications(data);
    } catch {
      // Keep UI quiet on transient network errors
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, user, role]);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      setNotifications([]);
      return;
    }
    loadNotifications();
    const timer = setInterval(loadNotifications, 20000);
    return () => clearInterval(timer);
  }, [isAuthenticated, user, loadNotifications]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!isAuthenticated || !user) {
    return null;
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleOpenToggle = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next) {
      loadNotifications();
    }
  };

  const handleNotificationClick = async (item: NotificationResponse) => {
    if (!item.read) {
      try {
        await notificationService.markAsRead(item.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
        );
      } catch {
        // ignore
      }
    }
    if (item.orderId) {
      setIsOpen(false);
      if (role === 'RESTAURANT') {
        navigate('/restaurant/orders');
      } else if (role === 'CUSTOMER') {
        navigate(`/track/${item.orderId}`);
      }
    }
  };

  const handleMarkAllRead = async () => {
    if (role === 'RESTAURANT' && user.restaurantId) {
      const unread = notifications.filter((n) => !n.read);
      await Promise.all(unread.map((n) => notificationService.markAsRead(n.id).catch(() => null)));
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      return;
    }
    if (user.userId) {
      try {
        await notificationService.markAllAsRead(user.userId);
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      } catch {
        // ignore
      }
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    try {
      await notificationService.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch {
      // ignore
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleOpenToggle}
        className={`relative p-2.5 rounded-full transition-colors cursor-pointer ${buttonClassName}`}
        aria-label="Notifications"
        title="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-[#FF5A1F] text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-3xl border border-warm-200 shadow-2xl overflow-hidden z-50 text-[#14171B]">
          <div className="px-4 py-3 border-b border-warm-100 flex items-center justify-between bg-[#FAF8F5]">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#FF5A1F]" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF5A1F] hover:underline cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark all</span>
                </button>
              )}
              <button
                type="button"
                onClick={loadNotifications}
                className="p-1 rounded-lg hover:bg-warm-200/60 text-charcoal-600 cursor-pointer"
                title="Refresh notifications"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-warm-100">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-charcoal-600">
                No notifications yet. Order updates appear here automatically.
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleNotificationClick(item)}
                  className={`p-3.5 text-xs flex items-start justify-between gap-2.5 cursor-pointer transition-colors hover:bg-warm-50 ${
                    !item.read ? 'bg-tangerine-50/40' : ''
                  }`}
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      {!item.read && <span className="w-2 h-2 rounded-full bg-[#FF5A1F] shrink-0" />}
                      <span className="font-bold text-[#14171B]">{item.title}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-warm-100 text-charcoal-600">
                        {item.type}
                      </span>
                    </div>
                    <p className="text-charcoal-700 leading-snug">{item.message}</p>
                    {item.createdAt && (
                      <div className="text-[10px] text-charcoal-500">
                        {new Date(item.createdAt).toLocaleString()}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleDelete(e, item.id)}
                    title="Delete notification"
                    className="p-1.5 rounded-lg text-charcoal-400 hover:text-rose-600 hover:bg-rose-50 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

