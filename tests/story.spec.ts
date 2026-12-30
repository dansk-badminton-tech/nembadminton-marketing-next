import { expect, test } from '@playwright/test';
import { openHomepage } from './helpers/homepage';

test.beforeEach(openHomepage);

test('project story names the founder and contributor without imported adoption proof', async ({ page }) => {
  const story = page.getByRole('region', { name: 'Lavet til badmintonens frivillige' });
  await expect(story).toBeVisible();
  await expect(story.getByText(/Daniel Fly Nygaard/)).toContainText(/grundlægger og udvikler/);
  await expect(story.getByText(/Jesper Kamp/)).toContainText(/har hjulpet.*DH-reglementet/);
  await expect(story.getByText(/Badminton Danmark har gjort data/)).toContainText(/ikke.*valideret.*beregninger/);
  await expect(page.getByRole('main')).not.toContainText(/1249|3137|118|Importeret|klubber, der stoler/);
  await expect(story.getByRole('link', { name: 'Læs om projektet' })).toHaveAttribute('href', 'https://app.nembadminton.dk/app/help/about');
});
