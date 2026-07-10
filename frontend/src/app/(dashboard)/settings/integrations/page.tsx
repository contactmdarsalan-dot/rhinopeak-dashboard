'use client';

import { useState, useEffect, useCallback } from 'react';
import { PageShell } from '@/components/ui/PageShell';
import { Button } from '@/components/ui/button';
import { listApiKeys, createApiKey, revokeApiKey } from '@/lib/api';
import { Loader2, Key, Plus, Trash2, Copy, CheckCircle2 } from 'lucide-react';

interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  permissions: string[];
  lastUsedAt: string;
  createdAt: string;
}

function ApiKeyManager() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newKey, setNewKey] = useState('');
  const [copied, setCopied] = useState(false);

  const fetchKeys = useCallback(async () => {
    setLoading(true);
    try {
      const response = await listApiKeys();
      setKeys(response.apiKeys);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchKeys(); }, [fetchKeys]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await createApiKey(newName);
      setNewKey(response.key);
      setNewName('');
      await fetchKeys();
    } catch {
      // silently fail
    }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm('Revoke this API key? Any services using it will lose access.')) return;
    try {
      await revokeApiKey(id);
      setKeys((prev) => prev.filter((k) => k.id !== id));
    } catch {
      // silently fail
    }
  };

  if (newKey) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950">
        <div className="flex items-center gap-2 mb-3">
          <CheckCircle2 size={18} className="text-amber-600" />
          <p className="font-medium text-amber-800 dark:text-amber-300">API Key Created</p>
        </div>
        <p className="mb-2 text-sm text-amber-700 dark:text-amber-400">Copy this key now. You will not be able to see it again.</p>
        <div className="flex items-center gap-2 mb-3">
          <code className="flex-1 rounded-lg bg-white dark:bg-amber-900 px-3 py-2 text-sm font-mono border border-amber-200 dark:border-amber-700 break-all">{newKey}</code>
          <Button
            variant="outline"
            size="sm"
            onClick={() => { navigator.clipboard.writeText(newKey); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
          >
            <Copy size={14} className="mr-1" />
            {copied ? 'Copied!' : 'Copy'}
          </Button>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setNewKey('')}>Dismiss</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[var(--text-secondary)]">API keys allow external services to authenticate as your workspace.</p>
        <Button size="sm" onClick={() => setShowCreate(!showCreate)}>
          <Plus size={14} className="mr-1" />
          New Key
        </Button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Key name (e.g., My App)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] px-4 py-2 text-sm outline-none focus:border-[var(--accent)]"
            required
            maxLength={100}
          />
          <Button type="submit" disabled={!newName}>Generate</Button>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-[var(--text-muted)]" /></div>
      ) : keys.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-6 text-center text-sm text-[var(--text-muted)]">
          No API keys created yet.
        </div>
      ) : (
        <div className="space-y-2">
          {keys.map((key) => (
            <div key={key.id} className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] p-3">
              <div className="flex items-center gap-3 min-w-0">
                <Key size={16} className="flex-shrink-0 text-[var(--text-muted)]" />
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{key.name}</p>
                  <p className="text-xs text-[var(--text-muted)] font-mono">{key.prefix}... &middot; {key.permissions?.length || 0} permissions</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => handleRevoke(key.id)} className="flex-shrink-0 ml-2">
                <Trash2 size={14} className="text-[var(--danger-text)]" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function IntegrationsSettingsPage() {
  return (
    <PageShell title="Integrations" subtitle="Manage API keys and connected services for your workspace.">
      <div className="space-y-8">
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Key size={20} className="text-[var(--accent)]" />
            <h3 className="text-lg font-medium">API Keys</h3>
          </div>
          <ApiKeyManager />
        </section>

        <hr className="border-[var(--border-subtle)]" />

        <section className="space-y-3">
          <h3 className="text-lg font-medium">Connected Services</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] p-4">
              <p className="font-medium">Google Sign-In</p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ? 'Configured' : 'Not configured'}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] p-4">
              <p className="font-medium">Email (SMTP)</p>
              <p className="text-xs text-[var(--text-muted)] mt-1">Used for password resets, notifications, and team invites.</p>
            </div>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
