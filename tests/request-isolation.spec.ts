import { expect, test } from '@playwright/test';
import { openHomepage } from './helpers/homepage';

test('homepage setup blocks app, analytics and new-tab requests before they reach the network', async ({ page, context, baseURL }) => {
  const escaped: string[] = [];
  // A last-resort sink makes even a broken isolation policy safe to test.
  // Later-registered homepage routes run first; nothing here contacts these hosts.
  await context.route('**/*', route => {
    if (new URL(route.request().url()).origin === new URL(baseURL!).origin) return route.continue();
    escaped.push(route.request().url());
    return route.abort();
  });
  await openHomepage({ page, context, baseURL });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  const destinations = [
    'https://app.nembadminton.dk/app/sign-up',
    'https://www.googletagmanager.com/gtag/js?id=isolation-test',
  ];
  const results = await page.evaluate(async urls => Promise.all(urls.map(async url => {
    try {
      await fetch(url, { method: 'POST', mode: 'no-cors', body: 'isolation-test' });
      return 'allowed';
    } catch {
      return 'blocked';
    }
  })), destinations);
  expect(results).toEqual(['blocked', 'blocked']);

  const privacyURL = 'https://app.nembadminton.dk/privatlivspolitik';
  const [popup, failedRequest] = await Promise.all([
    page.waitForEvent('popup'),
    context.waitForEvent('requestfailed', { predicate: request => request.url() === privacyURL }),
    page.evaluate(url => { window.open(url); }, privacyURL),
  ]);
  expect(failedRequest.failure()).toBeTruthy();
  await popup.close();
  expect(escaped).toEqual([]);
});

test('the page itself contacts no other site than its analytics', async ({ page, context, baseURL }) => {
  const otherSites = new Set<string>();
  context.on('request', request => {
    const url = new URL(request.url());
    if (url.origin !== new URL(baseURL!).origin) otherSites.add(url.hostname);
  });
  await openHomepage({ page, context, baseURL });
  await page.waitForLoadState('networkidle');
  expect([...otherSites]).toEqual(['eu.umami.is']);
  // Rubik must come from this site, not from Google or a fallback font.
  await expect(page.locator('body')).toHaveCSS('font-family', /^"?Rubik/);
  expect(await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].some(font => /Rubik/.test(font.family) && font.status === 'loaded');
  })).toBe(true);
});
