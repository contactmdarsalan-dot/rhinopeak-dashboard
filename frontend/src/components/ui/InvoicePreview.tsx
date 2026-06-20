'use client';

import { Printer, Download, MessageSquare } from 'lucide-react';
import { type Sale, type Customer, type Business, type InvoiceTemplate, type AppSettings, type Currency, type Address } from '@/lib/domain';
import { amountToWords } from '@/lib/invoiceEngine';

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

export function InvoicePreview({ 
  sale, 
  customer, 
  business, 
  template, 
  settings, 
  currency, 
  billingAddress, 
  onPrint, 
  onDownload, 
  onWhatsApp 
}: InvoicePreviewProps) {
  const currencyCode = sale.currency || currency || settings.currency || 'NPR';
  const cs = (amount: number) => `${sym(currencyCode)} ${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const color = template.colorTheme || '#0B7C66';
  
  const isQuotation = template.format === 'Quotation';
  const isProforma = template.format === 'Proforma';
  const isSalesOrder = template.format === 'Sales Order';
  const docType = isQuotation ? 'Quotation' : isProforma ? 'Proforma Invoice' : isSalesOrder ? 'Sales Order' : (sale.invoiceType ?? 'Tax Invoice');

  const subtotal = sale.subtotal ?? sale.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const discountTotal = sale.discountTotal ?? sale.items.reduce((s, i) => s + i.discount, 0);
  const taxableAmount = sale.taxableAmount ?? Math.max(0, subtotal - discountTotal);
  const vatAmount = sale.vatAmount ?? sale.taxTotal ?? sale.items.reduce((s, i) => s + i.tax, 0);
  
  const sellerName = business?.name || settings.businessName || 'Business Name';
  const sellerAddress = business?.address || '';
  const sellerPan = settings.panVatNumber || business?.taxId || '';
  
  const buyerAddress = billingAddress
    ? `${billingAddress.line1}${billingAddress.line2 ? ', ' + billingAddress.line2 : ''}, ${billingAddress.city}${billingAddress.state ? ', ' + billingAddress.state : ''}`
    : customer?.address || '';
  const buyerPan = sale.buyerPan || customer?.taxId || '';

  const fontSize = template.fontSize === 'Large' ? 13 : template.fontSize === 'Small' ? 10 : 11;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{
        background: 'var(--bg-card)', 
        borderRadius: 4, 
        border: '1px solid var(--border)',
        padding: 24,
        fontSize,
        lineHeight: 1.4,
        color: 'var(--text-primary)'
      }}>
        {/* Header Section */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14, gap: 12 }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 800, margin: '0 0 4px', color }}>{sellerName}</h2>
            {sellerAddress && <p style={{ margin: '2px 0', color: 'var(--text-secondary)', fontSize: 11 }}>{sellerAddress}</p>}
            <p style={{ margin: '4px 0 0', fontSize: 12, fontWeight: 700 }}>PAN/VAT No: {sellerPan || 'Not added'}</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <h1 style={{ fontSize: 18, fontWeight: 850, margin: '0 0 6px', color, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              {docType} / {docType === 'Tax Invoice' ? 'कर बिजक' : 'बीजक'}
            </h1>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              <p style={{ margin: '2px 0' }}><strong>Invoice No / बिजक नं:</strong> {sale.invoiceNo ?? sale.id}</p>
              <p style={{ margin: '2px 0' }}><strong>Date / मिति:</strong> {sale.date}</p>
              <p style={{ margin: '2px 0' }}><strong>Payment Mode / भुक्तानी:</strong> {sale.payment}</p>
            </div>
          </div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '10px 0' }} />

        {/* Parties Section */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, margin: '12px 0' }}>
          <div style={{ border: '1px solid var(--border)', borderRadius: 4, padding: 10, background: 'var(--bg-card-hover)' }}>
            <h3 style={{ margin: '0 0 6px', fontSize: 11, color, textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 4 }}>Seller (बिक्रेता)</h3>
            <p style={{ fontWeight: 650, margin: '2px 0' }}>{sellerName}</p>
            {sellerAddress && <p style={{ margin: '2px 0', color: 'var(--text-secondary)', fontSize: 11 }}>{sellerAddress}</p>}
            <p style={{ margin: '4px 0 0', fontSize: 11 }}>PAN/VAT: <strong>{sellerPan || 'Not added'}</strong></p>
          </div>
          <div style={{ border: '1px solid var(--border)', borderRadius: 4, padding: 10, background: 'var(--bg-card-hover)' }}>
            <h3 style={{ margin: '0 0 6px', fontSize: 11, color, textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 4 }}>Buyer (क्रेता)</h3>
            <p style={{ fontWeight: 650, margin: '2px 0' }}>{sale.customer}</p>
            {buyerAddress && <p style={{ margin: '2px 0', color: 'var(--text-secondary)', fontSize: 11 }}>{buyerAddress}</p>}
            <p style={{ margin: '4px 0 0', fontSize: 11 }}>PAN/VAT: <strong>{buyerPan || 'Not added'}</strong></p>
            {customer?.phone && <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: 10 }}>Phone: {customer.phone}</p>}
          </div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '10px 0' }} />

        {/* Items Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', margin: '12px 0', border: '1px solid var(--border)' }}>
            <thead>
              <tr style={{ background: 'var(--bg-card-hover)' }}>
                <th style={{ border: '1px solid var(--border)', padding: '6px 8px', fontSize: 10, fontWeight: 700, textAlign: 'center', width: '5%' }}>S.N.</th>
                <th style={{ border: '1px solid var(--border)', padding: '6px 8px', fontSize: 10, fontWeight: 700, textAlign: 'left', width: '30%' }}>Particulars</th>
                <th style={{ border: '1px solid var(--border)', padding: '6px 8px', fontSize: 10, fontWeight: 700, textAlign: 'center', width: '8%' }}>Qty</th>
                <th style={{ border: '1px solid var(--border)', padding: '6px 8px', fontSize: 10, fontWeight: 700, textAlign: 'center', width: '8%' }}>Unit</th>
                <th style={{ border: '1px solid var(--border)', padding: '6px 8px', fontSize: 10, fontWeight: 700, textAlign: 'right', width: '10%' }}>Rate</th>
                <th style={{ border: '1px solid var(--border)', padding: '6px 8px', fontSize: 10, fontWeight: 700, textAlign: 'right', width: '10%' }}>Amount</th>
                <th style={{ border: '1px solid var(--border)', padding: '6px 8px', fontSize: 10, fontWeight: 700, textAlign: 'right', width: '8%' }}>Discount</th>
                <th style={{ border: '1px solid var(--border)', padding: '6px 8px', fontSize: 10, fontWeight: 700, textAlign: 'right', width: '10%' }}>Taxable</th>
                <th style={{ border: '1px solid var(--border)', padding: '6px 8px', fontSize: 10, fontWeight: 700, textAlign: 'right', width: '9%' }}>VAT (13%)</th>
                <th style={{ border: '1px solid var(--border)', padding: '6px 8px', fontSize: 10, fontWeight: 700, textAlign: 'right', width: '12%' }}>Net Amt</th>
              </tr>
            </thead>
            <tbody>
              {sale.items.map((item, index) => {
                const totalAmount = item.quantity * item.unitPrice;
                const discount = item.discount;
                const taxable = totalAmount - discount;
                const tax = item.tax;
                const netAmount = taxable + tax;

                return (
                  <tr key={index}>
                    <td style={{ border: '1px solid var(--border)', padding: '6px 8px', textAlign: 'center' }}>{index + 1}</td>
                    <td style={{ border: '1px solid var(--border)', padding: '6px 8px' }}>
                      <strong>{item.productName}</strong>
                      {item.sku && <span style={{ display: 'block', fontSize: 9, color: 'var(--text-muted)' }}>{item.sku}</span>}
                    </td>
                    <td style={{ border: '1px solid var(--border)', padding: '6px 8px', textAlign: 'center' }}>{item.quantity}</td>
                    <td style={{ border: '1px solid var(--border)', padding: '6px 8px', textAlign: 'center' }}>{item.unit ?? 'pcs'}</td>
                    <td style={{ border: '1px solid var(--border)', padding: '6px 8px', textAlign: 'right' }}>{cs(item.unitPrice)}</td>
                    <td style={{ border: '1px solid var(--border)', padding: '6px 8px', textAlign: 'right' }}>{cs(totalAmount)}</td>
                    <td style={{ border: '1px solid var(--border)', padding: '6px 8px', textAlign: 'right' }}>{cs(discount)}</td>
                    <td style={{ border: '1px solid var(--border)', padding: '6px 8px', textAlign: 'right' }}>{cs(taxable)}</td>
                    <td style={{ border: '1px solid var(--border)', padding: '6px 8px', textAlign: 'right' }}>{cs(tax)}</td>
                    <td style={{ border: '1px solid var(--border)', padding: '6px 8px', textAlign: 'right', fontWeight: 700 }}>{cs(netAmount)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Totals & Summary Block */}
        <div style={{ display: 'flex', justifyContent: 'space-between', margin: '14px 0', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 240 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid var(--border)' }}>
              <thead>
                <tr style={{ background: 'var(--bg-card-hover)' }}>
                  <th style={{ border: '1px solid var(--border)', padding: '4px 6px', fontSize: 9, color: 'var(--text-secondary)', textTransform: 'none', textAlign: 'left' }}>Tax Class</th>
                  <th style={{ border: '1px solid var(--border)', padding: '4px 6px', fontSize: 9, color: 'var(--text-secondary)', textTransform: 'none', textAlign: 'right' }}>Taxable Amount</th>
                  <th style={{ border: '1px solid var(--border)', padding: '4px 6px', fontSize: 9, color: 'var(--text-secondary)', textTransform: 'none', textAlign: 'right' }}>VAT Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ border: '1px solid var(--border)', padding: '4px 6px', fontSize: 10 }}>VAT 13%</td>
                  <td style={{ border: '1px solid var(--border)', padding: '4px 6px', fontSize: 10, textAlign: 'right' }}>{cs(taxableAmount)}</td>
                  <td style={{ border: '1px solid var(--border)', padding: '4px 6px', fontSize: 10, textAlign: 'right' }}>{cs(vatAmount)}</td>
                </tr>
              </tbody>
            </table>
            <p style={{ marginTop: 10, fontSize: 11, color: 'var(--text-primary)' }}>
              <strong>Amount in Words:</strong> <span style={{ textTransform: 'capitalize', fontStyle: italicOrNormal(true) }}>{amountToWords(sale.amount, currencyCode)}</span>
            </p>
          </div>
          
          <div style={{ width: 280 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                <tr>
                  <td style={{ padding: '3px 0', fontSize: 11 }}>Total Price (M.R.P.)</td>
                  <td style={{ padding: '3px 0', fontSize: 11, textAlign: 'right' }}><strong>{cs(subtotal)}</strong></td>
                </tr>
                <tr>
                  <td style={{ padding: '3px 0', fontSize: 11 }}>Total Discount</td>
                  <td style={{ padding: '3px 0', fontSize: 11, textAlign: 'right' }}><strong>{cs(discountTotal)}</strong></td>
                </tr>
                <tr>
                  <td style={{ padding: '3px 0', fontSize: 11 }}>Taxable Amount</td>
                  <td style={{ padding: '3px 0', fontSize: 11, textAlign: 'right' }}><strong>{cs(taxableAmount)}</strong></td>
                </tr>
                <tr>
                  <td style={{ padding: '3px 0', fontSize: 11 }}>VAT (13%)</td>
                  <td style={{ padding: '3px 0', fontSize: 11, textAlign: 'right' }}><strong>{cs(vatAmount)}</strong></td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--border)', borderBottom: '3px double var(--border)', fontWeight: 800 }}>
                  <td style={{ padding: '6px 0', fontSize: 13, color }}>Grand Total</td>
                  <td style={{ padding: '6px 0', fontSize: 14, color, textAlign: 'right' }}>{cs(sale.amount)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer & Notes */}
        <div style={{ marginTop: 10, fontSize: 10, color: 'var(--text-muted)' }}>
          {template.terms && <p style={{ margin: '2px 0' }}><strong>Terms:</strong> {template.terms}</p>}
          {sale.notes && <p style={{ margin: '2px 0' }}><strong>Note:</strong> {sale.notes}</p>}
          <p style={{ margin: '2px 0' }}>{template.footer}</p>
        </div>

        {/* Signatures */}
        <div style={{ marginTop: 30, display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-secondary)' }}>
          <div style={{ textAlign: 'center', width: 180 }}>
            <p style={{ marginBottom: 40 }}>&nbsp;</p>
            <p style={{ borderTop: '1px solid var(--border)', paddingTop: 4 }}>Receiver&apos;s Signature</p>
          </div>
          <div style={{ textAlign: 'center', width: 180 }}>
            <p style={{ fontWeight: 600, marginBottom: 40 }}>For {sellerName}</p>
            <p style={{ borderTop: '1px solid var(--border)', paddingTop: 4 }}>Authorized Signature</p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: 10, marginTop: 10, justifyContent: 'flex-end' }} className="no-print">
        {onPrint && <button onClick={onPrint} style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)', cursor: 'pointer', fontSize: 12, fontWeight: 650, display: 'flex', alignItems: 'center', gap: 6 }}><Printer size={14} /> Print</button>}
        {onDownload && <button onClick={onDownload} style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)', cursor: 'pointer', fontSize: 12, fontWeight: 650, display: 'flex', alignItems: 'center', gap: 6 }}><Download size={14} /> Download</button>}
        {onWhatsApp && <button onClick={onWhatsApp} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#25D366', color: '#fff', cursor: 'pointer', fontSize: 12, fontWeight: 650, display: 'flex', alignItems: 'center', gap: 6 }}><MessageSquare size={14} /> WhatsApp</button>}
      </div>
    </div>
  );
}

// Small helper to avoid syntax issues in inline style
function italicOrNormal(val: boolean) {
  return val ? 'italic' : 'normal';
}
