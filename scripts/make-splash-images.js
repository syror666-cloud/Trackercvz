'use strict';

/**
 * Generates the iOS launch images (apple-touch-startup-image) from the real start screen in index.html:
 * navy ground with the logo exactly where frame 0 of the animated start screen puts it, so the hand-over from
 * the native launch image to the animation is invisible. Writes public/splash/*.png and the <link> tags
 * into index.html (between <!-- SPLASH-IMAGES --> markers).
 *
 *   node scripts/make-splash-images.js      (needs Playwright with Chromium)
 *
 * Android builds its launch screen from manifest.webmanifest (background_color + icon) – nothing to generate.
 */

const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const PUB = path.join(__dirname, '..', 'public');
// [CSS width, CSS height, pixel ratio, status bar height] – portrait. In a home-screen web app the page starts
// below the status bar, so the logo sits half a status bar lower than the middle of the screen.
const DEVICES = [
  [440, 956, 3, 62], // iPhone 16/17 Pro Max
  [402, 874, 3, 62], // iPhone 16 Pro, 17, 17 Pro
  [420, 912, 3, 62], // iPhone Air
  [430, 932, 3, 59], // iPhone 14/15 Pro Max, 15/16 Plus
  [393, 852, 3, 59], // iPhone 14 Pro, 15, 15 Pro, 16, 16e
  [428, 926, 3, 47], // iPhone 12/13 Pro Max, 14 Plus
  [390, 844, 3, 47], // iPhone 12, 13, 14, 12/13 Pro
  [375, 812, 3, 47], // iPhone X, XS, 11 Pro, 12/13 mini
  [414, 896, 3, 44], // iPhone XS Max, 11 Pro Max
  [414, 896, 2, 48], // iPhone XR, 11
  [375, 667, 2, 20], // iPhone SE (2nd/3rd), 8
  [414, 736, 3, 20], // iPhone 8 Plus
  [1032, 1376, 2, 24], // iPad Pro 13" (M4)
  [1024, 1366, 2, 24], // iPad Pro 12.9"
  [834, 1210, 2, 24], // iPad Pro 11" (M4)
  [834, 1194, 2, 24], // iPad Pro 11"
  [820, 1180, 2, 24], // iPad Air 11", iPad 10th
  [834, 1112, 2, 20], // iPad Air 3rd
  [810, 1080, 2, 20], // iPad 7th–9th
  [768, 1024, 2, 20], // iPad mini 5th, older iPads
  [744, 1133, 2, 24], // iPad mini 6th/7th
];

(async () => {
  const html = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
  const splash = html.slice(html.indexOf('<div id="splash"'), html.indexOf('<header class="topbar"'));
  const css = fs.readFileSync(path.join(PUB, 'style.css'), 'utf8');
  fs.mkdirSync(path.join(PUB, 'splash'), { recursive: true });
  const browser = await chromium.launch();
  const links = [];
  for (const [w, h, dpr, bar] of DEVICES) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    await page.setContent(`<!doctype html><html><head><style>${css}</style><style>
      html, body { background: #061520; margin: 0; }
      .splash { top: ${bar}px; }
      .splash > :not(.splash-logo) { display: none; }
      .splash * { animation: none !important; }
      .sp-trail, .sp-ping { opacity: 0; }
    </style></head><body>${splash}</body></html>`);
    const file = `iphone-${w}x${h}@${dpr}.png`.replace(/^iphone-(\d{3,4})x(\d{4})@2/, (m, a, b) => (Number(a) >= 744 ? `ipad-${a}x${b}@2` : m));
    await page.screenshot({ path: path.join(PUB, 'splash', file) });
    await page.close();
    links.push(`  <link rel="apple-touch-startup-image" href="/splash/${file}" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: portrait)">`);
  }
  await browser.close();
  const start = '<!-- SPLASH-IMAGES -->';
  const end = '<!-- /SPLASH-IMAGES -->';
  let out = html;
  if (out.includes(end)) out = out.slice(0, out.indexOf(start)) + start + out.slice(out.indexOf(end) + end.length);
  out = out.replace(start, `${start}\n${links.join('\n')}\n  ${end}`);
  fs.writeFileSync(path.join(PUB, 'index.html'), out);
  console.log(`${DEVICES.length} launch images written to public/splash/`);
})();
