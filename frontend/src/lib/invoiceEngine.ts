'use client';

import { type Address, type AppSettings, type Business, type Currency, type Customer, type InvoiceTemplate, type Sale } from '@/lib/domain';
import { useAppStore } from '@/lib/store';

const CURRENCY_SYMBOLS: Record<string, string> = {
  NPR: 'Rs.', USD: '$', EUR: '€', GBP: '£', INR: '₹', AUD: 'A$', CAD: 'C$', BDT: '৳', LKR: '₨', AED: 'د.إ',
};

function cs(amount: number, currency?: string): string {
  const sym = currency ? (CURRENCY_SYMBOLS[currency] ?? currency) : 'Rs.';
  return `${sym} ${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function esc(value: string): string {
  return (value || '').replace(/[&<>"']/g, (ch) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] ?? ch
  );
}

// ── Amount to Words Converter (South Asian Lakh/Crore Scale) ─────────────────
function numberToWords(num: number): string {
  if (num === 0) return 'Zero';
  
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 
                 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  
  function convertLessThanThousand(n: number): string {
    if (n === 0) return '';
    const hundred = Math.floor(n / 100);
    const remainder = n % 100;
    let res = '';
    if (hundred > 0) {
      res += ones[hundred] + ' Hundred ';
    }
    if (remainder > 0) {
      if (remainder < 20) {
        res += ones[remainder] + ' ';
      } else {
        const ten = Math.floor(remainder / 10);
        const unit = remainder % 10;
        res += tens[ten] + ' ' + ones[unit] + ' ';
      }
    }
    return res;
  }
  
  let result = '';
  let temp = num;
  
  const crore = Math.floor(temp / 10000000);
  temp %= 10000000;
  
  const lakh = Math.floor(temp / 100000);
  temp %= 100000;
  
  const thousand = Math.floor(temp / 1000);
  temp %= 1000;
  
  if (crore > 0) {
    result += convertLessThanThousand(crore) + 'Crore ';
  }
  if (lakh > 0) {
    result += convertLessThanThousand(lakh) + 'Lakh ';
  }
  if (thousand > 0) {
    result += convertLessThanThousand(thousand) + 'Thousand ';
  }
  if (temp > 0) {
    result += convertLessThanThousand(temp);
  }
  
  return result.replace(/\s+/g, ' ').trim();
}

export function amountToWords(amount: number, currency: string = 'NPR'): string {
  const integerPart = Math.floor(amount);
  const decimalPart = Math.round((amount - integerPart) * 100);
  
  const currencyName = currency === 'NPR' ? 'Rupees' : currency === 'USD' ? 'Dollars' : currency;
  const paisaName = currency === 'NPR' ? 'Paisa' : 'Cents';
  
  let words = numberToWords(integerPart) + ' ' + currencyName;
  if (decimalPart > 0) {
    words += ' and ' + numberToWords(decimalPart) + ' ' + paisaName;
  }
  return words + ' Only';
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
  const bodyPadding = isThermal ? '10px' : template.fontSize === 'Large' ? '30px' : template.fontSize === 'Small' ? '12px' : '20px';
  const fs = template.fontSize === 'Large' ? '13px' : template.fontSize === 'Small' ? '9px' : '11px';
  const color = template.colorTheme || '#0B7C66';
 
  return `
    body {
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #111827;
      padding: ${bodyPadding};
      width: ${pageWidth};
      margin: 0 auto;
      font-size: ${fs};
      line-height: 1.4;
      background: #ffffff;
    }
    .invoice-container {
      border: 1px solid #9ca3af;
      padding: 20px;
      background: #ffffff;
      border-radius: 4px;
    }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 14px; gap: 12px; }
    .header-left h2 { font-size: 18px; margin: 0 0 4px; color: ${color}; font-weight: 800; }
    .header-left p { color: #4b5563; font-size: 11px; margin: 2px 0; }
    .header-right { text-align: right; }
    .header-right h1 { font-size: 18px; font-weight: 850; margin: 0 0 6px; color: ${color}; text-transform: uppercase; letter-spacing: 0.5px; }
    .invoice-meta p { font-size: 11px; margin: 2px 0; color: #4b5563; }
    .invoice-meta strong { color: #111827; }
    .divider { border: none; border-top: 1px solid #9ca3af; margin: 10px 0; }
    .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 12px 0; }
    .party-box { border: 1px solid #9ca3af; border-radius: 4px; padding: 10px; background: #fafafa; }
    .party-box h3 { margin: 0 0 6px; font-size: 11px; color: ${color}; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; }
    .party-box p { margin: 2px 0; font-size: ${fs}; color: #374151; }
    .party-box .muted { color: #6b7280; font-size: 10px; }
    table { width: 100%; border-collapse: collapse; margin: 12px 0; border: 1px solid #9ca3af; }
    th { background: #f3f4f6; color: #111827; padding: 6px 8px; font-size: 10px; font-weight: 700; text-transform: uppercase; border: 1px solid #9ca3af; text-align: left; }
    td { border: 1px solid #9ca3af; padding: 6px 8px; font-size: ${fs}; color: #374151; }
    .totals-table { width: 100%; border-collapse: collapse; border: none; }
    .totals-table td { border: none; padding: 4px 0; }
    .totals-table .total-row { border-top: 1px solid #9ca3af; border-bottom: 3px double #9ca3af; padding-top: 6px; margin-top: 4px; font-weight: 800; font-size: 14px; color: ${color}; }
    .tax-breakup-table { width: 100%; border-collapse: collapse; border: 1px solid #9ca3af; }
    .tax-breakup-table th { padding: 4px 6px; border: 1px solid #9ca3af; background: #f9fafb; font-size: 9px; text-transform: none; color: #374151; }
    .tax-breakup-table td { padding: 4px 6px; border: 1px solid #9ca3af; font-size: 10px; }
    .footer-signatures { margin-top: 40px; display: flex; justify-content: space-between; font-size: 11px; color: #374151; }
    .qr-section { text-align: center; margin-top: 14px; }
    .qr-section img { width: 70px; height: 70px; }
    .badge { display: inline-block; background: ${color}15; color: ${color}; padding: 1px 6px; border-radius: 3px; font-size: 9px; font-weight: 650; }
    .whatsapp-btn { display: inline-flex; align-items: center; gap: 6px; background: #25D366; color: #fff; padding: 6px 12px; border-radius: 6px; text-decoration: none; font-size: 11px; font-weight: 650; border: none; cursor: pointer; margin-top: 6px; }
    .whatsapp-btn:hover { background: #1da851; }
    .whatsapp-btn:visited, .whatsapp-btn:active { color: #fff; }
    @media print { body { padding: 0; } .no-print { display: none; } .invoice-container { border: none; padding: 0; } }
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
        <h2>${esc(sellerName)}</h2>
        ${sellerAddress ? `<p>${esc(sellerAddress)}</p>` : ''}
        <p style="font-size: 12px; color: #111827; margin-top: 4px;"><strong>PAN/VAT No: ${esc(sellerPan || 'Not added')}</strong></p>
      </div>
      <div class="header-right">
        <h1>${esc(docType)} / ${docType === 'Tax Invoice' ? 'कर बिजक' : 'बीजक'}</h1>
        <div class="invoice-meta">
          <p><strong>Invoice No / बिजक नं:</strong> ${esc(sale.invoiceNo ?? sale.id)}</p>
          <p><strong>Date / मिति:</strong> ${esc(sale.date)}</p>
          <p><strong>Payment Mode / भुक्तानी:</strong> ${esc(sale.payment)}</p>
          ${sale.priceLevelName ? `<p><span class="badge">${esc(sale.priceLevelName)}</span></p>` : ''}
        </div>
      </div>
    </div>
  `;
}

function renderParties(sale: Sale, settings: AppSettings, business?: Business, customer?: Customer, billingAddress?: Address): string {
  const sellerName = business?.name || settings.businessName || 'Business Name';
  const sellerAddress = business?.address || '';
  const sellerPan = settings.panVatNumber || business?.taxId || '';

  const buyerAddress = billingAddress
    ? `${billingAddress.line1}${billingAddress.line2 ? ', ' + billingAddress.line2 : ''}, ${billingAddress.city}${billingAddress.state ? ', ' + billingAddress.state : ''}`
    : customer?.address || '';
  const buyerPan = sale.buyerPan || customer?.taxId || '';

  return `
    <div class="parties">
      <div class="party-box">
        <h3>Seller (बिक्रेता)</h3>
        <p><strong>${esc(sellerName)}</strong></p>
        ${sellerAddress ? `<p style="font-size:11px;color:#4b5563;">${esc(sellerAddress)}</p>` : ''}
        <p style="font-size: 11px; margin-top: 4px; color: #111827;">PAN/VAT No: <strong>${esc(sellerPan || 'Not added')}</strong></p>
      </div>
      <div class="party-box">
        <h3>Buyer (क्रेता)</h3>
        <p><strong>${esc(sale.customer)}</strong></p>
        ${buyerAddress ? `<p style="font-size:11px;color:#4b5563;">${esc(buyerAddress)}</p>` : ''}
        <p style="font-size: 11px; margin-top: 4px; color: #111827;">PAN/VAT No: <strong>${esc(buyerPan || 'Not added')}</strong></p>
        ${customer?.phone ? `<p class="muted" style="margin-top: 4px;">Phone: ${esc(customer.phone)}</p>` : ''}
      </div>
    </div>
  `;
}

function renderItems(sale: Sale, template: InvoiceTemplate, currency: string): string {
  const rows = sale.items.map((item, index) => {
    const totalAmount = item.quantity * item.unitPrice;
    const discount = item.discount;
    const taxable = totalAmount - discount;
    const tax = item.tax;
    const netAmount = taxable + tax;

    return `
      <tr>
        <td style="text-align: center;">${index + 1}</td>
        <td><strong>${esc(item.productName)}</strong>${item.sku ? `<br><span style="font-size:9px;color:#6b7280">${esc(item.sku)}</span>` : ''}</td>
        <td style="text-align: center;">${item.quantity}</td>
        <td style="text-align: center;">${esc(item.unit ?? 'pcs')}</td>
        <td style="text-align: right;">${cs(item.unitPrice, currency)}</td>
        <td style="text-align: right;">${cs(totalAmount, currency)}</td>
        <td style="text-align: right;">${cs(discount, currency)}</td>
        <td style="text-align: right;">${cs(taxable, currency)}</td>
        <td style="text-align: right;">${cs(tax, currency)}</td>
        <td style="text-align: right; font-weight: 700;">${cs(netAmount, currency)}</td>
      </tr>
    `;
  }).join('');

  return `
    <table>
      <thead>
        <tr>
          <th style="width: 5%; text-align: center;">S.N.</th>
          <th style="width: 30%;">Particulars</th>
          <th style="width: 8%; text-align: center;">Qty</th>
          <th style="width: 8%; text-align: center;">Unit</th>
          <th style="width: 10%; text-align: right;">Rate</th>
          <th style="width: 10%; text-align: right;">Amount</th>
          <th style="width: 8%; text-align: right;">Discount</th>
          <th style="width: 10%; text-align: right;">Taxable</th>
          <th style="width: 9%; text-align: right;">VAT (13%)</th>
          <th style="width: 12%; text-align: right;">Net Amt</th>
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

  return `
    <div style="display: flex; justify-content: space-between; margin-top: 14px; gap: 20px; align-items: flex-start;">
      <div style="flex: 1;">
        <table class="tax-breakup-table">
          <thead>
            <tr>
              <th style="text-align: left;">Tax Class</th>
              <th style="text-align: right;">Taxable Amount</th>
              <th style="text-align: right;">VAT Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>VAT ${settings.taxRate}%</td>
              <td style="text-align: right;">${cs(taxableAmount, currency)}</td>
              <td style="text-align: right;">${cs(vatAmount, currency)}</td>
            </tr>
          </tbody>
        </table>
        <p style="margin-top: 10px; font-size: 11px; color: #111827;">
          <strong>Amount in Words:</strong> <span style="text-transform: capitalize; font-style: italic;">${esc(amountToWords(sale.amount, currency))}</span>
        </p>
      </div>
      
      <div style="width: 280px;">
        <table class="totals-table">
          <tr>
            <td>Total Price (M.R.P.)</td>
            <td style="text-align: right;"><strong>${cs(subtotal, currency)}</strong></td>
          </tr>
          <tr>
            <td>Total Discount</td>
            <td style="text-align: right;"><strong>${cs(discountTotal, currency)}</strong></td>
          </tr>
          <tr>
            <td>Taxable Amount</td>
            <td style="text-align: right;"><strong>${cs(taxableAmount, currency)}</strong></td>
          </tr>
          <tr>
            <td>VAT (${settings.taxRate}%)</td>
            <td style="text-align: right;"><strong>${cs(vatAmount, currency)}</strong></td>
          </tr>
          <tr class="total-row">
            <td>Grand Total</td>
            <td style="text-align: right;"><span>${cs(sale.amount, currency)}</span></td>
          </tr>
        </table>
      </div>
    </div>
  `;
}

function renderFooter(sale: Sale, template: InvoiceTemplate, settings: AppSettings, business?: Business): string {
  const sellerName = business?.name || settings.businessName || 'Business Name';
  return `
    <div style="margin-top: 10px; font-size: 10px; color: #6b7280;">
      ${template.terms ? `<p style="margin: 2px 0;"><strong>Terms:</strong> ${esc(template.terms)}</p>` : ''}
      ${sale.notes ? `<p style="margin: 2px 0;"><strong>Note:</strong> ${esc(sale.notes)}</p>` : ''}
      <p style="margin: 2px 0;">${esc(template.footer)}</p>
    </div>
    <div class="footer-signatures">
      <div style="text-align: center; width: 180px;">
        <p style="margin-bottom: 45px;">&nbsp;</p>
        <p style="border-top: 1px solid #9ca3af; padding-top: 4px;">Receiver's Signature</p>
      </div>
      <div style="text-align: center; width: 180px;">
        <p style="font-weight: 600; margin-bottom: 45px;">For ${esc(sellerName)}</p>
        <p style="border-top: 1px solid #9ca3af; padding-top: 4px;">Authorized Signature</p>
      </div>
    </div>
  `;
}

export function generateInvoiceHtml(input: InvoiceRenderInput): string {
  const { sale, customer, business, template, settings, currency, billingAddress, qrDataUrl } = input;
  const currencyCode = sale.currency || currency || settings.currency || 'NPR';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${esc(sale.invoiceNo ?? sale.id)}</title>
  <style>${renderStyle(template)}</style>
</head>
<body>
  <div class="invoice-container">
    ${renderHeader(sale, template, settings, business)}
    <hr class="divider">
    ${renderParties(sale, settings, business, customer, billingAddress)}
    <hr class="divider">
    ${renderItems(sale, template, currencyCode)}
    ${renderTotals(sale, template, currencyCode, settings)}
    ${qrDataUrl ? `<div class="qr-section"><img src="${esc(qrDataUrl)}" alt="QR Code" /><p style="font-size:8px;color:#6b7280;margin:2px 0 0">Scan to verify</p></div>` : ''}
    ${renderFooter(sale, template, settings, business)}
    ${template.format !== 'Quotation' && template.format !== 'Proforma' && template.format !== 'Sales Order' ? `
    <div class="qr-section no-print">
      <a class="whatsapp-btn" href="https://wa.me/?text=${esc(`Invoice ${sale.invoiceNo ?? sale.id} from ${business?.name || settings.businessName}: ${cs(sale.amount, currencyCode)}`)}" target="_blank" rel="noopener noreferrer">
        Share on WhatsApp
      </a>
    </div>
    ` : ''}
    <p style="text-align:center;font-size:8px;color:#d1d5db;margin-top:15px;margin-bottom:0;">Generated by RhinoKhata Dashboard</p>
  </div>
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
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

interface Html2PdfInstance {
  from: (element: HTMLElement) => {
    set: (opt: Record<string, unknown>) => {
      save: () => Promise<void>;
      outputPdf: (type: 'blob') => Promise<Blob>;
    };
  };
}

type Html2PdfFunction = () => Html2PdfInstance;

interface CustomWindow extends Window {
  html2pdf?: Html2PdfFunction;
}

let html2pdfPromise: Promise<void> | null = null;

const H2P_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
const H2P_LOCAL = '/html2pdf.bundle.min.js';

function getHtml2Pdf(): Promise<Html2PdfFunction> {
  const customWindow = window as unknown as CustomWindow;
  if (customWindow.html2pdf) {
    return Promise.resolve(customWindow.html2pdf);
  }
  if (!html2pdfPromise) {
    html2pdfPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = H2P_CDN;
      script.onload = () => resolve();
      script.onerror = () => {
        // CDN failed — try local copy
        const local = document.createElement('script');
        local.src = H2P_LOCAL;
        local.onload = () => resolve();
        local.onerror = () => reject(new Error('html2pdf.js failed to load from CDN and local fallback'));
        document.head.appendChild(local);
      };
      document.head.appendChild(script);
    });
  }
  return html2pdfPromise.then(() => {
    if (customWindow.html2pdf) return customWindow.html2pdf;
    throw new Error('html2pdf not available after load');
  });
}

export function preloadHtml2Pdf() {
  if (typeof window === 'undefined') return;
  getHtml2Pdf().catch(() => undefined);
}

function pdfGenerationOptions(filename: string) {
  return {
    margin: 10,
    filename,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, logging: false },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
  };
}

function runHtml2Pdf(html2pdf: Html2PdfFunction, htmlContent: string): Promise<{ element: HTMLElement; remove: () => void }> {
  // Keep element fully opaque and on-screen for html2canvas to capture correctly.
  // z-index: -1 pushes it behind all other content so users don't see it.
  // Do NOT use opacity, visibility, or display — those affect html2canvas rendering.
  const element = document.createElement('div');
  element.innerHTML = htmlContent;
  element.style.cssText = `
    position: fixed;
    left: 0;
    top: 0;
    width: 210mm;
    background: #ffffff;
    z-index: -1;
    pointer-events: none;
  `;
  document.body.appendChild(element);

  // Force a style/layout recalculation so html2canvas picks up computed styles
  void element.offsetHeight;

  return Promise.resolve({ element, remove: () => { if (document.body.contains(element)) document.body.removeChild(element); } });
}

export async function downloadPdf(filename: string, htmlContent: string) {
  if (typeof window === 'undefined') return;

  try {
    const html2pdf = await getHtml2Pdf();
    const { element, remove } = await runHtml2Pdf(html2pdf, htmlContent);
    const opt = pdfGenerationOptions(filename);
    try {
      await html2pdf().from(element).set(opt).save();
    } finally {
      remove();
    }
  } catch (err) {
    console.error('PDF generation failed:', err);
    useAppStore.setState({ lastNotice: 'PDF generation failed. Check console or try again.' });
  }
}

export async function sharePdfOnWhatsApp(filename: string, htmlContent: string, fallbackText: string) {
  if (typeof window === 'undefined') return;

  try {
    useAppStore.setState({ lastNotice: 'Generating PDF...' });
    const html2pdf = await getHtml2Pdf();
    const { element, remove } = await runHtml2Pdf(html2pdf, htmlContent);
    const opt = pdfGenerationOptions(filename);

    let blob: Blob;
    try {
      blob = await html2pdf().from(element).set(opt).outputPdf('blob');
    } finally {
      remove();
    }

    const file = new File([blob], filename, { type: 'application/pdf' });

    // Try native Web Share API (works on mobile — shares PDF directly to WhatsApp)
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: filename,
          text: fallbackText,
        });
        useAppStore.setState({ lastNotice: '' });
        return;
      } catch (shareErr) {
        if (shareErr instanceof DOMException && shareErr.name === 'AbortError') {
          useAppStore.setState({ lastNotice: '' });
          return;
        }
        console.warn('Web Share API declined, falling back to download + WhatsApp:', shareErr);
      }
    }

    // Download the PDF first
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Also open WhatsApp with the invoice details so user can quickly attach
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(fallbackText + '\n\n📎 Please find the attached invoice PDF.')}`;
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');

    // Cleanup blob URL after a short delay
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 5000);

    useAppStore.setState({
      lastNotice: 'Invoice downloaded and WhatsApp opened. Attach the PDF file and send.',
    });
  } catch (err) {
    console.error('PDF share generation failed:', err);
    useAppStore.setState({ lastNotice: 'Failed to generate PDF for sharing. Please try downloading instead.' });
  }
}



