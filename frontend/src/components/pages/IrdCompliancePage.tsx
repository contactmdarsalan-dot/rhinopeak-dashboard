'use client';
import { useState, useEffect, useCallback } from 'react';
import {
  FileText, CheckCircle, XCircle, AlertTriangle, DollarSign, Receipt,
  Calendar, Download, Printer, TrendingUp, TrendingDown, BarChart3, FileSpreadsheet,
} from 'lucide-react';
import { Button, Field, Modal, Panel, PanelHeader, controlStyle, StatTile, Badge } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';
import { getIRDComplianceStatusInBackend, getVATReturnSummaryInBackend, generateIRDSalesReportInBackend } from '@/lib/api';

interface ComplianceItem {
  label: string;
  compliant: boolean;
  notes?: string;
}

interface VatReturnData {
  taxableSales: number;
  vatCollected: number;
  taxablePurchases: number;
  vatPaid: number;
  netVat: number;
  period: string;
}

interface TdsCategory {
  category: string;
  rate: string;
  deducted: number;
  deposited: number;
  balance: number;
}

interface IrdaReport {
  id: string;
  name: string;
  type: string;
  generated: boolean;
  generatedAt?: string;
}

const presetComplianceItems: ComplianceItem[] = [
  { label: 'Business PAN registered', compliant: true, notes: 'PAN: 123456789' },
  { label: 'VAT registered', compliant: true, notes: 'VAT: 3031423456' },
  { label: 'Sequential invoice numbering', compliant: true },
  { label: 'Proper tax invoice format', compliant: true },
  { label: 'Monthly VAT return filing', compliant: true, notes: 'Filed up to Jestha 2083' },
  { label: 'TDS deducted and deposited', compliant: true },
  { label: 'Buyer PAN captured', compliant: false, notes: 'Missing on 12 invoices' },
  { label: 'IRD-real-time-nomics (if applicable)', compliant: false, notes: 'Not yet enabled' },
];

const presetVatReturn: VatReturnData = {
  taxableSales: 4580000,
  vatCollected: 549600,
  taxablePurchases: 2850000,
  vatPaid: 342000,
  netVat: 207600,
  period: 'Jestha 2083',
};

const presetTdsCategories: TdsCategory[] = [
  { category: 'Payment to contractors', rate: '1.5%', deducted: 42500, deposited: 40000, balance: 2500 },
  { category: 'Rent', rate: '10%', deducted: 85000, deposited: 85000, balance: 0 },
  { category: 'Professional services', rate: '15%', deducted: 112500, deposited: 100000, balance: 12500 },
  { category: 'Interest', rate: '15%', deducted: 22500, deposited: 20000, balance: 2500 },
  { category: 'Dividends', rate: '5%', deducted: 37500, deposited: 37500, balance: 0 },
];

const presetTdsSummary = {
  totalDeducted: 300000,
  totalDeposited: 282500,
  totalBalance: 17500,
};

const presetReports: IrdaReport[] = [
  { id: 'RPT-001', name: 'Sales Report (IRD format)', type: 'sales', generated: false },
  { id: 'RPT-002', name: 'Purchase Report (IRD format)', type: 'purchase', generated: false },
  { id: 'RPT-003', name: 'VAT Return (monthly)', type: 'vat', generated: false },
  { id: 'RPT-004', name: 'Annual Summary', type: 'annual', generated: true, generatedAt: '2082-12-30' },
];

const fiscalYears = ['2079/80', '2080/81', '2081/82', '2082/83', '2083/84'];
const months = [
  'Baisakh', 'Jestha', 'Ashad', 'Shrawan', 'Bhadra', 'Asoj',
  'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra',
];

const cf = (v: number) => 'NPR ' + v.toLocaleString('en-IN');

function VatReturnTab({ tx }: { tx: (v: string) => string }) {
  const [data] = useState<VatReturnData>(presetVatReturn);
  const [selectedFy, setSelectedFy] = useState(fiscalYears[fiscalYears.length - 1]);
  const [selectedMonth, setSelectedMonth] = useState(months[1]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
      <div style={{ display: 'flex', gap: sp.lg, flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'center' }}>
        <Field label={tx('Fiscal Year')}>
          <select value={selectedFy} onChange={e => setSelectedFy(e.target.value)}
            style={{ ...controlStyle, width: 140 }}>
            {fiscalYears.map(fy => <option key={fy} value={fy}>{fy}</option>)}
          </select>
        </Field>
        <Field label={tx('Month')}>
          <select value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)}
            style={{ ...controlStyle, width: 140 }}>
            {months.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </Field>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: sp.lg }}>
        <StatTile label={tx('Taxable Sales')} value={cf(data.taxableSales)} detail={tx('VAT collected: ' + cf(data.vatCollected))} tone="accent" />
        <StatTile label={tx('Taxable Purchases')} value={cf(data.taxablePurchases)} detail={tx('VAT paid: ' + cf(data.vatPaid))} tone="accent" />
        <StatTile label={tx('Net VAT')} value={cf(data.netVat)} detail={data.netVat >= 0 ? tx('Payable') : tx('Refund')} tone={data.netVat >= 0 ? 'danger' : 'success'} />
      </div>

      <Panel>
        <PanelHeader title={tx('VAT Calculation Summary')} subtitle={`${selectedMonth} ${selectedFy}`} />
        <div style={{ padding: sp.xl, display: 'flex', flexDirection: 'column', gap: sp.lg }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.xl }}>
            <div style={{ padding: sp.lg, borderRadius: br.xl, background: 'var(--bg-table)' }}>
              <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, fontWeight: 650, textTransform: 'uppercase', marginBottom: sp.sm }}>{tx('Output VAT')}</p>
              <p style={{ color: 'var(--warning)', fontSize: fs['3xl'], fontWeight: 800, margin: 0 }}>{cf(data.vatCollected)}</p>
              <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, margin: `${sp.sm}px 0 0` }}>{tx('13% on taxable sales')}</p>
            </div>
            <div style={{ padding: sp.lg, borderRadius: br.xl, background: 'var(--bg-table)' }}>
              <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, fontWeight: 650, textTransform: 'uppercase', marginBottom: sp.sm }}>{tx('Input VAT')}</p>
              <p style={{ color: 'var(--accent)', fontSize: fs['3xl'], fontWeight: 800, margin: 0 }}>{cf(data.vatPaid)}</p>
              <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, margin: `${sp.sm}px 0 0` }}>{tx('13% on taxable purchases')}</p>
            </div>
          </div>
          <div style={{ padding: sp.lg, borderRadius: br.xl, background: 'color-mix(in srgb, ' + (data.netVat >= 0 ? 'var(--danger)' : 'var(--success)') + ' 8%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, fontWeight: 650, textTransform: 'uppercase', marginBottom: sp.xs }}>{tx('Net VAT')}</p>
              <p style={{ fontSize: fs['3xl'], fontWeight: 800, margin: 0, color: data.netVat >= 0 ? 'var(--danger)' : 'var(--success)' }}>
                {data.netVat >= 0 ? <TrendingUp size={18} style={{ display: 'inline', marginRight: sp.sm }} /> : <TrendingDown size={18} style={{ display: 'inline', marginRight: sp.sm }} />}
                {cf(data.netVat)}
              </p>
            </div>
            <Badge tone={data.netVat >= 0 ? 'warning' : 'success'}>{data.netVat >= 0 ? tx('Payable') : tx('Refund')}</Badge>
          </div>
        </div>
      </Panel>

      <div style={{ display: 'flex', justifyContent: 'center', gap: sp.md }}>
        <Button><Printer size={14} /> {tx('Print Return')}</Button>
        <Button variant="ghost"><Download size={14} /> {tx('Export')}</Button>
      </div>
    </div>
  );
}

function TdsSummaryTab({ tx }: { tx: (v: string) => string }) {
  const [categories] = useState<TdsCategory[]>(presetTdsCategories);
  const [summary] = useState(presetTdsSummary);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: sp.lg }}>
        <StatTile label={tx('Total TDS Deducted')} value={cf(summary.totalDeducted)} tone="warning" />
        <StatTile label={tx('Total TDS Deposited')} value={cf(summary.totalDeposited)} tone="success" />
        <StatTile label={tx('Balance to Deposit')} value={cf(summary.totalBalance)} tone="danger" />
      </div>

      <Panel>
        <PanelHeader title={tx('TDS by Category')} subtitle={tx('Current fiscal year')} />
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.md }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <th style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{tx('Category')}</th>
                <th style={{ ...th, padding: `${sp.lg}px ${sp.xl}px` }}>{tx('Rate')}</th>
                <th style={{ ...th, padding: `${sp.lg}px ${sp.xl}px`, textAlign: 'right' }}>{tx('Deducted')}</th>
                <th style={{ ...th, padding: `${sp.lg}px ${sp.xl}px`, textAlign: 'right' }}>{tx('Deposited')}</th>
                <th style={{ ...th, padding: `${sp.lg}px ${sp.xl}px`, textAlign: 'right' }}>{tx('Balance')}</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat, i) => (
                <tr key={i} style={{ borderBottom: '1px solid var(--border-subtle)' }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-card-hover)'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                  <td style={{ padding: `${sp.md}px ${sp.xl}px`, color: 'var(--text-primary)', fontWeight: 600 }}>{cat.category}</td>
                  <td style={{ padding: `${sp.md}px ${sp.xl}px`, fontFamily: 'var(--font-mono)', fontSize: fs.sm, color: 'var(--text-secondary)' }}>{cat.rate}</td>
                  <td style={{ padding: `${sp.md}px ${sp.xl}px`, textAlign: 'right', color: 'var(--text-primary)' }}>{cf(cat.deducted)}</td>
                  <td style={{ padding: `${sp.md}px ${sp.xl}px`, textAlign: 'right', color: 'var(--success)' }}>{cf(cat.deposited)}</td>
                  <td style={{ padding: `${sp.md}px ${sp.xl}px`, textAlign: 'right', color: cat.balance > 0 ? 'var(--danger)' : 'var(--success)', fontWeight: 700 }}>{cf(cat.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel>
        <PanelHeader title={tx('TDS Deposit Status')} />
        <div style={{ padding: sp.xl, display: 'flex', flexDirection: 'column', gap: sp.md }}>
          {categories.map((cat, i) => {
            const pct = cat.deducted > 0 ? Math.round((cat.deposited / cat.deducted) * 100) : 100;
            return (
              <div key={i}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: fs.sm, marginBottom: sp.sm }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{cat.category}</span>
                  <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: fs.xs }}>{pct}%</span>
                </div>
                <div style={{ height: 6, background: 'var(--border)', borderRadius: br.sm, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: pct + '%', background: pct >= 100 ? 'var(--success)' : 'var(--warning)', borderRadius: br.sm, transition: 'width .3s' }} />
                </div>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}

function IrdaReportsTab({ tx }: { tx: (v: string) => string }) {
  const [reports, setReports] = useState<IrdaReport[]>(presetReports);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const handleGenerate = (id: string) => {
    setReports(prev => prev.map(r =>
      r.id === id ? { ...r, generated: true, generatedAt: new Date().toISOString().slice(0, 10) } : r
    ));
  };

  const previewData: Record<string, { headers: string[]; rows: string[][] }> = {
    'RPT-001': {
      headers: ['Invoice No', 'Date', 'Buyer Name', 'Buyer PAN', 'Amount', 'VAT'],
      rows: [
        ['INV-2026-001', '2083-02-15', 'ABC Traders', '123456789', '150000', '19500'],
        ['INV-2026-002', '2083-02-18', 'Nepal Enterprises', '987654321', '85000', '11050'],
        ['INV-2026-003', '2083-02-22', 'Himal Trading Co', '456789123', '220000', '28600'],
      ],
    },
    'RPT-002': {
      headers: ['Bill No', 'Date', 'Supplier Name', 'Supplier PAN', 'Amount', 'VAT'],
      rows: [
        ['BILL-001', '2083-02-10', 'Raw Materials Ltd', '321654987', '95000', '12350'],
        ['BILL-002', '2083-02-14', 'Packaging House', '654987321', '42000', '5460'],
      ],
    },
    'RPT-003': {
      headers: ['Description', 'Amount', 'VAT'],
      rows: [
        ['Taxable Sales', '4580000', '549600'],
        ['Taxable Purchases', '2850000', '342000'],
        ['Net VAT Payable', '', '207600'],
      ],
    },
    'RPT-004': {
      headers: ['Month', 'Sales', 'Purchases', 'VAT Collected', 'VAT Paid', 'Net VAT'],
      rows: [
        ['Baisakh', '520000', '310000', '67600', '40300', '27300'],
        ['Jestha', '458000', '285000', '54960', '34200', '20760'],
        ['Ashad', '495000', '268000', '64350', '34840', '29510'],
        ['Shrawan', '510000', '295000', '66300', '38350', '27950'],
      ],
    },
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: sp.lg }}>
        {reports.map(report => (
          <div key={report.id} style={{
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            borderRadius: br['2xl'], padding: sp.xl,
            display: 'flex', flexDirection: 'column', gap: sp.lg,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: sp.md }}>
              <div style={{
                width: 38, height: 38, borderRadius: br.lg,
                background: 'color-mix(in srgb, var(--accent) 12%, transparent)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)',
              }}>
                <FileSpreadsheet size={18} />
              </div>
              <div>
                <p style={{ color: 'var(--text-primary)', fontSize: fs.lg, fontWeight: 700, margin: 0 }}>{report.name}</p>
                <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, margin: `${sp.xs}px 0 0` }}>
                  {report.generated
                    ? tx('Generated on ' + (report.generatedAt || ''))
                    : tx('Not yet generated')}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: sp.md }}>
              <Button size="sm" onClick={() => handleGenerate(report.id)} disabled={report.generated} style={{ flex: 1 }}>
                <FileText size={13} /> {report.generated ? tx('Generated') : tx('Generate')}
              </Button>
              {report.generated && (
                <UIButton variant="ghost" size="sm" onClick={() => setPreviewId(previewId === report.id ? null : report.id)}>
                  <BarChart3 size={13} />
                </UIButton>
              )}
            </div>
            {previewId === report.id && report.generated && previewData[report.id] && (
              <div style={{
                marginTop: sp.md, padding: sp.lg, borderRadius: br.xl,
                background: 'var(--bg-table)', border: '1px solid var(--border)',
                overflowX: 'auto',
              }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.sm }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)' }}>
                      {previewData[report.id].headers.map((h, i) => (
                        <th key={i} style={{ padding: `${sp.xs}px ${sp.md}px`, textAlign: 'left', color: 'var(--text-muted)', fontSize: fs.xs, fontWeight: 650, textTransform: 'uppercase' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewData[report.id].rows.map((row, ri) => (
                      <tr key={ri} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        {row.map((cell, ci) => (
                          <td key={ci} style={{ padding: `${sp.xs}px ${sp.md}px`, color: 'var(--text-primary)', textAlign: ci > 2 ? 'right' : 'left' }}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function IrdCompliancePage() {
  const [activeTab, setActiveTab] = useState('vat');
  const { settings } = useAppStore();
  const lang = settings.language;
  const tx = (v: string) => uiText(lang, v);
  const [fiscalYear, setFiscalYear] = useState(fiscalYears[fiscalYears.length - 1]);
  const [complianceItems, setComplianceItems] = useState(presetComplianceItems);
  const [irdLoading, setIrdLoading] = useState(true);
  const [irdError, setIrdError] = useState('');

  const fetchIrdData = useCallback(async () => {
    setIrdLoading(true);
    setIrdError('');
    try {
      const statusRes = await getIRDComplianceStatusInBackend();
      const checksData = (statusRes as unknown as Record<string, unknown>)?.checks as unknown as Record<string, unknown>[] | undefined;
      if (checksData) {
        const checks: ComplianceItem[] = checksData.map((c: Record<string, unknown>) => ({
          label: String(c.label ?? ''),
          compliant: c.status === 'Complete' || c.status === 'compliant',
          notes: String(c.notes ?? ''),
        }));
        if (checks.length) setComplianceItems(checks);
      }
    } catch {
      // Keep preset data
    } finally {
      setIrdLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchIrdData(); }, [fetchIrdData]);

  const [vatData, setVatData] = useState<VatReturnData | null>(null);

  useEffect(() => {
    if (activeTab === 'vat' && fiscalYear) {
      const fetchVat = async () => {
        setIrdLoading(true);
        try {
          const res = await getVATReturnSummaryInBackend(fiscalYear, 'monthly');
          const vatRes = res as unknown as Record<string, unknown>;
          if (vatRes?.vatReturn) {
            setVatData(vatRes?.vatReturn as unknown as VatReturnData);
          }
        } catch {
          // Fallback to preset data
        } finally {
          setIrdLoading(false);
        }
      };
      fetchVat();
    }
  }, [fiscalYear, activeTab]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: sp.xl, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>
            {tx('IRD Compliance')}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: fs.lg, margin: `${sp.sm}px 0 0` }}>
            {tx('Nepal VAT, TDS, and tax compliance for manufacturing')}
          </p>
        </div>
        <Field label={tx('Fiscal Year')}>
          <select value={fiscalYear} onChange={e => setFiscalYear(e.target.value)}
            style={{ ...controlStyle, width: 130 }}>
            {fiscalYears.map(fy => <option key={fy} value={fy}>{fy}</option>)}
          </select>
        </Field>
      </div>

      <Panel>
        <PanelHeader title={tx('Compliance Checklist')} subtitle={tx('IRD compliance status overview')} />
        <div style={{ padding: sp.xl, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: sp.md }}>
          {complianceItems.map((item, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: sp.md,
              padding: `${sp.md}px ${sp.lg}px`, borderRadius: br.xl,
              background: 'var(--bg-table)', border: '1px solid var(--border-subtle)',
            }}>
              {item.compliant
                ? <CheckCircle size={18} color="var(--success)" style={{ flexShrink: 0 }} />
                : <XCircle size={18} color="var(--danger)" style={{ flexShrink: 0 }} />
              }
              <div style={{ flex: 1 }}>
                <p style={{ color: 'var(--text-primary)', fontSize: fs.sm, fontWeight: 600, margin: 0 }}>{item.label}</p>
                {item.notes && (
                  <p style={{ color: item.compliant ? 'var(--text-muted)' : 'var(--danger)', fontSize: fs.xs, margin: `${sp.xs}px 0 0` }}>{item.notes}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </Panel>

      {irdLoading && (
        <Panel>
          <div style={{ padding: sp['5xl'], textAlign: 'center', color: 'var(--text-muted)' }}>
            {tx('Loading IRD data...')}
          </div>
        </Panel>
      )}

      {irdError && (
        <Panel>
          <div style={{ padding: sp.xl, background: 'color-mix(in srgb, var(--danger) 10%, transparent)', borderRadius: br.xl, color: 'var(--danger)', fontSize: fs.sm }}>
            {tx('Error')}: {irdError}
          </div>
        </Panel>
      )}

      <div style={{ display: 'flex', gap: sp.sm, borderBottom: '1px solid var(--border)', paddingBottom: sp.xs, justifyContent: 'center' }}>
        {(['vat', 'tds', 'reports'] as const).map(tab => (
          <UIButton key={tab} variant="ghost" onClick={() => setActiveTab(tab)}
            style={{
              fontWeight: activeTab === tab ? 700 : 500,
              color: activeTab === tab ? 'var(--accent)' : 'var(--text-muted)',
              borderBottom: activeTab === tab ? '2px solid var(--accent)' : 'none',
              borderRadius: 0,
            }}>
            {tab === 'vat' && <Receipt size={14} style={{ marginRight: sp.sm }} />}
            {tab === 'tds' && <DollarSign size={14} style={{ marginRight: sp.sm }} />}
            {tab === 'reports' && <FileText size={14} style={{ marginRight: sp.sm }} />}
            {tab === 'vat' ? tx('VAT Return') : tab === 'tds' ? tx('TDS Summary') : tx('IRD Reports')}
          </UIButton>
        ))}
      </div>

      <div>
        {activeTab === 'vat' && <VatReturnTab tx={tx} />}
        {activeTab === 'tds' && <TdsSummaryTab tx={tx} />}
        {activeTab === 'reports' && <IrdaReportsTab tx={tx} />}
      </div>
    </div>
  );
}
