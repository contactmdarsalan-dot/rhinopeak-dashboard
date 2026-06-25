'use client';
import { FormEvent, useMemo, useState } from 'react';
import { Plus, Edit3, Trash2, Check } from 'lucide-react';
import { sp, br, fs } from '@/lib/layout';
import { Badge, Field, Modal, Panel, PanelHeader, controlStyle } from '@/components/ui/Primitives';
import { Button } from '@/components/ui/button';
import { type InvoiceTemplate, type InvoiceFormatType } from '@/lib/domain';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';

const formatOptions: InvoiceFormatType[] = ['A4', 'Thermal', 'Mini', 'POS', 'Proforma', 'Quotation', 'Sales Order'];
const fontSizeOptions = ['Small', 'Medium', 'Large'] as const;
const pageSizeOptions: InvoiceTemplate['pageSize'][] = ['A4', 'A5', 'Letter', 'Thermal'];

export function InvoiceTemplatesPage() {
  const { invoiceTemplates, settings, addInvoiceTemplate, updateInvoiceTemplate, deleteInvoiceTemplate, hasPermission, updateSettings } = useAppStore();
  const tx = (value: string) => uiText(settings.language, value);
  const canManage = hasPermission('settings.manage');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [format, setFormat] = useState<InvoiceFormatType>('A4');
  const [showLogo, setShowLogo] = useState(true);
  const [footer, setFooter] = useState('');
  const [terms, setTerms] = useState('');
  const [showTaxBreakup, setShowTaxBreakup] = useState(true);
  const [showDiscount, setShowDiscount] = useState(true);
  const [showQrCode, setShowQrCode] = useState(false);
  const [colorTheme, setColorTheme] = useState('#2563eb');
  const [fontSize, setFontSize] = useState<'Small' | 'Medium' | 'Large'>('Medium');
  const [pageSize, setPageSize] = useState<InvoiceTemplate['pageSize']>('A4');

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setFormat('A4');
    setShowLogo(true);
    setFooter('');
    setTerms('');
    setShowTaxBreakup(true);
    setShowDiscount(true);
    setShowQrCode(false);
    setColorTheme('#2563eb');
    setFontSize('Medium');
    setPageSize('A4');
  };

  const openModal = (template?: InvoiceTemplate) => {
    if (template) {
      setEditingId(template.id);
      setName(template.name);
      setFormat(template.format);
      setShowLogo(template.showLogo);
      setFooter(template.footer);
      setTerms(template.terms);
      setShowTaxBreakup(template.showTaxBreakup);
      setShowDiscount(template.showDiscount);
      setShowQrCode(template.showQrCode);
      setColorTheme(template.colorTheme);
      setFontSize(template.fontSize);
      setPageSize(template.pageSize);
    } else {
      resetForm();
    }
    setShowModal(true);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const data = { name, format, showLogo, footer, terms, showTaxBreakup, showDiscount, showQrCode, colorTheme, fontSize, pageSize, isDefault: false };
    if (editingId) {
      updateInvoiceTemplate(editingId, data);
    } else {
      addInvoiceTemplate(data);
    }
    setShowModal(false);
    resetForm();
  };

  const setDefault = (templateId: string) => {
    updateSettings({ defaultInvoiceTemplateId: templateId });
  };

  const defaultTemplate = invoiceTemplates.find((t) => t.id === settings.defaultInvoiceTemplateId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: sp.md }}>
        <div>
          <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>{tx('Invoice Templates')}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>{tx('Customize how invoices, quotes, and orders look')}</p>
        </div>
        <Button disabled={!canManage} onClick={() => openModal()}>
          <Plus size={14} /> {tx('New Template')}
        </Button>
      </div>

      <div style={{ display: 'grid', gap: sp.lg, gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
        {invoiceTemplates.map((template) => {
          const isDefault = template.id === settings.defaultInvoiceTemplateId;
          return (
            <Panel key={template.id}>
              <div style={{ padding: sp.xl, display: 'flex', flexDirection: 'column', gap: sp.lg }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: sp.md }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: sp.sm, flexWrap: 'wrap' }}>
                      <strong style={{ color: 'var(--text-primary)', fontSize: fs.lg }}>{tx(template.name)}</strong>
                      {isDefault && <Badge tone="success">{tx('Default')}</Badge>}
                    </div>
                    <p style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 4 }}>
                      {template.format} &middot; {template.pageSize} &middot; {template.fontSize}
                    </p>
                  </div>
                </div>

                {/* Preview */}
                <div style={{ border: '1px solid var(--border)', borderRadius: br.md, overflow: 'hidden', background: 'var(--bg-card)' }}>
                  <div style={{ padding: sp.md, display: 'flex', alignItems: 'center', gap: sp.md, borderBottom: '1px solid var(--border-subtle)' }}>
                    {template.showLogo && <div style={{ width: 28, height: 28, borderRadius: 4, background: template.colorTheme }} />}
                    <div style={{ flex: 1, height: 6, borderRadius: 3, background: 'var(--border)' }} />
                  </div>
                  <div style={{ padding: sp.md, display: 'grid', gap: 6 }}>
                    <div style={{ height: 6, borderRadius: 3, background: 'var(--border)', width: '70%' }} />
                    <div style={{ height: 6, borderRadius: 3, background: 'var(--border)', width: '45%' }} />
                    {template.showTaxBreakup && <div style={{ height: 6, borderRadius: 3, background: 'var(--border)', width: '55%' }} />}
                    {template.showDiscount && <div style={{ height: 6, borderRadius: 3, background: 'var(--border)', width: '40%' }} />}
                  </div>
                  {template.footer && (
                    <div style={{ padding: sp.md, borderTop: '1px solid var(--border-subtle)', color: 'var(--text-muted)', fontSize: 10 }}>{tx(template.footer)}</div>
                  )}
                </div>

                {/* Toggles */}
                <div style={{ display: 'flex', gap: sp.sm, flexWrap: 'wrap' }}>
                  {template.showLogo && <Badge>{tx('Logo')}</Badge>}
                  {template.showTaxBreakup && <Badge>{tx('Tax')}</Badge>}
                  {template.showDiscount && <Badge>{tx('Discount')}</Badge>}
                  {template.showQrCode && <Badge>{tx('QR')}</Badge>}
                </div>

                <div style={{ display: 'flex', gap: sp.sm, flexWrap: 'wrap', justifyContent: 'flex-end', borderTop: '1px solid var(--border-subtle)', paddingTop: sp.md }}>
                  {!isDefault && (
                    <Button variant="secondary" size="sm" onClick={() => setDefault(template.id)}>
                      <Check size={14} /> {tx('Set Default')}
                    </Button>
                  )}
                  <Button variant="secondary" size="sm" disabled={!canManage} onClick={() => openModal(template)}>
                    <Edit3 size={14} /> {tx('Edit')}
                  </Button>
                  <Button variant="destructive" size="sm" disabled={!canManage || isDefault} onClick={() => deleteInvoiceTemplate(template.id)}>
                    <Trash2 size={14} /> {tx('Delete')}
                  </Button>
                </div>
              </div>
            </Panel>
          );
        })}
        {!invoiceTemplates.length && (
          <Panel>
            <div style={{ padding: sp['3xl'], textAlign: 'center', color: 'var(--text-muted)' }}>
              <p>{tx('No invoice templates yet.')}</p>
              <Button onClick={() => openModal()} style={{ marginTop: sp.md }}><Plus size={14} /> {tx('Create your first template')}</Button>
            </div>
          </Panel>
        )}
      </div>

      {showModal && (
        <Modal title={editingId ? tx('Edit Template') : tx('New Template')} subtitle={tx('Customize invoice layout and fields')} onClose={() => { setShowModal(false); resetForm(); }} width={560}>
          <form onSubmit={submit} style={{ display: 'grid', gap: 13 }}>
            <Field label={tx('Template name')}>
              <input value={name} onChange={(e) => setName(e.target.value)} style={controlStyle} required />
            </Field>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <Field label={tx('Format')}>
                <select value={format} onChange={(e) => setFormat(e.target.value as InvoiceFormatType)} style={controlStyle}>
                  {formatOptions.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </Field>
              <Field label={tx('Page Size')}>
                <select value={pageSize} onChange={(e) => setPageSize(e.target.value as InvoiceTemplate['pageSize'])} style={controlStyle}>
                  {pageSizeOptions.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </Field>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <Field label={tx('Font Size')}>
                <select value={fontSize} onChange={(e) => setFontSize(e.target.value as 'Small' | 'Medium' | 'Large')} style={controlStyle}>
                  {fontSizeOptions.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </Field>
              <Field label={tx('Color Theme')}>
                <input type="color" value={colorTheme} onChange={(e) => setColorTheme(e.target.value)} style={{ ...controlStyle, height: 38, padding: 2 }} />
              </Field>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <Field label={tx('Show Logo')}>
                <input type="checkbox" checked={showLogo} onChange={(e) => setShowLogo(e.target.checked)} style={{ accentColor: 'var(--accent)' }} />
              </Field>
              <Field label={tx('Show Tax Breakup')}>
                <input type="checkbox" checked={showTaxBreakup} onChange={(e) => setShowTaxBreakup(e.target.checked)} style={{ accentColor: 'var(--accent)' }} />
              </Field>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <Field label={tx('Show Discount')}>
                <input type="checkbox" checked={showDiscount} onChange={(e) => setShowDiscount(e.target.checked)} style={{ accentColor: 'var(--accent)' }} />
              </Field>
              <Field label={tx('Show QR Code')}>
                <input type="checkbox" checked={showQrCode} onChange={(e) => setShowQrCode(e.target.checked)} style={{ accentColor: 'var(--accent)' }} />
              </Field>
            </div>
            <Field label={tx('Footer text')}>
              <textarea value={footer} onChange={(e) => setFooter(e.target.value)} style={{ ...controlStyle, minHeight: 60, resize: 'vertical' }} />
            </Field>
            <Field label={tx('Terms & Conditions')}>
              <textarea value={terms} onChange={(e) => setTerms(e.target.value)} style={{ ...controlStyle, minHeight: 60, resize: 'vertical' }} />
            </Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md + 2 }}>
              <Button variant="secondary" onClick={() => { setShowModal(false); resetForm(); }}>{tx('Cancel')}</Button>
              <Button type="submit">{editingId ? tx('Update Template') : tx('Create Template')}</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
