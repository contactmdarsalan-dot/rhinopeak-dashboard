'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { listSessions, revokeSession } from '@/lib/api';
import { Loader2, Smartphone, Monitor, Globe, XCircle } from 'lucide-react';

interface Session {
  id: string;
  userAgent: string;
  ipAddress: string;
  createdAt: string;
  lastActive: string;
  isCurrent: boolean;
}

function parseUserAgent(ua: string): { icon: React.ReactNode; label: string } {
  if (/mobile|android|iphone|ipad/i.test(ua)) return { icon: <Smartphone size={16} />, label: 'Mobile' };
  if (/chrome|firefox|safari|edge/i.test(ua)) return { icon: <Monitor size={16} />, label: 'Browser' };
  return { icon: <Globe size={16} />, label: 'Unknown' };
}

export function SessionList() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [error, setError] = useState('');

  const fetchSessions = useCallback(async () => {
    setLoading(true);
    try {
      const response = await listSessions();
      setSessions(response.sessions);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to load sessions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const handleRevoke = async (sessionId: string) => {
    setRevoking(sessionId);
    try {
      await revokeSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to revoke session.');
    } finally {
      setRevoking(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--text-muted)]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-[var(--danger-bg)] bg-[var(--danger-bg)] p-4 text-sm text-[var(--danger-text)]">
        {error}
        <button type="button" onClick={fetchSessions} className="ml-2 underline">Retry</button>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-6 text-center text-sm text-[var(--text-muted)]">
        No active sessions found.
      </div>
    );
  }

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-3">
      {sessions.map((session) => {
        const { icon, label } = parseUserAgent(session.userAgent);
        return (
          <div
            key={session.id}
            className={`flex items-center justify-between rounded-xl border p-4 ${
              session.isCurrent
                ? 'border-[var(--accent)] bg-[var(--accent)]/5'
                : 'border-[var(--border-subtle)] bg-[var(--surface-page)]'
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="mt-0.5 flex-shrink-0 text-[var(--text-muted)]">{icon}</div>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">
                  {session.userAgent || label}
                  {session.isCurrent && (
                    <span className="ml-2 text-xs text-[var(--accent)] font-normal">(current)</span>
                  )}
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  IP: {session.ipAddress || 'Unknown'} &middot; Last active: {formatDate(session.lastActive)}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Created: {formatDate(session.createdAt)}
                </p>
              </div>
            </div>
            {!session.isCurrent && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleRevoke(session.id)}
                disabled={revoking === session.id}
                className="flex-shrink-0 ml-3"
              >
                {revoking === session.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <XCircle size={16} className="text-[var(--danger-text)]" />
                )}
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}
