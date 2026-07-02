'use client';
import { Trash2, UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { createPlatformAdmin, type PlatformAdminUser, type PlatformBootstrap, type PlatformSession } from '@/lib/api';
import { Button, Badge, Field, Modal, controlStyle } from '@/components/ui/Primitives';
import { validateEmail } from '@/lib/utils';
import { adminRoleOptions, adminStatusOptions, initials, readableDate } from './types';

interface AdminsSectionProps {
  bootstrap: PlatformBootstrap;
  session: PlatformSession;
  isPlatformOwner: boolean;
  isSubmitting: boolean;
  onUpdateCache: (bootstrap: PlatformBootstrap) => void;
  onUpdateAdmin: (adminId: string, patch: Partial<PlatformAdminUser> & { password?: string }) => Promise<void>;
  onDeleteAdmin: (admin: PlatformAdminUser) => void;
  onError: (msg: string) => void;
  onMessage: (msg: string) => void;
}

export function AdminsSection({
  bootstrap, session, isPlatformOwner, isSubmitting,
  onUpdateCache, onUpdateAdmin, onDeleteAdmin, onError, onMessage,
}: AdminsSectionProps) {
  const [showCreateAdmin, setShowCreateAdmin] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminRole, setAdminRole] = useState<'Super Admin' | 'Support Admin'>('Super Admin');
  const [adminPasswordEdits, setAdminPasswordEdits] = useState<Record<string, string>>({});

  const platformAdmins = bootstrap.admins ?? [];

  const submitNewAdmin = async (event: FormEvent) => {
    event.preventDefault();
    const emailError = validateEmail(adminEmail);
    if (emailError) { onError(emailError); return; }
    onError('');
    try {
      const response = await createPlatformAdmin(session.accessToken, {
        name: adminName, email: adminEmail, password: adminPassword, role: adminRole,
      });
      onUpdateCache(response.bootstrap);
      setShowCreateAdmin(false);
      setAdminName('');
      setAdminEmail('');
      setAdminPassword('');
      setAdminRole('Super Admin');
      onMessage(`${response.admin.email} added as ${response.admin.role}.`);
    } catch (requestError) {
      onError(requestError instanceof Error ? requestError.message : 'Could not create platform admin.');
    }
  };

  return (
    <>
      <div className="platform-page-heading">
        <div>
          <p style={{ color: 'var(--accent)', fontSize: 11, fontWeight: 850, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Admins</p>
          <h1>Platform admins and SaaS owner roles</h1>
          <p style={{ maxWidth: 720, marginTop: 6 }}>Only the platform owner can create admins, change roles, suspend access, or reset passwords.</p>
        </div>
        {isPlatformOwner && <Button onClick={() => setShowCreateAdmin(true)}><UserPlus size={14} /> Create admin</Button>}
      </div>

      <section className="platform-panel">
        <div style={{ padding: '15px 16px', borderBottom: '1px solid var(--border)' }}>
          <p style={{ fontSize: 14, fontWeight: 800 }}>Admin directory</p>
          <p className="platform-muted" style={{ fontSize: 12, marginTop: 2 }}>{platformAdmins.length} platform accounts</p>
        </div>
        <div className="platform-table-wrap">
          <table className="platform-table">
            <thead>
              <tr>
                <th>Admin</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last active</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {platformAdmins.map((admin) => {
                const lockedOwner = admin.role === 'Platform Owner';
                return (
                  <tr key={admin.id}>
                    <td data-label="Admin">
                      <div className="platform-entity">
                        <span className="platform-avatar">{initials(admin.name)}</span>
                        <div>
                          <p style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{admin.name}</p>
                          <p className="platform-muted" style={{ fontSize: 12 }}>{admin.email}</p>
                        </div>
                      </div>
                    </td>
                    <td data-label="Role">
                      {isPlatformOwner && !lockedOwner ? (
                        <select value={admin.role} disabled={isSubmitting} onChange={(e) => onUpdateAdmin(admin.id, { role: e.target.value as PlatformAdminUser['role'] })} style={{ ...controlStyle, width: 130, minHeight: 32, padding: '5px 8px' }}>
                          {adminRoleOptions.map((item) => <option key={item}>{item}</option>)}
                        </select>
                      ) : (
                        <Badge tone={lockedOwner ? 'accent' : 'info'}>{admin.role}</Badge>
                      )}
                    </td>
                    <td data-label="Status">
                      {isPlatformOwner && !lockedOwner ? (
                        <select value={admin.status} disabled={isSubmitting} onChange={(e) => onUpdateAdmin(admin.id, { status: e.target.value as PlatformAdminUser['status'] })} style={{ ...controlStyle, width: 110, minHeight: 32, padding: '5px 8px' }}>
                          {adminStatusOptions.map((item) => <option key={item}>{item}</option>)}
                        </select>
                      ) : (
                        <Badge tone={admin.status === 'Active' ? 'success' : admin.status === 'Suspended' ? 'danger' : 'warning'}>{admin.status}</Badge>
                      )}
                    </td>
                    <td data-label="Last active">{readableDate(admin.lastActive)}</td>
                    <td data-label="Actions">
                      <div style={{ display: 'flex', gap: 6 }}>
                        {isPlatformOwner && (
                          <input
                            type="password"
                            minLength={10}
                            value={adminPasswordEdits[admin.id] ?? ''}
                            onChange={(e) => setAdminPasswordEdits((current) => ({ ...current, [admin.id]: e.target.value }))}
                            placeholder="New password"
                            style={{ ...controlStyle, minHeight: 32, width: 120, padding: '5px 8px', fontSize: 11 }}
                          />
                        )}
                        {isPlatformOwner && !lockedOwner && (
                          <Button variant="secondary" disabled={isSubmitting || !(adminPasswordEdits[admin.id] ?? '').trim()} onClick={() => onUpdateAdmin(admin.id, { password: adminPasswordEdits[admin.id] })}>
                            Reset
                          </Button>
                        )}
                        <Button variant="danger" disabled={!isPlatformOwner || lockedOwner || isSubmitting} onClick={() => onDeleteAdmin(admin)}>
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!platformAdmins.length && (
                <tr>
                  <td colSpan={5}>
                    <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-secondary)' }}>
                      <UserPlus size={28} color="var(--text-muted)" />
                      <p style={{ fontWeight: 800, color: 'var(--text-primary)', marginTop: 10 }}>No platform admins</p>
                      <p style={{ fontSize: 13, marginTop: 4 }}>Create the first admin to help manage the platform.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showCreateAdmin && (
        <Modal title="Create Platform Admin" subtitle="Only the SaaS platform owner can create operators." onClose={() => setShowCreateAdmin(false)}>
          <form onSubmit={submitNewAdmin} style={{ display: 'grid', gap: 13 }}>
            <Field label="Name"><input value={adminName} onChange={(e) => setAdminName(e.target.value)} style={controlStyle} required /></Field>
            <Field label="Email"><input type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} style={controlStyle} required /></Field>
            <Field label="Role">
              <select value={adminRole} onChange={(e) => setAdminRole(e.target.value as 'Super Admin' | 'Support Admin')} style={controlStyle}>
                {adminRoleOptions.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Temporary password" hint="Min 10 characters. Share securely.">
              <input type="password" minLength={10} value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} style={controlStyle} required />
            </Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button variant="secondary" onClick={() => setShowCreateAdmin(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>Create admin</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
