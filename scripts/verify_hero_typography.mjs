import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const OUT_DIR = 'E:/matrimonial_portal/docs/screenshots/hero-typography';
const BASE_URL = 'http://localhost:5173';

const VIEWPORTS = [
  { name: '1366x768', width: 1366, height: 768, isDesktop: true, save: true },
  { name: '1536x864', width: 1536, height: 864, isDesktop: true, save: false },
  { name: '1920x1080', width: 1920, height: 1080, isDesktop: true, save: true },
  { name: '390x844', width: 390, height: 844, isDesktop: false, save: true },
];

function luminance(r, g, b) {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(lum1, lum2) {
  const l1 = Math.max(lum1, lum2);
  const l2 = Math.min(lum1, lum2);
  return (l1 + 0.05) / (l2 + 0.05);
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  try {
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(450);

      const check = await page.evaluate(() => {
        const h1s = document.querySelectorAll('h1');
        const h1 = h1s[0];
        const p = document.querySelector('main p');
        const h1Rect = h1?.getBoundingClientRect();
        const pRect = p?.getBoundingClientRect();
        const h1Style = h1 ? getComputedStyle(h1) : null;
        const pStyle = p ? getComputedStyle(p) : null;
        const span2 = h1?.querySelectorAll('span')[1];
        const span2Style = span2 ? getComputedStyle(span2) : null;

        return {
          scrollHeight: document.documentElement.scrollHeight,
          innerHeight: window.innerHeight,
          h1Count: h1s.length,
          h1Text: h1?.innerText?.trim(),
          pText: p?.innerText?.trim(),
          h1Font: h1Style?.fontFamily,
          h1Decoration: h1Style?.textDecorationLine,
          span2Decoration: span2Style?.textDecorationLine,
          h1LinesApprox: h1Rect && h1Style ? Math.round(h1Rect.height / parseFloat(h1Style.lineHeight)) : 0,
          h1Box: h1Rect ? { left: h1Rect.left, top: h1Rect.top, right: h1Rect.right, bottom: h1Rect.bottom } : null,
          pBox: pRect ? { left: pRect.left, top: pRect.top, right: pRect.right, bottom: pRect.bottom } : null,
          pFontSize: pStyle?.fontSize,
        };
      });

      console.log(`Viewport ${vp.name}:`, JSON.stringify(check));
      if (vp.isDesktop && check.scrollHeight > check.innerHeight) {
        throw new Error(`Desktop ${vp.name} overflows vertically: ${check.scrollHeight} > ${check.innerHeight}`);
      }
      if (check.h1Count !== 1) throw new Error(`Expected 1 h1, got ${check.h1Count}`);
      if (!check.h1Font?.includes('Playfair Display')) {
        throw new Error(`Expected Playfair Display font, got ${check.h1Font}`);
      }
      if (check.h1Decoration !== 'none' || check.span2Decoration !== 'none') {
        throw new Error(`Underline found: h1=${check.h1Decoration}, span2=${check.span2Decoration}`);
      }
      if (!vp.isDesktop && check.h1LinesApprox > 4) {
        throw new Error(`Mobile headline wrapped to ${check.h1LinesApprox} lines (max 4)`);
      }

      if (vp.save) {
        await page.screenshot({ path: path.join(OUT_DIR, `hero_${vp.name}.png`) });
      }

      // Measure actual background luminance behind text column on 1366x768 by hiding text briefly
      if (vp.name === '1366x768' && check.h1Box && check.pBox) {
        await page.evaluate(() => {
          const mainEl = document.querySelector('main');
          if (mainEl) mainEl.style.display = 'none';
        });
        const bgBuf = await page.screenshot();
        const { data, info } = await sharp(bgBuf).raw().toBuffer({ resolveWithObject: true });

        let minLum = 1;
        let maxLum = 0;
        const x0 = Math.max(0, Math.floor(check.h1Box.left));
        const x1 = Math.min(info.width - 1, Math.ceil(Math.max(check.h1Box.right, check.pBox.right)));
        const y0 = Math.max(0, Math.floor(check.h1Box.top));
        const y1 = Math.min(info.height - 1, Math.ceil(check.pBox.bottom));

        for (let y = y0; y <= y1; y += 4) {
          for (let x = x0; x <= x1; x += 4) {
            const idx = (y * info.width + x) * info.channels;
            const lum = luminance(data[idx], data[idx + 1], data[idx + 2]);
            if (lum < minLum) minLum = lum;
            if (lum > maxLum) maxLum = lum;
          }
        }

        const ivoryLum = luminance(255, 248, 238); // #FFF8EE
        const goldLightLum = luminance(255, 224, 138); // #FFE08A
        const goldDarkLum = luminance(233, 169, 59); // #E9A93B
        const creamLum = luminance(230, 219, 210); // approx rgba(255,248,238,0.88) over maroon

        console.log('Measured background luminance behind text:', { minLum: minLum.toFixed(4), maxLum: maxLum.toFixed(4) });
        console.log('Contrast ratios (vs darkest / vs lightest):', {
          ivory_FFF8EE: `${contrastRatio(ivoryLum, minLum).toFixed(2)}:1 / ${contrastRatio(ivoryLum, maxLum).toFixed(2)}:1`,
          gold_FFE08A: `${contrastRatio(goldLightLum, minLum).toFixed(2)}:1 / ${contrastRatio(goldLightLum, maxLum).toFixed(2)}:1`,
          gold_E9A93B: `${contrastRatio(goldDarkLum, minLum).toFixed(2)}:1 / ${contrastRatio(goldDarkLum, maxLum).toFixed(2)}:1`,
          cream_88pct: `${contrastRatio(creamLum, minLum).toFixed(2)}:1 / ${contrastRatio(creamLum, maxLum).toFixed(2)}:1`,
        });
      }

      await ctx.close();
    }

    console.log('All hero typography checks passed!');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
