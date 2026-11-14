import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('pages alternatives', () => {
  test('l’index liste les 15 services avec un lien vers chaque page', async ({ page }) => {
    await page.goto('/alternatives');
    await expect(page.locator('h1')).toHaveText('Alternatives aux GAFAM');
    await expect(page.locator('a[href^="/alternatives/"]')).toHaveCount(15);
  });

  test('page Gmail : réponse directe, tableau sourcé, date, liens', async ({ page }) => {
    await page.goto('/alternatives/gmail');
    await expect(page.locator('h1')).toHaveText('Alternative à Gmail');
    await expect(page.locator('.direct-answer')).toContainText('Proton Mail');
    const table = page.getByRole('table');
    await expect(table.getByRole('columnheader')).toHaveText(['Alternative', 'Prix', 'Open source', "Pays de l'éditeur", 'Hébergement des données', 'Sources']);
    const proton = table.getByRole('row', { name: /Proton Mail/ });
    await expect(proton).toContainText('Gratuit, avec options payantes');
    await expect(proton).toContainText('Suisse');
    await expect(table.getByRole('row', { name: /Tuta/ })).toContainText('Allemagne');
    await expect(proton.getByRole('link', { name: /Source/ }).first()).toHaveAttribute('href', 'https://proton.me/mail/pricing');
    await expect(page.locator('time')).toHaveAttribute('datetime', '2026-11-14');
    await expect(page.getByText('Mis à jour le 14 novembre 2026')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Faire mon bilan' })).toHaveAttribute('href', '/bilan');
    await expect(page.getByRole('link', { name: /Demander la suppression de ton compte Gmail/ })).toHaveAttribute('href', '/suppression-compte-rgpd?service=gmail');
  });

  test('les liens externes ne transmettent pas d’informations', async ({ page }) => {
    await page.goto('/alternatives/gmail');
    for (const link of await page.locator('main a[href^="https://"]').all()) {
      await expect(link).toHaveAttribute('rel', /noopener/);
      await expect(link).toHaveAttribute('rel', /noreferrer/);
    }
  });

  test('un service sans alternative vérifiée n’est pas indexé', async ({ page }) => {
    await page.goto('/alternatives/amazon');
    await expect(page.locator('h1')).toHaveText('Alternative à Amazon');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    await expect(page.getByRole('table')).toHaveCount(0);
  });

  test('aucun JavaScript, aucune violation axe, pas de débordement', async ({ page }) => {
    for (const path of ['/alternatives', '/alternatives/gmail']) {
      await page.goto(path);
      await expect(page.locator('script:not([type="application/ld+json"])')).toHaveCount(0);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(results.violations.map((v) => v.id), path).toEqual([]);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, path).toBe(0);
    }
  });
});
