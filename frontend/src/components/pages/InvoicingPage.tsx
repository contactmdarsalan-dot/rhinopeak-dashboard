'use client';
import { type FormEvent, useCallback, useMemo, useState } from 'react';
import {
  Download, FileDown, Loader2, Plus, Printer, Search, Share2, Trash2, Palette,
} from 'lucide-react';
import { Badge, Button, Field, Modal, Panel, PanelHeader, StatTile, controlStyle } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { InvoicePreview } from '@/components/ui/InvoicePreview';
import { type Currency, type InvoiceTemplate, type Sale, type SaleStatus } from '@/lib/domain';
import { translatePaymentMethod, translateSaleStatus, uiFormat, uiProductList, uiText } from '@/lib/i18n';
import { paymentMethods, saleStatuses, useAppStore } from '@/lib/store';
import { downloadBlob, downloadPdf, generateInvoiceHtml, sharePdfOnWhatsApp } from '@/lib/invoiceEngine';
import { formatCurrency } from '@/lib/utils';
import { useDebounce } from '@/lib/hooks';
import { sp, br, fs } from '@/lib/layout';

function statusTone(status: SaleStatus) {
  if (status === 'Completed') return 'success';
  if (status === 'Pending') return 'warning';
  return 'danger';
}

const CURRENCY_OPTIONS: Currency[] = ['NPR', 'USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'BDT', 'LKR', 'AED'];

export function InvoicingPage() {
  const sales = useAppStore((s) => s.sales);
  const customers = useAppStore((s) => s.customers);
  const inventory = useAppStore((s) => s.inventory);
  const businesses = useAppStore((s) => s.businesses);
  const activeBusinessId = useAppStore((s) => s.activeBusinessId);
  const plan = useAppStore((s) => s.plan);
  const addSale = useAppStore((s) => s.addSale);
  const updateSaleStatus = useAppStore((s) => s.updateSaleStatus);
  const softDeleteSale = useAppStore((s) => s.softDeleteSale);
  const hasPermission = useAppStore((s) => s.hasPermission);
  const settings = useAppStore((s) => s.settings);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const invoiceTemplates = useAppStore((s) => s.invoiceTemplates);
  const priceLevels = useAppStore((s) => s.priceLevels);
  const addInvoiceTemplate = useAppStore((s) => s.addInvoiceTemplate);
  const deleteInvoiceTemplate = useAppStore((s) => s.deleteInvoiceTemplate);
  const language = settings.language;

  const tx = useCallback((value: string) => uiText(language, value), [language]);

  const [rawSearch, setRawSearch] = useState('');
  const search = useDebounce(rawSearch, 250);
  const [status, setStatus] = useState<'All' | SaleStatus>('All');
  const [payment, setPayment] = useState('All');
  const [selected, setSelected] = useState<Sale | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [showTemplateEditor, setShowTemplateEditor] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<InvoiceTemplate | null>(null);
  const [shareModalSale, setShareModalSale] = useState<Sale | null>(null);
  const [shareModalHtml, setShareModalHtml] = useState('');

  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [saleDate, setSaleDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [salePayment, setSalePayment] = useState(paymentMethods[0]);
  const [saleStatus, setSaleStatus] = useState<SaleStatus>('Completed');
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [discount, setDiscount] = useState(0);
  const [tax, setTax] = useState(0);
  const [invoiceType, setInvoiceType] = useState<Sale['invoiceType']>('Tax Invoice');
  const [buyerPan, setBuyerPan] = useState('');
  const [creditDueDate, setCreditDueDate] = useState('');
  const [saleNotes, setSaleNotes] = useState('');
  const [salePriceLevelId, setSalePriceLevelId] = useState(settings.defaultPriceLevelId || '');
  const [saleCurrency, setSaleCurrency] = useState<Currency>(settings.currency);



  const activeSales = useMemo(() => {
    let hasDeleted = false;
    for (let i = 0; i < sales.length; i++) { if (sales[i].deletedAt) { hasDeleted = true; break; } }
    return hasDeleted ? sales.filter((s) => !s.deletedAt) : sales;
  }, [sales]);

  const canCreateSales = hasPermission('sales.create');
  const canDeleteSales = hasPermission('sales.delete');

  const filtered = useMemo(() => {
    const query = search.toLowerCase();
    let result = activeSales;
    if (query) result = result.filter((sale) =>
      sale.customer.toLowerCase().includes(query) ||
      sale.id.toLowerCase().includes(query) ||
      (sale.invoiceNo ?? '').toLowerCase().includes(query) ||
      sale.products.toLowerCase().includes(query)
    );
    if (status !== 'All') result = result.filter((sale) => sale.status === status);
    if (payment !== 'All') result = result.filter((sale) => sale.payment === payment);
    return result.sort((a, b) => b.date.localeCompare(a.date));
  }, [activeSales, payment, search, status]);

  const summary = useMemo(() => {
    let total = 0;
    let pending = 0;
    let refunds = 0;
    for (const sale of filtered) {
      if (sale.status === 'Completed') total += sale.amount;
      if (sale.status === 'Pending') pending += sale.amount;
      if (sale.status === 'Refunded') refunds++;
    }
    return { total, pending, refundCount: refunds, count: filtered.length };
  }, [filtered]);

  const selectedProduct = inventory.find((p) => p.id === productId);
  const selectedProductUnit = selectedProduct?.unit ?? 'pcs';
  const activeBusiness = businesses.find((b) => b.id === activeBusinessId) ?? businesses[0];
  const selectedCustomer = customers.find((c) => c.id === selected?.customerId);
  const quantityStep = ['pcs', 'packet', 'bottle', 'box', 'dozen'].includes(selectedProductUnit) ? 1 : 0.01;
  const taxableLineAmount = selectedProduct ? Math.max(0, selectedProduct.price * quantity - discount) : 0;
  const lineSubtotal = taxableLineAmount + tax;

  const selectedTemplate = invoiceTemplates.find((t) => t.id === settings.defaultInvoiceTemplateId) ?? invoiceTemplates[0];

  const submitSale = useCallback((event?: FormEvent) => {
    event?.preventDefault();
    const customer = customers.find((item) => item.id === customerId);
    const ok = addSale({
      customerId: customerId || undefined,
      customerName: customer?.name ?? customerName,
      customerContact: customer?.phone || customer?.email || customerContact,
      date: saleDate,
      payment: salePayment,
      status: saleStatus,
      invoiceType,
      buyerPan,
      creditDueDate,
      notes: saleNotes,
      currency: saleCurrency !== settings.currency ? saleCurrency : undefined,
      priceLevelId: salePriceLevelId || undefined,
      items: [{ productId, quantity, discount, tax }],
    });
    if (ok) {
      setShowNewModal(false);
      setQuantity(1);
      setDiscount(0);
      setTax(0);
      setInvoiceType('Tax Invoice');
      setBuyerPan('');
      setCreditDueDate('');
      setSaleNotes('');
    }
  }, [addSale, customerId, customerName, customerContact, customers, saleDate, salePayment, saleStatus, invoiceType, buyerPan, creditDueDate, saleNotes, saleCurrency, salePriceLevelId, settings.currency, productId, quantity, discount, tax]);

  const applyVat = useCallback(() => {
    setTax(Number((taxableLineAmount * (settings.taxRate / 100)).toFixed(2)));
  }, [taxableLineAmount, settings.taxRate]);

  const handleCustomerChange = useCallback((event: React.ChangeEvent<HTMLSelectElement>) => {
    const customer = customers.find((item) => item.id === event.target.value);
    setCustomerId(event.target.value);
    setCustomerName(customer?.name ?? '');
    setCustomerContact(customer?.phone || customer?.email || '');
    setBuyerPan(customer?.taxId ?? '');
    setSalePriceLevelId(customer?.priceLevelId ?? settings.defaultPriceLevelId ?? '');
    setSaleCurrency(customer?.currency ?? settings.currency);
  }, [customers, settings]);

  const getInvoiceHtml = useCallback((sale: Sale) => {
    const customer = customers.find((c) => c.id === sale.customerId);
    const template = invoiceTemplates.find((t) => t.id === settings.defaultInvoiceTemplateId) ?? invoiceTemplates[0] ?? invoiceTemplates.find((t) => t.format === 'A4')!;
    const currency = sale.currency || settings.currency;
    return generateInvoiceHtml({
      sale,
      customer,
      business: activeBusiness,
      template,
      settings,
      currency,
      billingAddress: customer?.billingAddress,
      shippingAddress: customer?.shippingAddress,
    });
  }, [customers, invoiceTemplates, activeBusiness, settings]);

  const printInvoice = useCallback((sale: Sale) => {
    const popup = window.open('', '_blank', 'width=900,height=720');
    if (!popup) return;
    popup.document.write(getInvoiceHtml(sale));
    popup.document.close();
    popup.focus();
    popup.print();
  }, [getInvoiceHtml]);

  const downloadInvoiceHtml = useCallback((sale: Sale) => {
    downloadBlob(`${sale.invoiceNo ?? sale.id}.html`, 'text/html', getInvoiceHtml(sale));
  }, [getInvoiceHtml]);

  const isPdfBusy = useAppStore((s) => s.pdfGenerating);

  const downloadInvoicePdf = useCallback((sale: Sale) => {
    downloadPdf(`${sale.invoiceNo ?? sale.id}.pdf`, getInvoiceHtml(sale));
  }, [getInvoiceHtml]);

  const shareWhatsApp = useCallback((sale: Sale) => {
    const htmlContent = getInvoiceHtml(sale);
    setShareModalHtml(htmlContent);
    setShareModalSale(sale);
  }, [getInvoiceHtml]);

  const doShareOnWhatsApp = useCallback(() => {
    if (!shareModalSale) return;
    const filename = `${shareModalSale.invoiceNo ?? shareModalSale.id}.pdf`;
    const fallbackText = `Invoice ${shareModalSale.invoiceNo ?? shareModalSale.id} from ${activeBusiness?.name || settings.businessName}: ${shareModalSale.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${shareModalSale.currency || ''}`;
    useAppStore.setState({ lastNotice: 'Preparing PDF for WhatsApp sharing...' });
    sharePdfOnWhatsApp(filename, shareModalHtml, fallbackText);
  }, [shareModalSale, shareModalHtml, activeBusiness, settings]);

  const doDownloadPdf = useCallback(() => {
    if (!shareModalSale) return;
    downloadPdf(`${shareModalSale.invoiceNo ?? shareModalSale.id}.pdf`, shareModalHtml);
  }, [shareModalSale, shareModalHtml]);

  const exportRows = useMemo(() => filtered.map((sale) => ({
    id: sale.id, invoiceNo: sale.invoiceNo ?? sale.id, customer: sale.customer,
    products: sale.products, amount: sale.amount, payment: sale.payment,
    status: sale.status, date: sale.date, currency: sale.currency ?? '',
  })), [filtered]);

  function tableAlign(header: string): 'left' | 'center' | 'right' {
    const clean = header.toLowerCase();
    if (['amount', 'total'].some((term) => clean.includes(term))) return 'right';
    if (['payment', 'status'].some((term) => clean.includes(term))) return 'center';
    if (clean.includes('actions')) return 'right';
    return 'left';
  }

  const [templateName, setTemplateName] = useState('');
  const [templateColor, setTemplateColor] = useState('#0B7C66');
  const [templateFormat, setTemplateFormat] = useState<'A4' | 'Thermal' | 'Mini'>('A4');
  const [templateFontSize, setTemplateFontSize] = useState<InvoiceTemplate['fontSize']>('Medium');
  const [templateShowLogo, setTemplateShowLogo] = useState(true);
  const [templateShowDiscount, setTemplateShowDiscount] = useState(true);
  const [templateShowTaxBreakup, setTemplateShowTaxBreakup] = useState(true);
  const [templateFooter, setTemplateFooter] = useState(settings.receiptFooter);

  function openTemplateEditor(tpl?: InvoiceTemplate) {
    if (tpl) {
      setEditingTemplate(tpl);
      setTemplateName(tpl.name);
      setTemplateColor(tpl.colorTheme);
      setTemplateFormat((['A4', 'Thermal', 'Mini'].includes(tpl.format) ? tpl.format : 'A4') as 'A4' | 'Thermal' | 'Mini');
      setTemplateFontSize(tpl.fontSize);
      setTemplateShowLogo(tpl.showLogo);
      setTemplateShowDiscount(tpl.showDiscount);
      setTemplateShowTaxBreakup(tpl.showTaxBreakup);
      setTemplateFooter(tpl.footer);
    } else {
      setEditingTemplate(null);
      setTemplateName('');
      setTemplateColor('#0B7C66');
      setTemplateFormat('A4');
      setTemplateFontSize('Medium');
      setTemplateShowLogo(true);
      setTemplateShowDiscount(true);
      setTemplateShowTaxBreakup(true);
      setTemplateFooter(settings.receiptFooter);
    }
    setShowTemplateEditor(true);
  }

  function saveTemplate(event: FormEvent) {
    event.preventDefault();
    if (editingTemplate) {
      deleteInvoiceTemplate(editingTemplate.id);
    }
    addInvoiceTemplate({
      name: templateName || 'Custom Template',
      format: templateFormat,
      showLogo: templateShowLogo,
      footer: templateFooter,
      terms: '',
      isDefault: invoiceTemplates.length === 0,
      showTaxBreakup: templateShowTaxBreakup,
      showDiscount: templateShowDiscount,
      showQrCode: false,
      colorTheme: templateColor,
      fontSize: templateFontSize,
      pageSize: templateFormat === 'Thermal' ? 'Thermal' : templateFormat === 'Mini' ? 'A5' : 'A4',
    });
    setShowTemplateEditor(false);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', flex: '1 1 auto' }}>
          <label style={{ flex: '1 1 240px', display: 'flex', alignItems: 'center', gap: sp.md, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, padding: '9px 12px' }}>
            <Search size={14} color="var(--text-muted)" />
            <input value={rawSearch} onChange={(e) => setRawSearch(e.target.value)} placeholder={tx('Search invoices, customers...')} style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: fs.lg, width: '100%' }} />
          </label>
          <select value={status} onChange={(e) => setStatus(e.target.value as 'All' | SaleStatus)} style={{ ...controlStyle, width: 140 }}>
            <option value="All">{tx('All statuses')}</option>
            {saleStatuses.map((item) => <option key={item} value={item}>{translateSaleStatus(language, item)}</option>)}
          </select>
          <select value={payment} onChange={(e) => setPayment(e.target.value)} style={{ ...controlStyle, width: 140 }}>
            <option value="All">{tx('All payments')}</option>
            {paymentMethods.map((item) => <option key={item} value={item}>{translatePaymentMethod(language, item)}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginLeft: 'auto' }}>
          <Button variant="secondary" onClick={() => {
            const csv = ['Invoice,Customer,Products,Amount,Payment,Status,Date,Currency', ...exportRows.map((r) => `"${r.invoiceNo}","${r.customer}","${r.products}","${r.amount}","${r.payment}","${r.status}","${r.date}","${r.currency}"`)].join('\n');
            downloadBlob('rhinokhata-invoices.csv', 'text/csv', csv);
          }}>
            <Download size={14} /> {tx('Export')}
          </Button>
          <Button variant="secondary" onClick={() => openTemplateEditor()}>
            <Palette size={14} /> {tx('Templates')}
          </Button>
          <Button disabled={!canCreateSales} onClick={() => setShowNewModal(true)} title={canCreateSales ? tx('New invoice') : tx('Permission required')}>
            <Plus size={14} /> {tx('New Invoice')}
          </Button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: sp.lg }}>
        <StatTile label={tx('Total revenue')} value={formatCurrency(summary.total, settings.currency)} tone="accent" />
        <StatTile label={tx('Pending amount')} value={formatCurrency(summary.pending, settings.currency)} tone="warning" />
        <StatTile label={tx('Refunds')} value={summary.refundCount} tone="danger" />
        <StatTile label={tx('Invoices')} value={summary.count} detail={tx('Total filtered')} />
      </div>

      {plan === 'free' && (
        <Panel>
          <div style={{ padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: fs.lg }}>{tx('Free plan: 100 sales entries/month. Upgrade for unlimited invoicing with multi-currency, price levels, and custom templates.')}</p>
            <Button onClick={() => setActivePage('billing')}>{tx('Upgrade')}</Button>
          </div>
        </Panel>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: selected ? 'minmax(0,1fr) 360px' : '1fr', gap: 14 }}>
        <Panel>
          <div style={{ overflowX: 'auto' }}>
            <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {['Invoice', 'Customer', 'Products', 'Amount', 'Payment', 'Status', 'Date', 'Actions'].map((header) => (
                    <th key={header} data-align={tableAlign(header)} style={{ padding: '11px 14px', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textAlign: tableAlign(header), textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{tx(header)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((sale, index) => (
                  <tr
                    key={sale.id}
                    onClick={() => setSelected(selected?.id === sale.id ? null : sale)}
                    style={{
                      borderBottom: index < filtered.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                      cursor: 'pointer',
                      background: selected?.id === sale.id ? 'var(--accent-glow)' : 'transparent',
                    }}
                  >
                    <td data-label={tx('Invoice')} data-card-primary="true" style={{ padding: '10px 14px', color: 'var(--accent)', fontSize: fs.md, fontWeight: 700 }}>{sale.invoiceNo ?? sale.id}</td>
                    <td data-label={tx('Customer')} style={{ padding: '10px 14px', color: 'var(--text-primary)', fontSize: fs.lg }}>{tx(sale.customer)}</td>
                    <td data-label={tx('Products')} style={{ padding: '10px 14px', color: 'var(--text-secondary)', fontSize: fs.md }}>{uiProductList(language, sale.products)}</td>
                    <td data-label={tx('Amount')} data-align="right" style={{ padding: '10px 14px', color: 'var(--text-primary)', fontWeight: 700, fontSize: fs.lg }}>
                      {formatCurrency(sale.amount)}{sale.currency && sale.currency !== settings.currency ? ` ${sale.currency}` : ''}
                    </td>
                    <td data-label={tx('Payment')} data-align="center" style={{ padding: '10px 14px' }}><Badge>{translatePaymentMethod(language, sale.payment)}</Badge></td>
                    <td data-label={tx('Status')} data-align="center" style={{ padding: '10px 14px' }}><Badge tone={statusTone(sale.status)}>{translateSaleStatus(language, sale.status)}</Badge></td>
                    <td data-label={tx('Date')} style={{ padding: '10px 14px', color: 'var(--text-muted)', fontSize: fs.md }}>{sale.date}</td>
                    <td data-label={tx('Actions')} data-card-actions="true" data-align="right" style={{ padding: '10px 14px' }}>
                      <span onClick={(event) => event.stopPropagation()} style={{ display: 'inline-flex', gap: sp.md, flexWrap: 'wrap' }}>
                        <UIButton variant="ghost" size="icon-sm" onClick={() => printInvoice(sale)} title={tx('Print')}><Printer size={14} /></UIButton>
                        <UIButton variant="ghost" size="icon-sm" disabled={isPdfBusy} onClick={() => downloadInvoicePdf(sale)} title={tx('Download PDF')}>{isPdfBusy ? <Loader2 size={14} className="animate-spin" /> : <FileDown size={14} />}</UIButton>
                        <UIButton variant="ghost" size="icon-sm" disabled={isPdfBusy} onClick={() => shareWhatsApp(sale)} style={{ background: 'var(--whatsapp)', color: 'var(--whatsapp-foreground)' }} title={tx('Share via WhatsApp')}>{isPdfBusy ? <Loader2 size={14} className="animate-spin" /> : <Share2 size={14} />}</UIButton>
                        <Button variant="danger" disabled={!canDeleteSales} onClick={() => softDeleteSale(sale.id)} title={canDeleteSales ? tx('Delete invoice') : ''}>
                          <Trash2 size={14} />
                        </Button>
                      </span>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)', fontSize: fs.lg }}>
                      {tx('No invoices found.')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Panel>

        {selected && (
          <Panel>
            <PanelHeader title={tx('Invoice Detail')} subtitle={selected.invoiceNo ?? selected.id} />
            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: sp.lg }}>
              <Field label={tx('Status')}>
                <select value={selected.status} disabled={!hasPermission('sales.update')} onChange={(e) => updateSaleStatus(selected.id, e.target.value as SaleStatus)} style={controlStyle}>
                  {saleStatuses.map((item) => <option key={item} value={item}>{translateSaleStatus(language, item)}</option>)}
                </select>
              </Field>
              {[
                ['Invoice No', selected.invoiceNo ?? selected.id],
                ['Customer', tx(selected.customer)],
                ['Products', uiProductList(language, selected.products)],
                ['Amount', `${formatCurrency(selected.amount)}${selected.currency ? ` ${selected.currency}` : ''}`],
                ['Payment', translatePaymentMethod(language, selected.payment)],
                ['Date', selected.date],
                ['Price level', selected.priceLevelName || tx('Default')],
                ['Currency', selected.currency || settings.currency],
                ['Buyer PAN', selected.buyerPan || selectedCustomer?.taxId || tx('Not added')],
                ['Credit due', selected.payment === 'Credit' ? selected.creditDueDate || tx('No due date') : tx('Not credit')],
                ['VAT', `${formatCurrency(selected.vatAmount ?? selected.taxTotal ?? 0)}${selected.currency ? ` ${selected.currency}` : ''}`],
                ['Created by', selected.createdBy],
              ].map(([label, value]) => (
                <div key={label}>
                  <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, textTransform: 'uppercase', fontWeight: 700 }}>{tx(label)}</p>
                  <p style={{ color: 'var(--text-primary)', fontSize: fs.lg }}>{value}</p>
                </div>
              ))}

              <div style={{ display: 'grid', gap: sp.md }}>
                <Button onClick={() => printInvoice(selected)}>
                  <Printer size={14} /> {tx('Print invoice')}
                </Button>
                <Button variant="secondary" disabled={isPdfBusy} onClick={() => downloadInvoicePdf(selected)}>
                  {isPdfBusy ? <Loader2 size={14} className="animate-spin" /> : <FileDown size={14} />} {tx('Download PDF')}
                </Button>
                <Button variant="secondary" onClick={() => downloadInvoiceHtml(selected)}>
                  <Download size={14} /> {tx('Download HTML')}
                </Button>
                <Button
                  disabled={isPdfBusy}
                  onClick={() => shareWhatsApp(selected)}
                  style={{ background: 'var(--whatsapp)', color: 'var(--whatsapp-foreground)', border: 'none' }}
                >
                  {isPdfBusy ? <Loader2 size={14} className="animate-spin" /> : <Share2 size={14} />} {tx('Share via WhatsApp')}
                </Button>
              </div>

              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, textTransform: 'uppercase', fontWeight: 700, marginBottom: 6 }}>{tx('Preview')}</p>
                <div style={{ border: '1px solid var(--border)', borderRadius: br.lg, overflow: 'hidden', maxHeight: 300, overflowY: 'auto' }}>
                  <InvoicePreview
                    sale={selected}
                    customer={selectedCustomer}
                    business={activeBusiness}
                    template={selectedTemplate ?? invoiceTemplates[0]}
                    settings={settings}
                    currency={selected.currency || settings.currency}
                    billingAddress={selectedCustomer?.billingAddress}
                    shippingAddress={selectedCustomer?.shippingAddress}
                    onPrint={() => printInvoice(selected)}
                    onDownload={() => downloadInvoicePdf(selected)}
                    onWhatsApp={() => shareWhatsApp(selected)}
                  />
                </div>
              </div>

              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, textTransform: 'uppercase', fontWeight: 700, marginBottom: 6 }}>{tx('Audit trail')}</p>
                {selected.auditTrail.map((entry) => (
                  <p key={entry} style={{ color: 'var(--text-secondary)', fontSize: fs.md, marginBottom: 4 }}>{entry}</p>
                ))}
              </div>
            </div>
          </Panel>
        )}
      </div>

      {showNewModal && (
        <Modal title={tx('New Invoice')} subtitle={tx('Customer, products, payment, tax, and discount')} onClose={() => setShowNewModal(false)} width={600}>
          <form
            onSubmit={submitSale}
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') submitSale(event);
            }}
            style={{ display: 'grid', gap: 14 }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <Field label={tx('Customer')}>
                <select value={customerId} onChange={handleCustomerChange} style={controlStyle}>
                  <option value="">{tx('Walk-in customer')}</option>
                  {customers.map((customer) => <option key={customer.id} value={customer.id}>{tx(customer.name)}</option>)}
                </select>
              </Field>
              <Field label={tx('Date')}>
                <input type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} style={controlStyle} />
              </Field>
            </div>

            {!customerId && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
                <Field label={tx('Customer name')}>
                  <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} style={controlStyle} placeholder={tx('Enter customer name')} />
                </Field>
                <Field label={tx('Phone or email')}>
                  <input value={customerContact} onChange={(e) => setCustomerContact(e.target.value)} style={controlStyle} placeholder={tx('Phone or email')} />
                </Field>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: sp.lg }}>
              <Field label={tx('Invoice type')}>
                <select value={invoiceType} onChange={(e) => setInvoiceType(e.target.value as Sale['invoiceType'])} style={controlStyle}>
                  {['Tax Invoice', 'Abbreviated Tax Invoice', 'Normal Bill'].map((item) => <option key={item} value={item}>{tx(item)}</option>)}
                </select>
              </Field>
              <Field label={tx('Buyer PAN')}>
                <input value={buyerPan} onChange={(e) => setBuyerPan(e.target.value)} style={controlStyle} placeholder={tx('PAN/VAT number')} />
              </Field>
              {salePayment === 'Credit' && (
                <Field label={tx('Credit due date')}>
                  <input type="date" value={creditDueDate} onChange={(e) => setCreditDueDate(e.target.value)} style={controlStyle} />
                </Field>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: sp.lg }}>
              <Field label={tx('Price level')} hint={tx('Multiplier applied to base price')}>
                <select value={salePriceLevelId} onChange={(e) => setSalePriceLevelId(e.target.value)} style={controlStyle}>
                  <option value="">{tx('Retail (1x)')}</option>
                  {priceLevels.map((pl) => <option key={pl.id} value={pl.id}>{tx(pl.name)} ({pl.multiplier}x)</option>)}
                </select>
              </Field>
              <Field label={tx('Currency')}>
                <select value={saleCurrency} onChange={(e) => setSaleCurrency(e.target.value as Currency)} style={controlStyle}>
                  {CURRENCY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
              <Field label={tx('Template')}>
                <select value={settings.defaultInvoiceTemplateId} onChange={(e) => useAppStore.getState().updateSettings({ defaultInvoiceTemplateId: e.target.value })} style={controlStyle}>
                  {invoiceTemplates.map((t) => <option key={t.id} value={t.id}>{tx(t.name)}</option>)}
                </select>
              </Field>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.6fr', gap: sp.lg }}>
              <Field label={tx('Product / Service')}>
                <select value={productId} onChange={(e) => setProductId(e.target.value)} style={controlStyle}>
                  <option value="">{tx('Select product...')}</option>
                  {inventory.map((product) => <option key={product.id} value={product.id}>{tx(product.name)} - {formatCurrency(product.price)} / {tx(product.unit ?? 'pcs')}</option>)}
                </select>
              </Field>
              <Field label={tx('Quantity')} hint={`${tx('In stock')}: ${selectedProduct?.stock ?? 0} ${tx(selectedProductUnit)}`}>
                <input type="number" min={quantityStep} step={quantityStep} inputMode="decimal" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} style={controlStyle} />
              </Field>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: sp.lg }}>
              <Field label={tx('Discount')}>
                <input type="number" min={0} value={discount} onChange={(e) => setDiscount(Number(e.target.value))} style={controlStyle} />
              </Field>
              <Field label={tx('Tax')}>
                <input type="number" min={0} value={tax} onChange={(e) => setTax(Number(e.target.value))} style={controlStyle} />
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <Button variant="secondary" onClick={applyVat} style={{ minHeight: 30, padding: '5px 8px', fontSize: fs.sm }}>{uiFormat(language, 'Apply {rate}% VAT', { rate: settings.taxRate })}</Button>
                  <Button variant="ghost" onClick={() => setTax(0)} style={{ minHeight: 30, padding: '5px 8px', fontSize: fs.sm }}>{tx('No VAT')}</Button>
                </div>
              </Field>
              <Field label={tx('Payment')}>
                <select value={salePayment} onChange={(e) => setSalePayment(e.target.value as typeof salePayment)} style={controlStyle}>
                  {paymentMethods.map((item) => <option key={item} value={item}>{translatePaymentMethod(language, item)}</option>)}
                </select>
              </Field>
              <Field label={tx('Status')}>
                <select value={saleStatus} onChange={(e) => setSaleStatus(e.target.value as SaleStatus)} style={controlStyle}>
                  {saleStatuses.map((item) => <option key={item} value={item}>{translateSaleStatus(language, item)}</option>)}
                </select>
              </Field>
            </div>

            <Field label={tx('Notes')}>
              <textarea value={saleNotes} onChange={(e) => setSaleNotes(e.target.value)} style={{ ...controlStyle, minHeight: 70, resize: 'vertical' }} placeholder={tx('Optional notes for this invoice')} />
            </Field>

            <Panel style={{ padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: sp.lg }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: fs.lg }}>{tx('Line total')}</span>
                <strong style={{ color: 'var(--text-primary)' }}>{formatCurrency(lineSubtotal)}</strong>
              </div>
              {selectedProduct && (
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: sp.lg, marginTop: 6 }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: fs.md }}>{tx('Disc/Tax not yet applied to line total')}</span>
                </div>
              )}
              <p style={{ color: 'var(--text-muted)', fontSize: fs.sm, marginTop: 8 }}>{tx('Ctrl/Command + Enter to confirm.')}</p>
            </Panel>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button variant="secondary" onClick={() => setShowNewModal(false)}>{tx('Cancel')}</Button>
              <Button type="submit">{tx('Create Invoice')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {showTemplateEditor && (
        <Modal title={editingTemplate ? tx('Edit Template') : tx('New Template')} subtitle={tx('Customize invoice appearance')} onClose={() => setShowTemplateEditor(false)} width={480}>
          <form onSubmit={saveTemplate} style={{ display: 'grid', gap: 14 }}>
            <Field label={tx('Template name')}>
              <input value={templateName} onChange={(e) => setTemplateName(e.target.value)} style={controlStyle} placeholder={tx('e.g. My Custom Template')} />
            </Field>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <Field label={tx('Format')}>
                <select value={templateFormat} onChange={(e) => setTemplateFormat(e.target.value as 'A4' | 'Thermal' | 'Mini')} style={controlStyle}>
                  <option value="A4">A4 - Standard</option>
                  <option value="Mini">Mini / Half page</option>
                  <option value="Thermal">Thermal / POS</option>
                </select>
              </Field>
              <Field label={tx('Font size')}>
                <select value={templateFontSize} onChange={(e) => setTemplateFontSize(e.target.value as InvoiceTemplate['fontSize'])} style={controlStyle}>
                  <option value="Small">Small</option>
                  <option value="Medium">Medium</option>
                  <option value="Large">Large</option>
                </select>
              </Field>
            </div>
            <Field label={tx('Accent color')}>
              <div style={{ display: 'flex', gap: sp.md, alignItems: 'center' }}>
                <input type="color" value={templateColor} onChange={(e) => setTemplateColor(e.target.value)} style={{ width: 48, height: 40, borderRadius: br.md, border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer', padding: 2 }} />
                <input value={templateColor} onChange={(e) => setTemplateColor(e.target.value)} style={{ ...controlStyle, flex: 1 }} placeholder="#0B7C66" />
              </div>
            </Field>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', color: 'var(--text-secondary)', fontSize: fs.lg }}>
                <input type="checkbox" checked={templateShowLogo} onChange={(e) => setTemplateShowLogo(e.target.checked)} />
                {tx('Show logo')}
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', color: 'var(--text-secondary)', fontSize: fs.lg }}>
                <input type="checkbox" checked={templateShowDiscount} onChange={(e) => setTemplateShowDiscount(e.target.checked)} />
                {tx('Show discount')}
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', color: 'var(--text-secondary)', fontSize: fs.lg }}>
                <input type="checkbox" checked={templateShowTaxBreakup} onChange={(e) => setTemplateShowTaxBreakup(e.target.checked)} />
                {tx('Show tax breakup')}
              </label>
            </div>
            <Field label={tx('Footer text')}>
              <textarea value={templateFooter} onChange={(e) => setTemplateFooter(e.target.value)} style={{ ...controlStyle, minHeight: 60, resize: 'vertical' }} />
            </Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button variant="secondary" onClick={() => setShowTemplateEditor(false)}>{tx('Cancel')}</Button>
              <Button type="submit">{editingTemplate ? tx('Update Template') : tx('Create Template')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {shareModalSale && (
        <Modal
          title={tx('Share Invoice')}
          subtitle={`${shareModalSale.invoiceNo ?? shareModalSale.id} - ${tx(shareModalSale.customer)}`}
          onClose={() => { setShareModalSale(null); setShareModalHtml(''); }}
          width={700}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* PDF Preview */}
            <div style={{
              border: '1px solid var(--border)',
              borderRadius: br.lg,
              overflow: 'hidden',
              background: 'var(--accent-contrast)',
              maxHeight: 480,
              minHeight: 360,
            }}>
              <iframe
                srcDoc={shareModalHtml}
                style={{
                  width: '100%',
                  height: '100%',
                  minHeight: 420,
                  border: 'none',
                  background: 'var(--accent-contrast)',
                }}
                title={tx('Invoice preview')}
              />
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <Button variant="secondary" onClick={() => { setShareModalSale(null); setShareModalHtml(''); }}>
                {tx('Close')}
              </Button>
              <Button variant="secondary" onClick={() => printInvoice(shareModalSale)}>
                <Printer size={14} /> {tx('Print')}
              </Button>
              <Button variant="secondary" disabled={isPdfBusy} onClick={doDownloadPdf}>
                {isPdfBusy ? <Loader2 size={14} className="animate-spin" /> : <FileDown size={14} />} {tx('Download PDF')}
              </Button>
              <Button
                disabled={isPdfBusy}
                onClick={doShareOnWhatsApp}
                style={{ background: 'var(--whatsapp)', color: 'var(--whatsapp-foreground)', border: 'none' }}
              >
                {isPdfBusy ? <Loader2 size={14} className="animate-spin" /> : <Share2 size={14} />} {tx('Share via WhatsApp')}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
