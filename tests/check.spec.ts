import { expect, test, type Page } from '@playwright/test';
import { openHomepage } from './helpers/homepage';

test.beforeEach(openHomepage);

const before = 'Villads står på Hold 2, men er placeret for højt på ranglisten i forhold til Storm på Hold 1.';
const after = 'De to har byttet plads, og tjekket er OK.';
const stills = {
  [before]: [
    'Tjekket Niveau viser Fejl: Villads Ketsby spiller på et for lavt rangeret hold i forhold til Storm Netkær.',
    '4. herresingle: Storm Netkær, 2121 point.',
    '1. herresingle: Villads Ketsby, 2243 point, markeret med rødt.',
  ],
  [after]: [
    'Tjekket Niveau viser OK.',
    '4. herresingle: Villads Ketsby, 2243 point.',
    '1. herresingle: Storm Netkær, 2121 point.',
  ],
};

const section = (page: Page) => page.getByRole('region', { name: 'Står alle på det rigtige hold?', exact: true });
const choice = (page: Page, name: string) =>
  section(page).getByRole('group', { name: 'Vis opstillingen før og efter byttet', exact: true }).getByRole('button', { name, exact: true });

/** The state on screen is announced and shown, with its three stills in order; the other is neither. */
async function expectOnScreen(page: Page, shown: string) {
  const other = shown === before ? after : before;
  await expect(choice(page, shown)).toHaveAttribute('aria-pressed', 'true');
  await expect(choice(page, other)).toHaveAttribute('aria-pressed', 'false');
  // Role queries leave out everything hidden from screen readers.
  const images = section(page).getByRole('img');
  await expect(images).toHaveCount(3);
  for (const [index, name] of stills[shown].entries()) {
    await expect(images.nth(index)).toHaveAccessibleName(name);
    await expect(images.nth(index)).toBeVisible();
    await images.nth(index).scrollIntoViewIfNeeded();
    // Loaded, and with at least two image pixels per page pixel, so it stays sharp on high-resolution screens.
    await expect.poll(() => images.nth(index).evaluate((image: HTMLImageElement) => image.naturalHeight / image.clientHeight)).toBeGreaterThanOrEqual(2);
  }
  for (const name of stills[other]) {
    await expect(section(page).getByAltText(name, { exact: true })).toBeHidden();
  }
  await expect(section(page).getByText(/^Hold [12]$/).filter({ visible: true })).toHaveText(['Hold 1', 'Hold 2']);
}

test('the switch opens on the misplaced player and shows each state by pointer', async ({ page }) => {
  await expect(section(page).getByText('Et sent afbud kan flytte spillere på flere hold, og så skal rækkefølgen passe igen. Nembadminton tjekker opstillingen, hver gang du ændrer den, og viser, hvilke spillere du skal se på.', { exact: true })).toBeVisible();
  await expectOnScreen(page, before);
  await choice(page, after).click();
  await expectOnScreen(page, after);
  await choice(page, before).click();
  await expectOnScreen(page, before);
  await expect(section(page).locator('[aria-live], [role="status"], [role="alert"]')).toHaveCount(0);
});

test('the switch works by keyboard with visible focus', async ({ page }) => {
  await choice(page, before).focus();
  await page.keyboard.press('Tab');
  await expect(choice(page, after)).toBeFocused();
  expect(await choice(page, after).evaluate(element => getComputedStyle(element).outlineStyle)).not.toBe('none');
  await page.keyboard.press('Enter');
  await expectOnScreen(page, after);
  await expect(choice(page, after)).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Space');
  await expectOnScreen(page, before);
});

test('the limits of the checks follow the Kategori line and appear once on the page', async ({ page }) => {
  const kategori = section(page).getByText('Nembadminton tjekker også, om spillerne står i den rigtige rækkefølge i hver kategori på holdet.', { exact: true });
  const limits = section(page).getByText('Tjekkene er en hjælp, ikke en garanti. De dækker ikke alle regler, og ungdomsspilleres placering skal du selv vurdere. Klubben og træneren har altid ansvaret for opstillingen. Læs, hvad tjekkene dækker', { exact: true });
  await expect(kategori).toBeVisible();
  await expect(limits).toBeVisible();
  await expect(limits.getByRole('link', { name: 'Læs, hvad tjekkene dækker', exact: true })).toHaveAttribute('href', 'https://app.nembadminton.dk/app/help/guides/lav-og-kontroller-den-officielle-holdopstilling');
  const text = await page.getByRole('main').innerText();
  expect(text.match(/Tjekkene er en hjælp, ikke en garanti/g)).toHaveLength(1);
  expect(text.indexOf('i hver kategori på holdet')).toBeLessThan(text.indexOf('Tjekkene er en hjælp'));
});
