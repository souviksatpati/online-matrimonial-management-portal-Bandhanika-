import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const BASE_URL = process.env.BASE_URL || 'https://bandhanika.vercel.app';
const OUT_DIR = path.resolve('docs/screenshots/part_5_live');

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  for (const vp of [
    { name: 'desktop', width: 1366, height: 768 },
    { name: 'mobile', width: 390, height: 844 },
  ]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await ctx.newPage();

    // 1. Landing page
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(OUT_DIR, `landing_${vp.name}.png`) });

    // 2. /login collapsed (verify 0 errors on load & 2 checkboxes)
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
    await page.locator('input[type="checkbox"]').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForTimeout(1000);
    const cbCount = await page.locator('input[type="checkbox"]').count();
    const alertsOnLoad = await page.locator('[role="alert"]').allTextContents();
    if (cbCount !== 2) {
      throw new Error(`Expected 2 consent checkboxes on /login, found ${cbCount}`);
    }
    if (alertsOnLoad.length > 0) {
      throw new Error(`Unexpected alert shown on /login load: ${alertsOnLoad.join(' | ')}`);
    }
    await page.screenshot({ path: path.join(OUT_DIR, `login_closed_${vp.name}.png`), fullPage: true });

    // 3. /login with email expander open
    await page.getByRole('button', { name: /Sign in with email & password/i }).click();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT_DIR, `login_email_open_${vp.name}.png`), fullPage: true });

    // 4. /admin/login
    await page.goto(`${BASE_URL}/admin/login`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(OUT_DIR, `admin_login_${vp.name}.png`), fullPage: true });

    await ctx.close();
  }

  await browser.close();
  console.log(`Live Part 5 verification & screenshots complete in ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
