import { expect, test } from '@playwright/test';

test('la page d’accueil répond et est déclarée en français', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
});
