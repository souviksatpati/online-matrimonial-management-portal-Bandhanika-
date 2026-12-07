import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const BASE_URL = process.env.E2E_BASE_URL || 'http://127.0.0.1:4173';
const OUT_DIR = path.resolve('docs/screenshots/improvement');
fs.mkdirSync(OUT_DIR, { recursive: true });

const VIEWPORTS = [
  { name: 'desktop_1366', width: 1366, height: 768 },
  { name: 'mobile_390', width: 390, height: 844 },
];

async function capturePublicPages(browser) {
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await context.newPage();

    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(OUT_DIR, `landing_${vp.name}.png`) });

    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(OUT_DIR, `login_${vp.name}.png`) });

    await page.goto(`${BASE_URL}/admin/login`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(OUT_DIR, `admin_login_${vp.name}.png`) });

    await context.close();
  }
}

async function runFullAuthenticatedFlow(browser) {
  const demoEmail = process.env.E2E_DEMO_EMAIL || 'aritra.chatterjee.demo@example.com';
  const demoPassword = process.env.DEMO_SHARED_PASSWORD;
  const adminEmail = 'demo.admin@bandhanika.com';
  const adminPassword = process.env.DEMO_ADMIN_PASSWORD;

  if (!demoPassword || !adminPassword) {
    console.log('Skipping authenticated DB E2E flow: DEMO_SHARED_PASSWORD / DEMO_ADMIN_PASSWORD not set.');
    return;
  }

  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await context.newPage();

    // 1. Demo login
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    const checkboxes = page.locator('input[type="checkbox"]');
    await checkboxes.nth(0).check();
    await checkboxes.nth(1).check();
    await page.getByRole('button', { name: /Use demo credentials/i }).click();
    await page.screenshot({ path: path.join(OUT_DIR, `login_demo_open_${vp.name}.png`) });
    await page.getByPlaceholder('Demo email').fill(demoEmail);
    await page.getByPlaceholder('Demo password').fill(demoPassword);
    await page.getByRole('button', { name: /^Sign in$/i }).click();
    await page.waitForURL('**/dashboard', { timeout: 15000 });

    // 2. Wizard
    await page.locator('#compact-card-expand-btn, #mobile-compact-card-expand-btn').first().click();
    await page.waitForSelector('#details-panel');
    await page.screenshot({ path: path.join(OUT_DIR, `wizard_${vp.name}.png`) });

    // 3. Matches & Search
    await page.goto(`${BASE_URL}/matches`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(OUT_DIR, `matches_${vp.name}.png`) });

    await page.goto(`${BASE_URL}/search`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(OUT_DIR, `search_${vp.name}.png`) });

    // 4. Interests & Connections/Chat
    await page.goto(`${BASE_URL}/interests`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(OUT_DIR, `interests_${vp.name}.png`) });

    await page.goto(`${BASE_URL}/connections`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(OUT_DIR, `connections_${vp.name}.png`) });

    // 5. Admin demo login
    await page.goto(`${BASE_URL}/admin/login`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Use demo admin credentials/i }).click();
    await page.getByPlaceholder('Demo admin email').fill(adminEmail);
    await page.getByPlaceholder('Demo admin password').fill(adminPassword);
    await page.getByRole('button', { name: /Sign in as Demo Admin/i }).click();
    await page.waitForURL('**/admin/dashboard', { timeout: 15000 });
    await page.screenshot({ path: path.join(OUT_DIR, `admin_dashboard_${vp.name}.png`) });

    await context.close();
  }
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  try {
    await capturePublicPages(browser);
    if (process.env.E2E_FULL === 'true') {
      await runFullAuthenticatedFlow(browser);
    }
    console.log(`Screenshots saved to ${OUT_DIR}`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
