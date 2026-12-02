import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const BASE_URL = 'http://localhost:5173';
const OUT_DIR = 'E:/matrimonial_portal/docs/screenshots/mobile-fix';

const MOBILE_VIEWPORTS = [
  { name: '360x740', width: 360, height: 740 },
  { name: '390x844', width: 390, height: 844 },
  { name: '430x932', width: 430, height: 932 },
  { name: '440x956', width: 440, height: 956 },
  { name: '844x390', width: 844, height: 390 },
];

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function authPageWaitAndShot(page, vpName, outDir) {
  await page.locator('#mobile-compact-card-expand-btn').click();
  await page.locator('h2:has-text("Complete your profile")').waitFor({ timeout: 15000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, `wizard_step1_${vpName}.png`) });
  await page.locator('#card-minimise-btn').click();
  await page.waitForTimeout(200);
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  try {
    // 1. Landing signed-out across mobile viewports + 1366x768 desktop
    {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();

      for (const vp of [...MOBILE_VIEWPORTS, { name: '1366x768', width: 1366, height: 768 }]) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
        await page.waitForTimeout(300);

        const metrics = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          scrollHeight: document.documentElement.scrollHeight,
          innerHeight: window.innerHeight,
        }));
        assert(
          metrics.scrollWidth <= metrics.innerWidth + 1,
          `Landing ${vp.name} horizontal overflow: ${metrics.scrollWidth} > ${metrics.innerWidth}`
        );
        if (vp.name === '1366x768') {
          assert(
            metrics.scrollHeight <= metrics.innerHeight,
            `Desktop 1366x768 vertical overflow: ${metrics.scrollHeight} > ${metrics.innerHeight}`
          );
        }
        if (vp.name === '390x844' || vp.name === '440x956') {
          await page.screenshot({ path: path.join(OUT_DIR, `landing_signed_out_${vp.name}.png`) });
        }
      }
      await ctx.close();
    }

    // 2. Signed-in flow via /dev-login -> Dashboard -> Hamburger -> Profile Sheet -> Wizard -> Landing Signed In -> Sign Out
    for (const vp of [
      { name: '390x844', width: 390, height: 844 },
      { name: '440x956', width: 440, height: 956 },
    ]) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();

      await page.goto(`${BASE_URL}/dev-login`, { waitUntil: 'networkidle' });
      const cbs = page.locator('input[type="checkbox"]');
      await cbs.nth(0).check();
      await cbs.nth(1).check();
      await page.getByRole('button', { name: /Dev Sign In/i }).click();
      await page.waitForURL('**/dashboard', { timeout: 10000 });
      await page.waitForTimeout(450);

      // Dashboard overflow & banner check
      const dashMetrics = await page.evaluate(() => {
        const banner = document.querySelector('img[alt*="Marriage is not about age"]');
        const r = banner?.getBoundingClientRect();
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          bannerWidth: r?.width || 0,
          bannerHeight: r?.height || 0,
        };
      });
      assert(dashMetrics.scrollWidth <= dashMetrics.innerWidth + 1, `Dashboard ${vp.name} overflow`);
      assert(dashMetrics.bannerWidth >= vp.width - 2 && dashMetrics.bannerHeight > 250, `Dashboard ${vp.name} banner too small: ${JSON.stringify(dashMetrics)}`);
      await page.screenshot({ path: path.join(OUT_DIR, `dashboard_${vp.name}.png`) });

      // Hamburger menu open screenshot
      await page.locator('#mobile-menu-trigger').click();
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(OUT_DIR, `hamburger_${vp.name}.png`) });
      await page.getByRole('button', { name: /Close navigation menu/i }).click();
      await page.waitForTimeout(200);

      // Profile sheet from BottomNav
      await page.locator('#bottom-nav-profile-btn').click();
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(OUT_DIR, `profile_sheet_${vp.name}.png`) });
      await page.getByRole('button', { name: /Close Profile & Account/i }).click();
      await page.waitForTimeout(200);

      // Wizard Step 1 full-screen
      await authPageWaitAndShot(page, vp.name, OUT_DIR);

      // Landing page while signed in
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(300);
      const signedInLanding = await page.evaluate(() => ({
        headerSignOut: !!document.querySelector('#mobile-header-signout-btn'),
        notYouBtn: !!document.querySelector('#hero-not-you-signout'),
      }));
      assert(signedInLanding.headerSignOut && signedInLanding.notYouBtn, `Landing ${vp.name} missing signed-in sign-out controls`);
      await page.screenshot({ path: path.join(OUT_DIR, `landing_signed_in_${vp.name}.png`) });

      // Tap Sign out -> Confirm Dialog -> Confirm -> Redirected to / signed out -> Back button check
      await page.locator('#mobile-header-signout-btn').click();
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(OUT_DIR, `signout_confirm_${vp.name}.png`) });
      await page.getByRole('dialog').getByRole('button', { name: /^Sign out$/i }).click();
      await page.waitForURL((u) => u.pathname === '/' && u.searchParams.get('signedOut') === '1', { timeout: 10000 });
      await page.waitForTimeout(300);

      const signedOutText = await page.evaluate(() => document.body.innerText);
      assert(signedOutText.includes('You have been signed out.'), 'Missing signed-out notice');
      assert(signedOutText.includes('Sign In'), 'Signed-out landing should show Sign In');

      // Visiting /dashboard while signed out redirects to /login
      await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle' });
      assert(new URL(page.url()).pathname === '/login', `Expected /login when visiting /dashboard signed out, got ${page.url()}`);

      await ctx.close();
    }

    console.log('All mobile-fix Playwright checks & screenshots passed!');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
