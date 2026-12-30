import { expect, test } from '@playwright/test';
import { openHomepage } from './helpers/homepage';

test.beforeEach(openHomepage);

test('ending follows the story and FAQ and opens signup in the current tab', async ({ page, context }) => {
  const ending = page.getByRole('region', { name: 'Prøv det til næste holdrunde', exact: true });
  await expect(ending).toBeVisible();
  const order = (await page.locator('main h2').allTextContents()).map(text => text.trim());
  const [story, faq] = await Promise.all(['#story', '#faq'].map(async id =>
    order.indexOf((await page.locator(id).getByRole('heading', { level: 2 }).innerText()).trim())));
  expect(story).toBeGreaterThan(0);
  expect(faq).toBeGreaterThan(story);
  expect(order.indexOf('Prøv det til næste holdrunde')).toBe(order.length - 1);
  expect(order.length - 1).toBeGreaterThan(faq);

  const signup = ending.getByRole('link', { name: 'Opret gratis bruger', exact: true });
  await expect(signup).toHaveAttribute('href', 'https://app.nembadminton.dk/app/sign-up');
  await page.route('https://app.nembadminton.dk/**', route => route.fulfill({ contentType: 'text/html', body: '<title>Local signup stub</title>' }));
  await signup.click();
  await expect(page).toHaveURL('https://app.nembadminton.dk/app/sign-up');
  expect(context.pages()).toHaveLength(1);
});

test('questions go to an email address, not a form', async ({ page }) => {
  const ending = page.getByRole('region', { name: 'Prøv det til næste holdrunde', exact: true });
  await expect(ending.getByText('Har du et spørgsmål? Skriv til info@nembadminton.dk.', { exact: true })).toBeVisible();
  await expect(ending.getByRole('link', { name: 'info@nembadminton.dk', exact: true })).toHaveAttribute('href', 'mailto:info@nembadminton.dk');
  await expect(page.locator('form, input, textarea')).toHaveCount(0);
});

test('signup is offered only in the menu, the first view and the ending', async ({ page }) => {
  const signup = { name: 'Opret gratis bruger', exact: true };
  await expect(page.getByRole('main').getByRole('link', signup)).toHaveCount(2);
  await expect(page.getByRole('region', { name: 'Find fejl i holdopstillingen, før I spiller', exact: true }).getByRole('link', signup)).toHaveCount(1);
  await expect(page.getByRole('region', { name: 'Prøv det til næste holdrunde', exact: true }).getByRole('link', signup)).toHaveCount(1);
  await expect(page.getByRole('contentinfo').getByRole('link', signup)).toHaveCount(0);
});

test('footer links to help and the privacy policy', async ({ page }) => {
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByRole('link', { name: 'Hjælp', exact: true })).toHaveAttribute('href', 'https://app.nembadminton.dk/app/help');
  await expect(footer.getByRole('link', { name: 'Privatlivspolitik', exact: true })).toHaveAttribute('href', 'https://app.nembadminton.dk/privatlivspolitik');
  await expect(footer.getByText('© Nembadminton', { exact: true })).toBeVisible();
});
