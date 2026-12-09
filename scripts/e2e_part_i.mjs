import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const BASE_URL = process.env.BASE_URL || 'http://localhost:5174';
const OUT_DIR = path.resolve('docs/screenshots/part_i');

async function loginDemoByIndex(page, index = 0) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
  const checkboxes = page.locator('input[type="checkbox"]');
  await checkboxes.first().waitFor({ state: 'visible', timeout: 10000 });
  const count = await checkboxes.count();
  for (let i = 0; i < count; i++) {
    if (!(await checkboxes.nth(i).isChecked())) {
      await checkboxes.nth(i).check();
    }
  }
  const toggle = page.getByRole('button', { name: /Use demo credentials/i });
  await toggle.waitFor({ state: 'visible', timeout: 10000 });
  await toggle.click();
  const fillBtns = page.getByRole('button', { name: /^fill$/i });
  await fillBtns.nth(index).waitFor({ state: 'visible', timeout: 10000 });
  await fillBtns.nth(index).click();
  const submit = page.getByRole('button', { name: /Login with Demo Account/i });
  await submit.click();
  await page.waitForURL(/\/dashboard/, { timeout: 15000 });
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  // ── 1. Desktop (1366x768) Flow ──
  const ctxA = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const pageA = await ctxA.newPage();

  console.log('1. Demo user A signs in...');
  await loginDemoByIndex(pageA, 0);
  await pageA.waitForLoadState('domcontentloaded');
  await pageA.waitForTimeout(800);

  // Open profile menu & screenshot
  const menuBtn = pageA.locator('#account-menu-trigger');
  await menuBtn.waitFor({ state: 'visible', timeout: 10000 });
  await menuBtn.click();
  await pageA.waitForTimeout(250);
  await pageA.screenshot({ path: path.join(OUT_DIR, 'profile_menu_desktop.png') });
  await menuBtn.click();

  // Check "Change Your Details" button & open wizard Step 7
  const changeBtn = pageA.getByRole('button', { name: /Change Your Details|Continue Your Details|Enter Your Details/i }).first();
  const btnText1 = await changeBtn.textContent();
  console.log('Dashboard button before wizard:', btnText1?.trim());
  await changeBtn.click();
  await pageA.waitForTimeout(500);

  // Jump to Step 7 (Review & Publish)
  const step7Btn = pageA.getByRole('button', { name: /Review/i }).first();
  await step7Btn.waitFor({ state: 'visible', timeout: 10000 });
  await step7Btn.click();
  await pageA.getByRole('button', { name: /Save & Publish/i }).waitFor({ state: 'visible', timeout: 10000 });
  await pageA.waitForTimeout(300);
  await pageA.screenshot({ path: path.join(OUT_DIR, 'wizard_review_desktop.png') });

  // Close wizard if open & sign out, then sign back in to verify remembered state
  const minBtn = pageA.getByRole('button', { name: /Minimise/i }).first();
  if (await minBtn.isVisible().catch(() => false)) {
    await minBtn.click();
  }
  await menuBtn.click();
  await pageA.getByRole('menuitem', { name: /Sign out/i }).click();
  const confirmSignOut = pageA.getByRole('button', { name: /Confirm|Yes, sign out|^Sign out$/i }).last();
  if (await confirmSignOut.isVisible({ timeout: 2000 }).catch(() => false)) {
    await confirmSignOut.click();
  }
  await pageA.waitForURL(/\/($|login)/, { timeout: 10000 });

  await loginDemoByIndex(pageA, 0);
  await pageA.waitForLoadState('domcontentloaded');
  await pageA.waitForTimeout(800);
  const btnText2 = await pageA.getByRole('button', { name: /Change Your Details|Continue Your Details|Enter Your Details/i }).first().textContent();
  console.log('Dashboard button after re-login:', btnText2?.trim());

  // ── 2. Demo user B searches, views profile, sends interest ──
  const ctxB = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const pageB = await ctxB.newPage();
  console.log('2. Demo user B signs in...');
  await loginDemoByIndex(pageB, 5); // opposite gender demo user

  await pageB.goto(`${BASE_URL}/search`, { waitUntil: 'domcontentloaded' });
  await pageB.locator('[role="status"]').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {});
  await pageB.getByRole('link', { name: /View Profile/i }).first().waitFor({ state: 'visible', timeout: 15000 });
  await pageB.waitForTimeout(500);
  await pageB.screenshot({ path: path.join(OUT_DIR, 'search_desktop.png') });

  // Test slow load HeartLoader + Retry
  const slowCtx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const slowPage = await slowCtx.newPage();
  await loginDemoByIndex(slowPage, 5);
  await slowPage.route('**/api/matches**', async (route) => {
    await new Promise((r) => setTimeout(r, 1200));
    await route.continue();
  });
  await slowPage.goto(`${BASE_URL}/matches`);
  await slowPage.waitForSelector('[role="status"]', { timeout: 5000 });
  await slowPage.screenshot({ path: path.join(OUT_DIR, 'heart_loader_desktop.png') });
  await slowCtx.close();

  // Open first profile from Search
  const viewProfileLink = pageB.getByRole('link', { name: /View Profile/i }).first();
  await viewProfileLink.click();
  await pageB.locator('[role="status"]').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {});
  await pageB.waitForTimeout(600);
  await pageB.screenshot({ path: path.join(OUT_DIR, 'profile_desktop.png') });

  // Connections & Messages views
  await pageB.goto(`${BASE_URL}/connections`, { waitUntil: 'domcontentloaded' });
  await pageB.locator('[role="status"]').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {});
  await pageB.waitForTimeout(500);
  await pageB.screenshot({ path: path.join(OUT_DIR, 'connections_desktop.png') });

  await pageB.goto(`${BASE_URL}/messages`, { waitUntil: 'domcontentloaded' });
  await pageB.locator('[role="status"]').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {});
  await pageB.waitForTimeout(600);
  await pageB.screenshot({ path: path.join(OUT_DIR, 'messages_desktop.png') });

  // ── 3. Admin Demo Login & Forbidden/Sidebar Check ──
  const ctxAdmin = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const pageAdmin = await ctxAdmin.newPage();
  console.log('3. Admin login...');
  await pageAdmin.goto(`${BASE_URL}/admin/login`, { waitUntil: 'domcontentloaded' });
  const idInput = pageAdmin.getByPlaceholder(/Enter Admin ID/i);
  await idInput.waitFor({ state: 'visible', timeout: 10000 });
  await idInput.fill(process.env.ADMIN_TEST_ID || 'souvik');
  await pageAdmin.locator('input[type="password"]').first().fill(process.env.ADMIN_TEST_PASS || 'Souvik@2006');
  await pageAdmin.getByRole('button', { name: /Sign In/i }).first().click();
  await pageAdmin.waitForURL(/\/admin\/dashboard/, { timeout: 15000 });
  await pageAdmin.waitForLoadState('domcontentloaded');
  await pageAdmin.waitForTimeout(800);

  const sidebarText = await pageAdmin.locator('aside').textContent();
  if (sidebarText?.includes('Verification Queue') || sidebarText?.includes('CMS & Settings')) {
    throw new Error('Admin sidebar still contains removed items!');
  }
  console.log('Admin sidebar verified: no Verification Queue or CMS & Settings.');
  await pageAdmin.screenshot({ path: path.join(OUT_DIR, 'admin_sidebar_desktop.png') });

  const adminRoutes = [
    '/admin/dashboard',
    '/admin/profiles',
    '/admin/reports',
    '/admin/users',
    '/admin/payments',
    '/admin/support',
    '/admin/audit-logs',
  ];
  for (const r of adminRoutes) {
    await pageAdmin.goto(`${BASE_URL}${r}`, { waitUntil: 'domcontentloaded' });
    await pageAdmin.waitForTimeout(600);
    const bodyText = await pageAdmin.locator('body').textContent();
    if (bodyText?.includes('Forbidden')) {
      throw new Error(`Forbidden error found on ${r}`);
    }
  }
  console.log('All 7 remaining admin pages passed with 0 Forbidden errors.');

  // ── 4. Mobile (390x844) Screenshots ──
  const ctxMob = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageMob = await ctxMob.newPage();
  await loginDemoByIndex(pageMob, 5);
  await pageMob.goto(`${BASE_URL}/search`, { waitUntil: 'domcontentloaded' });
  await pageMob.locator('[role="status"]').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {});
  await pageMob.waitForTimeout(500);
  await pageMob.screenshot({ path: path.join(OUT_DIR, 'search_mobile.png') });

  await pageMob.goto(`${BASE_URL}/connections`, { waitUntil: 'domcontentloaded' });
  await pageMob.waitForTimeout(1000);
  await pageMob.screenshot({ path: path.join(OUT_DIR, 'connections_mobile.png') });

  await pageMob.goto(`${BASE_URL}/messages`, { waitUntil: 'domcontentloaded' });
  await pageMob.waitForTimeout(1000);
  await pageMob.screenshot({ path: path.join(OUT_DIR, 'messages_mobile.png') });

  await ctxA.close();
  await ctxB.close();
  await ctxAdmin.close();
  await ctxMob.close();
  await browser.close();
  console.log(`Part I E2E & screenshots complete in ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
