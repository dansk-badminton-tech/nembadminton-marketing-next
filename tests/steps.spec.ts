import { expect, test } from '@playwright/test';
import { openHomepage } from './helpers/homepage';

test.beforeEach(openHomepage);

const steps = [
  {
    heading: '1. Saml afbud',
    text: 'Del ét link med spillerne, og brug det hele sæsonen. Står en spiller med afbud allerede på et hold, bliver spilleren markeret, så du kan finde en afløser.',
    still: 'Holdopstilling, hvor Aksel Fjerholm i 1. herresingle er markeret med Afbud.',
  },
  {
    heading: '2. Sæt holdene',
    text: 'Find spillerne med deres ranglistepoint fra badmintonplayer.dk, og sæt dem på holdene. Er du i tvivl om, hvem der kan spille, kan du lave en Plan B ved siden af.',
    still: 'Spillerliste for herresingle, sorteret efter ranglistepoint. Øverst står Sylvester Nethøj med 2317 point.',
  },
  {
    heading: '3. Del opstillingen',
    text: 'Send et link, som alle kan åbne uden at logge ind. Ændrer du den officielle opstilling, viser linket altid den nyeste.',
    still: 'Den delte opstilling på en telefon med dato, sted og spillerne på Hold 1.',
  },
];

test('a holdrunde is explained in three ordered steps between the check and the founder story', async ({ page }) => {
  const section = page.getByRole('region', { name: 'Sådan sætter du en holdrunde', exact: true });
  await expect(section).toBeVisible();
  await expect(section.getByRole('heading', { level: 3 })).toHaveText(steps.map(step => step.heading));
  const items = section.getByRole('listitem');
  await expect(items).toHaveCount(steps.length);
  for (const [i, step] of steps.entries()) {
    await expect(items.nth(i).getByRole('heading', { name: step.heading, exact: true })).toBeVisible();
    await expect(items.nth(i).getByText(step.text, { exact: true })).toBeVisible();
  }

  const order = (await page.locator('main h2').allTextContents()).map(text => text.trim());
  const [check, story] = await Promise.all(['#check', '#story'].map(async id =>
    order.indexOf((await page.locator(id).getByRole('heading', { level: 2 }).innerText()).trim())));
  const position = order.indexOf('Sådan sætter du en holdrunde');
  expect(check).toBeGreaterThanOrEqual(0);
  expect(position).toBeGreaterThan(check);
  expect(story).toBe(position + 1);
});

test('each step shows its own still, loaded and large enough to read', async ({ page }) => {
  const items = page.getByRole('region', { name: 'Sådan sætter du en holdrunde', exact: true }).getByRole('listitem');
  await expect(items).toHaveCount(steps.length);
  for (const [i, step] of steps.entries()) {
    const still = items.nth(i).getByRole('img');
    await expect(still).toHaveCount(1);
    await expect(still).toHaveAccessibleName(step.still);
    await still.scrollIntoViewIfNeeded();
    // The live server answers missing files with the homepage, so check the decoded image.
    await expect.poll(() => still.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBeGreaterThan(0);
    // The stills are taken at two image pixels per app pixel. A desktop still squeezed onto a phone falls below this.
    const scale = await still.evaluate((img: HTMLImageElement) => img.getBoundingClientRect().width / (img.naturalWidth / 2));
    expect(scale, step.heading).toBeGreaterThan(0.65);
  }
});

test('text and still change sides on desktop and stack on a phone', async ({ page, isMobile }) => {
  const items = page.getByRole('region', { name: 'Sådan sætter du en holdrunde', exact: true }).getByRole('listitem');
  await expect(items).toHaveCount(steps.length);
  for (const [i, step] of steps.entries()) {
    const text = (await items.nth(i).getByText(step.text, { exact: true }).boundingBox())!;
    const still = (await items.nth(i).getByRole('img').boundingBox())!;
    if (isMobile) expect(still.y, step.heading).toBeGreaterThanOrEqual(text.y + text.height);
    else if (i % 2 === 0) expect(still.x, step.heading).toBeGreaterThanOrEqual(text.x + text.width);
    else expect(text.x, step.heading).toBeGreaterThanOrEqual(still.x + still.width);
  }
});
