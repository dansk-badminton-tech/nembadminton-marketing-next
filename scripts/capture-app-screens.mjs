// Captures the app screens for the homepage from a local preview of the app with an invented club.
// See app-screens/README.md. Usage: node scripts/capture-app-screens.mjs http://localhost:<port> [check]
// With "check" it only takes the check-*.png close-ups.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync } from 'node:fs';

const origin = process.argv[2];
if (!origin || !['localhost', '127.0.0.1'].includes(new URL(origin).hostname)) {
  throw new Error('Give the URL that bin/preview printed. Only a local preview is allowed, so real clubs are never captured.');
}
const app = `${origin.replace(/\/$/, '')}/app`;
const out = new URL('../app-screens/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });

const FPS = 30;
const MISPLACED = 'Villads Ketsby'; // on Hold 2, belongs on Hold 1
const WEAKER = 'Storm Netkær'; // on Hold 1, belongs on Hold 2
const round = (n) => `showcaseround0${n}xxxxxxxxx`;

const row = (page, squad, match) => page.locator(`[dusk=squad-${squad}] tbody tr`).filter({ has: page.locator('th', { hasText: match }) });
const handle = (page, squad, name) => page.locator(`[dusk=squad-${squad}] .handle`, { hasText: name });
const settled = async (page) => {
  await page.waitForLoadState('networkidle');
  await page.waitForFunction(() => !document.querySelector('.loading-overlay.is-active, .mdi-spin'));
};
const expectLevel = (page, text) => page.locator('[dusk=check-status-level]', { hasText: text }).waitFor({ timeout: 10_000 });

async function open(browser, options) {
  const context = await browser.newContext({ locale: 'da-DK', timezoneId: 'Europe/Copenhagen', deviceScaleFactor: 2, ...options });
  context.setDefaultTimeout(8_000);
  const page = await context.newPage();
  await page.goto(`${app}/login`);
  await page.locator('[dusk=email-input]').fill('testing@gmail.com');
  await page.locator('[dusk=password-input]').fill('Test1234');
  await page.locator('[dusk=login-button]').click();
  await page.waitForURL('**/c-1/home');
  return page;
}

async function edit(page, n) {
  await page.goto(`${app}/c-1/team-fight/${round(n)}/edit`);
  await page.getByText('Fjerby Badminton').first().waitFor(); // refuse anything but the invented club
  await page.locator('[dusk=check-status-complete]').waitFor();
  await settled(page);
}

const scrollFor = (page, locator, top) => locator.evaluate((el, y) => window.scrollY + el.getBoundingClientRect().top - y, top);
const scrollTo = async (page, locator, top) => {
  const y = await scrollFor(page, locator, top);
  await page.evaluate((v) => window.scrollTo(0, v), y);
  await page.waitForTimeout(150);
};
const still = (page, name, clip) => page.screenshot({ path: `${out}${name}.png`, clip });

/** Films a clip of the page frame by frame, so the result is sharp and its timing does not depend on this machine. */
async function film(page, name, clip, width) {
  const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
    '-vf', `scale=${width}:-2:flags=lanczos`, '-c:v', 'libx264', '-crf', '20', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${out}${name}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  let frames = 0;
  const camera = {
    async shoot() {
      frames++;
      if (!ffmpeg.stdin.write(await page.screenshot({ clip, type: 'jpeg', quality: 95 }))) await once(ffmpeg.stdin, 'drain');
    },
    async hold(seconds) { for (let i = 0; i < seconds * FPS; i++) await camera.shoot(); },
    /** Calls step with an eased 0..1 before each frame. */
    async over(seconds, step) {
      const n = Math.round(seconds * FPS);
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        await step(t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
        await camera.shoot();
      }
    },
    async scroll(seconds, locator, top) {
      const from = await page.evaluate(() => window.scrollY);
      const to = await scrollFor(page, locator, top);
      await camera.over(seconds, (t) => page.evaluate((y) => window.scrollTo(0, y), from + (to - from) * t));
    },
    async stop() {
      ffmpeg.stdin.end();
      const [code] = await once(ffmpeg, 'close');
      if (code !== 0) throw new Error(`ffmpeg failed for ${name}`);
      console.log(`${name}.mp4: ${(frames / FPS).toFixed(1)} s`);
    },
  };
  return camera;
}

/** Headless Chrome draws no pointer, drag image or touch, so the film adds them on top of the page. */
const addPointer = (page, { hideExplanation }) => page.evaluate((hide) => {
  const style = 'position:fixed;left:0;top:0;pointer-events:none;z-index:99999;';
  document.body.insertAdjacentHTML('beforeend', `
    <div id="film-ghost" style="${style}display:none;padding:2px 8px;border-radius:4px;background:#fff;box-shadow:0 4px 14px #0004;opacity:.92"></div>
    <svg id="film-cursor" style="${style}display:none" width="26" height="26" viewBox="0 0 24 24"><path d="M4 2v17l4.6-4.3 2.9 6.6 2.9-1.3-2.9-6.4H18z" fill="#111" stroke="#fff" stroke-width="1.5"/></svg>
    <div id="film-touch" style="${style}display:none;width:44px;height:44px;margin:-22px;border-radius:50%;background:#1f2a4455;border:2px solid #fff"></div>
    <style>.film-no-tip .b-tooltip .tooltip-content{display:none!important}</style>`);
  if (hide) document.body.classList.add('film-no-tip');
  window.film = {
    put(id, x, y, text) {
      const el = document.getElementById(`film-${id}`);
      if (text) el.textContent = text;
      el.style.display = 'block';
      el.style.transform = `translate(${x}px,${y}px)`;
    },
    hide(id) { document.getElementById(`film-${id}`).style.display = 'none'; },
  };
}, hideExplanation);

const centre = async (locator) => { const b = await locator.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };

/** Drags a player to a match on another team; with a camera, it is filmed. The page scrolls along, as browsers do at the edge. */
async function drag(page, camera, pointer, name, from, to, match) {
  if (!camera) await scrollTo(page, handle(page, from, name), 420);
  const source = await centre(handle(page, from, name));
  const target = row(page, to, match).locator('td').first();
  const put = (id, x, y, text) => camera && page.evaluate((a) => window.film.put(...a), [id, x, y, text]);
  const start = { ...pointer };
  const over = camera ? camera.over : async (_s, step) => { for (const t of [0.5, 1]) await step(t); };

  await over(0.6, async (t) => {
    Object.assign(pointer, { x: start.x + (source.x - start.x) * t, y: start.y + (source.y - start.y) * t });
    await page.mouse.move(pointer.x, pointer.y);
    await put('cursor', pointer.x, pointer.y);
  });
  if (camera && name === MISPLACED) {
    await page.waitForTimeout(400); // the app's explanation fades in
    await camera.hold(0.9);
  }
  // Headless Chrome keeps the explanation open during a drag, where it would follow the scrolling page.
  if (camera) await page.evaluate(() => document.body.classList.add('film-no-tip'));
  await page.mouse.down();
  // Chrome only starts the drag after a small movement, and looks up the dragged element then: do it before scrolling.
  await page.mouse.move(source.x + 8, source.y, { steps: 4 });
  const scrollFrom = await page.evaluate(() => window.scrollY);
  const scrollDelta = (await scrollFor(page, target, 330)) - scrollFrom;
  const box = await target.boundingBox();
  const end = { x: box.x + 150, y: 330 + box.height / 2 };
  await over(1.5, async (t) => {
    await page.evaluate((y) => window.scrollTo(0, y), scrollFrom + scrollDelta * t);
    Object.assign(pointer, { x: source.x + (end.x - source.x) * t, y: source.y + (end.y - source.y) * t });
    await page.mouse.move(pointer.x, pointer.y);
    await put('ghost', pointer.x + 12, pointer.y + 14, name);
    await put('cursor', pointer.x, pointer.y);
  });
  await page.mouse.up();
  if (camera) await page.evaluate(() => window.film.hide('ghost'));
  await handle(page, to, name).waitFor();
  await settled(page);
  await camera?.hold(0.4);
}

/** Taps a player off their place, then finds the other one in the empty place's search field. */
async function replaceByTouch(page, camera, squad, match, name) {
  const tap = async (locator) => {
    const { x, y } = await centre(locator);
    await page.evaluate((a) => window.film.put(...a), ['touch', x, y]);
    await camera.hold(0.2);
    await page.touchscreen.tap(x, y);
    await page.evaluate(() => window.film.hide('touch'));
  };
  const place = row(page, squad, match);
  await camera.hold(0.25);
  await tap(place.locator('button[title=Slet]'));
  const field = place.locator('input[type=text], input:not([type])').first();
  await field.waitFor();
  await settled(page);
  await camera.hold(0.2);
  await tap(field);
  for (const letter of name.slice(0, 3)) {
    await page.keyboard.type(letter);
    await camera.hold(0.12);
  }
  const option = place.locator('.dropdown-item', { hasText: name });
  await page.waitForTimeout(500); // the search waits for a pause in typing
  await settled(page);
  await option.waitFor();
  await camera.hold(0.35);
  await tap(option);
  await handle(page, squad, name).waitFor();
  await settled(page);
  await camera.hold(0.35);
}

/** The player list, sorted by men's singles. It leaves out players who are on a team. */
async function showMenPlayers(page) {
  await page.locator('[dusk=ranking-list-MEN_SINGLE]').click();
  await page.locator('[dusk^=available-player-]', { hasText: 'Rufus Clearby' }).waitFor();
  await settled(page);
  await page.evaluate(() => document.activeElement?.blur());
}

const PANEL = '[dusk=check-panel]';

/**
 * Close-ups for the homepage's before/after switch: the Niveau check and the two players' rows, before and after the swap.
 * They are shown larger than in the app, so they are taken at three times its size.
 */
async function closeUps(browser) {
  const options = { deviceScaleFactor: 3 };
  const page = await open(browser, { ...options, viewport: { width: 1440, height: 900 } });
  const phone = await open(browser, { ...options, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const pointer = { x: 1300, y: 620 };
  const swap = async (squadOfMisplaced) => {
    const other = 1 - squadOfMisplaced;
    const [there, back] = other === 0 ? ['4. HS', '1. HS'] : ['1. HS', '4. HS'];
    await drag(page, null, pointer, MISPLACED, squadOfMisplaced, other, there);
    await drag(page, null, pointer, WEAKER, other, squadOfMisplaced, back);
  };

  /** One image from the top of the first element to the bottom of the last, without the pointer or its explanations. */
  const closeUp = async (on, name, first, last = first) => {
    await on.mouse.move(0, 0);
    await scrollTo(on, first, 200);
    await on.waitForTimeout(500);
    const [a, b] = [await first.boundingBox(), await last.boundingBox()];
    await still(on, name, { x: a.x, y: a.y, width: a.width, height: b.y + b.height - a.y });
  };
  const level = async (on, name, state) => {
    await expectLevel(on, state);
    if (!(await on.locator('[dusk=check-details-level]').count())) await on.locator('[dusk=check-row-level]').click();
    const top = state === 'Fejl' ? '[dusk=check-section-action] tr' : '[dusk=check-row-level]';
    await closeUp(on, name, on.locator(top).first(), on.locator('[dusk=check-details-level]'));
  };
  const state = async (name, text, first, second) => {
    await edit(phone, 7);
    await level(page, `check-${name}-niveau`, text);
    await level(phone, `check-${name}-niveau-phone`, text);
    for (const [squad, match, player] of [[0, '4. HS', first], [1, '1. HS', second]]) {
      const place = row(page, squad, match);
      await place.locator('.handle', { hasText: player }).waitFor(); // the right player on the right team
      await closeUp(page, `check-${name}-hold-${squad + 1}`, place);
    }
  };

  await edit(page, 7);
  if (await handle(page, 0, MISPLACED).count()) await swap(0); // an earlier run stopped halfway
  await state('before', 'Fejl', WEAKER, MISPLACED);
  await swap(1);
  await state('after', 'OK', MISPLACED, WEAKER);
  await swap(0);
  await expectLevel(page, 'Fejl');
}

const browser = await chromium.launch();
capture: try {
  await closeUps(browser);
  if (process.argv[3] === 'check') break capture;

  // Desktop: the whole window for the recording, the team column for close-ups.
  const desktop = await open(browser, { viewport: { width: 1440, height: 900 } });
  const full = { x: 0, y: 0, width: 1440, height: 900 };
  const column = { x: 832, y: 60, width: 600, height: 640 };
  const wide = { x: 640, y: 60, width: 792, height: 640 };
  const pointer = { x: 1300, y: 620 };
  const undo = async () => {
    await drag(desktop, null, pointer, MISPLACED, 0, 1, '1. HS');
    await drag(desktop, null, pointer, WEAKER, 1, 0, '4. HS');
    await expectLevel(desktop, 'Fejl');
  };

  await edit(desktop, 7);
  if (await handle(desktop, 0, MISPLACED).count()) await undo(); // an earlier run stopped halfway
  await expectLevel(desktop, 'Fejl');
  await handle(desktop, 1, MISPLACED).evaluate((el) => window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - 420));
  await handle(desktop, 1, MISPLACED).hover();
  await desktop.waitForTimeout(500);
  await still(desktop, 'desktop-1-finding-row', wide);

  await desktop.locator('[dusk=check-row-level]').click();
  await showMenPlayers(desktop);
  await desktop.mouse.move(pointer.x, pointer.y);
  await desktop.evaluate(() => window.scrollTo(0, 0));
  await desktop.waitForTimeout(300);
  await still(desktop, 'desktop-1-finding', full);

  await addPointer(desktop, { hideExplanation: false });
  await desktop.evaluate(([x, y]) => window.film.put('cursor', x, y), [pointer.x, pointer.y]);
  let camera = await film(desktop, 'desktop-recording', full, 1920);
  await camera.hold(1.8);
  await camera.scroll(0.9, handle(desktop, 1, MISPLACED), 330);
  await drag(desktop, camera, pointer, MISPLACED, 1, 0, '4. HS');
  await drag(desktop, camera, pointer, WEAKER, 0, 1, '1. HS');
  await expectLevel(desktop, 'OK');
  await camera.scroll(1, desktop.locator('html'), 0);
  await camera.hold(2.2);
  await camera.stop();

  await desktop.evaluate(() => window.film.hide('cursor'));
  await still(desktop, 'desktop-2-corrected', full);
  await scrollTo(desktop, handle(desktop, 0, MISPLACED), 420);
  await still(desktop, 'desktop-2-corrected-row', column);

  // The shared lineup is read by players on their phones; no login.
  const visitor = await (await browser.newContext({ locale: 'da-DK', timezoneId: 'Europe/Copenhagen', deviceScaleFactor: 2, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  await visitor.goto(`${app}/team-fight/${round(7)}/public-view`);
  await visitor.locator('[dusk=team-fight-public-page]').waitFor();
  await settled(visitor);
  await still(visitor, 'phone-5-shared');
  await visitor.screenshot({ path: `${out}phone-5-shared-full.png`, fullPage: true });
  await undo();

  const phone = await open(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const screen = { x: 0, y: 60, width: 390, height: 700 };

  // Stills 3 and 4 only read their rounds.
  for (const [page, name, clip] of [[desktop, 'desktop', column], [phone, 'phone', screen]]) {
    await edit(page, 8);
    await page.locator('[dusk=cancellation-tag]').first().waitFor();
    await scrollTo(page, row(page, 0, '1. HS'), 380);
    await still(page, `${name}-3-afbud`, clip);

    await edit(page, 9);
    await showMenPlayers(page);
    if (name === 'desktop') {
      await scrollTo(page, page.locator('[dusk=squad-0]'), 40);
      await still(page, 'desktop-4-players', { x: 224, y: 60, width: 1216, height: 800 });
    } else {
      await scrollTo(page, page.locator('[dusk=player-search-panel]'), 76);
      await still(page, 'phone-4-players', clip);
    }
  }

  await edit(phone, 7);
  await expectLevel(phone, 'Fejl');
  await phone.locator('[dusk=check-row-level]').tap();
  await scrollTo(phone, phone.locator(PANEL), 84);
  await still(phone, 'phone-1-finding', screen);
  await scrollTo(phone, handle(phone, 1, MISPLACED), 380);
  await still(phone, 'phone-1-finding-row', screen);
  await scrollTo(phone, phone.locator(PANEL), 84);

  // The explanation would be cut off at the edge of a phone.
  await addPointer(phone, { hideExplanation: true });
  camera = await film(phone, 'phone-recording', screen, 780);
  await camera.hold(1.8);
  await camera.scroll(0.9, row(phone, 0, '4. HS'), 330);
  await replaceByTouch(phone, camera, 0, '4. HS', MISPLACED);
  await camera.scroll(0.9, row(phone, 1, '1. HS'), 330);
  await replaceByTouch(phone, camera, 1, '1. HS', WEAKER);
  await expectLevel(phone, 'OK');
  await camera.scroll(1, phone.locator(PANEL), 84);
  await camera.hold(2);
  await camera.stop();
  await still(phone, 'phone-2-corrected', screen);
  await scrollTo(phone, handle(phone, 0, MISPLACED), 380);
  await still(phone, 'phone-2-corrected-row', screen);
} finally {
  await browser.close();
}
