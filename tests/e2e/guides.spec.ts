import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('guides de migration', () => {
  test('la liste montre les 12 guides, chacun mène à sa page', async ({ page }) => {
    await page.goto('/guides');
    await expect(page.locator('h1')).toHaveText('Guides de migration');
    await expect(page.locator('.guide-tile')).toHaveCount(12);
    await page.locator('.guide-tile', { hasText: 'Migrer de Gmail vers Proton Mail' }).click();
    await expect(page).toHaveURL(/\/guides\/gmail-vers-proton-mail$/);
  });

  test('un guide : étapes numérotées, chacune sourcée, liens vers RGPD, alternatives et bilan', async ({ page }) => {
    await page.goto('/guides/google-photos-vers-ente');
    await expect(page.locator('h1')).toHaveText('Migrer de Google Photos vers Ente');
    const steps = page.locator('.guide__step');
    await expect(steps).toHaveCount(5);
    for (const step of await steps.all()) await expect(step.locator('.guide__sources a').first()).toHaveAttribute('href', /^https:\/\//);
    await expect(page.getByRole('link', { name: 'Préparer ma demande RGPD' })).toHaveAttribute('href', '/suppression-compte-rgpd?service=google-photos');
    await expect(page.getByRole('link', { name: 'Ouvrir mon bilan' })).toHaveAttribute('href', '/bilan');
  });

  test('la page d’un service renvoie vers son guide', async ({ page }) => {
    await page.goto('/alternatives/chrome');
    await expect(page.getByRole('link', { name: 'Migrer de Chrome vers Firefox' })).toHaveAttribute('href', '/guides/chrome-vers-firefox');
  });

  test('aucun JavaScript, aucune violation axe, pas de débordement', async ({ page }) => {
    for (const path of ['/guides', '/guides/whatsapp-vers-signal']) {
      await page.goto(path);
      await expect(page.locator('script:not([type="application/ld+json"])')).toHaveCount(0);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(results.violations.map((v) => v.id), path).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBe(0);
    }
  });
});

test('guides classés selon le temps disponible, indiqué sans durée inventée', async ({ page }) => {
  await page.goto('/guides');
  await expect(page.getByRole('heading', { name: 'J’ai quelques minutes' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'J’ai plus de temps' })).toBeVisible();
  const quick = page.locator('section', { has: page.locator('#quelques-minutes') });
  await expect(quick.getByRole('link', { name: /Chrome vers Firefox/ })).toBeVisible();
  await expect(quick.getByRole('link', { name: /Chrome vers Firefox/ })).toContainText('Quelques minutes');
  const long = page.locator('section', { has: page.locator('#plus-de-temps') });
  await expect(long.getByRole('link', { name: /Gmail vers Proton Mail/ })).toBeVisible();
});
