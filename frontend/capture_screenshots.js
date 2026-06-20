/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const baseUrl = 'http://uzsgnuhrpqti6dsyzlj96gdj.187.127.181.165.sslip.io';
const outputDir = path.join(__dirname, 'remote_screenshots');

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

async function run() {
  console.log('Starting screenshot capture session...');
  const browser = await chromium.launch({ headless: true });
  
  // Create desktop context
  const desktopContext = await browser.newContext({
    viewport: { width: 1280, height: 800 }
  });
  const page = await desktopContext.newPage();
  
  try {
    // 1. Visit Login Page
    console.log(`[Desktop] Navigating to login page: ${baseUrl}/login`);
    await page.goto(`${baseUrl}/login`);
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(outputDir, 'desktop_01_login.png'), fullPage: true });
    
    // 2. Perform Registration (to ensure we always have a fresh, valid user session)
    console.log(`[Desktop] Navigating to registration page: ${baseUrl}/register`);
    await page.goto(`${baseUrl}/register`);
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(outputDir, 'desktop_02_register.png'), fullPage: true });
    
    const randomId = Math.floor(Math.random() * 100000);
    const email = `testuser_${randomId}@example.com`;
    const password = 'Password123!';
    const ownerName = 'Test Owner';
    const businessName = `Test Business ${randomId}`;
    
    console.log(`[Desktop] Registering user with email: ${email}`);
    await page.fill('input[placeholder*="Owner"], input[placeholder*="Name"], input[placeholder*="नाम"]', ownerName);
    await page.fill('input[placeholder*="Business"], input[placeholder*="Business or branch name"], input[placeholder*="व्यवसायको नाम"]', businessName);
    await page.fill('input[type="email"]', email);
    await page.fill('input[type="password"]', password);
    await page.screenshot({ path: path.join(outputDir, 'desktop_03_register_filled.png'), fullPage: true });
    
    console.log('[Desktop] Submitting registration...');
    await page.click('button[type="submit"]');
    
    // Wait for URL to be /dashboard
    await page.waitForURL('**/dashboard', { timeout: 15000 });
    await page.waitForTimeout(4000); // Wait for animations to finish
    console.log('[Desktop] Registration successful, on dashboard!');
    
    // List of pages to capture
    const pages = [
      { name: 'dashboard', url: '/dashboard' },
      { name: 'quick-add', url: '/quick-add' },
      { name: 'scan-bill', url: '/scan-bill' },
      { name: 'analytics', url: '/analytics' },
      { name: 'sales', url: '/sales' },
      { name: 'purchases', url: '/purchases' },
      { name: 'inventory', url: '/inventory' },
      { name: 'expenses', url: '/expenses' },
      { name: 'cash-bank', url: '/cash-bank' },
      { name: 'accounting', url: '/accounting' },
      { name: 'parties', url: '/parties' },
      { name: 'customers', url: '/customers' },
      { name: 'team', url: '/team' },
      { name: 'documents', url: '/documents' },
      { name: 'reminders', url: '/reminders' },
      { name: 'reports', url: '/reports' },
      { name: 'billing', url: '/billing' },
      { name: 'settings', url: '/settings' }
    ];
    
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      const stepNum = String(i + 4).padStart(2, '0');
      console.log(`[Desktop] Navigating to ${p.name} (${baseUrl}${p.url})...`);
      await page.goto(`${baseUrl}${p.url}`);
      await page.waitForTimeout(3500); // Let the page load data
      await page.screenshot({ path: path.join(outputDir, `desktop_${stepNum}_${p.name}.png`), fullPage: true });
      console.log(`[Desktop] Captured screenshot for ${p.name}`);
    }

    // Now, run mobile captures
    console.log('Starting Mobile screenshot capture...');
    const mobileContext = await browser.newContext({
      viewport: { width: 375, height: 812 },
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 13_2_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.0.3 Mobile/15E148 Safari/604.1'
    });
    const mPage = await mobileContext.newPage();
    
    // Login with the newly registered user on Mobile
    console.log(`[Mobile] Navigating to login page: ${baseUrl}/login`);
    await mPage.goto(`${baseUrl}/login`);
    await mPage.waitForTimeout(3000);
    await mPage.screenshot({ path: path.join(outputDir, 'mobile_01_login.png'), fullPage: true });
    
    console.log(`[Mobile] Logging in with email: ${email}`);
    await mPage.fill('input[type="email"]', email);
    await mPage.fill('input[type="password"]', password);
    await mPage.screenshot({ path: path.join(outputDir, 'mobile_02_login_filled.png'), fullPage: true });
    await mPage.click('button[type="submit"]');
    
    await mPage.waitForURL('**/dashboard', { timeout: 15000 });
    await mPage.waitForTimeout(4000);
    console.log('[Mobile] Login successful, on dashboard!');
    
    const mobilePages = [
      { name: 'dashboard', url: '/dashboard' },
      { name: 'quick-add', url: '/quick-add' },
      { name: 'scan-bill', url: '/scan-bill' },
      { name: 'sales', url: '/sales' },
      { name: 'inventory', url: '/inventory' }
    ];
    
    for (let i = 0; i < mobilePages.length; i++) {
      const p = mobilePages[i];
      const stepNum = String(i + 3).padStart(2, '0');
      console.log(`[Mobile] Navigating to ${p.name} (${baseUrl}${p.url})...`);
      await mPage.goto(`${baseUrl}${p.url}`);
      await mPage.waitForTimeout(3500);
      await mPage.screenshot({ path: path.join(outputDir, `mobile_${stepNum}_${p.name}.png`), fullPage: true });
      console.log(`[Mobile] Captured screenshot for ${p.name}`);
    }
    
    console.log('All screenshots captured successfully!');
  } catch (err) {
    console.error('Fatal error during screenshots capture:', err);
  } finally {
    await browser.close();
  }
}

run();
