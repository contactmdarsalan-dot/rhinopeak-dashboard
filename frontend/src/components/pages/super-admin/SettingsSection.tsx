'use client';
import { Database, RefreshCcw } from 'lucide-react';
import type { PlatformBootstrap, PlatformSession } from '@/lib/api';
import { Button, Badge } from '@/components/ui/Primitives';
import { formatNumber } from '@/lib/utils';
import { readableDate } from './types';

interface SettingsSectionProps {
  bootstrap: PlatformBootstrap;
  session: PlatformSession;
  ownerExists: boolean;
  setupTokenRequired: boolean;
  dataMismatch: boolean;
  rawWorkspaceCount: number;
  displayedOrgCount: number;
  isRefreshing: boolean;
  onRefresh: (msg?: string) => void;
}

export function SettingsSection({
  bootstrap, session, ownerExists, setupTokenRequired,
  dataMismatch, rawWorkspaceCount, displayedOrgCount,
  isRefreshing, onRefresh,
}: SettingsSectionProps) {
  const database = bootstrap.database ?? { status: 'offline', name: 'MongoDB', counts: {}, checkedAt: '' };

  return (
    <>
      <div className="platform-page-heading">
        <div>
          <p style={{ color: 'var(--accent)', fontSize: 11, fontWeight: 850, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Settings</p>
          <h1>Platform configuration and database health</h1>
          <p style={{ maxWidth: 720, marginTop: 6 }}>Operational details for the owner portal, MongoDB, and collection counts.</p>
        </div>
        <Button variant="secondary" onClick={() => onRefresh()} disabled={isRefreshing}><RefreshCcw size={14} /> Refresh</Button>
      </div>

      <div className="platform-grid">
        <div className="platform-span-6">
          <section className="platform-panel">
            <div style={{ padding: '15px 16px', borderBottom: '1px solid var(--border)' }}>
              <p style={{ fontSize: 14, fontWeight: 800 }}>Database</p>
              <p className="platform-muted" style={{ fontSize: 12, marginTop: 2 }}>Live MongoDB connection</p>
            </div>
            <div className="platform-panel-pad platform-list">
              <div className="platform-list-row">
                <div>
                  <p style={{ fontWeight: 800 }}>Status</p>
                  <p className="platform-muted" style={{ fontSize: 12 }}>Checked {readableDate(database.checkedAt)}</p>
                </div>
                <Badge tone={database.status === 'online' ? 'success' : 'danger'}>{database.status}</Badge>
              </div>
              <div className="platform-list-row">
                <div>
                  <p style={{ fontWeight: 800 }}>Database name</p>
                  <p className="platform-muted" style={{ fontSize: 12 }}>{database.name}</p>
                </div>
                <Database size={18} color="var(--accent)" />
              </div>
            </div>
          </section>
        </div>
        <div className="platform-span-6">
          <section className="platform-panel">
            <div style={{ padding: '15px 16px', borderBottom: '1px solid var(--border)' }}>
              <p style={{ fontSize: 14, fontWeight: 800 }}>Platform state</p>
              <p className="platform-muted" style={{ fontSize: 12, marginTop: 2 }}>Owner portal status</p>
            </div>
            <div className="platform-panel-pad platform-list">
              <div className="platform-list-row">
                <div>
                  <p style={{ fontWeight: 800 }}>Owner account</p>
                  <p className="platform-muted" style={{ fontSize: 12 }}>{ownerExists ? 'Created' : 'Setup required'}</p>
                </div>
                <Badge tone={ownerExists ? 'success' : 'warning'}>{ownerExists ? 'Ready' : 'Setup'}</Badge>
              </div>
              <div className="platform-list-row">
                <div>
                  <p style={{ fontWeight: 800 }}>Setup token</p>
                  <p className="platform-muted" style={{ fontSize: 12 }}>{setupTokenRequired ? 'Required for first owner setup' : 'Not required locally'}</p>
                </div>
                <Badge tone={setupTokenRequired ? 'warning' : 'info'}>{setupTokenRequired ? 'Required' : 'Optional'}</Badge>
              </div>
            </div>
          </section>
        </div>
        <div className="platform-span-12">
          <section className="platform-panel">
            <div style={{ padding: '15px 16px', borderBottom: '1px solid var(--border)' }}>
              <p style={{ fontSize: 14, fontWeight: 800 }}>Database collection counts</p>
              <p className="platform-muted" style={{ fontSize: 12, marginTop: 2 }}>Compare MongoDB document counts against what the panel displays</p>
            </div>
            <div className="platform-panel-pad" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
              {Object.entries(database.counts).map(([key, value]) => {
                let note = '';
                if (key === 'workspaces') note = `(${displayedOrgCount} shown)`;
                const hasWarning = key === 'workspaces' && dataMismatch;
                return (
                  <div key={key} style={{ border: `1px solid ${hasWarning ? 'var(--warning)' : 'var(--border-subtle)'}`, borderRadius: 10, padding: 12 }}>
                    <p className="platform-muted" style={{ fontSize: 11, textTransform: 'uppercase', fontWeight: 800 }}>{key.replaceAll('_', ' ')}</p>
                    <p style={{ fontWeight: 900, fontSize: 22 }}>{formatNumber(value)}</p>
                    {note && <p className="platform-muted" style={{ fontSize: 11, marginTop: 2 }}>{note}</p>}
                  </div>
                );
              })}
              {!Object.keys(database.counts).length && (
                <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-secondary)' }}>
                  <Database size={28} color="var(--text-muted)" />
                  <p style={{ fontWeight: 800, color: 'var(--text-primary)', marginTop: 10 }}>No collection data</p>
                  <p style={{ fontSize: 13, marginTop: 4 }}>Database counts are not available. Check MongoDB connection.</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
