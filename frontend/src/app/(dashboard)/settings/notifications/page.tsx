'use client';

import { PageShell } from '@/components/ui/PageShell';
import { Bell, Mail, MessageSquare, Smartphone } from 'lucide-react';

const NOTIFICATION_TYPES = [
  { id: 'email_verified', label: 'Email Verified', description: 'When your email is successfully verified.' },
  { id: 'bill_scan_ready', label: 'Bill Scan Ready', description: 'When an AI bill scan finishes processing.' },
  { id: 'low_stock', label: 'Low Stock Alerts', description: 'When inventory items fall below reorder level.' },
  { id: 'payment_received', label: 'Payment Received', description: 'When a customer payment is recorded.' },
  { id: 'team_invite', label: 'Team Invites', description: 'When you are invited to a workspace.' },
  { id: 'billing_reminder', label: 'Billing Reminders', description: 'When your subscription is due to expire.' },
  { id: 'sale_completed', label: 'Sale Completed', description: 'When a new sale is recorded.' },
  { id: 'system_alert', label: 'System Alerts', description: 'Important service notifications.' },
];

const CHANNELS = [
  { id: 'in-app', icon: Bell, label: 'In-App' },
  { id: 'email', icon: Mail, label: 'Email' },
  { id: 'sms', icon: MessageSquare, label: 'SMS' },
];

export default function NotificationSettingsPage() {
  return (
    <PageShell title="Notifications" subtitle="Choose how you receive notifications for each type of activity.">
      <div className="space-y-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)]">
                <th className="text-left py-3 pr-4 font-medium">Notification Type</th>
                {CHANNELS.map((ch) => (
                  <th key={ch.id} className="text-center py-3 px-2 font-medium">
                    <div className="flex items-center justify-center gap-1">
                      <ch.icon size={14} />
                      <span className="hidden sm:inline">{ch.label}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {NOTIFICATION_TYPES.map((nt) => (
                <tr key={nt.id} className="border-b border-[var(--border-subtle)]">
                  <td className="py-3 pr-4">
                    <p className="font-medium">{nt.label}</p>
                    <p className="text-xs text-[var(--text-muted)]">{nt.description}</p>
                  </td>
                  {CHANNELS.map((ch) => (
                    <td key={ch.id} className="text-center py-3 px-2">
                      <input
                        type="checkbox"
                        defaultChecked={ch.id !== 'sms' || nt.id === 'low_stock' || nt.id === 'team_invite'}
                        className="h-4 w-4 rounded border-[var(--border-subtle)] text-[var(--accent)] focus:ring-[var(--accent)]"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          Notification preferences are saved automatically. SMS notifications may incur charges.
        </p>
      </div>
    </PageShell>
  );
}
