import { expect, test, type Page } from '@playwright/test';
import { openHomepage } from './helpers/homepage';

const usageLine = 'Over 40 klubber har oprettet mindst 3 holdrunder i denne sæson';
const usageSection = (page: Page) => page.getByRole('region', { name: usageLine, exact: true });

test.beforeEach(openHomepage);

test('usage line follows the first view and says when the clubs were counted', async ({ page }) => {
  const usage = usageSection(page);
  await expect(usage.getByText(usageLine, { exact: true })).toBeVisible();
  await expect(usage.getByText('Opgjort 30. december 2026. Her er nogle af dem:', { exact: true })).toBeVisible();
  await expect(page.getByRole('main').getByRole('heading').nth(1)).toHaveText(usageLine);
});

// Badmintonligaen first, then down through the divisions.
const clubs = [
  'Gentofte', 'Greve', 'Hvidovre', 'Højbjerg', 'Skovshoved', 'Værløse',
  'Aalborg Triton', 'Esbjerg', 'Hillerød', 'Viby',
  'KMB2010',
  'BC37 Amager', 'Gug', 'Holbæk',
  'Dalum Hjallese', 'Dragør', 'Frederiksbergkammeraternes Idrætsforening (FKIF)',
  'Aarhus Akademisk', 'NBK Amager', 'Valby', 'Vejgaard',
  'Nyborg',
];

test('all 22 club logos load in league order, each named after its club', async ({ page }) => {
  const usage = usageSection(page);
  const logos = usage.getByRole('img');
  await expect(logos).toHaveCount(clubs.length);
  for (const [index, club] of clubs.entries()) {
    await expect(logos.nth(index)).toHaveAccessibleName(club);
  }
  // Every image, also any repeat that screen readers do not get.
  await expect.poll(() => usage.locator('img').evaluateAll(images =>
    (images as HTMLImageElement[]).filter(image => !image.complete || image.naturalWidth === 0).map(image => image.src),
  )).toEqual([]);
});

test('the white text in Greve\'s logo stands on a dark background', async ({ page }) => {
  const background = await usageSection(page).getByRole('img', { name: 'Greve', exact: true }).evaluate(image => {
    let element: Element | null = image;
    while (element && getComputedStyle(element).backgroundColor === 'rgba(0, 0, 0, 0)') element = element.parentElement;
    return element && getComputedStyle(element).backgroundColor;
  });
  expect(background).toBe('rgb(0, 0, 0)');
});

/** How far the logos move, in pixels, during a third of a second. */
async function movement(page: Page) {
  const left = () => usageSection(page).getByRole('img').first().evaluate(image => image.getBoundingClientRect().left);
  const before = await left();
  await page.waitForTimeout(300);
  return Math.abs(await left() - before);
}

test('logos roll in one row and the button stops and starts them by pointer and keyboard', async ({ page }) => {
  const usage = usageSection(page);
  const pause = usage.getByRole('button', { name: 'Pause, klublogoer', exact: true });
  const play = usage.getByRole('button', { name: 'Afspil, klublogoer', exact: true });
  const tops = await usage.getByRole('img').evaluateAll(images => images.map(image => image.closest('li')!.getBoundingClientRect().top));
  expect(new Set(tops).size).toBe(1);

  await expect(pause).toHaveText('Pause');
  expect(await movement(page)).toBeGreaterThan(1);
  await pause.click();
  await expect(play).toHaveText('Afspil');
  await expect(pause).toHaveCount(0);
  await expect.poll(() => movement(page)).toBe(0);
  await play.click();
  await expect(pause).toHaveText('Pause');
  expect(await movement(page)).toBeGreaterThan(1);

  await pause.press('Enter');
  await expect(play).toBeFocused();
  await expect.poll(() => movement(page)).toBe(0);
  await play.press('Space');
  await expect(pause).toBeFocused();
  expect(await movement(page)).toBeGreaterThan(1);
});

test('repeated logos keep the row full but are hidden from screen readers', async ({ page }) => {
  const usage = usageSection(page);
  expect(await usage.locator('img').count()).toBeGreaterThan(clubs.length);
  await expect(usage.getByRole('img')).toHaveCount(clubs.length);
  await expect(usage.getByRole('list')).toHaveCount(1);
});

test('logos pause while the pointer rests on them', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Touch screens have no hover');
  const usage = usageSection(page);
  const row = usage.getByRole('list');
  await usage.getByRole('button').scrollIntoViewIfNeeded();
  const { y, height } = (await row.boundingBox())!;
  await page.mouse.move(page.viewportSize()!.width / 2, y + height / 2);
  await expect.poll(() => movement(page)).toBe(0);
  await usage.getByRole('heading').hover();
  expect(await movement(page)).toBeGreaterThan(1);
});

test('with animations turned off all logos stand still and in view, without a button', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const usage = usageSection(page);
  await expect(usage.getByRole('button')).toHaveCount(0);
  await expect.poll(() => movement(page)).toBe(0);
  await expect(usage.locator('img').filter({ visible: true })).toHaveCount(clubs.length);
  const width = page.viewportSize()!.width;
  for (const logo of await usage.getByRole('img').all()) {
    const { x, width: logoWidth } = (await logo.boundingBox())!;
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x + logoWidth).toBeLessThanOrEqual(width);
  }
});

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`logos do not make the page wider than the screen (reduced motion: ${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    for (const width of [320, page.viewportSize()!.width]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  });
}
