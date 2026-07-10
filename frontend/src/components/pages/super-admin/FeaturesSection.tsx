'use client';
import { Flag, RefreshCcw, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { createPlatformFeatureFlag, patchPlatformFeatureFlag, deletePlatformFeatureFlag, type PlatformBootstrap, type PlatformSession } from '@/lib/api';
import type { FeatureFlag } from '@/lib/domain';
import { Button, Badge, Field, Modal, ProgressBar, controlStyle } from '@/components/ui/Primitives';
import { featureAreaOptions, featureRiskOptions } from './types';

interface FeaturesSectionProps {
  bootstrap: PlatformBootstrap;
  session: PlatformSession;
  canManageFeatures: boolean;
  isSubmitting: boolean;
  isRefreshing: boolean;
  onRefresh: (msg?: string) => void;
  onUpdateCache: (bootstrap: PlatformBootstrap) => void;
  onError: (msg: string) => void;
  onMessage: (msg: string) => void;
}

export function FeaturesSection({
  bootstrap, session, canManageFeatures, isSubmitting, isRefreshing,
  onRefresh, onUpdateCache, onError, onMessage,
}: FeaturesSectionProps) {
  const [showCreateFlag, setShowCreateFlag] = useState(false);
  const [flagName, setFlagName] = useState('');
  const [flagDescription, setFlagDescription] = useState('');
  const [flagArea, setFlagArea] = useState<FeatureFlag['area']>('Platform');
  const [flagRisk, setFlagRisk] = useState<FeatureFlag['risk']>('Low');
  const [flagEnabled, setFlagEnabled] = useState(false);

  const featureFlags = bootstrap.featureFlags ?? [];

  const submitNewFeatureFlag = async (event: FormEvent) => {
    event.preventDefault();
    if (!session?.accessToken) return;
    onError('');
    try {
      const response = await createPlatformFeatureFlag(session.accessToken, {
        name: flagName, description: flagDescription, area: flagArea, enabled: flagEnabled, risk: flagRisk,
      });
      onUpdateCache(response.bootstrap);
      setShowCreateFlag(false);
      setFlagName('');
      setFlagDescription('');
      setFlagArea('Platform');
      setFlagRisk('Low');
      setFlagEnabled(false);
      onMessage(`${response.featureFlag.name} created.`);
    } catch (requestError) {
      onError(requestError instanceof Error ? requestError.message : 'Could not create feature flag.');
    }
  };

  const updateFeatureFlag = async (flagId: string, patch: Partial<FeatureFlag>) => {
    if (!session?.accessToken) return;
    onError('');
    try {
      const response = await patchPlatformFeatureFlag(session.accessToken, flagId, patch);
      onUpdateCache(response.bootstrap);
      onMessage('Feature flag updated.');
    } catch (requestError) {
      onError(requestError instanceof Error ? requestError.message : 'Feature flag update failed.');
    }
  };

  const removeFeatureFlag = (flag: FeatureFlag) => {
    if (!session?.accessToken) return;
    const run = async () => {
      onError('');
      try {
        const response = await deletePlatformFeatureFlag(session.accessToken, flag.id);
        onUpdateCache(response.bootstrap);
        onMessage(`${flag.name} deleted.`);
      } catch (requestError) {
        onError(requestError instanceof Error ? requestError.message : 'Delete failed.');
      }
    };
    if (typeof window !== 'undefined') {
      const confirmed = window.confirm(`Delete "${flag.name}"? This cannot be undone.`);
      if (confirmed) void run();
    }
  };

  return (
    <>
      <div className="platform-page-heading">
        <div>
          <p style={{ color: 'var(--accent)', fontSize: 11, fontWeight: 850, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Features</p>
          <h1>Roll out platform capabilities safely</h1>
          <p style={{ maxWidth: 720, marginTop: 6 }}>Toggle global feature availability and control rollout level.</p>
        </div>
        <div className="platform-toolbar" style={{ gap: 6 }}>
          {canManageFeatures && <Button onClick={() => setShowCreateFlag(true)}><Flag size={14} /> Create flag</Button>}
          <Button variant="secondary" onClick={() => onRefresh()} disabled={isRefreshing}><RefreshCcw size={14} /> Refresh</Button>
        </div>
      </div>

      <section className="platform-panel">
        <div style={{ padding: '15px 16px', borderBottom: '1px solid var(--border)' }}>
          <p style={{ fontSize: 14, fontWeight: 800 }}>Global feature flags</p>
          <p className="platform-muted" style={{ fontSize: 12, marginTop: 2 }}>These controls affect the SaaS platform, not one tenant only</p>
        </div>
        <div className="platform-table-wrap">
          <table className="platform-table">
            <thead>
              <tr>
                <th>Feature</th>
                <th>Area</th>
                <th>Risk</th>
                <th>Rollout</th>
                <th>State</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {featureFlags.map((flag) => (
                <tr key={flag.id}>
                  <td data-label="Feature">
                    <p style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{flag.name}</p>
                    <p className="platform-muted" style={{ fontSize: 12, maxWidth: 400 }}>{flag.description}</p>
                  </td>
                  <td data-label="Area"><Badge tone="info">{flag.area}</Badge></td>
                  <td data-label="Risk"><Badge tone={flag.risk === 'High' ? 'danger' : flag.risk === 'Medium' ? 'warning' : 'success'}>{flag.risk}</Badge></td>
                  <td data-label="Rollout" style={{ minWidth: 160 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>{flag.recommendedRollout ?? flag.rollout}%</span>
                      <ProgressBar value={flag.recommendedRollout ?? flag.rollout} tone={(flag.recommendedRollout ?? flag.rollout) < 50 ? 'warning' : 'success'} />
                    </div>
                  </td>
                  <td data-label="State">
                    <Button variant={flag.enabled ? 'secondary' : 'ghost'} disabled={!canManageFeatures || isSubmitting} onClick={() => updateFeatureFlag(flag.id, { enabled: !flag.enabled })} style={{ width: '100%' }}>
                      {flag.enabled ? 'Enabled' : 'Disabled'}
                    </Button>
                  </td>
                  <td data-label="Actions">
                    <Button variant="danger" disabled={!canManageFeatures || isSubmitting} onClick={() => removeFeatureFlag(flag)}>
                      <Trash2 size={14} /> Delete
                    </Button>
                  </td>
                </tr>
              ))}
              {!featureFlags.length && (
                <tr>
                  <td colSpan={6}>
                    <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-secondary)' }}>
                      <Flag size={28} color="var(--text-muted)" />
                      <p style={{ fontWeight: 800, color: 'var(--text-primary)', marginTop: 10 }}>No feature flags</p>
                      <p style={{ fontSize: 13, marginTop: 4 }}>Create a flag to enable or disable platform capabilities globally.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showCreateFlag && (
        <Modal title="Create Feature Flag" subtitle="Create a rollout control for platform capabilities." onClose={() => setShowCreateFlag(false)}>
          <form onSubmit={submitNewFeatureFlag} style={{ display: 'grid', gap: 13 }}>
            <Field label="Feature name"><input value={flagName} onChange={(e) => setFlagName(e.target.value)} style={controlStyle} required /></Field>
            <Field label="Description"><textarea value={flagDescription} onChange={(e) => setFlagDescription(e.target.value)} style={{ ...controlStyle, minHeight: 70 }} /></Field>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Field label="Area">
                <select value={flagArea} onChange={(e) => setFlagArea(e.target.value as FeatureFlag['area'])} style={controlStyle}>
                  {featureAreaOptions.map((item) => <option key={item}>{item}</option>)}
                </select>
              </Field>
              <Field label="Risk">
                <select value={flagRisk} onChange={(e) => setFlagRisk(e.target.value as FeatureFlag['risk'])} style={controlStyle}>
                  {featureRiskOptions.map((item) => <option key={item}>{item}</option>)}
                </select>
              </Field>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-secondary)', fontSize: 13 }}>
              <input type="checkbox" checked={flagEnabled} onChange={(e) => setFlagEnabled(e.target.checked)} />
              Enable after creation
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button variant="secondary" onClick={() => setShowCreateFlag(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>Create flag</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
