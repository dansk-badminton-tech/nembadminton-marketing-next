import { expect, test } from '@playwright/test';
import { expectVisibleFocus, openHomepage } from './helpers/homepage';

test.beforeEach(openHomepage);

test('mobile menu supports pointer, keyboard, Escape and focus restoration', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Mobile disclosure only');
  const toggle = page.getByRole('button', { name: 'Åbn menu', exact: true });
  const menu = page.getByRole('navigation', { name: 'Mobilnavigation', exact: true });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeHidden();
  await toggle.click();
  const close = page.getByRole('button', { name: 'Luk menu', exact: true });
  await expect(close).toHaveAttribute('aria-expanded', 'true');
  await expect(menu).toBeVisible();
  const controlledId = await close.getAttribute('aria-controls');
  expect(controlledId).toBeTruthy();
  await expect(menu).toHaveAttribute('id', controlledId!);
  await page.keyboard.press('Tab');
  await expect(menu.getByRole('link', { name: 'Sådan virker det', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();
  await toggle.press('Enter');
  await expect(menu).toBeVisible();
  await close.press('Space');
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();
  await toggle.press('Space');
  await close.click();
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();
});

test('search results and shared links show the approved title and description', async ({ page }) => {
  const title = 'Nembadminton | Find fejl i holdopstillingen, før I spiller';
  const description = 'Sæt klubbens hold, og få hjælp til at finde fejl i rækkefølgen før kampen. Lavet til klubber i DH-turneringen. Gratis at bruge.';
  await expect(page.locator('html')).toHaveAttribute('lang', 'da');
  await expect(page).toHaveTitle(title);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://nembadminton.dk');
  for (const selector of ['meta[name="title"]', 'meta[property="og:title"]', 'meta[property="twitter:title"]']) {
    await expect(page.locator(selector)).toHaveAttribute('content', title);
  }
  for (const selector of ['meta[name="description"]', 'meta[property="og:description"]', 'meta[property="twitter:description"]']) {
    await expect(page.locator(selector)).toHaveAttribute('content', description);
  }
});

test('shared links show the sharing image with its description', async ({ page, baseURL }) => {
  const locations = [];
  for (const site of ['og', 'twitter']) {
    await expect(page.locator(`meta[property="${site}:image:alt"]`)).toHaveAttribute('content', 'Nembadminton: Find fejl i holdopstillingen, før I spiller');
    locations.push(await page.locator(`meta[property="${site}:image"]`).getAttribute('content'));
  }
  expect(locations[1]).toBe(locations[0]);
  const image = new URL(locations[0]!);
  expect(image.origin).toBe('https://nembadminton.dk');
  // The live server answers missing files with the homepage, so decode the picture from this build.
  const size = await page.evaluate(async src => {
    const picture = new Image();
    picture.src = src;
    await picture.decode();
    return [picture.naturalWidth, picture.naturalHeight];
  }, new URL(image.pathname, baseURL).href);
  expect(size).toEqual([1200, 630]);
  await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200');
  await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '630');
});

test('first view names the worry and says it is free and made for DH-turneringen', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  const firstView = page.getByRole('region', { name: 'Find fejl i holdopstillingen, før I spiller', exact: true });
  await expect(firstView.getByRole('heading', { level: 1 })).toHaveText('Find fejl i holdopstillingen, før I spiller');
  await expect(firstView.getByText('Nembadminton tjekker rækkefølgen på holdet og mellem klubbens hold, mens du sætter dem. Tjekkene er lavet til DH-turneringen, og det er gratis at bruge.', { exact: true })).toBeVisible();
  await expect(firstView.getByRole('link', { name: 'Opret gratis bruger', exact: true })).toBeInViewport();
  await expect(firstView.getByRole('link', { name: 'Se, hvordan det virker', exact: true })).toBeInViewport();
});

test('menu, sections and footer come in the approved order', async ({ page }) => {
  const parts = [
    page.getByRole('banner'),
    ...[
      'Find fejl i holdopstillingen, før I spiller',
      'Over 40 klubber har oprettet mindst 3 holdrunder i denne sæson',
      'Står alle på det rigtige hold?',
      'Sådan sætter du en holdrunde',
      'Hvem står bag?',
      'Spørgsmål',
      'Prøv det til næste holdrunde',
    ].map(name => page.getByRole('region', { name, exact: true })),
    page.getByRole('contentinfo'),
  ];
  // Nothing else is on the page, and each part starts where the one above it ends.
  await expect(page.getByRole('region')).toHaveCount(7);
  let end = 0;
  for (const part of parts) {
    const bounds = (await part.boundingBox())!;
    expect(Math.abs(bounds.y - end), await part.innerText()).toBeLessThanOrEqual(1);
    end = bounds.y + bounds.height;
  }
  expect(Math.abs(await page.evaluate(() => document.documentElement.scrollHeight) - end)).toBeLessThanOrEqual(1);
});

test('page links to the approved Help pages only', async ({ page }) => {
  const help = page.locator('a[href*="/help"]');
  await expect(help).toHaveText(['Læs, hvad tjekkene dækker', 'Se vejledningen', 'Hjælp']);
  expect(await help.evaluateAll(links => links.map(link => (link as HTMLAnchorElement).href))).toEqual([
    'https://app.nembadminton.dk/app/help/guides/lav-og-kontroller-den-officielle-holdopstilling',
    'https://app.nembadminton.dk/app/help/guides/opret-og-klargoer-en-holdrunde',
    'https://app.nembadminton.dk/app/help',
  ]);
});

test('navigation offers clearly labelled same-tab app access', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Åbn menu', exact: true }).click();
  }
  const navigation = page.getByRole('navigation', { name: testInfo.project.name === 'mobile' ? 'Mobilnavigation' : 'Hovednavigation', exact: true });
  for (const [name, path] of [['Opret gratis bruger', 'sign-up'], ['Log ind', 'home-redirect']]) {
    const action = navigation.getByRole('link', { name, exact: true });
    await expect(action).toBeVisible();
    await expect(action).toHaveAttribute('href', `https://app.nembadminton.dk/app/${path}`);
  }
  const appLinks = page.locator('a[href*="/app/sign-up"], a[href*="/app/home-redirect"]');
  for (const link of await appLinks.all()) {
    await expect(link).toHaveAttribute('href', /^https:\/\/app\.nembadminton\.dk\/app\/(sign-up|home-redirect)$/);
    expect([null, '', '_self']).toContain(await link.getAttribute('target'));
    if (await link.isVisible()) {
      await expect(link).toHaveAccessibleName(/^(Opret gratis bruger|Log ind)$/);
    }
  }
});

test('app actions navigate the current tab without contacting the app', async ({ page, context }, testInfo) => {
  await page.route('https://app.nembadminton.dk/**', route => route.fulfill({ contentType: 'text/html', body: '<title>Local destination stub</title>' }));
  for (const name of ['Opret gratis bruger', 'Log ind']) {
    await page.goto('/');
    if (testInfo.project.name === 'mobile') {
      await page.getByRole('button', { name: 'Åbn menu', exact: true }).click();
    }
    const navigation = page.getByRole('navigation', { name: testInfo.project.name === 'mobile' ? 'Mobilnavigation' : 'Hovednavigation', exact: true });
    await navigation.getByRole('link', { name, exact: true }).click();
    await expect(page).toHaveURL(`https://app.nembadminton.dk/app/${name === 'Log ind' ? 'home-redirect' : 'sign-up'}`);
    expect(context.pages()).toHaveLength(1);
  }
});

test('menu and first view lead to each section with its heading visible', async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === 'mobile';
  const navigation = page.getByRole('navigation', { name: mobile ? 'Mobilnavigation' : 'Hovednavigation', exact: true });
  const menuButton = page.getByRole('button', { name: 'Åbn menu', exact: true });
  const targets = new Map<string, string>();
  for (const name of ['Sådan virker det', 'Hvem står bag', 'Spørgsmål']) {
    // The menu scrolls away with the page, so each visit starts at the top.
    await page.goto('/');
    if (mobile) await menuButton.click();
    const link = navigation.getByRole('link', { name, exact: true });
    const href = (await link.getAttribute('href'))!;
    targets.set(name, href);
    if (name === 'Spørgsmål') await link.press('Enter');
    else await link.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    const section = page.locator(href);
    await expect(section.getByRole('heading', { level: 2 })).toBeInViewport({ ratio: 1 });
    await expect.poll(() => section.evaluate(element => element.getBoundingClientRect().top)).toBeLessThan(100);
    await expect(page.getByRole('banner')).not.toBeInViewport();
    if (mobile) {
      await expect(navigation).toBeHidden();
      await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
      await expect(section).toBeFocused();
    }
  }
  expect(new Set(targets.values()).size).toBe(3);

  await page.goto('/');
  const how = page.getByRole('main').getByRole('link', { name: 'Se, hvordan det virker', exact: true });
  await expect(how).toHaveAttribute('href', targets.get('Sådan virker det')!);
  await how.click();
  await expect(page.locator(targets.get('Sådan virker det')!).getByRole('heading', { level: 2 })).toBeInViewport({ ratio: 1 });
});

test('page fits its viewport and keyboard navigation has visible focus', async ({ page }, testInfo) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.screenshot({ path: testInfo.outputPath('homepage.png') });
  await page.keyboard.press('Tab');
  const brand = page.getByRole('navigation', { name: 'Hovednavigation', exact: true }).getByRole('link', { name: 'Nembadminton', exact: true });
  await expect(brand).toBeFocused();
  expect(await brand.evaluate(element => getComputedStyle(element).outlineStyle)).not.toBe('none');
  if (testInfo.project.name === 'mobile') {
    await page.keyboard.press('Tab');
    const toggle = page.getByRole('button', { name: 'Åbn menu', exact: true });
    await expect(toggle).toBeFocused();
    await toggle.press('Enter');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
    const login = page.getByRole('navigation', { name: 'Mobilnavigation', exact: true }).getByRole('link', { name: 'Log ind', exact: true });
    const bounds = await login.boundingBox();
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
    await page.screenshot({ path: testInfo.outputPath('mobile-menu.png') });
  }
});

test('navigation fits at the desktop breakpoint and on small phones', async ({ page }, testInfo) => {
  const width = testInfo.project.name === 'mobile' ? 320 : 1024;
  await page.setViewportSize({ width, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  if (testInfo.project.name === 'desktop') {
    const login = page.getByRole('navigation', { name: 'Hovednavigation', exact: true }).getByRole('link', { name: 'Log ind', exact: true });
    const bounds = await login.boundingBox();
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
  }
});

test('every control shows where the keyboard focus is', async ({ page }) => {
  const controls = await page.locator('a, button, summary').filter({ visible: true }).count();
  expect(controls).toBeGreaterThan(0);
  for (let index = 0; index < controls; index++) {
    await page.keyboard.press('Tab');
    await expectVisibleFocus(page);
  }
});

test('the open mobile menu never covers the keyboard focus and closes when focus leaves it', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Mobile disclosure only');
  const toggle = page.getByRole('button', { name: 'Åbn menu', exact: true });
  const close = page.getByRole('button', { name: 'Luk menu', exact: true });
  const menu = page.getByRole('navigation', { name: 'Mobilnavigation', exact: true });
  await toggle.press('Enter');
  for (const name of ['Sådan virker det', 'Hvem står bag', 'Spørgsmål', 'Log ind', 'Opret gratis bruger']) {
    await page.keyboard.press('Tab');
    await expect(menu.getByRole('link', { name, exact: true })).toBeFocused();
    await expectVisibleFocus(page);
  }

  // Forwards, out of the menu's last link.
  await page.keyboard.press('Tab');
  await expect(page.getByRole('main').getByRole('link', { name: 'Opret gratis bruger', exact: true }).first()).toBeFocused();
  await expectVisibleFocus(page);
  await expect(menu).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');

  // Backwards: the button belongs to the menu, the link before it does not.
  await toggle.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(close).toBeFocused();
  await expect(menu).toBeVisible();
  await page.keyboard.press('Shift+Tab');
  await expectVisibleFocus(page);
  await expect(menu).toBeHidden();
});

test('the mobile menu stays open for clicks inside it and closes for clicks outside it', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Mobile disclosure only');
  const menu = page.getByRole('navigation', { name: 'Mobilnavigation', exact: true });
  await page.getByRole('button', { name: 'Åbn menu', exact: true }).click();
  // The space beside the links.
  await menu.click({ position: { x: 8, y: 60 } });
  await expect(menu).toBeVisible();
  await page.getByRole('heading', { level: 1 }).click({ position: { x: 5, y: 5 } });
  await expect(menu).toBeHidden();
});

test('page makes no claims the product cannot keep', async ({ page }) => {
  await expect(page.locator('body')).not.toContainText(/Excel|Microsoft 365|5 minutter|Flere timer|Automatisk backup|Sikre du overholder/i);
});
