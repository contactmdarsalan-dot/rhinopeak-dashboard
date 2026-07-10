'use client';

import { useEffect, useCallback, useState } from 'react';
import { useAppStore } from '@/lib/store';
import { listNotifications, markNotificationRead } from '@/lib/api';
import { Bell, ScanLine, Package, CreditCard, UserPlus, ShoppingCart, AlertTriangle, CheckCheck } from 'lucide-react';

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  actionUrl: string;
  readAt: string | null;
  createdAt: string;
}

const TYPE_ICONS: Record<string, React.ReactNode> = {
  email_verified: <CheckCheck size={16} />,
  bill_scan_ready: <ScanLine size={16} />,
  low_stock: <Package size={16} />,
  payment_received: <CreditCard size={16} />,
  team_invite: <UserPlus size={16} />,
  sale_completed: <ShoppingCart size={16} />,
  system_alert: <AlertTriangle size={16} />,
};

interface NotificationListProps {
  onClose?: () => void;
}

export function NotificationList({ onClose }: NotificationListProps) {
  const { unreadCount, setUnreadCount } = useAppStore();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    try {
      const response = await listNotifications();
      setNotifications(response.notifications);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n)),
      );
      setUnreadCount(Math.max(0, unreadCount - 1));
    } catch {
      // silently fail
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--border-subtle)] border-t-[var(--accent)]" />
      </div>
    );
  }

  if (notifications.length === 0) {
    return (
      <div className="flex flex-col items-center py-8 text-center">
        <Bell size={32} className="text-[var(--text-muted)] mb-2" />
        <p className="text-sm text-[var(--text-muted)]">No notifications yet</p>
      </div>
    );
  }

  const formatTime = (iso: string) => {
    try {
      const d = new Date(iso);
      const now = new Date();
      const diff = now.getTime() - d.getTime();
      if (diff < 60000) return 'Just now';
      if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
      if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
      return d.toLocaleDateString();
    } catch {
      return iso;
    }
  };

  return (
    <div className="divide-y divide-[var(--border-subtle)]">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`flex items-start gap-3 px-4 py-3 transition-colors ${
            !notification.readAt ? 'bg-[var(--accent)]/5' : ''
          } hover:bg-[var(--surface-muted)]`}
        >
          <div className={`mt-0.5 flex-shrink-0 ${!notification.readAt ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}`}>
            {TYPE_ICONS[notification.type] || <Bell size={16} />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className={`text-sm ${!notification.readAt ? 'font-semibold' : ''} truncate`}>
                {notification.title}
              </p>
              <span className="flex-shrink-0 text-xs text-[var(--text-muted)]">{formatTime(notification.createdAt)}</span>
            </div>
            {notification.body && (
              <p className="mt-0.5 text-xs text-[var(--text-secondary)] line-clamp-2">{notification.body}</p>
            )}
            {!notification.readAt && (
              <button
                type="button"
                onClick={() => handleMarkRead(notification.id)}
                className="mt-1 text-xs text-[var(--accent)] hover:underline"
              >
                Mark as read
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
