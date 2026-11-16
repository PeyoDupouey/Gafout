import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PROSE = ['/confidentialite', '/comment-on-calcule-ton-score', '/nos-criteres', '/pourquoi-quitter-les-gafam', '/a-propos', '/mentions-legales'];

for (const path of PROSE) {
  test(`${path} : un H1, zéro JS, accessible, sans débordement`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('script:not([type="application/ld+json"])')).toHaveCount(0);
    await expect(page.getByText(/^Mis à jour le/)).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });
}

test('le barème publié correspond aux données (Mail : 3)', async ({ page }) => {
  await page.goto('/comment-on-calcule-ton-score');
  await expect(page.getByRole('row', { name: /^Mail/ })).toContainText('3');
  await expect(page.getByRole('row')).toHaveCount(20);
});
