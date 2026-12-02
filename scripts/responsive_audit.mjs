import { chromium } from 'playwright';
import fs from 'node:fs/promises';

const BASE_URL = 'http://localhost:5173';
const VIEWPORTS = [
  { name: '360x740', width: 360, height: 740, isMobile: true },
  { name: '390x844', width: 390, height: 844, isMobile: true },
  { name: '768x1024', width: 768, height: 1024, isMobile: false },
  { name: '1366x768', width: 1366, height: 768, isMobile: false },
];

const PUBLIC_PAGES = [
  '/',
  '/login',
  '/dev-login',
  '/about',
  '/how-it-works',
  '/success-stories',
  '/contact',
  '/faq',
  '/privacy',
  '/terms',
  '/safety',
  '/grievance',
  '/help',
  '/admin',
];

const PROTECTED_PAGES = [
  '/dashboard',
  '/matches',
  '/search',
  '/shortlist',
  '/interests',
  '/connections',
  '/notifications',
  '/plans',
  '/payment-history',
  '/account',
  '/verification',
  '/family-access',
  '/settings/privacy',
  '/settings/notifications',
  '/settings/account',
  '/settings/blocked',
];

async function auditPage(page, route, vp) {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(250);

  return page.evaluate(({ isMobile }) => {
    const sw = document.documentElement.scrollWidth;
    const iw = window.innerWidth;
    const issues = [];

    if (sw > iw + 1) {
      issues.push(`Horizontal overflow: scrollWidth=${sw} > innerWidth=${iw}`);
    }

    let tinyTargets = 0;
    let clippedControls = 0;
    let smallInputs = 0;

    const interactives = document.querySelectorAll('a, button, input, select, textarea, [role="button"]');
    interactives.forEach((el) => {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      if (rect.right > iw + 2 || rect.left < -2) {
        clippedControls++;
      }

      if (isMobile && (rect.height < 44 || rect.width < 44)) {
        // Ignore inline prose links inside paragraphs
        const inProse = el.tagName === 'A' && el.closest('p, li');
        if (!inProse) {
          tinyTargets++;
        }
      }

      if (isMobile && ['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName)) {
        const type = el.getAttribute('type');
        if (type !== 'checkbox' && type !== 'radio') {
          const fsPx = parseFloat(style.fontSize || '0');
          if (fsPx > 0 && fsPx < 16) smallInputs++;
        }
      }
    });

    if (tinyTargets > 0) issues.push(`${tinyTargets} tap targets < 44x44px`);
    if (clippedControls > 0) issues.push(`${clippedControls} clipped/off-screen controls`);
    if (smallInputs > 0) issues.push(`${smallInputs} form inputs with font-size < 16px (iOS zoom risk)`);

    // Check body text size
    const ps = Array.from(document.querySelectorAll('p')).slice(0, 10);
    let tinyText = 0;
    if (isMobile) {
      ps.forEach((p) => {
        const r = p.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        const fsPx = parseFloat(getComputedStyle(p).fontSize || '16');
        if (fsPx < 14) tinyText++;
      });
    }
    if (tinyText > 0) issues.push(`${tinyText} paragraphs with font-size < 14px`);

    return {
      url: window.location.pathname,
      issues,
    };
  }, { isMobile: vp.isMobile });
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const results = {};

  try {
    // Public pages
    const pubCtx = await browser.newContext();
    const pubPage = await pubCtx.newPage();
    for (const route of PUBLIC_PAGES) {
      results[route] = {};
      for (const vp of VIEWPORTS) {
        const res = await auditPage(pubPage, route, vp);
        results[route][vp.name] = res.issues;
      }
    }
    await pubCtx.close();

    // Protected pages (sign in via /dev-login)
    const authCtx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const authPage = await authCtx.newPage();
    await authPage.goto(`${BASE_URL}/dev-login`, { waitUntil: 'networkidle' });
    const cbs = authPage.locator('input[type="checkbox"]');
    if ((await cbs.count()) >= 2) {
      await cbs.nth(0).check();
      await cbs.nth(1).check();
      await authPage.getByRole('button', { name: /Dev Sign In/i }).click();
      await authPage.waitForURL('**/dashboard', { timeout: 10000 });
    }

    for (const route of PROTECTED_PAGES) {
      results[route] = {};
      for (const vp of VIEWPORTS) {
        const res = await auditPage(authPage, route, vp);
        results[route][vp.name] = res.issues;
      }
    }
    await authCtx.close();

    // Build concise markdown report
    const lines = [
      '# Responsive Audit (Part 0)',
      '',
      'Automated Playwright audit across `360x740`, `390x844`, `768x1024`, and `1366x768`.',
      '',
    ];
    for (const [route, vpMap] of Object.entries(results)) {
      lines.push(`## \`${route}\``);
      for (const [vpName, issues] of Object.entries(vpMap)) {
        if (issues.length === 0) {
          lines.push(`- **${vpName}:** OK`);
        } else {
          lines.push(`- **${vpName}:** ${issues.join('; ')}`);
        }
      }
      lines.push('');
    }

    await fs.writeFile('E:/matrimonial_portal/docs/RESPONSIVE_AUDIT.md', lines.join('\n'), 'utf8');
    console.log('Audit written to docs/RESPONSIVE_AUDIT.md');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
