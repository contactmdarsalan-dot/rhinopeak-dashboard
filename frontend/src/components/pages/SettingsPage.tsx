'use client';
import { FormEvent, useMemo, useState } from 'react';
import { Check, Download, Edit3, Plus, Trash2, X } from 'lucide-react';
import { Badge, Field, Modal, Panel, PanelHeader, ProGate, controlStyle } from '@/components/ui/Primitives';
import { Button } from '@/components/ui/button';
import { type AppSettings, type Currency } from '@/lib/domain';
import { languageName, translate, translatePaymentMethod, uiFormat, uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { downloadTextFile } from '@/lib/utils';

function Toggle({ active, onToggle }: { active: boolean; onToggle: () => void }) {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onToggle}
      style={{
        width: 44,
        height: 24,
        borderRadius: 12,
        padding: 0,
        background: active ? 'var(--accent)' : 'var(--border)',
        position: 'relative',
        flexShrink: 0,
      }}
    >
      <div
        style={{
          width: 18,
          height: 18,
          borderRadius: '50%',
          background: '#fff',
          position: 'absolute',
          top: 3,
          left: active ? 23 : 3,
          transition: 'left 0.2s ease',
          boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
        }}
      />
    </Button>
  );
}

function SettingRow({
  label,
  desc,
  children,
}: {
  label: string;
  desc?: string;
  children: React.ReactNode;
}) {
  const language = useAppStore((state) => state.settings.language);
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' }}>
      <div style={{ minWidth: 220 }}>
        <p style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 700 }}>{uiText(language, label)}</p>
        {desc && <p style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 2 }}>{uiText(language, desc)}</p>}
      </div>
      <div style={{ minWidth: 180 }}>{children}</div>
    </div>
  );
}

export function SettingsPage() {
  const {
    settings,
    updateSettings,
    addToast,
    plan,
    setActivePage,
    businesses,
    addBusiness,
    sales,
    customers,
    inventory,
    reports,
    auditLogs,
    deleteAccount,
    invoiceTemplates,
    priceLevels,
    exchangeRates,
    addInvoiceTemplate,
    updateInvoiceTemplate,
    deleteInvoiceTemplate,
    addPriceLevel,
    updatePriceLevel,
    deletePriceLevel,
    addExchangeRate,
    deleteExchangeRate,
  } = useAppStore();
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editProfile, setEditProfile] = useState({ ...settings });
  const [showBusinessModal, setShowBusinessModal] = useState(false);
  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState('');
  const [address, setAddress] = useState('');
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [templateFormat, setTemplateFormat] = useState<'A4' | 'A5' | 'Letter' | 'Thermal'>('A4');
  const [templateShowLogo, setTemplateShowLogo] = useState(true);
  const [templateFooter, setTemplateFooter] = useState('');
  const [templateTerms, setTemplateTerms] = useState('');
  const [showPriceLevelModal, setShowPriceLevelModal] = useState(false);
  const [editingPriceLevel, setEditingPriceLevel] = useState<string | null>(null);
  const [priceLevelName, setPriceLevelName] = useState('');
  const [priceLevelMultiplier, setPriceLevelMultiplier] = useState(1);
  const [priceLevelDesc, setPriceLevelDesc] = useState('');
  const [showExchangeRateModal, setShowExchangeRateModal] = useState(false);
  const [erFrom, setErFrom] = useState('USD');
  const [erTo, setErTo] = useState('NPR');
  const [erRate, setErRate] = useState(133.5);
  const t = (key: Parameters<typeof translate>[1]) => translate(settings.language, key);
  const tx = (value: string) => uiText(settings.language, value);
  type ProfileField = {
    label: string;
    desc: string;
    key: keyof AppSettings;
    type?: 'select' | 'number';
    options?: string[];
    renderLabel?: (v: string) => string;
  };

  const profileFields: ProfileField[] = [
    { label: t('settings.businessName'), desc: 'Primary organization display name', key: 'businessName' },
    { label: tx('PAN / VAT No.'), desc: 'Printed on Nepal tax invoices and bills', key: 'panVatNumber' },
    { label: t('settings.currency'), desc: 'Primary display currency', key: 'currency', type: 'select', options: ['NPR', 'USD', 'EUR'] },
    { label: t('settings.language'), desc: t('settings.languageCopy'), key: 'language', type: 'select', options: ['en', 'ne'], renderLabel: (v: string) => languageName(v as 'en' | 'ne') },
    { label: t('settings.timezone'), desc: 'Used for reports, audit logs, and daily close', key: 'timezone' },
    { label: t('settings.fiscalYear'), desc: 'Used for yearly summaries', key: 'fiscalYearStart', type: 'select', options: ['January', 'April', 'July', 'October'] },
    { label: t('settings.taxRate'), desc: 'Default percentage applied to new invoice workflows', key: 'taxRate', type: 'number' },
    { label: t('settings.invoicePrefix'), desc: 'Used for future invoice numbering', key: 'invoicePrefix' },
    { label: t('settings.defaultPayment'), desc: 'Default method for new sales', key: 'defaultPaymentMethod', type: 'select', options: ['Cash', 'Card', 'eSewa', 'FonePay', 'Khalti', 'Bank', 'Credit'], renderLabel: (v: string) => translatePaymentMethod(settings.language, v) },
    { label: t('settings.receiptFooter'), desc: 'Shown on exported receipts and invoices', key: 'receiptFooter' },
  ];

  const accountExport = useMemo(() => JSON.stringify({
    settings,
    businesses,
    sales,
    customers,
    inventory,
    reports,
    auditLogs,
    exportedAt: new Date().toISOString(),
  }, null, 2), [auditLogs, businesses, customers, inventory, reports, sales, settings]);

  const submitBusiness = (event: FormEvent) => {
    event.preventDefault();
    const ok = addBusiness(businessName, category, address);
    if (ok) {
      setShowBusinessModal(false);
      setBusinessName('');
      setCategory('');
      setAddress('');
    }
  };

  const startEditingProfile = () => {
    setEditProfile({ ...settings });
    setIsEditingProfile(true);
  };

  const cancelEditingProfile = () => {
    setIsEditingProfile(false);
  };

  const saveProfile = () => {
    updateSettings(editProfile);
    setIsEditingProfile(false);
  };

  const updateField = (key: string, value: string | number) => {
    setEditProfile((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 880 }}>
      <Panel>
        <PanelHeader
          title={t('settings.businessProfile')}
          subtitle={t('settings.businessProfileCopy')}
        />
        {isEditingProfile ? (
          <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px',
              borderRadius: 10, background: 'color-mix(in srgb, var(--accent) 8%, transparent)',
              border: '1px solid color-mix(in srgb, var(--accent) 20%, transparent)',
              fontSize: 13, color: 'var(--accent)', fontWeight: 600, marginBottom: 4,
            }}>
              <Edit3 size={16} />
              Editing business profile
            </div>
            {businesses[0]?.category && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap',
                padding: '10px 14px', borderRadius: 10,
                background: 'var(--bg-card-hover)', border: '1px solid var(--border-subtle)',
              }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  {tx('Business Type')}
                </span>
                <span style={{
                  padding: '2px 10px', borderRadius: 6, fontSize: 13, fontWeight: 600,
                  color: 'var(--accent)', background: 'color-mix(in srgb, var(--accent) 10%, transparent)',
                }}>
                  {businesses[0].category}
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  (set during onboarding — edit in business settings)
                </span>
              </div>
            )}
            {profileFields.map((field) => (
              <SettingRow key={field.key} label={field.label} desc={field.desc}>
                {field.type === 'select' ? (
                  <select
                    value={String(editProfile[field.key] ?? '')}
                    onChange={(e) => updateField(field.key as string, e.target.value)}
                    style={controlStyle}
                  >
                    {(field.options ?? []).map((opt) => (
                      <option key={opt} value={opt}>
                        {field.renderLabel ? field.renderLabel(opt) : opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={field.type === 'number' ? 'number' : 'text'}
                    min={field.type === 'number' ? 0 : undefined}
                    max={field.type === 'number' ? 100 : undefined}
                    value={field.type === 'number' ? Number(editProfile[field.key]) : String(editProfile[field.key] ?? '')}
                    onChange={(e) => updateField(field.key as string, field.type === 'number' ? Number(e.target.value) : e.target.value)}
                    style={controlStyle}
                  />
                )}
              </SettingRow>
            ))}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, borderTop: '1px solid var(--border)', paddingTop: 18, marginTop: 6 }}>
              <Button variant="secondary" onClick={cancelEditingProfile}>
                <X size={14} /> Cancel
              </Button>
              <Button onClick={saveProfile}>
                <Check size={14} /> Save Changes
              </Button>
            </div>
          </div>
        ) : (
          <div style={{ padding: 20 }}>
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
              gap: 12, marginBottom: 20,
            }}>
              {/* Business Type card (from businesses[0].category) */}
              {businesses[0]?.category && (
                <div style={{
                  padding: '12px 14px', borderRadius: 10,
                  background: 'var(--bg-card-hover)',
                  border: '1px solid var(--border-subtle)',
                }}>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', margin: '0 0 4px 0' }}>
                    {tx('Business Type')}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{
                      display: 'inline-flex', padding: '2px 10px', borderRadius: 6,
                      fontSize: 13, fontWeight: 600, color: 'var(--accent)',
                      background: 'color-mix(in srgb, var(--accent) 10%, transparent)',
                    }}>
                      {businesses[0].category}
                    </span>
                  </div>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
                    Industry selected during onboarding
                  </p>
                </div>
              )}
              {profileFields.map((field) => {
                const val = field.renderLabel
                  ? field.renderLabel(String(settings[field.key] ?? ''))
                  : String(settings[field.key] ?? '—');
                return (
                  <div key={field.key} style={{
                    padding: '12px 14px', borderRadius: 10,
                    background: 'var(--bg-card-hover)',
                    border: '1px solid var(--border-subtle)',
                  }}>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', margin: '0 0 4px 0' }}>
                      {field.label}
                    </p>
                    <p style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 600, margin: 0 }}>
                      {val}
                    </p>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '2px 0 0 0' }}>
                      {field.desc}
                    </p>
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button variant="secondary" onClick={startEditingProfile}>
                <Edit3 size={14} /> Edit Profile
              </Button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap', borderTop: '1px solid var(--border)', paddingTop: 16, marginTop: 8 }}>
              <div>
                <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 13 }}>{tx('Multi-business accounts')}</p>
                <p style={{ color: 'var(--text-muted)', fontSize: 11 }}>{uiFormat(settings.language, '{count} businesses connected', { count: businesses.length })}</p>
              </div>
              <Button variant="secondary" onClick={() => plan === 'pro' ? setShowBusinessModal(true) : setActivePage('billing')}>
                <Plus size={14} /> Add Business
              </Button>
            </div>
            {plan !== 'pro' && <ProGate message="Multiple businesses are a Pro feature." onUpgrade={() => setActivePage('billing')} />}
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHeader title={t('settings.appearance')} subtitle={t('settings.appearanceCopy')} />
        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <SettingRow label={t('settings.compactTables')} desc="Reduce table row padding for data-heavy views">
            <Toggle active={settings.compactTables} onToggle={() => updateSettings({ compactTables: !settings.compactTables })} />
          </SettingRow>
        </div>
      </Panel>

      <Panel>
        <PanelHeader title={tx('Invoicing')} subtitle={tx('Invoice templates, price levels, and billing defaults')} />
        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <SettingRow label={tx('Default Invoice Template')} desc={tx('Template used when printing or downloading bills')}>
            <select value={settings.defaultInvoiceTemplateId} onChange={(event) => updateSettings({ defaultInvoiceTemplateId: event.target.value })} style={controlStyle}>
              <option value="">{tx('Select template...')}</option>
              {invoiceTemplates.map((tpl) => <option key={tpl.id} value={tpl.id}>{tx(tpl.name)} ({tpl.format})</option>)}
            </select>
          </SettingRow>
          <SettingRow label={tx('Default Price Level')} desc={tx('Default pricing tier for new sales')}>
            <select value={settings.defaultPriceLevelId} onChange={(event) => updateSettings({ defaultPriceLevelId: event.target.value })} style={controlStyle}>
              <option value="">{tx('Retail (default)')}</option>
              {priceLevels.map((pl) => <option key={pl.id} value={pl.id}>{tx(pl.name)} ({pl.multiplier}x)</option>)}
            </select>
          </SettingRow>

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, marginBottom: 12 }}>
              <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 13 }}>{tx('Invoice Templates')}</p>
              <Button variant="secondary" onClick={() => { setEditingTemplate(null); setTemplateName(''); setTemplateFormat('A4'); setTemplateShowLogo(true); setTemplateFooter(settings.receiptFooter); setTemplateTerms(''); setShowTemplateModal(true); }}>
                <Plus size={14} /> {tx('Add Template')}
              </Button>
            </div>
            {invoiceTemplates.map((tpl) => (
              <div key={tpl.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <div>
                  <p style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 650 }}>{tx(tpl.name)}</p>
                  <p style={{ color: 'var(--text-muted)', fontSize: 11 }}>{tx(tpl.format)} {tpl.isDefault ? '• Default' : ''}</p>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <Button variant="ghost" onClick={() => { setEditingTemplate(tpl.id); setTemplateName(tpl.name); setTemplateFormat(tpl.pageSize); setTemplateShowLogo(tpl.showLogo); setTemplateFooter(tpl.footer); setTemplateTerms(tpl.terms); setShowTemplateModal(true); }}>
                    <Edit3 size={14} />
                  </Button>
                  <Button variant="ghost" onClick={() => deleteInvoiceTemplate(tpl.id)}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, marginBottom: 12 }}>
              <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 13 }}>{tx('Price Levels')}</p>
              <Button variant="secondary" onClick={() => { setEditingPriceLevel(null); setPriceLevelName(''); setPriceLevelMultiplier(1); setPriceLevelDesc(''); setShowPriceLevelModal(true); }}>
                <Plus size={14} /> {tx('Add Level')}
              </Button>
            </div>
            {priceLevels.map((pl) => (
              <div key={pl.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <div>
                  <p style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 650 }}>{tx(pl.name)}</p>
                  <p style={{ color: 'var(--text-muted)', fontSize: 11 }}>{pl.multiplier}x {pl.isDefault ? '• Default' : ''} — {tx(pl.description)}</p>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <Button variant="ghost" onClick={() => { setEditingPriceLevel(pl.id); setPriceLevelName(pl.name); setPriceLevelMultiplier(pl.multiplier); setPriceLevelDesc(pl.description); setShowPriceLevelModal(true); }}>
                    <Edit3 size={14} />
                  </Button>
                  <Button variant="ghost" onClick={() => deletePriceLevel(pl.id)}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Panel>

      {showTemplateModal && (
        <Modal
          title={editingTemplate ? tx('Edit Template') : tx('Add Template')}
          subtitle={tx('Configure invoice layout and content')}
          onClose={() => setShowTemplateModal(false)}
        >
          <form onSubmit={(event) => { event.preventDefault(); if (editingTemplate) { updateInvoiceTemplate(editingTemplate, { name: templateName, pageSize: templateFormat, showLogo: templateShowLogo, footer: templateFooter, terms: templateTerms }); } else { addInvoiceTemplate({ name: templateName, format: templateFormat === 'Thermal' ? 'Thermal' : 'A4', pageSize: templateFormat, showLogo: templateShowLogo, showTaxBreakup: true, showDiscount: true, showQrCode: false, colorTheme: '#0B7C66', fontSize: 'Medium', footer: templateFooter, terms: templateTerms, isDefault: false }); } setShowTemplateModal(false); }} style={{ display: 'grid', gap: 13 }}>
            <Field label={tx('Template name')}><input value={templateName} onChange={(e) => setTemplateName(e.target.value)} style={controlStyle} required /></Field>
            <Field label={tx('Paper size')}>
              <select value={templateFormat} onChange={(e) => setTemplateFormat(e.target.value as typeof templateFormat)} style={controlStyle}>
                <option value="A4">A4</option>
                <option value="A5">A5</option>
                <option value="Letter">Letter</option>
                <option value="Thermal">Thermal (80mm)</option>
              </select>
            </Field>
            <Field label={tx('Show logo')}><Toggle active={templateShowLogo} onToggle={() => setTemplateShowLogo(!templateShowLogo)} /></Field>
            <Field label={tx('Footer text')}><input value={templateFooter} onChange={(e) => setTemplateFooter(e.target.value)} style={controlStyle} /></Field>
            <Field label={tx('Terms & conditions')}><textarea value={templateTerms} onChange={(e) => setTemplateTerms(e.target.value)} style={{ ...controlStyle, minHeight: 60, resize: 'vertical' }} /></Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button variant="secondary" onClick={() => setShowTemplateModal(false)}>{tx('Cancel')}</Button>
              <Button type="submit">{editingTemplate ? tx('Save') : tx('Add Template')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {showPriceLevelModal && (
        <Modal
          title={editingPriceLevel ? tx('Edit Price Level') : tx('Add Price Level')}
          subtitle={tx('Set pricing multiplier for this tier')}
          onClose={() => setShowPriceLevelModal(false)}
        >
          <form onSubmit={(event) => { event.preventDefault(); if (editingPriceLevel) { updatePriceLevel(editingPriceLevel, { name: priceLevelName, multiplier: priceLevelMultiplier, description: priceLevelDesc }); } else { addPriceLevel({ name: priceLevelName, type: 'Retail', multiplier: priceLevelMultiplier, description: priceLevelDesc, isDefault: false }); } setShowPriceLevelModal(false); }} style={{ display: 'grid', gap: 13 }}>
            <Field label={tx('Level name')}><input value={priceLevelName} onChange={(e) => setPriceLevelName(e.target.value)} style={controlStyle} required /></Field>
            <Field label={tx('Multiplier')} hint={tx('1.0 = retail price, 0.85 = 15% off')}><input type="number" min={0.01} max={10} step={0.01} value={priceLevelMultiplier} onChange={(e) => setPriceLevelMultiplier(Number(e.target.value))} style={controlStyle} /></Field>
            <Field label={tx('Description')}><input value={priceLevelDesc} onChange={(e) => setPriceLevelDesc(e.target.value)} style={controlStyle} /></Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button variant="secondary" onClick={() => setShowPriceLevelModal(false)}>{tx('Cancel')}</Button>
              <Button type="submit">{editingPriceLevel ? tx('Save') : tx('Add Level')}</Button>
            </div>
          </form>
        </Modal>
      )}

      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, marginBottom: 12 }}>
          <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 13 }}>{tx('Exchange Rates')}</p>
          <Button variant="secondary" onClick={() => { setErFrom('USD'); setErTo('NPR'); setErRate(133.5); setShowExchangeRateModal(true); }}>
            <Plus size={14} /> {tx('Add Rate')}
          </Button>
        </div>
        {exchangeRates.map((er) => (
          <div key={er.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
            <p style={{ color: 'var(--text-primary)', fontSize: 13 }}>1 {er.from} = {er.rate} {er.to}</p>
            <Button variant="ghost" onClick={() => deleteExchangeRate(er.id)}><Trash2 size={14} /></Button>
          </div>
        ))}
        {!exchangeRates.length && <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>{tx('No exchange rates configured.')}</p>}
      </div>

      {showExchangeRateModal && (
        <Modal title={tx('Add Exchange Rate')} subtitle={tx('Set conversion rate between currencies')} onClose={() => setShowExchangeRateModal(false)}>
          <form onSubmit={(event) => { event.preventDefault(); addExchangeRate({ from: erFrom as Currency, to: erTo as Currency, rate: erRate, date: new Date().toISOString().slice(0, 10) }); setShowExchangeRateModal(false); }} style={{ display: 'grid', gap: 13 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <Field label={tx('From')}><select value={erFrom} onChange={(e) => setErFrom(e.target.value)} style={controlStyle}>
                {['NPR', 'USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'BDT', 'LKR', 'AED'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select></Field>
              <Field label={tx('To')}><select value={erTo} onChange={(e) => setErTo(e.target.value)} style={controlStyle}>
                {['NPR', 'USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'BDT', 'LKR', 'AED'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select></Field>
              <Field label={tx('Rate')}><input type="number" min={0.0001} step={0.01} value={erRate} onChange={(e) => setErRate(Number(e.target.value))} style={controlStyle} /></Field>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button variant="secondary" onClick={() => setShowExchangeRateModal(false)}>{tx('Cancel')}</Button>
              <Button type="submit">{tx('Add Rate')}</Button>
            </div>
          </form>
        </Modal>
      )}

      <Panel>
        <PanelHeader title={t('settings.security')} subtitle={t('settings.securityCopy')} />
        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <SettingRow label={t('settings.twoFactor')} desc="Simulated Pro 2FA enforcement toggle">
            <Toggle active={settings.twoFactorEnabled} onToggle={() => plan === 'pro' ? updateSettings({ twoFactorEnabled: !settings.twoFactorEnabled }) : setActivePage('billing')} />
          </SettingRow>
          <SettingRow label={t('settings.lowStock')} desc="Show in-app notifications below threshold">
            <Toggle active={settings.lowStockAlerts} onToggle={() => updateSettings({ lowStockAlerts: !settings.lowStockAlerts })} />
          </SettingRow>
          <SettingRow label={t('settings.dailySales')} desc="Daily digest at 6pm">
            <Toggle active={settings.dailySalesSummary} onToggle={() => updateSettings({ dailySalesSummary: !settings.dailySalesSummary })} />
          </SettingRow>
          <SettingRow label={t('settings.newCustomer')} desc="Notify when new CRM profiles are created">
            <Toggle active={settings.newCustomerSignup} onToggle={() => updateSettings({ newCustomerSignup: !settings.newCustomerSignup })} />
          </SettingRow>
          <SettingRow label={t('settings.scheduledReports')} desc="Automatic monthly email report delivery">
            <Toggle active={settings.scheduledReports} onToggle={() => plan === 'pro' ? updateSettings({ scheduledReports: !settings.scheduledReports }) : setActivePage('billing')} />
          </SettingRow>
        </div>
      </Panel>

      <Panel>
        <PanelHeader title={t('settings.accountData')} subtitle={t('settings.accountDataCopy')} action={<Badge tone="info">Workspace</Badge>} />
        <div style={{ padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 13 }}>{tx('Export or delete workspace data')}</p>
            <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>{tx('Includes sales, customers, inventory, reports, settings, and audit history.')}</p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={() => downloadTextFile('rhinokhata-account-export.json', accountExport, 'application/json;charset=utf-8')}>
              <Download size={14} /> {t('settings.exportData')}
            </Button>
            <Button variant="destructive" onClick={deleteAccount}>
              <Trash2 size={14} /> {t('settings.deleteAccount')}
            </Button>
          </div>
        </div>
      </Panel>

      {showBusinessModal && (
        <Modal title="Add Business" subtitle="Pro multi-business workspace" onClose={() => setShowBusinessModal(false)}>
          <form onSubmit={submitBusiness} style={{ display: 'grid', gap: 13 }}>
            <Field label="Business name"><input value={businessName} onChange={(event) => setBusinessName(event.target.value)} style={controlStyle} required /></Field>
            <Field label="Category"><input value={category} onChange={(event) => setCategory(event.target.value)} style={controlStyle} placeholder={tx('Hotel, restaurant, retail, travel...')} /></Field>
            <Field label="Address"><input value={address} onChange={(event) => setAddress(event.target.value)} style={controlStyle} /></Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button variant="secondary" onClick={() => setShowBusinessModal(false)}>Cancel</Button>
              <Button type="submit">Add Business</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
