import { expect, test } from '@playwright/test';
import { openHomepage } from './helpers/homepage';

test.beforeEach(openHomepage);

test('founder story tells who made Nembadminton and why it is free', async ({ page }) => {
  const story = page.getByRole('region', { name: 'Hvem står bag?', exact: true });
  await expect(story.getByRole('heading', { level: 2 })).toHaveText('Hvem står bag?');
  await expect(story.getByText('Jeg hedder Daniel Fly Nygaard. Jeg er programmør og badmintonentusiast, og i 2020 begyndte jeg at bygge Nembadminton. Jeg synes, at IT skal gøre det nemmere at være træner og frivillig i en badmintonklub. Derfor er Nembadminton gratis, og der er ingen kommercielle interesser bag. Koden ligger åbent på GitHub.', { exact: true })).toBeVisible();
  await expect(story.getByText('Jesper Kamp har hjulpet med at fortolke reglerne for DH-turneringen.', { exact: true })).toBeVisible();
  await expect(story.getByRole('link')).toHaveCount(1);
  await expect(story.getByRole('link', { name: 'GitHub', exact: true })).toHaveAttribute('href', 'https://github.com/dansk-badminton-tech/nembadminton');

  const photo = story.getByRole('img', { name: 'Daniel Fly Nygaard', exact: true });
  await photo.scrollIntoViewIfNeeded();
  await expect(photo).toBeVisible();
  // The live server answers missing files with the homepage, so check the pixels.
  await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
});

test('page never calls the code open source', async ({ page }) => {
  // The licence restricts commercial use. The whole document includes metadata, alt texts and closed answers.
  expect(await page.content()).not.toMatch(/open[\s-]?source/i);
});

test('empty quote slot leaves nothing behind', async ({ page }) => {
  // When a quote is added, check instead that the writer's name and club are shown.
  const story = page.getByRole('region', { name: 'Hvem står bag?', exact: true });
  await expect(story.getByRole('heading')).toHaveCount(1);
  await expect(story.locator('blockquote, figure, figcaption, cite')).toHaveCount(0);
  expect((await story.innerText()).trim()).toMatch(/Jesper Kamp har hjulpet med at fortolke reglerne for DH-turneringen\.$/);

  // No gap: the space below the last line equals the space above the photo.
  const section = (await story.boundingBox())!;
  const photo = (await story.getByRole('img').boundingBox())!;
  const lastLine = (await story.getByText(/^Jesper Kamp/).boundingBox())!;
  const above = photo.y - section.y;
  const below = section.y + section.height - (lastLine.y + lastLine.height);
  expect(Math.abs(below - above)).toBeLessThanOrEqual(1);
});
