// PROTOTYPE. Renders the share images and the overview: npm run share
import { chromium } from '@playwright/test';
const here = new URL('.', import.meta.url).href;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1240, height: 900 } });
await p.goto(here + 'images.html', { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
for (const k of ['A', 'B', 'C']) await p.locator('#' + k).screenshot({ path: new URL(`out/${k}.png`, here).pathname });
await p.goto(here + 'overview.html', { waitUntil: 'networkidle' });
await p.screenshot({ path: new URL('out/overview.png', here).pathname, fullPage: true });
await b.close();
