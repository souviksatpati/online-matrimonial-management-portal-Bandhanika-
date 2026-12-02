import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const OUT_DIR = 'E:/matrimonial_portal/docs/screenshots/ui-cleanup';
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

const VIEWPORTS = [
  { name: '1366x768', width: 1366, height: 768, isDesktop: true },
  { name: '390x844', width: 390, height: 844, isDesktop: false },
];

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  try {
    // 1. Landing page (signed out)
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(350);

      const metrics = await page.evaluate(() => ({
        scrollHeight: document.documentElement.scrollHeight,
        innerHeight: window.innerHeight,
        bodyText: document.body.innerText,
        checkboxes: document.querySelectorAll('input[type="checkbox"]').length,
        heroBtnHref: document.querySelector('#hero-primary-btn')?.getAttribute('href'),
        heroBtnHeight: document.querySelector('#hero-primary-btn')?.getBoundingClientRect().height || 0,
        headerBtnHref: document.querySelector('#header-action-btn')?.getAttribute('href'),
        logoHref: document.querySelector('header a')?.getAttribute('href'),
        logoAlt: document.querySelector('header a img')?.getAttribute('alt'),
      }));

      if (vp.isDesktop) {
        assert(metrics.scrollHeight <= metrics.innerHeight, `Landing ${vp.name} scrolled vertically: ${metrics.scrollHeight} > ${metrics.innerHeight}`);
      }
      assert(metrics.checkboxes === 0, `Landing ${vp.name} should have 0 checkboxes`);
      assert(!metrics.bodyText.includes('Continue with Google'), 'Landing should not show Continue with Google');
      assert(!metrics.bodyText.includes('Dev Sign In'), 'Landing should not show Dev Sign In');
      assert(!/\bRegister\b/i.test(metrics.bodyText), 'Landing should not contain Register');
      assert(metrics.heroBtnHref === '/login', `Hero CTA should link to /login, got ${metrics.heroBtnHref}`);
      assert(metrics.heroBtnHeight >= 52, `Hero CTA height should be >= 52px, got ${metrics.heroBtnHeight}`);
      assert(metrics.headerBtnHref === '/login', `Header Sign In should link to /login, got ${metrics.headerBtnHref}`);
      assert(metrics.logoHref === '/', `Landing logo should link to /, got ${metrics.logoHref}`);
      assert(metrics.logoAlt === 'Bandhanika, go to home page', `Landing logo alt mismatch: ${metrics.logoAlt}`);

      await page.screenshot({ path: path.join(OUT_DIR, `landing_signed_out_${vp.name}.png`) });
      await ctx.close();
    }

    // 2. /register redirects to /login + /login checks
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();

      await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle' });
      assert(new URL(page.url()).pathname === '/login', `/register did not redirect to /login: ${page.url()}`);

      const loginCheck = await page.evaluate(() => {
        const header = document.querySelector('header');
        const logoImg = header?.querySelector('img');
        const logoRect = logoImg?.getBoundingClientRect();
        const headerLinks = Array.from(header?.querySelectorAll('a,button') || []).map((el) => el.textContent?.trim());
        return {
          bodyText: document.body.innerText,
          checkboxes: document.querySelectorAll('input[type="checkbox"]').length,
          logoHref: header?.querySelector('a')?.getAttribute('href'),
          logoAlt: logoImg?.getAttribute('alt'),
          logoTop: logoRect ? logoRect.top : -1,
          headerLinks,
        };
      });

      assert(loginCheck.bodyText.includes('Sign in to Bandhanika'), '/login missing title');
      assert(loginCheck.bodyText.includes('Continue with Google'), '/login missing Continue with Google');
      assert(loginCheck.checkboxes === 2, `/login should have 2 checkboxes, got ${loginCheck.checkboxes}`);
      assert(!loginCheck.bodyText.includes('Dev Sign In'), '/login must not show Dev Sign In');
      assert(!loginCheck.bodyText.includes('Development sign-in'), '/login must not show Development sign-in');
      assert(!loginCheck.headerLinks.some((t) => t === 'Register' || t === 'Sign In'), `/login header has forbidden links: ${loginCheck.headerLinks.join(', ')}`);
      assert(loginCheck.logoHref === '/', `/login header logo should link to /, got ${loginCheck.logoHref}`);
      assert(loginCheck.logoTop >= 4, `/login logo top clipped: ${loginCheck.logoTop}`);

      await page.screenshot({ path: path.join(OUT_DIR, `login_${vp.name}.png`) });
      await ctx.close();
    }

    // 3. /dev-login screenshots + sign in + check landing while signed in + logo links across signed-in/public pages
    {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/dev-login`, { waitUntil: 'networkidle' });
      await page.getByText(/Development testing only/i).waitFor({ timeout: 5000 });
      await page.waitForTimeout(200);

      const devText = await page.evaluate(() => document.body.innerText);
      assert(/Development testing only/i.test(devText), `/dev-login missing banner, got: ${devText}`);
      await page.screenshot({ path: path.join(OUT_DIR, 'dev_login_1366x768.png') });

      const checkboxes = page.locator('input[type="checkbox"]');
      await checkboxes.nth(0).check();
      await checkboxes.nth(1).check();
      const select = page.locator('select[aria-label="Development sign-in user"]');
      const roshniVal = await select.locator('option', { hasText: 'Roshni Sen' }).getAttribute('value');
      assert(roshniVal, 'Roshni Sen not found in /dev-login dropdown');
      await select.selectOption(roshniVal);
      await page.getByRole('button', { name: /Dev Sign In/i }).click();
      await page.waitForURL('**/dashboard', { timeout: 10000 });
      await page.waitForTimeout(500);

      // Check logo on signed-in & public pages
      const pagesToCheckLogo = [
        '/dashboard',
        '/account',
        '/matches',
        '/search',
        '/shortlist',
        '/interests',
        '/connections',
        '/plans',
        '/privacy',
        '/terms',
        '/about',
      ];
      for (const p of pagesToCheckLogo) {
        await page.goto(`${BASE_URL}${p}`, { waitUntil: 'networkidle' });
        const logoInfo = await page.evaluate(() => {
          const a = document.querySelector('header a');
          const img = a?.querySelector('img');
          return {
            href: a?.getAttribute('href'),
            alt: img?.getAttribute('alt'),
          };
        });
        assert(logoInfo.href === '/', `${p} logo should link to /, got ${logoInfo.href}`);
        assert(logoInfo.alt === 'Bandhanika, go to home page', `${p} logo alt mismatch: ${logoInfo.alt}`);
      }

      // Check landing page while signed in at 1366x768 and 390x844
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
        await page.waitForTimeout(400);
        assert(new URL(page.url()).pathname === '/', `Signed-in user was redirected away from /: ${page.url()}`);

        const signedInLanding = await page.evaluate(() => ({
          heroText: document.querySelector('#hero-primary-btn')?.textContent?.trim(),
          heroHref: document.querySelector('#hero-primary-btn')?.getAttribute('href'),
          headerText: document.querySelector('#header-action-btn')?.textContent?.trim(),
          headerHref: document.querySelector('#header-action-btn')?.getAttribute('href'),
        }));
        assert(signedInLanding.heroText === 'Go to Dashboard' && signedInLanding.heroHref === '/dashboard', `Signed-in hero CTA mismatch: ${JSON.stringify(signedInLanding)}`);
        assert(signedInLanding.headerText === 'Go to Dashboard' && signedInLanding.headerHref === '/dashboard', `Signed-in header CTA mismatch: ${JSON.stringify(signedInLanding)}`);

        await page.screenshot({ path: path.join(OUT_DIR, `landing_signed_in_${vp.name}.png`) });
      }

      await ctx.close();
    }

    // 4. /dev-login mobile screenshot
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/dev-login`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(350);
      await page.screenshot({ path: path.join(OUT_DIR, 'dev_login_390x844.png') });
      await ctx.close();
    }

    console.log('All UI cleanup Playwright checks & screenshots passed!');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
