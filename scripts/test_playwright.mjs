import { chromium } from 'playwright';

async function check() {
  try {
    const browser = await chromium.launch({ headless: true });
    console.log('Playwright Chromium is installed and operational');
    await browser.close();
  } catch (err) {
    console.log('Chromium launch failed:', err.message);
  }
}

check();
