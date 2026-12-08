import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';
const OUT_DIR = path.resolve('docs/screenshots/final');

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  const viewports = [
    { name: 'desktop', width: 1366, height: 768 },
    { name: 'mobile', width: 390, height: 844 },
  ];

  for (const vp of viewports) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await context.newPage();

    // 1. Landing page
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(OUT_DIR, `landing_${vp.name}.png`), fullPage: false });
    if (vp.name === 'desktop') {
      const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
      const clientHeight = await page.evaluate(() => document.documentElement.clientHeight);
      console.log(`Landing desktop scrollHeight=${scrollHeight}, clientHeight=${clientHeight}`);
    }

    // 2. /login with demo-credentials panel open (when DEMO_LOGIN_ENABLED=true)
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    const demoToggle = page.getByRole('button', { name: /Use demo credentials/i });
    if (await demoToggle.isVisible().catch(() => false)) {
      await demoToggle.click();
      await page.waitForTimeout(400);
    }
    await page.screenshot({ path: path.join(OUT_DIR, `login_${vp.name}.png`), fullPage: true });

    // 3. /admin/login
    await page.goto(`${BASE_URL}/admin/login`, { waitUntil: 'networkidle' });
    const adminDemoToggle = page.getByRole('button', { name: /Use demo admin credentials/i });
    if (await adminDemoToggle.isVisible().catch(() => false)) {
      await adminDemoToggle.click();
      await page.waitForTimeout(400);
    }
    await page.screenshot({ path: path.join(OUT_DIR, `admin_login_${vp.name}.png`), fullPage: true });

    await context.close();
  }

  await browser.close();
  console.log(`Saved Part J screenshots to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
