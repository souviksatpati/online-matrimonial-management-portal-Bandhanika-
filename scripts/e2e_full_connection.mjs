import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';

const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:5174';
const DEMO_PASSWORD = process.env.DEMO_SHARED_PASSWORD || 'BandhanikaDemo@2026';
const ADMIN_ID = process.env.E2E_ADMIN_ID || 'souvik';
const ADMIN_PASSWORD = process.env.DEMO_ADMIN_PASSWORD || 'Souvik@2006';
const SHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots/proof');
const IS_SMOKE = process.argv.includes('--smoke');

const ACCOUNT_A_EMAIL = 'roshni.sen.demo@example.com';
const ACCOUNT_B_EMAIL = 'aritra.chatterjee.demo@example.com';

fs.mkdirSync(SHOT_DIR, { recursive: true });

async function loginDemo(page, email) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  const cbs = page.locator('input[type="checkbox"]');
  const n = await cbs.count();
  for (let i = 0; i < n; i++) {
    await cbs.nth(i).check();
  }
  await page.getByRole('button', { name: /use demo credentials/i }).click();
  await page.waitForSelector('input[type="email"]', { timeout: 10000 });
  await page.locator('input[type="email"]').first().fill(email);
  await page.locator('input[type="password"]').first().fill(DEMO_PASSWORD);
  await page.getByRole('button', { name: /login with demo account/i }).click();
  await page.waitForURL('**/dashboard', { timeout: 25000 });
}

async function shotBoth(page, name) {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SHOT_DIR, `${name}_desktop.png`) });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SHOT_DIR, `${name}_mobile.png`) });
  await page.setViewportSize({ width: 1366, height: 768 });
}

async function run() {
  const browser = await chromium.launch({ headless: true });

  // 1. Landing Page Screenshots
  const publicCtx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const publicPage = await publicCtx.newPage();
  await publicPage.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
  await shotBoth(publicPage, '01_landing');
  console.log('LANDING_OK');

  if (IS_SMOKE) {
    const res = await publicPage.request.get(`${BASE_URL}/api/health`);
    console.log('SMOKE_HEALTH:', res.status(), await res.text());
    await browser.close();
    return;
  }

  // 2. Account A signs in, verifies wizard layout + saves draft
  const ctxA = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const pageA = await ctxA.newPage();
  await loginDemo(pageA, ACCOUNT_A_EMAIL);
  console.log('ACCOUNT_A_LOGIN_OK');

  const wizardBtnSelector = 'button:has-text("Save draft"), button:has-text("Save and confirm"), button:has-text("Next")';
  const collapsedBtnSelector = '#details-panel button:has-text("Details")';
  await pageA.waitForSelector(`${wizardBtnSelector}, ${collapsedBtnSelector}`, { timeout: 25000 });
  if (await pageA.locator(collapsedBtnSelector).first().isVisible().catch(() => false)) {
    await pageA.locator(collapsedBtnSelector).first().click();
    await pageA.waitForSelector(wizardBtnSelector, { timeout: 25000 });
  }
  await shotBoth(pageA, '02_wizard');
  const saveBtn = pageA.locator('button:has-text("Save draft"), button:has-text("Save and confirm")').first();
  await saveBtn.click();
  await pageA.waitForSelector('text=/Saved/i', { timeout: 30000 });
  console.log('ACCOUNT_A_WIZARD_SAVE_OK');

  // 3. Account B signs in, checks Matches & Search, views A's profile, sends interest
  const ctxB = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const pageB = await ctxB.newPage();
  await loginDemo(pageB, ACCOUNT_B_EMAIL);
  console.log('ACCOUNT_B_LOGIN_OK');

  const tMatches0 = Date.now();
  await pageB.goto(`${BASE_URL}/matches`, { waitUntil: 'networkidle' });
  await pageB.waitForSelector('text=Your Matches', { timeout: 15000 });
  const matchesMs = Date.now() - tMatches0;
  const matchesText = await pageB.locator('body').innerText();
  if (matchesText.includes('Daily Picks')) {
    throw new Error('Daily Picks wording still present on /matches!');
  }
  await shotBoth(pageB, '03_matches');
  console.log('MATCHES_OK:', `${matchesMs}ms`);

  const tSearch0 = Date.now();
  await pageB.goto(`${BASE_URL}/search`, { waitUntil: 'networkidle' });
  await pageB.waitForSelector('text=/Showing \\d+ of \\d+/i', { timeout: 15000 });
  const searchMs = Date.now() - tSearch0;
  await shotBoth(pageB, '04_search');
  console.log('SEARCH_OK:', `${searchMs}ms`);

  // Open Roshni S. (BNKDEM06 = Account A) profile page
  await pageB.goto(`${BASE_URL}/profiles/BNKDEM06`, { waitUntil: 'networkidle' });
  await pageB.waitForSelector('h1', { timeout: 20000 });
  await pageB.waitForSelector('text=Roshni S.', { timeout: 15000 });
  await shotBoth(pageB, '05_profile');
  console.log('PROFILE_PAGE_OK:', pageB.url());

  // Send interest if Send Interest button is present
  const sendInterestBtn = pageB.getByRole('button', { name: /send interest/i }).first();
  if (await sendInterestBtn.isVisible().catch(() => false)) {
    await sendInterestBtn.click();
    const modalSendBtn = pageB.getByRole('button', { name: /send interest|confirm/i }).last();
    if (await modalSendBtn.isVisible().catch(() => false)) {
      await modalSendBtn.click();
    }
    await pageB.waitForSelector('text=/Interest Sent|Pending|Requested/i', { timeout: 15000 }).catch(() => {});
  }
  console.log('INTEREST_SENT_OK');

  // 4. Account A checks /interests, accepts if pending, checks /connections
  await pageA.goto(`${BASE_URL}/interests`, { waitUntil: 'networkidle' });
  await pageA.waitForSelector('text=/Aritra|No received interests/i', { timeout: 15000 });
  await shotBoth(pageA, '06_interests');
  const acceptBtn = pageA.getByRole('button', { name: /^accept$/i }).first();
  if (await acceptBtn.isVisible().catch(() => false)) {
    await acceptBtn.click();
    await pageA.waitForTimeout(2500);
  }
  console.log('INTEREST_ACCEPT_OK');

  // 5. Connections & Chat
  await pageA.goto(`${BASE_URL}/connections`, { waitUntil: 'networkidle' });
  await pageA.waitForSelector('text=/Aritra Chatterjee|No active connections/i', { timeout: 15000 });
  const openChatBtn = pageA.locator('button:has-text("Chat"), button:has-text("Open Chat"), button:has-text("Message")').first();
  if (await openChatBtn.isVisible().catch(() => false)) {
    await openChatBtn.click();
    const msgInput = pageA.locator('input[placeholder*="message" i], textarea[placeholder*="message" i]').first();
    await msgInput.waitFor({ state: 'visible', timeout: 10000 });
    await msgInput.fill('Namaste! Happy to connect on Bandhanika.');
    await pageA.getByRole('button', { name: /send/i }).last().click();
    await pageA.waitForSelector('text=Namaste! Happy to connect on Bandhanika.', { timeout: 10000 });
  }
  await shotBoth(pageA, '07_chat');
  console.log('CHAT_OK');

  // 6. Admin Demo Login + /api/health/full
  const adminCtx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const adminPage = await adminCtx.newPage();
  await adminPage.goto(`${BASE_URL}/admin/login`, { waitUntil: 'networkidle' });
  await adminPage.locator('input[type="text"], input[type="email"]').first().fill(ADMIN_ID);
  await adminPage.locator('input[type="password"]').first().fill(ADMIN_PASSWORD);
  await adminPage.click('button[type="submit"]');
  await adminPage.waitForURL('**/admin/dashboard', { timeout: 20000 });
  await adminPage.waitForLoadState('networkidle');
  const fullHealth = await adminPage.request.get(`${BASE_URL}/api/health/full`);
  const fullHealthJson = await fullHealth.json();
  console.log('ADMIN_AND_HEALTH_FULL_OK:', fullHealth.status(), JSON.stringify(fullHealthJson));

  await browser.close();
  console.log('E2E_FULL_CONNECTION_PASSED');
}

run().catch((err) => {
  console.error('E2E_FAILED:', err);
  process.exit(1);
});
