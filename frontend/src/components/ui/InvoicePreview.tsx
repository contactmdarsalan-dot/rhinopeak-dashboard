'use client';

import { useMemo } from 'react';
import { Printer, Download, MessageSquare } from 'lucide-react';
import { type Sale, type Customer, type Business, type InvoiceTemplate, type AppSettings, type Currency, type Address } from '@/lib/domain';
import { formatCurrency } from '@/lib/utils';

const CURRENCY_SYMBOLS: Record<string, string> = {
  NPR: 'Rs.', USD: '$', EUR: '€', GBP: '£', INR: '₹', AUD: 'A$', CAD: 'C$', BDT: '৳', LKR: '₨', AED: 'د.إ',
};

function sym(currency?: string): string {
  return currency ? (CURRENCY_SYMBOLS[currency] ?? currency) : 'Rs.';
}

interface InvoicePreviewProps {
  sale: Sale;
  customer?: Customer;
  business?: Business;
  template: InvoiceTemplate;
  settings: AppSettings;
  currency: Currency;
  billingAddress?: Address;
  shippingAddress?: Address;
  onPrint?: () => void;
  onDownload?: () => void;
  onWhatsApp?: () => void;
}

export function InvoicePreview({ sale, customer, business, template, settings, currency, billingAddress, shippingAddress, onPrint, onDownload, onWhatsApp }: InvoicePreviewProps) {
  const currencyCode = sale.currency || currency || settings.currency || 'NPR';
  const cs = (amount: number) => `${sym(currencyCode)} ${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const color = template.colorTheme || '#0B7C66';
  const isQuotation = template.format === 'Quotation';
  const isProforma = template.format === 'Proforma';
  const docType = isQuotation ? 'Quotation' : isProforma ? 'Proforma Invoice' : template.format === 'Sales Order' ? 'Sales Order' : (sale.invoiceType ?? 'Tax Invoice');

  const subtotal = sale.subtotal ?? sale.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const discountTotal = sale.discountTotal ?? sale.items.reduce((s, i) => s + i.discount, 0);
  const taxableAmount = sale.taxableAmount ?? Math.max(0, subtotal - discountTotal);
  const vatAmount = sale.vatAmount ?? sale.taxTotal ?? sale.items.reduce((s, i) => s + i.tax, 0);
  const showDiscount = template.showDiscount && discountTotal > 0;
  const sellerName = business?.name || settings.businessName || 'Business Name';
  const buyerAddress = billingAddress ? `${billingAddress.line1}${billingAddress.line2 ? ', ' + billingAddress.line2 : ''}, ${billingAddress.city}` : customer?.address || '';

  return (
    <div style={{
      background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)',
      padding: template.fontSize === 'Small' ? 16 : template.fontSize === 'Large' ? 40 : 28,
      fontSize: template.fontSize === 'Large' ? 14 : template.fontSize === 'Small' ? 10 : 12,
      fontFamily: "'Segoe UI', Arial, sans-serif", color: 'var(--text-primary)',
      maxHeight: '80vh', overflowY: 'auto',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: template.fontSize === 'Large' ? 26 : template.fontSize === 'Small' ? 16 : 22, margin: 0, color }}>{docType}</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 11, margin: '4px 0' }}>{sellerName}</p>
          {settings.panVatNumber && <p style={{ color: 'var(--text-muted)', fontSize: 10 }}>PAN/VAT: {settings.panVatNumber}</p>}
        </div>
        <div style={{ textAlign: 'right', fontSize: 11, color: 'var(--text-muted)' }}>
          <p><strong>Invoice:</strong> {sale.invoiceNo ?? sale.id}</p>
          <p><strong>Date:</strong> {sale.date}</p>
          <p><strong>Payment:</strong> {sale.payment}</p>
          {sale.priceLevelName && <p><span style={{ background: `${color}15`, color, padding: '2px 8px', borderRadius: 4, fontSize: 10, fontWeight: 650 }}>{sale.priceLevelName}</span></p>}
        </div>
      </div>

      <hr style={{ border: 'none', borderTop: `2px solid ${color}`, opacity: 0.3, margin: '14px 0' }} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, margin: '14px 0' }}>
        <div style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 12, background: 'var(--bg-card-hover)' }}>
          <h3 style={{ margin: '0 0 6px', fontSize: 12, color, textTransform: 'uppercase' }}>Buyer</h3>
          <p style={{ margin: 0, fontWeight: 650 }}>{sale.customer}</p>
          {buyerAddress && <p style={{ margin: '2px 0', color: 'var(--text-secondary)', fontSize: 12 }}>{buyerAddress}</p>}
          {customer?.phone && <p style={{ margin: '2px 0', color: 'var(--text-muted)', fontSize: 10 }}>{customer.phone}</p>}
          {customer?.email && <p style={{ margin: '2px 0', color: 'var(--text-muted)', fontSize: 10 }}>{customer.email}</p>}
        </div>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', margin: '14px 0' }}>
        <thead>
          <tr>
            <th style={{ background: color, color: 'var(--accent-contrast)', padding: '10px 12px', fontSize: 11, textAlign: 'left' }}>#</th>
            <th style={{ background: color, color: 'var(--accent-contrast)', padding: '10px 12px', fontSize: 11, textAlign: 'left' }}>Description</th>
            <th style={{ background: color, color: 'var(--accent-contrast)', padding: '10px 12px', fontSize: 11, textAlign: 'center' }}>Qty</th>
            <th style={{ background: color, color: 'var(--accent-contrast)', padding: '10px 12px', fontSize: 11, textAlign: 'right' }}>Rate</th>
            {showDiscount && <th style={{ background: color, color: 'var(--accent-contrast)', padding: '10px 12px', fontSize: 11, textAlign: 'right' }}>Disc</th>}
            <th style={{ background: color, color: 'var(--accent-contrast)', padding: '10px 12px', fontSize: 11, textAlign: 'right' }}>Amount</th>
          </tr>
        </thead>
        <tbody>
          {sale.items.map((item, index) => (
            <tr key={index}>
              <td style={{ borderBottom: '1px solid var(--border)', padding: '10px 12px' }}>{index + 1}</td>
              <td style={{ borderBottom: '1px solid var(--border)', padding: '10px 12px' }}>{item.productName}</td>
              <td style={{ borderBottom: '1px solid var(--border)', padding: '10px 12px', textAlign: 'center' }}>{item.quantity} {item.unit ?? ''}</td>
              <td style={{ borderBottom: '1px solid var(--border)', padding: '10px 12px', textAlign: 'right' }}>{cs(item.unitPrice)}</td>
              {showDiscount && <td style={{ borderBottom: '1px solid var(--border)', padding: '10px 12px', textAlign: 'right' }}>{cs(item.discount)}</td>}
              <td style={{ borderBottom: '1px solid var(--border)', padding: '10px 12px', textAlign: 'right', fontWeight: 650 }}>{cs(item.quantity * item.unitPrice - item.discount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ marginLeft: 'auto', width: 300, marginTop: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0' }}><span>Subtotal</span><span>{cs(subtotal)}</span></div>
        {showDiscount && <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0' }}><span>Discount</span><span>{cs(discountTotal)}</span></div>}
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0' }}><span>Taxable</span><span>{cs(taxableAmount)}</span></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0' }}><span>VAT ({settings.taxRate}%)</span><span>{cs(vatAmount)}</span></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, marginTop: 4, borderTop: `2px solid ${color}`, fontWeight: 750, fontSize: 16, color }}>
          <span>Total</span><span style={{ fontSize: 18 }}>{cs(sale.amount)}</span>
        </div>
      </div>

      <hr style={{ border: 'none', borderTop: `2px solid ${color}`, opacity: 0.3, margin: '20px 0' }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 28, fontSize: 11, color: 'var(--text-muted)', marginTop: 20 }}>
        <div>
          {template.terms && <p><strong>Terms:</strong> {template.terms}</p>}
          {sale.notes && <p><strong>Note:</strong> {sale.notes}</p>}
          <p>{template.footer}</p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <p>_________________________</p>
          <p>Authorised Signature</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 20, justifyContent: 'flex-end' }}>
        {onPrint && <button onClick={onPrint} style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)', cursor: 'pointer', fontSize: 12, fontWeight: 650, display: 'flex', alignItems: 'center', gap: 6 }}><Printer size={14} /> Print</button>}
        {onDownload && <button onClick={onDownload} style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)', cursor: 'pointer', fontSize: 12, fontWeight: 650, display: 'flex', alignItems: 'center', gap: 6 }}><Download size={14} /> Download</button>}
        {onWhatsApp && <button onClick={onWhatsApp} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#25D366', color: '#fff', cursor: 'pointer', fontSize: 12, fontWeight: 650, display: 'flex', alignItems: 'center', gap: 6 }}><MessageSquare size={14} /> WhatsApp</button>}
      </div>
    </div>
  );
}
