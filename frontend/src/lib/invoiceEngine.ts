'use client';

import { type Address, type AppSettings, type Business, type Currency, type Customer, type InvoiceTemplate, type Sale } from '@/lib/domain';

const CURRENCY_SYMBOLS: Record<string, string> = {
  NPR: 'Rs.', USD: '$', EUR: '€', GBP: '£', INR: '₹', AUD: 'A$', CAD: 'C$', BDT: '৳', LKR: '₨', AED: 'د.إ',
};

function cs(amount: number, currency?: string): string {
  const sym = currency ? (CURRENCY_SYMBOLS[currency] ?? currency) : 'Rs.';
  return `${sym} ${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (ch) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] ?? ch
  );
}

interface InvoiceRenderInput {
  sale: Sale;
  customer?: Customer;
  business?: Business;
  template: InvoiceTemplate;
  settings: AppSettings;
  currency: Currency;
  billingAddress?: Address;
  shippingAddress?: Address;
  qrDataUrl?: string;
}

function renderStyle(template: InvoiceTemplate): string {
  const isThermal = template.pageSize === 'Thermal' || template.format === 'Thermal' || template.format === 'POS';
  const pageWidth = isThermal ? '80mm' : template.pageSize === 'A5' ? '148mm' : '210mm';
  const bodyPadding = isThermal ? '10px' : template.fontSize === 'Large' ? '40px' : template.fontSize === 'Small' ? '16px' : '28px';
  const fs = template.fontSize === 'Large' ? '14px' : template.fontSize === 'Small' ? '10px' : '12px';
  const headingFs = template.fontSize === 'Large' ? '26px' : template.fontSize === 'Small' ? '16px' : '22px';
  const color = template.colorTheme || '#0B7C66';

  return `
    body {
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #111827;
      padding: ${bodyPadding};
      width: ${pageWidth};
      margin: 0 auto;
      font-size: ${fs};
      line-height: 1.5;
    }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 18px; flex-wrap: wrap; gap: 12px; }
    .header-left h1 { font-size: ${headingFs}; margin: 0; color: ${color}; font-weight: 750; }
    .header-left p { color: #6b7280; font-size: 11px; margin: 4px 0; }
    .header-right { text-align: right; }
    .header-right .invoice-meta { font-size: 11px; color: #6b7280; }
    .header-right .invoice-meta strong { color: #111827; }
    .divider { border: none; border-top: 2px solid ${color}; margin: 14px 0; opacity: 0.3; }
    .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 14px 0; }
    .party-box { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; background: #fafafa; }
    .party-box h3 { margin: 0 0 6px; font-size: 12px; color: ${color}; text-transform: uppercase; letter-spacing: 0.5px; }
    .party-box p { margin: 2px 0; font-size: ${fs}; color: #374151; }
    .party-box .muted { color: #9ca3af; font-size: 10px; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0; }
    th { background: ${color}; color: #fff; padding: 10px 12px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; text-align: left; }
    th:last-child { text-align: right; }
    th:nth-last-child(2) { text-align: right; }
    td { border-bottom: 1px solid #e5e7eb; padding: 10px 12px; font-size: ${fs}; color: #374151; }
    td:last-child { text-align: right; font-weight: 650; }
    td:nth-last-child(2) { text-align: right; }
    td:nth-last-child(3) { text-align: center; }
    .totals { margin-left: auto; width: 320px; margin-top: 14px; }
    .totals div { display: flex; justify-content: space-between; padding: 5px 0; font-size: ${fs}; }
    .totals .total-row { border-top: 2px solid ${color}; padding-top: 8px; margin-top: 4px; font-weight: 750; font-size: 16px; color: ${color}; }
    .totals .total-row span:last-child { font-size: 18px; }
    .tax-breakup { margin-top: 14px; }
    .tax-breakup h4 { font-size: 11px; color: #6b7280; text-transform: uppercase; margin: 0 0 6px; }
    .tax-breakup div { display: flex; justify-content: space-between; padding: 3px 0; font-size: 11px; color: #6b7280; }
    .footer { margin-top: 32px; display: flex; justify-content: space-between; gap: 28px; font-size: 11px; color: #6b7280; }
    .footer .terms { flex: 1; }
    .footer .signatures { text-align: right; }
    .qr-section { text-align: center; margin-top: 16px; }
    .qr-section img { width: 80px; height: 80px; }
    .badge { display: inline-block; background: ${color}15; color: ${color}; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: 650; }
    .whatsapp-btn { display: inline-flex; align-items: center; gap: 6px; background: #25D366; color: #fff; padding: 8px 16px; border-radius: 8px; text-decoration: none; font-size: 12px; font-weight: 650; border: none; cursor: pointer; margin-top: 8px; }
    .whatsapp-btn:hover { background: #1da851; }
    @media print { body { padding: 0; } .no-print { display: none; } }
    ${isThermal ? '@page { size: 80mm auto; margin: 0; }' : ''}
  `;
}

function renderHeader(sale: Sale, template: InvoiceTemplate, settings: AppSettings, business?: Business): string {
  const sellerName = business?.name || settings.businessName || 'Business Name';
  const sellerAddress = business?.address || '';
  const sellerPan = settings.panVatNumber || business?.taxId || '';
  const isQuotation = template.format === 'Quotation';
  const isProforma = template.format === 'Proforma';
  const isSalesOrder = template.format === 'Sales Order';
  const docType = isQuotation ? 'Quotation' : isProforma ? 'Proforma Invoice' : isSalesOrder ? 'Sales Order' : (sale.invoiceType ?? 'Tax Invoice');

  return `
    <div class="header">
      <div class="header-left">
        <h1>${esc(docType)}</h1>
        <p>${esc(sellerName)}</p>
        ${sellerAddress ? `<p>${esc(sellerAddress)}</p>` : ''}
        ${sellerPan ? `<p class="muted">PAN/VAT: ${esc(sellerPan)}</p>` : ''}
      </div>
      <div class="header-right">
        <div class="invoice-meta">
          <p><strong>${isQuotation ? 'Quote No' : 'Invoice No'}:</strong> ${esc(sale.invoiceNo ?? sale.id)}</p>
          <p><strong>Date:</strong> ${esc(sale.date)}</p>
          <p><strong>Payment:</strong> ${esc(sale.payment)}</p>
          ${sale.currency && sale.currency !== settings.currency ? `<p><strong>Currency:</strong> ${esc(sale.currency)}${sale.exchangeRate ? ` (1 ${esc(settings.currency)} = ${sale.exchangeRate})` : ''}</p>` : ''}
          ${sale.priceLevelName ? `<p><span class="badge">${esc(sale.priceLevelName)}</span></p>` : ''}
        </div>
      </div>
    </div>
  `;
}

function renderParties(sale: Sale, customer?: Customer, billingAddress?: Address, shippingAddress?: Address): string {
  const buyerAddress = billingAddress
    ? `${billingAddress.line1}${billingAddress.line2 ? ', ' + billingAddress.line2 : ''}, ${billingAddress.city}${billingAddress.state ? ', ' + billingAddress.state : ''}`
    : customer?.address || '';
  const buyerPan = sale.buyerPan || customer?.taxId || '';
  const showShipping = shippingAddress && shippingAddress.id !== billingAddress?.id;

  return `
    <div class="parties">
      <div class="party-box">
        <h3>Seller</h3>
        <p><strong>${esc(sale.customer)}</strong></p>
      </div>
      <div class="party-box">
        <h3>Buyer</h3>
        <p><strong>${esc(sale.customer)}</strong></p>
        ${buyerAddress ? `<p>${esc(buyerAddress)}</p>` : ''}
        ${buyerPan ? `<p class="muted">PAN: ${esc(buyerPan)}</p>` : ''}
        ${customer?.email ? `<p class="muted">${esc(customer.email)}</p>` : ''}
        ${customer?.phone ? `<p class="muted">${esc(customer.phone)}</p>` : ''}
      </div>
      ${showShipping ? `
      <div class="party-box">
        <h3>Shipping Address</h3>
        <p>${esc(shippingAddress.line1)}${shippingAddress.line2 ? ', ' + esc(shippingAddress.line2) : ''}</p>
        <p>${esc(shippingAddress.city)}${shippingAddress.state ? ', ' + esc(shippingAddress.state) : ''}${shippingAddress.zip ? ' - ' + esc(shippingAddress.zip) : ''}</p>
      </div>
      ` : ''}
    </div>
  `;
}

function renderItems(sale: Sale, template: InvoiceTemplate, currency: string): string {
  const showDiscount = template.showDiscount && sale.items.some((i) => i.discount > 0);
  const rows = sale.items.map((item, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${esc(item.productName)}${item.sku ? `<br><span style="font-size:10px;color:#9ca3af">${esc(item.sku)}</span>` : ''}</td>
      <td>${item.quantity} ${esc(item.unit ?? '')}</td>
      <td>${cs(item.unitPrice, currency)}</td>
      ${showDiscount ? `<td>${cs(item.discount, currency)}</td>` : ''}
      <td>${cs(item.quantity * item.unitPrice - item.discount, currency)}</td>
    </tr>
  `).join('');

  const discountCol = showDiscount ? '<th>Disc</th>' : '';
  return `
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Description</th>
          <th>Qty</th>
          <th>Rate</th>
          ${discountCol}
          <th>Amount</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function renderTotals(sale: Sale, template: InvoiceTemplate, currency: string, settings: AppSettings): string {
  const subtotal = sale.subtotal ?? sale.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const discountTotal = sale.discountTotal ?? sale.items.reduce((s, i) => s + i.discount, 0);
  const taxableAmount = sale.taxableAmount ?? Math.max(0, subtotal - discountTotal);
  const vatAmount = sale.vatAmount ?? sale.taxTotal ?? sale.items.reduce((s, i) => s + i.tax, 0);

  const showDiscount = template.showDiscount && discountTotal > 0;
  const showTaxBreakup = template.showTaxBreakup;

  return `
    <div class="totals">
      <div><span>Subtotal</span><span>${cs(subtotal, currency)}</span></div>
      ${showDiscount ? `<div><span>Discount</span><span>${cs(discountTotal, currency)}</span></div>` : ''}
      <div><span>Taxable Amount</span><span>${cs(taxableAmount, currency)}</span></div>
      ${showTaxBreakup ? `
      <div><span>VAT (${settings.taxRate}%)</span><span>${cs(vatAmount, currency)}</span></div>
      ` : `<div><span>VAT</span><span>${cs(vatAmount, currency)}</span></div>`}
      <div class="total-row"><span>Grand Total</span><span>${cs(sale.amount, currency)}</span></div>
    </div>
    ${showTaxBreakup && vatAmount > 0 ? `
    <div class="tax-breakup">
      <h4>Tax Breakup</h4>
      <div><span>VAT @ ${settings.taxRate}% on ${cs(taxableAmount, currency)}</span><span>${cs(vatAmount, currency)}</span></div>
    </div>
    ` : ''}
  `;
}

function renderFooter(sale: Sale, template: InvoiceTemplate): string {
  return `
    <hr class="divider">
    <div class="footer">
      <div class="terms">
        ${template.terms ? `<p><strong>Terms:</strong> ${esc(template.terms)}</p>` : ''}
        ${sale.notes ? `<p><strong>Note:</strong> ${esc(sale.notes)}</p>` : ''}
        <p>${esc(template.footer)}</p>
      </div>
      <div class="signatures">
        <p>_________________________</p>
        <p>Authorised Signature</p>
        <p style="margin-top:24px;">_________________________</p>
        <p>Buyer Signature</p>
      </div>
    </div>
  `;
}

export function generateInvoiceHtml(input: InvoiceRenderInput): string {
  const { sale, customer, business, template, settings, currency, billingAddress, shippingAddress, qrDataUrl } = input;
  const currencyCode = sale.currency || currency || settings.currency || 'NPR';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${esc(sale.invoiceNo ?? sale.id)}</title>
  <style>${renderStyle(template)}</style>
</head>
<body>
  ${renderHeader(sale, template, settings, business)}
  <hr class="divider">
  ${renderParties(sale, customer, billingAddress, shippingAddress)}
  <hr class="divider">
  ${renderItems(sale, template, currencyCode)}
  ${renderTotals(sale, template, currencyCode, settings)}
  ${qrDataUrl ? `<div class="qr-section"><img src="${esc(qrDataUrl)}" alt="QR Code" /><p style="font-size:9px;color:#9ca3af;margin:4px 0 0">Scan to verify</p></div>` : ''}
  ${renderFooter(sale, template)}
  ${template.format !== 'Quotation' && template.format !== 'Proforma' && template.format !== 'Sales Order' ? `
  <div class="qr-section no-print">
    <a class="whatsapp-btn" href="https://wa.me/?text=${esc(`Invoice ${sale.invoiceNo ?? sale.id} from ${business?.name || settings.businessName}: ${cs(sale.amount, currencyCode)}`)}" target="_blank" rel="noopener noreferrer">
      Share on WhatsApp
    </a>
  </div>
  ` : ''}
  <p style="text-align:center;font-size:9px;color:#d1d5db;margin-top:20px">Generated by RhinoPeak Business Dashboard</p>
</body>
</html>`;
}

export function getCurrencySymbol(currency?: string): string {
  return CURRENCY_SYMBOLS[currency ?? ''] ?? currency ?? 'Rs.';
}

export function formatCurrencyLocalized(amount: number, currency?: string): string {
  const sym = getCurrencySymbol(currency);
  return `${sym} ${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatCurrency(amount: number, currency?: string): string {
  return formatCurrencyLocalized(amount, currency);
}

export function downloadBlob(filename: string, type: string, content: BlobPart) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
