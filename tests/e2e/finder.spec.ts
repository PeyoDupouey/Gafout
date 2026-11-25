import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('recherche d’un service à quitter (/alternatives)', () => {
  test('filtre en direct par nom ou usage, accents ignorés, Entrée ouvre le premier résultat', async ({ page }) => {
    await page.goto('/alternatives');
    const input = page.getByLabel('Quel service veux-tu quitter ?');
    await input.fill('whats');
    await expect(page.locator('#finder-list li:not([hidden])')).toHaveCount(1);
    await expect(page.getByRole('status').filter({ hasText: '1 service trouvé' })).toBeVisible();
    await input.fill('Messagerie instantanee');
    await expect(page.locator('#finder-list li:not([hidden])').first()).toBeVisible();
    await input.fill('zzzz');
    await expect(page.getByText('Aucun service trouvé.')).toBeVisible();
    await input.fill('gmail');
    await input.press('Enter');
    await expect(page).toHaveURL(/\/alternatives\/gmail$/);
  });

  test('version anglaise et accessibilité', async ({ page }) => {
    await page.goto('/en/alternatives');
    await page.getByLabel('Which service do you want to leave?').fill('drive');
    await expect(page.locator('#finder-list li:not([hidden]) a').first()).toHaveAttribute('href', /^\/en\/alternatives\//);
    const r = await new AxeBuilder({ page }).analyze();
    expect(r.violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('sans JavaScript, la liste complète reste utilisable', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/alternatives');
    await page.getByText(/Tous les services de A à Z/).click();
    await expect(page.getByRole('link', { name: /^Gmail/ }).first()).toBeVisible();
    await ctx.close();
  });
});
