import { expect, test } from '@playwright/test';

test('accueil anglais : langue, hreflang réciproques, sélecteur de langue', async ({ page }) => {
  await page.goto('/en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('h1')).toContainText('Cut the cord');
  await expect(page.locator('link[hreflang="fr"]')).toHaveAttribute('href', /gafout\.com\/$/);
  await expect(page.locator('.lang-switch')).toHaveAttribute('href', '/');
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.locator('.lang-switch')).toHaveAttribute('href', '/en');
});

test('pages d’alternatives en anglais : fiche, comparatif, liens restés en anglais', async ({ page }) => {
  await page.goto('/en/alternatives/gmail');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('h1')).toHaveText('Alternative to Gmail');
  await expect(page.getByRole('heading', { name: 'The alternatives' })).toBeVisible();
  await expect(page.locator('.lang-switch')).toHaveAttribute('href', '/alternatives/gmail');
  await expect(page.locator('a[href="/en/alternatives/messagerie"]').first()).toBeVisible();
  await page.goto('/en/alternatives');
  await expect(page.locator('h1')).toHaveText('Alternatives to Big Tech');
});
