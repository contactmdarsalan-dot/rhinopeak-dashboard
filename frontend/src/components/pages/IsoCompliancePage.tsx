'use client';
import { useState } from 'react';
import {
  Shield, FileText, Pen, ClipboardList, CheckCircle,
  Plus, Filter, Eye, X,
} from 'lucide-react';
import { Button, Field, Modal, Panel, controlStyle, Badge, StatTile } from '@/components/ui/Primitives';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';

interface Document { id: string; title: string; documentType: string; documentNumber: string; revision: number; department: string; author: string; status: string; effectiveDate: string; reviewDate: string; description: string; }
interface ESignature { id: string; documentId: string; documentTitle: string; signerName: string; signerRole: string; signatureType: string; comments: string; signedAt: string; }
interface Checklist { id: string; title: string; area: string; status: string; createdAt: string; }
interface AuditResultItem { id: string; checklistId: string; checklistTitle: string; area: string; auditor: string; auditDate: string; department: string; score: number; overallStatus: string; }

const presetDocs: Document[] = [
  { id: 'DOC-001', title: 'Cleaning and Sanitation SOP', documentType: 'SOP', documentNumber: 'SOP-QA-001', revision: 3, department: 'Quality', author: 'Ram P.', status: 'Approved', effectiveDate: '2026-01-15', reviewDate: '2026-07-15', description: 'Standard operating procedure for cleaning and sanitation of production area' },
  { id: 'DOC-002', title: 'Raw Material Inspection WI', documentType: 'WI', documentNumber: 'WI-QC-002', revision: 2, department: 'QC', author: 'Sita K.', status: 'Approved', effectiveDate: '2026-02-01', reviewDate: '2026-08-01', description: 'Work instruction for incoming raw material inspection' },
  { id: 'DOC-003', title: 'Batch Release Form', documentType: 'Form', documentNumber: 'F-QA-003', revision: 1, department: 'Quality', author: 'Mohan T.', status: 'Under Review', effectiveDate: '', reviewDate: '', description: 'Form for batch release after QA review' },
  { id: 'DOC-004', title: 'Temperature Monitoring Log', documentType: 'Form', documentNumber: 'F-QC-004', revision: 1, department: 'QC', author: 'Anita S.', status: 'Draft', effectiveDate: '', reviewDate: '', description: 'Daily temperature monitoring log for storage areas' },
];

const presetESignatures: ESignature[] = [
  { id: 'ES-001', documentId: 'DOC-001', documentTitle: 'Cleaning and Sanitation SOP', signerName: 'Ram P.', signerRole: 'QA Manager', signatureType: 'Approve', comments: 'Approved as per QA review', signedAt: '2026-01-15T10:30:00' },
  { id: 'ES-002', documentId: 'DOC-001', documentTitle: 'Cleaning and Sanitation SOP', signerName: 'Sita K.', signerRole: 'QC Lead', signatureType: 'Review', comments: 'Reviewed and verified', signedAt: '2026-01-14T14:00:00' },
  { id: 'ES-003', documentId: 'DOC-002', documentTitle: 'Raw Material Inspection WI', signerName: 'Sita K.', signerRole: 'QC Lead', signatureType: 'Approve', comments: 'Approved for use', signedAt: '2026-02-01T09:00:00' },
];

const presetChecklists: Checklist[] = [
  { id: 'CL-001', title: 'GMP Production Area Inspection', area: 'GMP', status: 'Active', createdAt: '2026-06-01' },
  { id: 'CL-002', title: 'ISO 9001 Internal Audit Checklist', area: 'ISO 9001', status: 'Active', createdAt: '2026-06-10' },
  { id: 'CL-003', title: 'HACCP CCP Verification', area: 'HACCP', status: 'Draft', createdAt: '2026-06-15' },
];

const presetAuditResults: AuditResultItem[] = [
  { id: 'AR-001', checklistId: 'CL-001', checklistTitle: 'GMP Production Area Inspection', area: 'GMP', auditor: 'Ram P.', auditDate: '2026-06-20', department: 'Production', score: 92, overallStatus: 'Pass' },
  { id: 'AR-002', checklistId: 'CL-002', checklistTitle: 'ISO 9001 Internal Audit Checklist', area: 'ISO 9001', auditor: 'Sita K.', auditDate: '2026-06-18', department: 'Quality', score: 85, overallStatus: 'Conditional' },
  { id: 'AR-003', checklistId: 'CL-001', checklistTitle: 'GMP Production Area Inspection', area: 'GMP', auditor: 'Mohan T.', auditDate: '2026-06-15', department: 'Warehouse', score: 68, overallStatus: 'Fail' },
];

type Tab = 'dashboard' | 'documents' | 'esignatures' | 'checklists' | 'audits';

const statusTone = (s: string): 'success' | 'warning' | 'accent' | 'neutral' | 'danger' => {
  if (s === 'Approved' || s === 'Pass' || s === 'Active') return 'success';
  if (s === 'Under Review' || s === 'Conditional') return 'warning';
  if (s === 'Draft') return 'accent';
  if (s === 'Obsolete' || s === 'Fail') return 'danger';
  return 'neutral';
};

export function IsoCompliancePage() {
  const { settings } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);

  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [documents, setDocuments] = useState(presetDocs);
  const [showDocModal, setShowDocModal] = useState(false);
  const [docForm, setDocForm] = useState({ title: '', documentType: 'SOP', content: '', author: '' });

  const dashboardMetrics = {
    totalDocuments: documents.length,
    sopCount: documents.filter(d => d.documentType === 'SOP').length,
    approvedDocuments: documents.filter(d => d.status === 'Approved').length,
    draftDocuments: documents.filter(d => d.status === 'Draft').length,
    totalAudits: presetAuditResults.length,
    passedAudits: presetAuditResults.filter(a => a.overallStatus === 'Pass').length,
    auditPassRate: Math.round((presetAuditResults.filter(a => a.overallStatus === 'Pass').length / Math.max(presetAuditResults.length, 1)) * 100),
  };

  const tabStyle = (tab: Tab): React.CSSProperties => ({
    padding: `${sp.md}px ${sp.xl}px`, fontSize: fs.md, fontWeight: activeTab === tab ? 600 : 400,
    background: activeTab === tab ? 'var(--accent)' : 'transparent',
    color: activeTab === tab ? 'var(--accent-contrast)' : 'var(--text-secondary)',
    border: 'none', borderRadius: br.md, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: sp.sm, transition: 'all .15s',
  });

  const tabHeader = (
    <div style={{ display: 'flex', alignItems: 'center', gap: sp.md, marginBottom: sp.xl, flexWrap: 'wrap', background: 'var(--bg-table)', padding: sp.sm, borderRadius: br.xl, border: '1px solid var(--border)', width: 'fit-content' }}>
      <button style={tabStyle('dashboard')} onClick={() => setActiveTab('dashboard')}><Shield size={14} /> {t('Dashboard')}</button>
      <button style={tabStyle('documents')} onClick={() => setActiveTab('documents')}><FileText size={14} /> {t('Document Control')} <span style={{ fontSize: fs.xs, opacity: 0.7 }}>({documents.length})</span></button>
      <button style={tabStyle('esignatures')} onClick={() => setActiveTab('esignatures')}><Pen size={14} /> {t('E-Signatures')}</button>
      <button style={tabStyle('checklists')} onClick={() => setActiveTab('checklists')}><ClipboardList size={14} /> {t('Compliance Checklists')}</button>
      <button style={tabStyle('audits')} onClick={() => setActiveTab('audits')}><CheckCircle size={14} /> {t('Audit Results')}</button>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: sp.xl, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>{t('ISO/GMP Compliance')}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: fs.lg, margin: `${sp.sm}px 0 0` }}>{t('Document control, e-signatures, compliance checklists, and audit management')}</p>
        </div>
        <div style={{ display: 'flex', gap: sp.md }}>
          {activeTab === 'documents' && <Button onClick={() => setShowDocModal(true)}><Plus size={14} /> {t('New Document')}</Button>}
        </div>
      </div>

      {tabHeader}

      {activeTab === 'dashboard' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: sp.xl }}>
          <StatTile label={t('Total Documents')} value={dashboardMetrics.totalDocuments} detail={`${dashboardMetrics.sopCount} ${t('SOP')}`} />
          <StatTile label="SOP" value={dashboardMetrics.sopCount} detail={t('Standard operating procedures')} tone="accent" />
          <StatTile label={t('Approved')} value={dashboardMetrics.approvedDocuments} detail={t('Documents approved')} tone="success" />
          <StatTile label={t('Draft')} value={dashboardMetrics.draftDocuments} detail={t('Documents in draft')} tone="warning" />
          <StatTile label={t('Total Audits')} value={dashboardMetrics.totalAudits} detail={t('Audit results')} />
          <StatTile label={t('Audit Pass Rate')} value={`${dashboardMetrics.auditPassRate}%`} detail={`${dashboardMetrics.passedAudits}/${dashboardMetrics.totalAudits} ${t('Pass')}`} tone="accent" />
        </div>
      )}

      {activeTab === 'documents' && (
        <Panel>
          <div style={{ overflowX: 'auto' }}>
            <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {[t('Title'), t('Document Type'), t('Document Number'), t('Revision'), t('Author'), t('Status'), t('Effective Date'), ''].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {documents.length === 0 ? (
                  <tr><td colSpan={8} style={{ textAlign: 'center', padding: sp['5xl'], color: 'var(--text-muted)' }}>{t('No documents found')}</td></tr>
                ) : documents.map(doc => (
                  <tr key={doc.id} style={{ borderBottom: '1px solid var(--border)' }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-card-hover)'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.title}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><Badge tone="accent">{t(doc.documentType)}</Badge></td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{doc.documentNumber}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>v{doc.revision}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontSize: fs.sm }}>{doc.author}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><Badge tone={statusTone(doc.status)}>{t(doc.status)}</Badge></td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{doc.effectiveDate || '-'}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><Eye size={14} style={{ color: 'var(--text-muted)' }} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {activeTab === 'esignatures' && (
        <Panel>
          <div style={{ overflowX: 'auto' }}>
            <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {[t('Document'), t('Signer'), t('Role'), t('Signature Type'), t('Comments'), t('Signed At')].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {presetESignatures.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: sp['5xl'], color: 'var(--text-muted)' }}>{t('No e-signatures found')}</td></tr>
                ) : presetESignatures.map(es => (
                  <tr key={es.id} style={{ borderBottom: '1px solid var(--border)' }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-card-hover)'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{es.documentTitle}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{es.signerName}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontSize: fs.sm }}>{es.signerRole}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><Badge tone="accent">{t(es.signatureType)}</Badge></td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontSize: fs.sm, color: 'var(--text-secondary)' }}>{es.comments}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{es.signedAt.slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {activeTab === 'checklists' && (
        <Panel>
          <div style={{ overflowX: 'auto' }}>
            <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {[t('Title'), t('Area'), t('Status'), t('Created At')].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {presetChecklists.length === 0 ? (
                  <tr><td colSpan={4} style={{ textAlign: 'center', padding: sp['5xl'], color: 'var(--text-muted)' }}>{t('No checklists found')}</td></tr>
                ) : presetChecklists.map(cl => (
                  <tr key={cl.id} style={{ borderBottom: '1px solid var(--border)' }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-card-hover)'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{cl.title}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><Badge tone="info">{cl.area}</Badge></td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><Badge tone={statusTone(cl.status)}>{t(cl.status)}</Badge></td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{cl.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {activeTab === 'audits' && (
        <Panel>
          <div style={{ overflowX: 'auto' }}>
            <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {[t('Checklist'), t('Area'), t('Auditor'), t('Audit Date'), t('Audit Score'), t('Status')].map(h => <th key={h} style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {presetAuditResults.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: sp['5xl'], color: 'var(--text-muted)' }}>{t('No audit results found')}</td></tr>
                ) : presetAuditResults.map(ar => (
                  <tr key={ar.id} style={{ borderBottom: '1px solid var(--border)' }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-card-hover)'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 600 }}>{ar.checklistTitle}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><Badge tone="info">{ar.area}</Badge></td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}>{ar.auditor}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm }}>{ar.auditDate}</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px`, fontWeight: 700 }}>{ar.score}%</td>
                    <td style={{ padding: `${sp.lg}px ${sp.xl}px` }}><Badge tone={statusTone(ar.overallStatus)}>{t(ar.overallStatus)}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {/* Document Create Modal */}
      {showDocModal && (
        <Modal title={t('New Document')} onClose={() => setShowDocModal(false)}>
          <form onSubmit={(e) => {
            e.preventDefault();
            const newDoc: Document = {
              id: 'DOC-' + String(documents.length + 1).padStart(3, '0'),
              title: docForm.title,
              documentType: docForm.documentType,
              documentNumber: `${docForm.documentType === 'SOP' ? 'SOP' : docForm.documentType === 'WI' ? 'WI' : 'F'}-QA-${String(documents.length + 1).padStart(3, '0')}`,
              revision: 1,
              department: 'Quality',
              author: docForm.author,
              status: 'Draft',
              effectiveDate: '',
              reviewDate: '',
              description: docForm.content,
            };
            setDocuments(prev => [newDoc, ...prev]);
            setShowDocModal(false);
            setDocForm({ title: '', documentType: 'SOP', content: '', author: '' });
          }} style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <Field label={t('Title')}><input value={docForm.title} onChange={e => setDocForm(p => ({ ...p, title: e.target.value }))} required style={{ ...controlStyle }} /></Field>
              <Field label={t('Document Type')}>
                <select value={docForm.documentType} onChange={e => setDocForm(p => ({ ...p, documentType: e.target.value }))} style={{ ...controlStyle }}>
                  <option value="SOP">{t('SOP')}</option>
                  <option value="WI">{t('WI')}</option>
                  <option value="Form">Form</option>
                  <option value="Template">{t('Template')}</option>
                  <option value="Policy">Policy</option>
                  <option value="Manual">Manual</option>
                </select>
              </Field>
              <Field label={t('Author')}><input value={docForm.author} onChange={e => setDocForm(p => ({ ...p, author: e.target.value }))} required style={{ ...controlStyle }} /></Field>
            </div>
            <Field label={t('Content')}><textarea value={docForm.content} onChange={e => setDocForm(p => ({ ...p, content: e.target.value }))} rows={4} required style={{ ...controlStyle, width: '100%', resize: 'vertical' }} /></Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md }}>
              <Button variant="secondary" type="button" onClick={() => setShowDocModal(false)}>{t('Cancel')}</Button>
              <Button type="submit">{t('Save')}</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
