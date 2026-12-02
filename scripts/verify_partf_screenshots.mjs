import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const OUT_DIR = 'E:/matrimonial_portal/docs/screenshots/partf';
const BASE_URL = 'http://localhost:5173';

const VIEWPORTS = [
  { name: '1366x768', width: 1366, height: 768, isDesktop: true },
  { name: '1536x864', width: 1536, height: 864, isDesktop: true },
  { name: '1920x1080', width: 1920, height: 1080, isDesktop: true },
  { name: '390x844', width: 390, height: 844, isDesktop: false },
];

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  try {
    // 1. Landing Page across all 4 viewports + Sign-In Modal
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(400);

      const metrics = await page.evaluate(() => ({
        scrollHeight: document.documentElement.scrollHeight,
        innerHeight: window.innerHeight,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      console.log(`Landing ${vp.name}:`, metrics);
      if (vp.isDesktop && metrics.scrollHeight > metrics.innerHeight) {
        throw new Error(`Desktop ${vp.name} overflows vertically: ${metrics.scrollHeight} > ${metrics.innerHeight}`);
      }

      await page.screenshot({ path: path.join(OUT_DIR, `landing_${vp.name}.png`) });
      await ctx.close();
    }

    // 2. Sign-In Card (/login) at 1366x768 & 390x844
    for (const vp of [VIEWPORTS[0], VIEWPORTS[3]]) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUT_DIR, `signin_card_${vp.name}.png`) });
      await ctx.close();
    }

    // 3. Dashboard BEFORE Details (Blank New User) & Right-Side Wizard Drawer
    {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/dev-login`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(400);

      const checkboxes = page.locator('input[type="checkbox"]');
      await checkboxes.nth(0).check();
      await checkboxes.nth(1).check();
      await page.locator('select[aria-label="Development sign-in user"]').selectOption('blank_new_user');
      await page.getByRole('button', { name: /Dev Sign In/i }).click();
      await page.waitForURL('**/dashboard', { timeout: 10000 });
      await page.waitForTimeout(700);

      const beforeText = await page.locator('#compact-card-expand-btn').innerText();
      console.log('Dashboard BEFORE details button:', beforeText);
      await page.screenshot({ path: path.join(OUT_DIR, 'dashboard_before_details_1366x768.png') });

      // Open right-side wizard drawer
      await page.locator('#compact-card-expand-btn').click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(OUT_DIR, 'dashboard_wizard_drawer_1366x768.png') });
      await ctx.close();
    }

    // 4. Dashboard AFTER Details (Returning Active Demo User -> ONLY "Change Your Details")
    {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/dev-login`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(400);

      const checkboxes = page.locator('input[type="checkbox"]');
      await checkboxes.nth(0).check();
      await checkboxes.nth(1).check();
      // Pick Roshni Sen (first demo woman)
      const select = page.locator('select[aria-label="Development sign-in user"]');
      const roshniVal = await select.locator('option', { hasText: 'Roshni Sen' }).getAttribute('value');
      if (!roshniVal) throw new Error('Roshni Sen not found in Dev Sign-In dropdown');
      await select.selectOption(roshniVal);
      await page.getByRole('button', { name: /Dev Sign In/i }).click();
      await page.waitForURL('**/dashboard', { timeout: 10000 });
      await page.waitForTimeout(800);

      const afterCardBtn = await page.locator('#compact-card-expand-btn').innerText();
      const afterHeaderBtn = await page.locator('#header-enter-details-btn').innerText();
      console.log('Dashboard AFTER details card:', afterCardBtn, '| header:', afterHeaderBtn);
      if (!afterCardBtn.includes('Change Your Details') || !afterHeaderBtn.includes('Change Your Details')) {
        throw new Error(`Expected 'Change Your Details', got card='${afterCardBtn}', header='${afterHeaderBtn}'`);
      }
      await page.screenshot({ path: path.join(OUT_DIR, 'dashboard_after_details_1366x768.png') });
      await ctx.close();
    }

    console.log('All Part F Playwright checks & screenshots passed!');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
