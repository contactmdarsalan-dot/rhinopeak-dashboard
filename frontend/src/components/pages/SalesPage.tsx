'use client';
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Download, Eye, FileDown, Loader2, Plus, Printer, Search, Share2, Trash2, Upload, Zap } from 'lucide-react';
import { Badge, Field, Modal, Panel, PanelHeader, StatTile, controlStyle } from '@/components/ui/Primitives';
import { Button } from '@/components/ui/button';
import { getEntityDetail, type EntityDetail } from '@/lib/api';
import { type Currency, type Sale, type SaleStatus } from '@/lib/domain';
import { translatePaymentMethod, translateSaleStatus, uiFormat, uiProductList, uiText } from '@/lib/i18n';
import { paymentMethods, saleStatuses, useAppStore } from '@/lib/store';
import { sp, br, grids, th, td, detailLink, responsiveStack } from '@/lib/layout';
import { downloadCsv, formatCurrency } from '@/lib/utils';
import { useDebounce } from '@/lib/hooks';
import { useConfirmDialog } from '@/lib/useConfirmDialog';
import { generateInvoiceHtml, downloadBlob, downloadPdf, formatCurrency as invoiceFormatCurrency, sharePdfOnWhatsApp } from '@/lib/invoiceEngine';

function statusTone(status: SaleStatus) {
  if (status === 'Completed') return 'success';
  if (status === 'Pending') return 'warning';
  return 'danger';
}

const detailLinkStyle = { ...detailLink };

function tableAlign(header: string): 'left' | 'center' | 'right' {
  const clean = header.toLowerCase();
  if (['amount', 'total'].some((term) => clean.includes(term))) return 'right';
  if (['payment', 'status'].some((term) => clean.includes(term))) return 'center';
  if (clean.includes('actions')) return 'right';
  return 'left';
}



export function SalesPage() {
  const sales = useAppStore((s) => s.sales);
  const customers = useAppStore((s) => s.customers);
  const inventory = useAppStore((s) => s.inventory);
  const businesses = useAppStore((s) => s.businesses);
  const activeBusinessId = useAppStore((s) => s.activeBusinessId);
  const plan = useAppStore((s) => s.plan);
  const addSale = useAppStore((s) => s.addSale);
  const updateSaleStatus = useAppStore((s) => s.updateSaleStatus);
  const softDeleteSale = useAppStore((s) => s.softDeleteSale);
  const importSales = useAppStore((s) => s.importSales);
  const hasPermission = useAppStore((s) => s.hasPermission);
  const settings = useAppStore((s) => s.settings);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const invoiceTemplates = useAppStore((s) => s.invoiceTemplates);
  const priceLevels = useAppStore((s) => s.priceLevels);
  const language = settings.language;

  const tx = useCallback((value: string) => uiText(language, value), [language]);

  const [rawSearch, setRawSearch] = useState('');
  const search = useDebounce(rawSearch, 250);
  const [status, setStatus] = useState<'All' | SaleStatus>('All');
  const [payment, setPayment] = useState('All');
  const [selected, setSelected] = useState<Sale | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<EntityDetail | null>(null);
  const [detailFailedId, setDetailFailedId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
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
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [quickSaleMode, setQuickSaleMode] = useState(false);
  const [manualProductName, setManualProductName] = useState('');
  const [manualUnitPrice, setManualUnitPrice] = useState(0);
  const [isTaxOverridden, setIsTaxOverridden] = useState(false);
  const pdfGenerating = useAppStore((s) => s.pdfGenerating);

  const { confirm, dialog: confirmDialog } = useConfirmDialog();

  const [shareModalSale, setShareModalSale] = useState<Sale | null>(null);
  const [shareModalHtml, setShareModalHtml] = useState('');

  const activeSales = useMemo(() => {
    let hasDeleted = false;
    for (let i = 0; i < sales.length; i++) { if (sales[i].deletedAt) { hasDeleted = true; break; } }
    return hasDeleted ? sales.filter((s) => !s.deletedAt) : sales;
  }, [sales]);

  const canCreateSales = hasPermission('sales.create');
  const canUpdateSales = hasPermission('sales.update');
  const canDeleteSales = hasPermission('sales.delete');

  const filtered = useMemo(() => {
    const query = search.toLowerCase();
    let result = activeSales;
    if (query) result = result.filter((sale) =>
      sale.customer.toLowerCase().includes(query) ||
      sale.id.toLowerCase().includes(query) ||
      sale.products.toLowerCase().includes(query)
    );
    if (status !== 'All') result = result.filter((sale) => sale.status === status);
    if (payment !== 'All') result = result.filter((sale) => sale.payment === payment);
    return result.sort((a, b) => b.date.localeCompare(a.date));
  }, [activeSales, payment, search, status]);

  const summary = useMemo(() => {
    let total = 0;
    let refunds = 0;
    for (const sale of filtered) {
      if (sale.status === 'Completed') total += sale.amount;
      if (sale.status === 'Refunded') refunds++;
    }
    return { total, avg: filtered.length ? total / filtered.length : 0, refundRate: filtered.length ? (refunds / filtered.length) * 100 : 0 };
  }, [filtered]);

  const selectedProduct = inventory.find((p) => p.id === productId);
  const selectedProductUnit = selectedProduct?.unit ?? 'pcs';
  const activeBusiness = businesses.find((b) => b.id === activeBusinessId) ?? businesses[0];
  const selectedCustomer = customers.find((c) => c.id === selected?.customerId);
  const quantityStep = ['pcs', 'packet', 'bottle', 'box', 'dozen'].includes(selectedProductUnit) ? 1 : 0.01;
  const taxableLineAmount = quickSaleMode
    ? Math.max(0, manualUnitPrice * quantity - discount)
    : selectedProduct
      ? Math.max(0, selectedProduct.price * quantity - discount)
      : 0;
  const lineSubtotal = taxableLineAmount + tax;

  const duplicate = useMemo(() => {
    if (plan !== 'pro' || !customerName || !lineSubtotal) return null;
    return activeSales.find((sale) =>
      sale.customer.toLowerCase() === customerName.toLowerCase() &&
      sale.date === saleDate &&
      Math.abs(sale.amount - lineSubtotal) <= 1
    ) ?? null;
  }, [activeSales, customerName, lineSubtotal, plan, saleDate]);

  const openModal = useCallback(() => {
    setIsTaxOverridden(false);
    if (inventory.length > 0) {
      setProductId(inventory[0].id);
    }
    setShowModal(true);
  }, [inventory]);

  useEffect(() => {
    if (!productId && inventory.length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setProductId(inventory[0].id);
    }
  }, [productId, inventory]);

  useEffect(() => {
    if (!isTaxOverridden) {
      if (invoiceType === 'Tax Invoice') {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setTax(Number((taxableLineAmount * (settings.taxRate / 100)).toFixed(2)));
      } else {
        setTax(0);
      }
    }
  }, [taxableLineAmount, invoiceType, isTaxOverridden, settings.taxRate]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!selected) { setSelectedDetail(null); return; }
    let cancelled = false;
    setDetailFailedId(null);
    getEntityDetail('sales', selected.id)
      .then((detail) => { if (!cancelled) setSelectedDetail(detail); })
      .catch(() => { if (!cancelled) setDetailFailedId(selected!.id); });
    return () => { cancelled = true; };
  }, [selected]);

  const selectSale = useCallback((sale: Sale) => {
    const next = selected?.id === sale.id ? null : sale;
    setSelectedDetail(null);
    setDetailFailedId(null);
    setSelected(next);
  }, [selected]);

  const submitSale = useCallback(async (event?: FormEvent) => {
    event?.preventDefault();
    const confirmed = await confirm({ title: 'Create Sale?', message: 'Do you want to create this sale record?', confirmLabel: 'Create' });
    if (!confirmed) return;
    const customer = customers.find((item) => item.id === customerId);
    const items = quickSaleMode
      ? [{ productId: '', quantity, discount, tax }]
      : [{ productId, quantity, discount, tax }];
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
      items,
      quickSaleProductName: quickSaleMode ? manualProductName : undefined,
      quickSaleUnitPrice: quickSaleMode ? manualUnitPrice : undefined,
    });
    if (ok) {
      setShowModal(false);
      setCustomerId('');
      setCustomerName('');
      setCustomerContact('');
      setQuantity(1);
      setDiscount(0);
      setTax(0);
      setIsTaxOverridden(false);
      setInvoiceType('Tax Invoice');
      setBuyerPan('');
      setCreditDueDate('');
      setSaleNotes('');
      setQuickSaleMode(false);
      setManualProductName('');
      setManualUnitPrice(0);
      setShowAdvanced(false);
    }
  }, [addSale, customerId, customerName, customerContact, customers, saleDate, salePayment, saleStatus, invoiceType, buyerPan, creditDueDate, saleNotes, saleCurrency, salePriceLevelId, settings.currency, productId, quantity, discount, tax, quickSaleMode, manualProductName, manualUnitPrice]);

  const applyVat = useCallback(() => {
    setTax(Number((taxableLineAmount * (settings.taxRate / 100)).toFixed(2)));
  }, [taxableLineAmount, settings.taxRate]);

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

  const printSelectedBill = useCallback((sale: Sale) => {
    const popup = window.open('', '_blank', 'width=900,height=720');
    if (!popup) return;
    popup.document.write(getInvoiceHtml(sale));
    popup.document.close();
    popup.focus();
    popup.print();
  }, [getInvoiceHtml]);

  const downloadSelectedBillHtml = useCallback((sale: Sale) => {
    downloadBlob(`${sale.invoiceNo ?? sale.id}.html`, 'text/html', getInvoiceHtml(sale));
  }, [getInvoiceHtml]);

  const downloadSelectedBillPdf = useCallback((sale: Sale) => {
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
    const fallbackText = `Invoice ${shareModalSale.invoiceNo ?? shareModalSale.id} from ${activeBusiness?.name || settings.businessName}: ${invoiceFormatCurrency(shareModalSale.amount, shareModalSale.currency)}`;
    useAppStore.setState({ lastNotice: 'Preparing PDF for WhatsApp sharing...' });
    sharePdfOnWhatsApp(filename, shareModalHtml, fallbackText);
  }, [shareModalSale, shareModalHtml, activeBusiness, settings]);

  const doDownloadPdf = useCallback(() => {
    if (!shareModalSale) return;
    downloadPdf(`${shareModalSale.invoiceNo ?? shareModalSale.id}.pdf`, shareModalHtml);
  }, [shareModalSale, shareModalHtml]);

  const exportRows = useMemo(() => filtered.map((sale) => ({
    id: sale.id, customer: sale.customer, products: sale.products, amount: sale.amount,
    payment: sale.payment, status: sale.status, date: sale.date, createdBy: sale.createdBy,
  })), [filtered]);

  const handleImport = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const [, ...rows] = text.split(/\r?\n/).filter(Boolean);
    const imported = rows.slice(0, 25).map((row, index): Sale => {
      const [customer = 'Imported Customer', product = 'Imported Product', amount = '0', date = new Date().toISOString().slice(0, 10)] = row.split(',');
      return {
        id: `CSV-${Date.now().toString().slice(-4)}-${index + 1}`,
        customerId: '', customer, products: product, items: [],
        amount: Number(amount) || 0, payment: 'Cash', status: 'Completed', date,
        createdBy: 'CSV Import', auditTrail: ['Imported from CSV'],
      };
    });
    importSales(imported);
    event.target.value = '';
  }, [importSales]);

  const handleCustomerChange = useCallback((event: React.ChangeEvent<HTMLSelectElement>) => {
    const customer = customers.find((item) => item.id === event.target.value);
    setCustomerId(event.target.value);
    setCustomerName(customer?.name ?? '');
    setCustomerContact(customer?.phone || customer?.email || '');
    setBuyerPan(customer?.taxId ?? '');
    setSalePriceLevelId(customer?.priceLevelId ?? settings.defaultPriceLevelId ?? '');
    setSaleCurrency(customer?.currency ?? settings.currency);
  }, [customers, settings.defaultPriceLevelId, settings.currency]);

  return (
    <>{confirmDialog}
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ ...responsiveStack }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: sp.lg, flexWrap: 'wrap', flex: '1 1 auto' }}>
          <label style={{ flex: '1 1 240px', display: 'flex', alignItems: 'center', gap: sp.md, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, padding: '9px 12px' }}>
            <Search size={14} color="var(--text-muted)" />
            <input value={rawSearch} onChange={(e) => setRawSearch(e.target.value)} placeholder={tx('Search orders, customers, products...')} style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: 13, width: '100%' }} />
          </label>
          <select value={status} onChange={(e) => setStatus(e.target.value as 'All' | SaleStatus)} style={{ ...controlStyle, width: 150 }}>
            <option value="All">{tx('All')}</option>
            {saleStatuses.map((item) => <option key={item} value={item}>{translateSaleStatus(language, item)}</option>)}
          </select>
          <select value={payment} onChange={(e) => setPayment(e.target.value)} style={{ ...controlStyle, width: 150 }}>
            <option value="All">{tx('All')}</option>
            {paymentMethods.map((item) => <option key={item} value={item}>{translatePaymentMethod(language, item)}</option>)}
          </select>
          {(rawSearch || status !== 'All' || payment !== 'All') && (
            <button
              onClick={() => { setRawSearch(''); setStatus('All'); setPayment('All'); }}
              style={{ ...controlStyle, minHeight: 36, padding: '8px 12px', cursor: 'pointer', color: 'var(--danger)', fontWeight: 600, fontSize: 13, border: '1px solid var(--border)', background: 'var(--bg-card)', borderRadius: 10, whiteSpace: 'nowrap' }}
            >
              {tx('Clear')}
            </button>
          )}
        </div>




        

        <div style={{ display: 'flex', alignItems: 'center', gap: sp.lg, flexWrap: 'wrap', marginLeft: 'auto' }}>
          <Button variant="secondary" onClick={() => downloadCsv('rhinokhata-sales.csv', exportRows)}>
            <Download size={14} /> {tx('Export')}
          </Button>
          <label style={{ cursor: canCreateSales ? 'pointer' : 'not-allowed', opacity: canCreateSales ? 1 : 0.55 }} title={canCreateSales ? tx('Import sales') : tx('Create sales permission required')}>
            <input type="file" accept=".csv" onChange={handleImport} disabled={!canCreateSales} style={{ display: 'none' }} />
            <span style={{ minHeight: 36, padding: '8px 16px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 650, transition: 'all 0.2s ease' }}>
              <Upload size={14} /> {tx('Import')}
            </span>
          </label>
          <Button disabled={!canCreateSales} onClick={openModal} title={canCreateSales ? tx('Add sale') : tx('Create sales permission required')}>
            <Plus size={14} /> {tx('New Sale')}
          </Button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: grids.statTiles, gap: sp.lg }}>
        <StatTile label={tx('Period total')} value={formatCurrency(summary.total)} tone="accent" />
        <StatTile label={tx('Average order value')} value={formatCurrency(summary.avg)} tone="success" />
        <StatTile label={tx('Refund rate')} value={`${summary.refundRate.toFixed(1)}%`} tone={summary.refundRate > 5 ? 'warning' : 'neutral'} />
        <StatTile label={tx('Search results')} value={filtered.length} detail={tx('Active rows')} />
      </div>

      {plan === 'free' && (
        <Panel>
          <div style={{ padding: sp.xl, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: sp.xl, flexWrap: 'wrap' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
              {tx('Free plan supports 100 sales entries per month. Bulk import, duplicate checks, discounts, tax tracking, and exports are shown here for the MVP workflow.')}
            </p>
            <Button onClick={() => setActivePage('billing')}>{tx('Upgrade')}</Button>
          </div>
        </Panel>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: selected ? 'minmax(0,1fr) 300px' : '1fr', gap: sp.xl }}>
        <Panel>
          <div style={{ overflowX: 'auto' }}>
            <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {['Order', 'Customer', 'Products', 'Amount', 'Payment', 'Status', 'Date', 'Actions'].map((header) => (
                    <th key={header} data-align={tableAlign(header)} style={{ ...th, textAlign: tableAlign(header) }}>{tx(header)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((sale, index) => (
                  <tr
                    key={sale.id}
                    onClick={() => selectSale(sale)}
                    style={{
                      borderBottom: index < filtered.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                      cursor: 'pointer',
                      background: selected?.id === sale.id ? 'var(--accent-glow)' : 'transparent',
                    }}
                  >
                    <td data-label={tx('Order')} data-card-primary="true" style={{ ...td, color: 'var(--accent)', fontSize: 12, fontWeight: 700 }}>{sale.id}</td>
                    <td data-label={tx('Customer')} style={{ ...td, color: 'var(--text-primary)', fontSize: 13 }}>{tx(sale.customer)}</td>
                    <td data-label={tx('Products')} style={{ ...td, color: 'var(--text-secondary)', fontSize: 12 }}>{uiProductList(language, sale.products)}</td>
                    <td data-label={tx('Amount')} data-align="right" style={{ ...td, color: 'var(--text-primary)', fontWeight: 700, fontSize: 13 }}>{formatCurrency(sale.amount)}</td>
                    <td data-label={tx('Payment')} data-align="center" style={{ ...td }}><Badge>{translatePaymentMethod(language, sale.payment)}</Badge></td>
                    <td data-label={tx('Status')} data-align="center" style={{ ...td }}><Badge tone={statusTone(sale.status)}>{translateSaleStatus(language, sale.status)}</Badge></td>
                    <td data-label={tx('Date')} style={{ ...td, color: 'var(--text-muted)', fontSize: 12 }}>{sale.date}</td>
                    <td data-label={tx('Actions')} data-card-actions="true" data-align="right" style={{ ...td }}>
                      <span onClick={(event) => event.stopPropagation()} style={{ display: 'inline-flex', gap: 8, flexWrap: 'wrap' }}>
                        <Link href={`/details/sales/${sale.id}`} style={detailLinkStyle}>
                          <Eye size={14} /> {tx('View')}
                        </Link>
                        <Button variant="destructive" disabled={!canDeleteSales} onClick={async () => { const confirmed = await confirm({ title: 'Delete Sale?', message: 'This cannot be undone.', confirmLabel: 'Delete', danger: true }); if (!confirmed) return; softDeleteSale(sale.id); }} title={canDeleteSales ? tx('Soft delete sale') : tx('Delete sales permission required')}>
                          <Trash2 size={14} /> {tx('Delete')}
                        </Button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        {selected && (
          <Panel>
            <PanelHeader title={tx('Sale Detail')} subtitle={selected.id} />
            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Field label={tx('Status')}>
                <select value={selected.status} disabled={!canUpdateSales} onChange={async (e) => { const confirmed = await confirm({ title: 'Update Sale?', message: 'Do you want to save changes to this sale?', confirmLabel: 'Update' }); if (!confirmed) return; updateSaleStatus(selected.id, e.target.value as SaleStatus); }} style={controlStyle}>
                  {saleStatuses.map((item) => <option key={item} value={item}>{translateSaleStatus(language, item)}</option>)}
                </select>
              </Field>
              {[
                ['Invoice', selected.invoiceNo ?? selected.id],
                ['Customer', tx(selected.customer)],
                ['Products', uiProductList(language, selected.products)],
                ['Amount', `${formatCurrency(selected.amount)}${selected.currency ? ` ${selected.currency}` : ''}`],
                ['Payment', translatePaymentMethod(language, selected.payment)],
                ['VAT', `${formatCurrency(selected.vatAmount ?? selected.taxTotal ?? 0)}${selected.currency ? ` ${selected.currency}` : ''}`],
                ['Buyer PAN', selected.buyerPan || selectedCustomer?.taxId || tx('Not added')],
                ['Price level', selected.priceLevelName || tx('Default')],
                ['Credit due', selected.payment === 'Credit' ? selected.creditDueDate || tx('No due date') : tx('Not credit')],
                ['Created by', selected.createdBy],
                ['Date', selected.date],
              ].map(([label, value]) => (
                <div key={label}>
                  <p style={{ color: 'var(--text-muted)', fontSize: 10, textTransform: 'uppercase', fontWeight: 700 }}>{tx(label)}</p>
                  <p style={{ color: 'var(--text-primary)', fontSize: 13 }}>{value}</p>
                </div>
              ))}
              <div style={{ display: 'grid', gap: 8 }}>
                <Link href={`/details/sales/${selected.id}`} style={detailLinkStyle}>
                  <Eye size={14} /> {tx('Open details')}
                </Link>
                <Button variant="secondary" onClick={() => printSelectedBill(selected)}>
                  <Printer size={14} /> {tx('Print bill')}
                </Button>
                <Button variant="secondary" disabled={pdfGenerating} onClick={() => downloadSelectedBillPdf(selected)}>
                  {pdfGenerating ? <Loader2 size={14} className="animate-spin" /> : <FileDown size={14} />} {tx('Download PDF')}
                </Button>
                <Button variant="secondary" onClick={() => downloadSelectedBillHtml(selected)}>
                  <Download size={14} /> {tx('Download HTML bill')}
                </Button>
                <Button
                  variant="secondary"
                  disabled={pdfGenerating}
                  onClick={() => shareWhatsApp(selected)}
                  style={{ background: 'var(--whatsapp)', color: 'var(--whatsapp-foreground)', border: 'none' }}
                >
                  {pdfGenerating ? <Loader2 size={14} className="animate-spin" /> : <Share2 size={14} />} {tx('Share via WhatsApp')}
                </Button>
              </div>
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: 10, textTransform: 'uppercase', fontWeight: 700, marginBottom: 6 }}>{tx('Audit trail')}</p>
                {selected.auditTrail.map((entry) => (
                  <p key={entry} style={{ color: 'var(--text-secondary)', fontSize: 12, marginBottom: 4 }}>{entry}</p>
                ))}
              </div>
              <DetailRelatedSections detail={selectedDetail} loading={Boolean(selected && selectedDetail?.record?.id !== selected.id && detailFailedId !== selected.id)} tx={tx} />
            </div>
          </Panel>
        )}
      </div>

      {showModal && (
        <Modal title={tx('Add Sale')} subtitle={tx('Customer, product, payment, tax, and discount entry')} onClose={() => setShowModal(false)}>
          <form
            onSubmit={submitSale}
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') submitSale(event);
            }}
            style={{ display: 'grid', gap: 14 }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Field label={tx('Customer')}>
                <select value={customerId} onChange={handleCustomerChange} style={controlStyle}>
                  <option value="" style={{ color: 'var(--text-secondary)' }}>{tx('Create new customer')}</option>
                  {customers.map((customer) => <option key={customer.id} value={customer.id} style={{ color: 'var(--text-primary)' }}>{tx(customer.name)}</option>)}
                </select>
              </Field>
              <Field label={tx('Date')}>
                <input type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} style={controlStyle} />
              </Field>
            </div>

            {!customerId && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <Field label={tx('Customer name')}>
                  <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} style={controlStyle} />
                </Field>
                <Field label={tx('Phone or email')}>
                  <input value={customerContact} onChange={(e) => setCustomerContact(e.target.value)} style={controlStyle} />
                </Field>
              </div>
            )}

            {/* Quick Sale / Inventory toggle */}
            <div style={{ display: 'flex', gap: 8 }}>
              <Button
                type="button"
                variant={quickSaleMode ? 'outline' : 'default'}
                size="sm"
                onClick={() => setQuickSaleMode(false)}
                style={{ flex: 1 }}
              >
                {inventory.length ? tx('Select from Inventory') : tx('Inventory mode')}
              </Button>
              <Button
                type="button"
                variant={quickSaleMode ? 'default' : 'outline'}
                size="sm"
                onClick={() => setQuickSaleMode(true)}
                style={{ flex: 1 }}
              >
                <Zap size={14} />{tx('Quick Sale')}
              </Button>
            </div>

            {quickSaleMode ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <Field label={tx('Product name')}>
                  <input value={manualProductName} onChange={(e) => setManualProductName(e.target.value)} style={controlStyle} placeholder={tx('e.g. Rice 50kg')} />
                </Field>
                <Field label={tx('Unit price')}>
                  <input type="number" min={0} step={0.01} inputMode="decimal" value={manualUnitPrice || ''} onChange={(e) => setManualUnitPrice(Number(e.target.value))} style={controlStyle} />
                </Field>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.6fr', gap: 12 }}>
                <Field label={tx('Product')}>
                  <select value={productId} onChange={(e) => setProductId(e.target.value)} style={controlStyle}>
                    {inventory.map((product) => <option key={product.id} value={product.id}>{tx(product.name)} - {formatCurrency(product.price)} / {tx(product.unit ?? 'pcs')}</option>)}
                  </select>
                </Field>
                <Field label={tx('Quantity')} hint={`${tx('Available')}: ${selectedProduct?.stock ?? 0} ${tx(selectedProductUnit)}`}>
                  <input type="number" min={quantityStep} step={quantityStep} inputMode="decimal" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} style={controlStyle} />
                </Field>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
              <Field label={tx('Discount')}>
                <input type="number" min={0} value={discount} onChange={(e) => setDiscount(Number(e.target.value))} style={controlStyle} />
              </Field>
              <Field label={tx('Tax')}>
                <input type="number" min={0} value={tax} onChange={(e) => { setTax(Number(e.target.value)); setIsTaxOverridden(true); }} style={controlStyle} />
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <Button variant="secondary" onClick={() => { applyVat(); setIsTaxOverridden(true); }} style={{ minHeight: 30, padding: '5px 8px', fontSize: 11 }}>{uiFormat(language, 'Apply {rate}% VAT', { rate: settings.taxRate })}</Button>
                  <Button variant="ghost" onClick={() => { setTax(0); setIsTaxOverridden(true); }} style={{ minHeight: 30, padding: '5px 8px', fontSize: 11 }}>{tx('No VAT')}</Button>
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

            {/* Advanced toggle */}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowAdvanced(!showAdvanced)}
              style={{ color: 'var(--text-muted)', fontSize: 12, fontWeight: 650 }}
            >
              {showAdvanced ? '▾' : '▸'} {tx('Advanced options')}
            </Button>

            {showAdvanced && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
                  <Field label={tx('Bill type')} hint={tx('Nepal VAT bill format')}>
                    <select value={invoiceType} onChange={(e) => setInvoiceType(e.target.value as Sale['invoiceType'])} style={controlStyle}>
                      {['Tax Invoice', 'Abbreviated Tax Invoice', 'Normal Bill'].map((item) => <option key={item} value={item}>{tx(item)}</option>)}
                    </select>
                  </Field>
                  <Field label={tx('Buyer PAN')} hint={tx('Required when buyer asks for tax invoice')}>
                    <input value={buyerPan} onChange={(e) => setBuyerPan(e.target.value)} style={controlStyle} />
                  </Field>
                  {salePayment === 'Credit' && (
                    <Field label={tx('Credit due date')} hint={tx('When customer promises to pay')}>
                      <input type="date" value={creditDueDate} onChange={(e) => setCreditDueDate(e.target.value)} style={controlStyle} />
                    </Field>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
                  <Field label={tx('Price level')} hint={tx('Apply pricing multiplier')}>
                    <select value={salePriceLevelId} onChange={(e) => setSalePriceLevelId(e.target.value)} style={controlStyle}>
                      <option value="">{tx('Default (Retail)')}</option>
                      {priceLevels.map((pl) => <option key={pl.id} value={pl.id}>{tx(pl.name)} ({pl.multiplier}x)</option>)}
                    </select>
                  </Field>
                  <Field label={tx('Currency')} hint={tx('Sale currency')}>
                    <select value={saleCurrency} onChange={(e) => setSaleCurrency(e.target.value as Currency)} style={controlStyle}>
                      {['NPR', 'USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'BDT', 'LKR', 'AED'].map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </Field>
                </div>
              </>
            )}

            {duplicate && (
              <div style={{ padding: 12, borderRadius: 8, background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.24)', color: 'var(--warning)', fontSize: 12 }}>
                {uiFormat(language, 'Possible duplicate detected: {id} for {customer} on {date}.', { id: duplicate.id, customer: duplicate.customer, date: duplicate.date })}
              </div>
            )}

            <Field label={tx('Bill note')}>
              <textarea value={saleNotes} onChange={(e) => setSaleNotes(e.target.value)} style={{ ...controlStyle, minHeight: 70, resize: 'vertical' }} />
            </Field>

            <Panel style={{ padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{tx('Line total')}</span>
                <strong style={{ color: 'var(--text-primary)' }}>{formatCurrency(lineSubtotal)}</strong>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 8 }}>{tx('Shortcut: Ctrl/Command + Enter confirms this sale.')}</p>
            </Panel>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button variant="secondary" onClick={() => setShowModal(false)}>{tx('Cancel')}</Button>
              <Button type="submit">{tx('Confirm Sale')}</Button>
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
              borderRadius: 10,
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
              <Button variant="secondary" onClick={() => { if (shareModalSale) printSelectedBill(shareModalSale); }}>
                <Printer size={14} /> {tx('Print')}
              </Button>
              <Button variant="secondary" disabled={pdfGenerating} onClick={doDownloadPdf}>
                {pdfGenerating ? <Loader2 size={14} className="animate-spin" /> : <FileDown size={14} />} {tx('Download PDF')}
              </Button>
              <Button
                disabled={pdfGenerating}
                onClick={doShareOnWhatsApp}
                style={{ background: 'var(--whatsapp)', color: 'var(--whatsapp-foreground)', border: 'none' }}
              >
                {pdfGenerating ? <Loader2 size={14} className="animate-spin" /> : <Share2 size={14} />} {tx('Share via WhatsApp')}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div></>
  );
}

function DetailRelatedSections({ detail, loading, tx }: { detail: EntityDetail | null; loading: boolean; tx: (value: string) => string }) {
  if (loading) return <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>{tx('Loading details...')}</p>;
  const related = detail?.related ?? {};
  const sections = Object.entries(related).filter(([, rows]) => rows.length);
  if (!sections.length) return null;
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <p style={{ color: 'var(--text-muted)', fontSize: 10, textTransform: 'uppercase', fontWeight: 700 }}>{tx('Related details')}</p>
      {sections.map(([name, rows]) => (
        <div key={name} style={{ border: '1px solid var(--border-subtle)', borderRadius: 10, padding: 10 }}>
          <p style={{ color: 'var(--text-primary)', fontSize: 12, fontWeight: 800, marginBottom: 8 }}>{tx(labelize(name))}</p>
          {rows.slice(0, 4).map((row, index) => (
            <div key={`${name}-${index}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '6px 0', borderTop: index ? '1px solid var(--border-subtle)' : 'none' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{String(row.name ?? row.customer ?? row.title ?? row.action ?? row.id ?? tx('Record'))}</span>
              <strong style={{ color: 'var(--text-primary)', fontSize: 12 }}>{String(row.amount ?? row.delta ?? row.status ?? row.date ?? '')}</strong>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function labelize(value: string) {
  return value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').replace(/^./, (char) => char.toUpperCase());
}
