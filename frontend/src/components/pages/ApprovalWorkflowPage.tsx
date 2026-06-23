'use client';
import { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle, XCircle, AlertTriangle, Users, Settings, Shield,
  FileText, ClipboardList, Clock, UserCheck, UserX, Plus, Trash2, Edit3,
} from 'lucide-react';
import { Button, Field, Modal, Panel, PanelHeader, controlStyle, Badge } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';
import {
  listPendingApprovalsInBackend, getApprovalConfigInBackend,
  approveDocumentInBackend, rejectDocumentInBackend,
} from '@/lib/api';

type Tab = 'pending' | 'config';

interface PendingApproval {
  id: string;
  docType: string;
  docId: string;
  submittedBy: string;
  submittedAt: string;
  currentLevel: string;
  status: 'pending' | 'approved' | 'rejected';
}

interface ApprovalLevel {
  level: number;
  roleName: string;
  label: string;
}

interface ApprovalConfig {
  docType: string;
  enabled: boolean;
  levels: ApprovalLevel[];
}

const docTypes = ['Work Order', 'BMR', 'Cost Card', 'GRN', 'GDN'];

const presetPendingApprovals: PendingApproval[] = [
  { id: 'PA-001', docType: 'Work Order', docId: 'WO-2026-004', submittedBy: 'Ram P.', submittedAt: '2026-06-20 09:15', currentLevel: 'Waiting for Manager', status: 'pending' },
  { id: 'PA-002', docType: 'BMR', docId: 'BATCH-2026-004', submittedBy: 'Sita K.', submittedAt: '2026-06-19 14:30', currentLevel: 'Waiting for QA Review', status: 'pending' },
  { id: 'PA-003', docType: 'Cost Card', docId: 'SCC-2026-012', submittedBy: 'Hari G.', submittedAt: '2026-06-18 11:00', currentLevel: 'Waiting for Finance', status: 'pending' },
  { id: 'PA-004', docType: 'GRN', docId: 'GRN-2026-045', submittedBy: 'Mohan T.', submittedAt: '2026-06-20 08:45', currentLevel: 'Waiting for Store Incharge', status: 'pending' },
  { id: 'PA-005', docType: 'GDN', docId: 'GDN-2026-032', submittedBy: 'Anita S.', submittedAt: '2026-06-17 16:00', currentLevel: 'Waiting for Distribution Manager', status: 'pending' },
];

const presetApprovalConfigs: ApprovalConfig[] = [
  {
    docType: 'Work Order',
    enabled: true,
    levels: [
      { level: 1, roleName: 'Production Manager', label: 'Manager Approval' },
      { level: 2, roleName: 'Operations Head', label: 'Head Approval' },
    ],
  },
  {
    docType: 'BMR',
    enabled: true,
    levels: [
      { level: 1, roleName: 'Production Supervisor', label: 'Supervisor Sign-off' },
      { level: 2, roleName: 'QA Manager', label: 'QA Review' },
      { level: 3, roleName: 'Quality Head', label: 'Final QA Approval' },
    ],
  },
  {
    docType: 'Cost Card',
    enabled: true,
    levels: [
      { level: 1, roleName: 'Cost Accountant', label: 'Cost Review' },
      { level: 2, roleName: 'Finance Manager', label: 'Finance Approval' },
    ],
  },
  {
    docType: 'GRN',
    enabled: false,
    levels: [
      { level: 1, roleName: 'Store Incharge', label: 'Store Receipt' },
    ],
  },
  {
    docType: 'GDN',
    enabled: false,
    levels: [
      { level: 1, roleName: 'Store Incharge', label: 'Store Dispatch' },
      { level: 2, roleName: 'Distribution Manager', label: 'Dispatch Approval' },
    ],
  },
];

function actionColor(docType: string): string {
  const colors: Record<string, string> = {
    'Work Order': 'var(--accent)',
    'BMR': 'var(--accent)',
    'Cost Card': 'var(--accent-cyan)',
    'GRN': 'var(--warning)',
    'GDN': 'var(--success)',
  };
  return colors[docType] || 'var(--accent)';
}

const levelLabels = [
  'Waiting for Manager',
  'Waiting for Supervisor',
  'Waiting for QA Review',
  'Waiting for Finance',
  'Waiting for Store Incharge',
  'Waiting for Distribution Manager',
  'Waiting for Head Approval',
];

function PendingApprovalsTab({ tx }: { tx: (v: string) => string }) {
  const [approvals, setApprovals] = useState<PendingApproval[]>(presetPendingApprovals);
  const [showModal, setShowModal] = useState(false);
  const [modalAction, setModalAction] = useState<'approve' | 'reject'>('approve');
  const [selectedApproval, setSelectedApproval] = useState<PendingApproval | null>(null);
  const [comments, setComments] = useState('');

  const [approvalLoading, setApprovalLoading] = useState(true);
  const [approvalError, setApprovalError] = useState('');

  const fetchPendingApprovals = useCallback(async () => {
    setApprovalLoading(true);
    setApprovalError('');
    try {
      const res = await listPendingApprovalsInBackend();
      if ((res as any)?.pendingApprovals?.length) setApprovals((res as any).pendingApprovals);
    } catch {
      // Keep preset data
    } finally {
      setApprovalLoading(false);
    }
  }, []);

  useEffect(() => { fetchPendingApprovals(); }, [fetchPendingApprovals]);

  const openActionModal = (approval: PendingApproval, action: 'approve' | 'reject') => {
    setSelectedApproval(approval);
    setModalAction(action);
    setComments('');
    setShowModal(true);
  };

  const confirmAction = async () => {
    if (!selectedApproval) return;
    let success = false;
    try {
      if (modalAction === 'approve') {
        await approveDocumentInBackend(selectedApproval.id, comments || undefined);
      } else {
        await rejectDocumentInBackend(selectedApproval.id, comments || undefined);
      }
      success = true;
    } catch {
      // Show error feedback
    }
    if (success) {
      setApprovals(prev => prev.filter(a => a.id !== selectedApproval.id));
    }
    setShowModal(false);
    setSelectedApproval(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
      <Panel>
        <PanelHeader title={tx('Pending Approvals')} subtitle={`${approvals.length} ${tx('items awaiting action')}`} />
        {approvals.length === 0 ? (
          <div style={{ padding: sp['5xl'], textAlign: 'center', color: 'var(--text-muted)', fontSize: fs.md }}>
            <CheckCircle size={32} style={{ margin: `0 auto ${sp.lg}px`, display: 'block', color: 'var(--success)' }} />
            {tx('No pending approvals. All caught up!')}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.md }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{tx('Document Type')}</th>
                  <th style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{tx('Document ID')}</th>
                  <th style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{tx('Submitted By')}</th>
                  <th style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{tx('Date')}</th>
                  <th style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{tx('Current Level')}</th>
                  <th style={{ ...th, padding: `${sp.lg}px ${sp.xl}px`, textAlign: 'center' }}>{tx('Actions')}</th>
                </tr>
              </thead>
              <tbody>
                {approvals.map(approval => {
                  const ac = actionColor(approval.docType);
                  return (
                    <tr key={approval.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background .15s' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-card-hover)'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: sp.md }}>
                          <div style={{
                            width: 32, height: 32, borderRadius: br.md,
                            background: 'color-mix(in srgb, ' + ac + ' 12%, transparent)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', color: ac,
                          }}>
                            <FileText size={15} />
                          </div>
                          <span style={{ fontWeight: 600 }}>{approval.docType}</span>
                        </div>
                      </td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm, color: 'var(--text-primary)', fontWeight: 600 }}>{approval.docId}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, color: 'var(--text-secondary)' }}>{approval.submittedBy}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontSize: fs.sm, color: 'var(--text-muted)' }}>{approval.submittedAt}</td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: sp.sm }}>
                          <Clock size={13} color="var(--warning)" />
                          <span style={{ color: 'var(--warning)', fontWeight: 600, fontSize: fs.sm }}>{approval.currentLevel}</span>
                        </div>
                      </td>
                      <td style={{ padding: `${sp.lg}px ${sp.xl}px`, textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: sp.sm, justifyContent: 'center' }}>
                          <UIButton variant="ghost" size="sm" onClick={() => openActionModal(approval, 'approve')}
                            style={{ color: 'var(--success)' }}>
                            <CheckCircle size={15} style={{ marginRight: sp.xs }} /> {tx('Approve')}
                          </UIButton>
                          <UIButton variant="ghost" size="sm" onClick={() => openActionModal(approval, 'reject')}
                            style={{ color: 'var(--danger)' }}>
                            <XCircle size={15} style={{ marginRight: sp.xs }} /> {tx('Reject')}
                          </UIButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {approvalLoading && (
        <div style={{ padding: sp['5xl'], textAlign: 'center', color: 'var(--text-muted)' }}>
          {tx('Loading...')}
        </div>
      )}

      {approvalError && (
        <Panel>
          <div style={{ padding: sp.xl, background: 'color-mix(in srgb, var(--danger) 10%, transparent)', borderRadius: br.xl, color: 'var(--danger)', fontSize: fs.sm }}>
            {tx('Error')}: {approvalError}
          </div>
        </Panel>
      )}

      {showModal && selectedApproval && (
        <Modal
          title={modalAction === 'approve' ? tx('Approve Document') : tx('Reject Document')}
          subtitle={`${selectedApproval.docType}: ${selectedApproval.docId}`}
          onClose={() => { setShowModal(false); setSelectedApproval(null); }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, fontWeight: 650, textTransform: 'uppercase', marginBottom: sp.xs }}>{tx('Submitted By')}</p>
                <p style={{ color: 'var(--text-primary)', fontWeight: 600, margin: 0 }}>{selectedApproval.submittedBy}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, fontWeight: 650, textTransform: 'uppercase', marginBottom: sp.xs }}>{tx('Date')}</p>
                <p style={{ color: 'var(--text-primary)', fontWeight: 600, margin: 0 }}>{selectedApproval.submittedAt}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, fontWeight: 650, textTransform: 'uppercase', marginBottom: sp.xs }}>{tx('Current Level')}</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: sp.sm }}>
                  <Clock size={13} color="var(--warning)" />
                  <span style={{ color: 'var(--warning)', fontWeight: 600 }}>{selectedApproval.currentLevel}</span>
                </div>
              </div>
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, fontWeight: 650, textTransform: 'uppercase', marginBottom: sp.xs }}>{tx('Document ID')}</p>
                <p style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)', fontWeight: 600, margin: 0 }}>{selectedApproval.docId}</p>
              </div>
            </div>

            <div>
              <Field label={modalAction === 'approve' ? tx('Approval Comments (optional)') : tx('Reason for Rejection (required)')}>
                <textarea value={comments} onChange={e => setComments(e.target.value)}
                  rows={3}
                  placeholder={modalAction === 'approve' ? tx('Add notes...') : tx('Provide reason for rejection...')}
                  style={{ ...controlStyle, width: '100%', resize: 'vertical' }}
                />
              </Field>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md }}>
              <Button variant="secondary" onClick={() => { setShowModal(false); setSelectedApproval(null); }}>
                {tx('Cancel')}
              </Button>
              <Button
                variant={modalAction === 'approve' ? 'primary' : 'danger'}
                onClick={confirmAction}
                disabled={modalAction === 'reject' && !comments.trim()}
              >
                {modalAction === 'approve' ? (
                  <><CheckCircle size={14} style={{ marginRight: sp.sm }} /> {tx('Confirm Approve')}</>
                ) : (
                  <><XCircle size={14} style={{ marginRight: sp.sm }} /> {tx('Confirm Reject')}</>
                )}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function ApprovalConfigTab({ tx }: { tx: (v: string) => string }) {
  const [configs, setConfigs] = useState<ApprovalConfig[]>(presetApprovalConfigs);
  const [selectedDocType, setSelectedDocType] = useState(docTypes[0]);
  const [showAddLevel, setShowAddLevel] = useState(false);
  const [newLevelRole, setNewLevelRole] = useState('');
  const [newLevelLabel, setNewLevelLabel] = useState('');
  const [approvalLoading, setApprovalLoading] = useState(true);
  const [approvalError, setApprovalError] = useState('');

  const currentConfig = configs.find(c => c.docType === selectedDocType);

  const fetchApprovalData = useCallback(async () => {
    setApprovalLoading(true);
    setApprovalError('');
    try {
      const [pendingRes, configRes] = await Promise.all([
        listPendingApprovalsInBackend(),
        getApprovalConfigInBackend(selectedDocType),
      ]);
      const cfg = (configRes as any)?.config;
      if (cfg) {
        setConfigs(prev => prev.map(c =>
          c.docType === selectedDocType
            ? { ...c, enabled: cfg.enabled, levels: (cfg.levels ?? []) }
            : c
        ));
      }
    } catch {
      // Keep preset data
    } finally {
      setApprovalLoading(false);
    }
  }, [selectedDocType]);

  useEffect(() => { fetchApprovalData(); }, [fetchApprovalData]);

  const toggleEnabled = (docType: string) => {
    setConfigs(prev => prev.map(c =>
      c.docType === docType ? { ...c, enabled: !c.enabled } : c
    ));
  };

  const addLevel = () => {
    if (!newLevelRole.trim() || !newLevelLabel.trim() || !currentConfig) return;
    setConfigs(prev => prev.map(c =>
      c.docType === selectedDocType
        ? { ...c, levels: [...c.levels, { level: c.levels.length + 1, roleName: newLevelRole.trim(), label: newLevelLabel.trim() }] }
        : c
    ));
    setNewLevelRole('');
    setNewLevelLabel('');
    setShowAddLevel(false);
  };

  const removeLevel = (levelNo: number) => {
    if (!currentConfig) return;
    setConfigs(prev => prev.map(c =>
      c.docType === selectedDocType
        ? { ...c, levels: c.levels.filter(l => l.level !== levelNo).map((l, i) => ({ ...l, level: i + 1 })) }
        : c
    ));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: sp.lg, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Field label={tx('Document Type')}>
          <select value={selectedDocType} onChange={e => setSelectedDocType(e.target.value)}
            style={{ ...controlStyle, width: 200 }}>
            {docTypes.map(dt => <option key={dt} value={dt}>{dt}</option>)}
          </select>
        </Field>
      </div>

      {currentConfig && (
        <>
          <Panel>
            <PanelHeader
              title={tx('Approval Configuration')}
              subtitle={`${selectedDocType} - ${currentConfig.enabled ? tx('Enabled') : tx('Disabled')}`}
              action={
                <Button size="sm" variant={currentConfig.enabled ? 'secondary' : 'primary'}
                  onClick={() => toggleEnabled(selectedDocType)}>
                  {currentConfig.enabled ? tx('Disable') : tx('Enable')}
                </Button>
              }
            />
            <div style={{ padding: sp.xl, display: 'flex', flexDirection: 'column', gap: sp.lg }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: sp.md, padding: `${sp.md}px ${sp.lg}px`, borderRadius: br.xl, background: 'var(--bg-table)' }}>
                <Shield size={18} color={currentConfig.enabled ? 'var(--success)' : 'var(--text-muted)'} />
                <div>
                  <p style={{ color: 'var(--text-primary)', fontWeight: 600, margin: 0, fontSize: fs.md }}>{selectedDocType}</p>
                  <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, margin: `${sp.xs}px 0 0` }}>
                    {currentConfig.enabled
                      ? tx('Approval workflow is active with ' + currentConfig.levels.length + ' levels')
                      : tx('Approval workflow is disabled')}
                  </p>
                </div>
                <span style={{ marginLeft: 'auto' }}>
                  <Badge tone={currentConfig.enabled ? 'success' : 'neutral'}>
                    {currentConfig.enabled ? tx('Active') : tx('Inactive')}
                  </Badge>
                </span>
              </div>
            </div>
          </Panel>

          <Panel>
            <PanelHeader
              title={tx('Approval Levels')}
              subtitle={`${currentConfig.levels.length} ${tx('levels configured')}`}
              action={
                <Button size="sm" onClick={() => setShowAddLevel(true)} disabled={!currentConfig.enabled}>
                  <Plus size={13} style={{ marginRight: sp.xs }} /> {tx('Add Level')}
                </Button>
              }
            />
            {currentConfig.levels.length === 0 ? (
              <div style={{ padding: sp['5xl'], textAlign: 'center', color: 'var(--text-muted)', fontSize: fs.md }}>
                {tx('No approval levels configured yet.')}
              </div>
            ) : (
              <div style={{ padding: sp.md, display: 'flex', flexDirection: 'column', gap: sp.md }}>
                {currentConfig.levels.map((level) => (
                  <div key={level.level} style={{
                    display: 'flex', alignItems: 'center', gap: sp.lg,
                    padding: `${sp.md}px ${sp.lg}px`, borderRadius: br.xl,
                    background: 'var(--bg-table)', border: '1px solid var(--border-subtle)',
                  }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: '50%',
                      background: 'color-mix(in srgb, var(--accent) 12%, transparent)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: 'var(--accent)', fontWeight: 700, fontSize: fs.sm,
                      fontFamily: 'var(--font-mono)',
                    }}>
                      {level.level}
                    </div>
                    <div style={{ flex: 1 }}>
                      <p style={{ color: 'var(--text-primary)', fontWeight: 600, margin: 0, fontSize: fs.md }}>{level.label}</p>
                      <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, margin: `${sp.xs}px 0 0` }}>
                        <Users size={11} style={{ display: 'inline', marginRight: sp.xs }} />
                        {level.roleName}
                      </p>
                    </div>
                    <UIButton variant="ghost" size="icon-sm" onClick={() => removeLevel(level.level)}
                      style={{ color: 'var(--danger)' }} title={tx('Remove level')}>
                      <Trash2 size={14} />
                    </UIButton>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          {showAddLevel && (
            <Modal title={tx('Add Approval Level')} onClose={() => { setShowAddLevel(false); setNewLevelRole(''); setNewLevelLabel(''); }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
                <Field label={tx('Role Name')}>
                  <input value={newLevelRole} onChange={e => setNewLevelRole(e.target.value)}
                    placeholder={tx('e.g. QA Manager')}
                    style={{ ...controlStyle, width: '100%' }} />
                </Field>
                <Field label={tx('Label')}>
                  <input value={newLevelLabel} onChange={e => setNewLevelLabel(e.target.value)}
                    placeholder={tx('e.g. QA Review')}
                    style={{ ...controlStyle, width: '100%' }} />
                </Field>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md }}>
                  <Button variant="secondary" onClick={() => { setShowAddLevel(false); setNewLevelRole(''); setNewLevelLabel(''); }}>
                    {tx('Cancel')}
                  </Button>
                  <Button onClick={addLevel} disabled={!newLevelRole.trim() || !newLevelLabel.trim()}>
                    <Plus size={13} style={{ marginRight: sp.xs }} /> {tx('Add Level')}
                  </Button>
                </div>
              </div>
            </Modal>
          )}
        </>
      )}
    </div>
  );
}

export function ApprovalWorkflowPage() {
  const [activeTab, setActiveTab] = useState<Tab>('pending');
  const { settings } = useAppStore();
  const lang = settings.language;
  const tx = (v: string) => uiText(lang, v);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: sp.xl, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>
            {tx('Approval Workflow')}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: fs.lg, margin: `${sp.sm}px 0 0` }}>
            {tx('Multi-authorization approval system for manufacturing documents')}
          </p>
        </div>
        <div style={{ display: 'flex', gap: sp.md }}>
          <Badge tone={activeTab === 'pending' ? 'accent' : 'neutral'}>
            {activeTab === 'pending' ? tx('Pending Approvals') : tx('Configuration')}
          </Badge>
        </div>
      </div>

      <div style={{ display: 'flex', gap: sp.sm, borderBottom: '1px solid var(--border)', paddingBottom: sp.xs, justifyContent: 'center' }}>
        {(['pending', 'config'] as Tab[]).map(tab => (
          <UIButton key={tab} variant="ghost" onClick={() => setActiveTab(tab)}
            style={{
              fontWeight: activeTab === tab ? 700 : 500,
              color: activeTab === tab ? 'var(--accent)' : 'var(--text-muted)',
              borderBottom: activeTab === tab ? '2px solid var(--accent)' : 'none',
              borderRadius: 0,
            }}>
            {tab === 'pending' ? <ClipboardList size={14} style={{ marginRight: sp.sm }} /> : <Settings size={14} style={{ marginRight: sp.sm }} />}
            {tab === 'pending' ? tx('Pending Approvals') : tx('Approval Configuration')}
          </UIButton>
        ))}
      </div>

      <div>
        {activeTab === 'pending' && <PendingApprovalsTab tx={tx} />}
        {activeTab === 'config' && <ApprovalConfigTab tx={tx} />}
      </div>
    </div>
  );
}
