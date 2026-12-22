import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('fiche complète d’une alternative : réponse directe, détails, ce qu’elle remplace, FAQ (FR et EN)', async ({ page }) => {
  await page.goto('/alternatives/messagerie');
  await page.locator('#alt-proton-mail > summary').click();
  await page.getByRole('link', { name: 'Fiche complète de Proton Mail' }).click();
  await expect(page).toHaveURL(/\/alternatives\/fiche\/proton-mail$/);
  await expect(page.locator('h1')).toHaveText('Proton Mail');
  await expect(page.locator('.direct-answer')).toContainText('Proton Mail est une alternative à Gmail');
  await expect(page.locator('.alt-card__details')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ce qu’elle remplace' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Gmail', exact: true })).toHaveAttribute('href', '/alternatives/gmail');
  await expect(page.getByRole('heading', { name: 'Questions sur Proton Mail' })).toBeVisible();
  // Aucune note ni avis inventé, et pas de parrainage sur les fiches.
  const html = await page.content();
  expect(html).not.toMatch(/AggregateRating|"Review"|pr\.tn/);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.locator('.lang-switch').click();
  await expect(page).toHaveURL(/\/en\/alternatives\/fiche\/proton-mail$/);
  await expect(page.locator('.direct-answer')).toContainText('Proton Mail is an alternative to Gmail');
});
