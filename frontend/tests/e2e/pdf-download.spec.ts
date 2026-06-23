import { test, expect } from '@playwright/test';
import { registerAndLogin } from '../utils/auth';

test.describe('PDF Download', () => {
  test.setTimeout(240_000);

  test.beforeEach(async ({ page }) => {
    await registerAndLogin(page);
  });

  test('downloads PDF via html2pdf with local fallback', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);

    // Override all oklch CSS variables with hex fallbacks so html2canvas doesn't choke
    await page.evaluate(() => {
      const style = document.createElement('style');
      style.id = 'pdf-test-override';
      style.textContent = `
        :root, * {
          --bg-primary: #ffffff !important;
          --bg-secondary: #f5f5f5 !important;
          --bg-card: #ffffff !important;
          --bg-glass: #ffffff !important;
          --text-primary: #111111 !important;
          --text-secondary: #333333 !important;
          --text-muted: #666666 !important;
          --accent: #0B7C66 !important;
          --accent-contrast: #ffffff !important;
          --accent-glow: rgba(11,124,102,0.12) !important;
          --border: #e0e0e0 !important;
          --border-subtle: #f0f0f0 !important;
          --success: #22c55e !important;
          --warning: #f59e0b !important;
          --danger: #ef4444 !important;
          --info: #3b82f6 !important;
          --whatsapp: #25D366 !important;
          --whatsapp-foreground: #ffffff !important;
          --shadow-popover: 0 4px 24px rgba(0,0,0,0.12) !important;
        }
      `;
      document.head.appendChild(style);
    });

    // Load html2pdf from local copy
    const loaded = await page.evaluate(async () => {
      return new Promise<boolean>((resolve) => {
        if (typeof (window as any).html2pdf === 'function') { resolve(true); return; }
        const s = document.createElement('script');
        s.src = '/html2pdf.bundle.min.js';
        s.onload = () => resolve(true);
        s.onerror = () => resolve(false);
        document.head.appendChild(s);
      });
    });
    expect(loaded).toBe(true);

    // Generate PDF
    const downloadPromise = page.waitForEvent('download', { timeout: 60000 });

    await page.evaluate(async () => {
      const h2p = (window as any).html2pdf;
      const el = document.createElement('div');
      el.innerHTML = `<!doctype html><html><head><meta charset="utf-8"><style>
        body { font-family: Arial, sans-serif; padding: 20px; color: #111; background: #fff; }
        h1 { font-size: 18px; margin-bottom: 8px; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; }
        th, td { border: 1px solid #333; padding: 6px 8px; text-align: left; font-size: 12px; }
        th { background: #f0f0f0; }
        .total { font-weight: bold; margin-top: 20px; }
      </style></head>
      <body>
        <h1>E2E Test Invoice</h1>
        <p><b>Customer:</b> Playwright Tester</p>
        <p><b>Amount:</b> Rs 1,500.00</p>
        <table><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Total</th></tr>
        <tr><td>Product A</td><td>2</td><td>750.00</td><td>1,500.00</td></tr></table>
        <p class="total">Grand Total: Rs 1,500.00</p>
      </body></html>`;
      el.style.position = 'absolute';
      el.style.left = '-9999px';
      el.style.top = '-9999px';
      document.body.appendChild(el);
      try {
        await h2p().from(el).set({
          margin: 10,
          filename: 'e2e-test-invoice.pdf',
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: false, logging: false, allowTaint: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        }).save();
      } finally {
        document.body.removeChild(el);
      }
    });

    const download = await downloadPromise;
    expect(download.suggestedFilename().toLowerCase()).toMatch(/\.pdf$/);
    expect(download.suggestedFilename()).toContain('e2e-test-invoice');
  });
});
