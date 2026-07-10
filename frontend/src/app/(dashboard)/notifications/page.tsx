'use client';

import { PageShell } from '@/components/ui/PageShell';
import { NotificationList } from '@/components/notifications/NotificationList';
import { markAllNotificationsRead } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { CheckCheck } from 'lucide-react';

export default function NotificationsPage() {
  const { setUnreadCount } = useAppStore();

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setUnreadCount(0);
    } catch {
      // silently fail
    }
  };

  return (
    <PageShell
      title="Notifications"
      subtitle="View and manage all your workspace notifications."
      action={
        <Button variant="outline" size="sm" onClick={handleMarkAllRead}>
          <CheckCheck size={14} className="mr-1" />
          Mark all as read
        </Button>
      }
    >
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)]">
        <NotificationList />
      </div>
    </PageShell>
  );
}
