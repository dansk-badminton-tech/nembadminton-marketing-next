import { expect, test } from '@playwright/test';
import { openHomepage } from './helpers/homepage';

test.beforeEach(openHomepage);

const approved = [
  ['Hvad koster det?', 'Ingenting. Nembadminton bliver drevet af frivillige, og der er ingen kommercielle interesser bag.'],
  ['Passer det til vores klub?', 'Det passer bedst til klubber med flere hold og mindst ét i DH-turneringen. Spiller I kun i regionale serier, kan I også bruge det, men tjekkene følger DH-reglerne, så I skal selv holde øje med jeres egne. Deler I spillere med en anden klub, kan I tilknytte begge klubber.'],
  ['Hvordan kommer vi i gang?', 'Opret en bruger, og vælg din klub. Nembadminton henter spillerne fra badmintonplayer.dk, og så kan du oprette din første holdrunde. Se vejledningen'],
  ['Hvor kommer spillernes data fra?', 'Fra badmintonplayer.dk. Nembadminton har en databehandleraftale med Badminton Danmark, som leverer data, men ikke har godkendt beregningerne.'],
  ['Skal spillerne have en bruger?', 'Nej. De kan melde afbud og se opstillingen via links uden at logge ind.'],
];

test('five questions give the approved answers, including that Badminton Danmark has not approved the calculations', async ({ page }) => {
  const faq = page.getByRole('region', { name: 'Spørgsmål', exact: true });
  await expect(faq.getByRole('heading', { level: 2 })).toHaveText('Spørgsmål');
  const questions = faq.locator('summary');
  await expect(questions).toHaveText(approved.map(([question]) => question));
  for (const question of (await questions.all()).slice(1)) await question.click();
  for (const [, answer] of approved) await expect(faq.getByText(answer, { exact: true })).toBeVisible();

  await expect(faq.getByRole('link')).toHaveCount(1);
  const guide = faq.getByRole('link', { name: 'Se vejledningen', exact: true });
  await expect(guide).toHaveAttribute('href', 'https://app.nembadminton.dk/app/help/guides/opret-og-klargoer-en-holdrunde');
  await expect(guide).toHaveCSS('text-decoration-line', 'underline');
});

test('questions open and close by keyboard and pointer, with the first one open', async ({ page }) => {
  const faq = page.locator('#faq');
  await expect(faq.locator('summary')).toHaveCount(5);
  for (const [index, [name, text]] of approved.entries()) {
    const question = faq.locator('summary').filter({ hasText: name });
    const answer = faq.getByText(text, { exact: true });
    await expect(answer).toBeVisible({ visible: index === 0 });

    await question.focus();
    if (index === 0) await question.press('Enter');
    await expect(answer).toBeHidden();
    await question.press('Enter');
    await expect(answer).toBeVisible();
    await question.press('Space');
    await expect(answer).toBeHidden();
    await question.click();
    await expect(answer).toBeVisible();
    await question.click();
    await expect(answer).toBeHidden();
    await question.click();
  }
  // Opening one question leaves the others as they were, and the page still fits.
  for (const [, text] of approved) await expect(faq.getByText(text, { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
});
