import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const BASE_URL = 'http://localhost:5173';
const OUT_DIR = 'E:/matrimonial_portal/docs/screenshots/responsive-part7';

const ALL_VIEWPORTS = [
  { name: '320x568', width: 320, height: 568, isMobile: true },
  { name: '360x740', width: 360, height: 740, isMobile: true },
  { name: '390x844', width: 390, height: 844, isMobile: true },
  { name: '768x1024', width: 768, height: 1024, isMobile: false },
  { name: '1366x768', width: 1366, height: 768, isMobile: false },
];

const SHOT_VIEWPORTS = [
  { name: '390x844', width: 390, height: 844 },
  { name: '768x1024', width: 768, height: 1024 },
];

const PUBLIC_PAGES = ['/', '/login', '/dev-login', '/about', '/how-it-works', '/faq', '/privacy', '/terms', '/safety', '/contact', '/admin'];
const PROTECTED_PAGES = ['/dashboard', '/matches', '/search', '/shortlist', '/interests', '/connections', '/plans', '/account'];

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function checkOverflow(page, route, vp) {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(200);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  assert(sw <= vp.width + 1, `${route} at ${vp.name} has horizontal overflow: ${sw} > ${vp.width}`);
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  try {
    // 1. Public pages overflow check across all 5 viewports
    const pubCtx = await browser.newContext();
    const pubPage = await pubCtx.newPage();
    for (const route of PUBLIC_PAGES) {
      for (const vp of ALL_VIEWPORTS) {
        await checkOverflow(pubPage, route, vp);
      }
    }

    // Public screenshots at 390x844 & 768x1024
    for (const vp of SHOT_VIEWPORTS) {
      await pubPage.setViewportSize({ width: vp.width, height: vp.height });
      await pubPage.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      await pubPage.screenshot({ path: path.join(OUT_DIR, `landing_${vp.name}.png`) });

      await pubPage.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
      await pubPage.screenshot({ path: path.join(OUT_DIR, `login_${vp.name}.png`) });

      await pubPage.goto(`${BASE_URL}/dev-login`, { waitUntil: 'networkidle' });
      await pubPage.screenshot({ path: path.join(OUT_DIR, `dev_login_${vp.name}.png`) });
    }
    await pubCtx.close();

    // 2. Signed-in flow via /dev-login
    const authCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const authPage = await authCtx.newPage();
    await authPage.goto(`${BASE_URL}/dev-login`, { waitUntil: 'networkidle' });
    const cbs = authPage.locator('input[type="checkbox"]');
    await cbs.nth(0).check();
    await cbs.nth(1).check();
    await authPage.getByRole('button', { name: /Dev Sign In/i }).click();
    await authPage.waitForURL('**/dashboard', { timeout: 10000 });
    await authPage.waitForTimeout(400);

    // Check BottomNav & Hamburger Menu on 390x844
    const bottomNavVisible = await authPage.locator('nav[aria-label="Mobile Bottom Navigation"]').isVisible();
    assert(bottomNavVisible, 'BottomNav should be visible on 390x844');
    const bottomNavHeight = await authPage.locator('nav[aria-label="Mobile Bottom Navigation"] a').first().evaluate((el) => el.getBoundingClientRect().height);
    assert(bottomNavHeight >= 44, `BottomNav link height < 44px: ${bottomNavHeight}`);

    await authPage.locator('#mobile-menu-trigger').click();
    await authPage.waitForTimeout(200);
    const menuVisible = await authPage.locator('div[aria-label="Mobile Navigation Menu"]').isVisible();
    assert(menuVisible, 'MobileMenu drawer did not open');
    await authPage.getByRole('button', { name: /Close navigation menu/i }).click();
    await authPage.waitForTimeout(150);

    // Protected pages overflow check across all 5 viewports
    for (const route of PROTECTED_PAGES) {
      for (const vp of ALL_VIEWPORTS) {
        await checkOverflow(authPage, route, vp);
      }
    }

    // Screenshots at 390x844 & 768x1024
    for (const vp of SHOT_VIEWPORTS) {
      await authPage.setViewportSize({ width: vp.width, height: vp.height });

      await authPage.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle' });
      await authPage.waitForTimeout(300);
      await authPage.screenshot({ path: path.join(OUT_DIR, `dashboard_${vp.name}.png`) });

      // Open wizard full-screen on 390x844 / drawer on 768x1024
      await authPage.locator('#compact-card-expand-btn').click();
      await authPage.waitForTimeout(350);
      if (vp.width === 390) {
        const wizardRect = await authPage.locator('#details-panel').evaluate((el) => {
          const r = el.getBoundingClientRect();
          return { width: r.width, height: r.height };
        });
        assert(wizardRect.width >= 388 && wizardRect.height >= 800, `Wizard not full-screen on 390x844: ${JSON.stringify(wizardRect)}`);
      }
      await authPage.screenshot({ path: path.join(OUT_DIR, `wizard_step1_${vp.name}.png`) });

      await authPage.locator('#card-minimise-btn').click();
      await authPage.waitForTimeout(200);

      for (const [name, route] of [
        ['matches', '/matches'],
        ['search', '/search'],
        ['interests', '/interests'],
        ['connections', '/connections'],
        ['plans', '/plans'],
        ['account', '/account'],
      ]) {
        await authPage.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
        await authPage.waitForTimeout(250);
        if (name === 'search' && vp.width === 390) {
          await authPage.getByRole('button', { name: /Advanced Filters/i }).click();
          await authPage.waitForTimeout(250);
          await authPage.screenshot({ path: path.join(OUT_DIR, `search_filters_${vp.name}.png`) });
          await authPage.getByRole('button', { name: /Close Advanced Filters/i }).click();
        } else {
          await authPage.screenshot({ path: path.join(OUT_DIR, `${name}_${vp.name}.png`) });
        }
      }
    }

    await authCtx.close();
    console.log('All Part 7 Playwright responsive checks & screenshots passed!');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
