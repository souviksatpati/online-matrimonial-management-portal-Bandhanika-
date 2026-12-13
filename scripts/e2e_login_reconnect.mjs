import { chromium } from 'playwright';

const BASE_URL = process.env.BASE_URL || 'http://localhost:5174';

async function main() {
  const browser = await chromium.launch({ headless: true });

  // 1. Signed-out visitor on /login sees NO error and NO "Reconnecting..."
  // Even if /api/bootstrap fails with 503 on /login!
  const ctx1 = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page1 = await ctx1.newPage();
  await page1.route('**/api/bootstrap', (route) =>
    route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":{"message":"booting"}}' })
  );
  await page1.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
  await page1.locator('input[type="checkbox"]').first().waitFor({ state: 'visible', timeout: 10000 });
  await page1.waitForTimeout(1200);

  const alerts = await page1.locator('[role="alert"]').allTextContents();
  const reconnectingVisible = await page1.getByText('Reconnecting...').isVisible().catch(() => false);
  if (alerts.length > 0) throw new Error(`Expected 0 alerts on /login, got: ${alerts.join(' | ')}`);
  if (reconnectingVisible) throw new Error('Reconnecting banner must NOT appear on /login!');
  console.log('1. Signed-out /login check passed: 0 alerts, 0 Reconnecting banner.');
  await ctx1.close();

  // 2. Signed-in user + simulated API outage -> Reconnecting... appears, stays signed in, recovers!
  const ctx2 = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page2 = await ctx2.newPage();
  await page2.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
  await page2.locator('input[type="checkbox"]').first().waitFor({ state: 'visible', timeout: 10000 });
  const cbs = page2.locator('input[type="checkbox"]');
  await cbs.nth(0).check();
  await cbs.nth(1).check();

  // Sign in via email & password or demo credentials
  const demoToggle = page2.getByRole('button', { name: /Use demo credentials/i });
  if (await demoToggle.isVisible().catch(() => false)) {
    await demoToggle.click();
    await page2.getByRole('button', { name: /^fill$/i }).first().waitFor({ state: 'visible', timeout: 10000 });
    await page2.getByRole('button', { name: /^fill$/i }).first().click();
    await page2.getByRole('button', { name: /Login with Demo Account/i }).click();
    await page2.waitForURL(/\/dashboard/, { timeout: 15000 });

    // Simulate API outage on refresh / background check
    let failMode = true;
    await page2.route('**/api/bootstrap', (route) => {
      if (failMode) return route.fulfill({ status: 503, body: '{}' });
      return route.continue();
    });
    await page2.route('**/api/health', (route) => {
      if (failMode) return route.fulfill({ status: 503, body: '{}' });
      return route.continue();
    });

    await page2.reload({ waitUntil: 'domcontentloaded' });
    const hint = await page2.evaluate(() => localStorage.getItem('bandhanika:signed_in_hint'));
    console.log('Hint after reload:', Boolean(hint), 'URL:', page2.url());
    await page2.getByText('Reconnecting...').waitFor({ state: 'visible', timeout: 15000 });
    if (!page2.url().includes('/dashboard')) {
      throw new Error(`User was kicked out of /dashboard during outage: ${page2.url()}`);
    }
    console.log('2. Simulated outage passed: Reconnecting... shown and user stayed on /dashboard.');

    // Recover API
    failMode = false;
    await page2.getByText('Reconnecting...').waitFor({ state: 'detached', timeout: 12000 });
    console.log('3. Recovery passed: Reconnecting... cleared once API recovered.');
  } else {
    console.log('2-3. Demo login disabled on target; skipped interactive demo outage test.');
  }

  await ctx2.close();
  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
