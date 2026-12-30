import { expect, test } from '@playwright/test';
import { openHomepage } from './helpers/homepage';

test.beforeEach(openHomepage);

test('uses a safe, described social illustration instead of the legacy app screenshot', async ({ page, request }) => {
  await expect(page.getByRole('img', { name: 'Holdopstilling i Nembadminton', exact: true })).toHaveCount(0);
  const preview = 'https://nembadminton.dk/holdrunde-workflow.png';
  for (const property of ['og:image', 'twitter:image']) {
    await expect(page.locator(`meta[property="${property}"]`)).toHaveAttribute('content', preview);
  }
  for (const property of ['og:image:alt', 'twitter:image:alt']) {
    await expect(page.locator(`meta[property="${property}"]`)).toHaveAttribute('content', /illustration.*afbud.*officiel opstilling/i);
  }
  const image = await request.get('/holdrunde-workflow.png');
  expect(image.ok()).toBe(true);
  expect(image.headers()['content-type']).toContain('image/png');
  // Old UI must not remain in the published social asset directory either.
  expect((await request.get('/teamfight-planning-landing-2.png')).status()).toBe(404);
});
