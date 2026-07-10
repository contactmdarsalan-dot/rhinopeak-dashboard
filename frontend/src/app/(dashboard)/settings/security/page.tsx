'use client';

import { useState } from 'react';
import { PageShell } from '@/components/ui/PageShell';
import { MfaEnrollment } from '@/components/auth/MfaEnrollment';
import { SessionList } from '@/components/auth/SessionList';
import { changePassword } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Loader2, Eye, EyeOff, Shield, Monitor } from 'lucide-react';

function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const response = await changePassword(currentPassword, newPassword);
      setMessage(response.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to change password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="space-y-4">
      <h3 className="text-lg font-medium">Change Password</h3>
      <form onSubmit={handleSubmit} className="space-y-3 max-w-md">
        <div>
          <label htmlFor="current-pw" className="block text-sm font-medium mb-1">Current password</label>
          <div className="relative">
            <input
              id="current-pw"
              type={showCurrent ? 'text' : 'password'}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] px-4 py-3 pr-12 text-sm outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
              required
            />
            <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" tabIndex={-1}>
              {showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        <div>
          <label htmlFor="new-pw" className="block text-sm font-medium mb-1">New password</label>
          <div className="relative">
            <input
              id="new-pw"
              type={showNew ? 'text' : 'password'}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] px-4 py-3 pr-12 text-sm outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
              required
              minLength={8}
            />
            <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" tabIndex={-1}>
              {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        {error && <div className="rounded-xl border border-[var(--danger-bg)] bg-[var(--danger-bg)] p-3 text-sm text-[var(--danger-text)]">{error}</div>}
        {message && <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">{message}</div>}
        <Button type="submit" disabled={loading || !currentPassword || !newPassword}>
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Update Password
        </Button>
      </form>
    </section>
  );
}

export default function SecuritySettingsPage() {
  return (
    <PageShell title="Security" subtitle="Manage your password, two-factor authentication, and active sessions.">
      <div className="space-y-10">
        <ChangePasswordForm />
        <hr className="border-[var(--border-subtle)]" />
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Shield size={20} className="text-[var(--accent)]" />
            <h3 className="text-lg font-medium">Two-Factor Authentication</h3>
          </div>
          <MfaEnrollment />
        </section>
        <hr className="border-[var(--border-subtle)]" />
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Monitor size={20} className="text-[var(--accent)]" />
            <h3 className="text-lg font-medium">Active Sessions</h3>
          </div>
          <SessionList />
        </section>
      </div>
    </PageShell>
  );
}
