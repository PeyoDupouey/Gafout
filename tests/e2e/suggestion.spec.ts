import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('formulaire anonyme de suggestion : sans JavaScript, accessible, envoyé au Worker', async ({ page }) => {
  await page.goto('/suggerer-une-alternative');
  await expect(page.locator('h1')).toHaveText('Suggérer une alternative');
  const form = page.locator('form.suggest');
  await expect(form).toHaveAttribute('method', 'post');
  await expect(form).toHaveAttribute('action', '/api/suggestion');
  await expect(page.getByLabel('Nom de l’alternative (obligatoire)')).toHaveAttribute('required', '');
  await expect(page.getByLabel('Elle remplace quel service ?').locator('option[value="gmail"]')).toHaveCount(1);
  // Aucun champ d'identité : ni nom, ni e-mail.
  await expect(form.locator('input[type="email"]')).toHaveCount(0);
  // Le champ piège est hors écran et hors du parcours clavier.
  await expect(page.locator('#s-site')).toHaveAttribute('tabindex', '-1');
  await expect(page.locator('script:not([type="application/ld+json"])')).toHaveCount(0);
  // Les messages d'erreur ne s'affichent qu'avec l'ancre correspondante.
  await expect(page.locator('#erreur')).toBeHidden();
  await page.goto('/suggerer-une-alternative#erreur');
  await expect(page.locator('#erreur')).toBeVisible();
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
});

test('le formulaire est accessible depuis les alternatives et le pied de page', async ({ page }) => {
  await page.goto('/alternatives');
  await expect(page.getByRole('link', { name: 'Suggère-la, de façon anonyme' })).toHaveAttribute('href', '/suggerer-une-alternative');
  await expect(page.locator('footer').getByRole('link', { name: 'Suggérer une alternative' })).toHaveAttribute('href', '/suggerer-une-alternative');
});
