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
  // Un seul script, servi par Gafout : la vérification « déjà sur Gafout / déjà écartée ». L'envoi marche sans.
  await expect(page.locator('script:not([type="application/ld+json"])')).toHaveCount(1);
  await expect(page.locator('script:not([type="application/ld+json"])')).toHaveAttribute('src', /^\/_astro\//);
  // Les messages d'erreur ne s'affichent qu'avec l'ancre correspondante.
  await expect(page.locator('#erreur')).toBeHidden();
  await page.goto('/suggerer-une-alternative#erreur');
  await expect(page.locator('#erreur')).toBeVisible();
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
});

test('le formulaire est accessible depuis les alternatives et le pied de page', async ({ page }) => {
  await page.goto('/alternatives');
  await expect(page.getByRole('heading', { name: 'Une appli manque ?' })).toBeVisible();
  await expect(page.locator('.suggest-card').getByRole('link', { name: 'Suggérer une alternative' })).toHaveAttribute('href', '/suggerer-une-alternative');
  await expect(page.locator('footer').getByRole('link', { name: 'Suggérer une alternative' })).toHaveAttribute('href', '/suggerer-une-alternative');
});

test('le formulaire dit si l’alternative est déjà en ligne ou déjà écartée', async ({ page }) => {
  await page.goto('/suggerer-une-alternative');
  const name = page.getByLabel('Nom de l’alternative (obligatoire)');
  const check = page.locator('#suggest-check');
  await name.fill('proton mail');
  await expect(check).toContainText('Déjà sur Gafout : Proton Mail');
  await expect(check.getByRole('link', { name: 'voir la fiche' })).toHaveAttribute('href', '/alternatives/messagerie#alt-proton-mail');
  await name.fill('Pandora');
  await expect(check).toContainText('Déjà étudiée et écartée : Pandora');
  await expect(check.getByRole('link', { name: 'voir pourquoi' })).toHaveAttribute('href', '/alternatives/musique#ecartees');
  await name.fill('Une appli inconnue');
  await expect(check).toBeEmpty();
  // Le site officiel suffit aussi.
  await page.getByLabel('Son site officiel').fill('https://cryptpad.org/');
  await expect(check).toContainText('CryptPad');
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  await page.goto('/en/suggest-an-alternative');
  await page.getByLabel('Name of the alternative (required)').fill('protonmail');
  await expect(page.locator('#suggest-check')).toContainText('Already on Gafout: Proton Mail');
  await expect(page.locator('#suggest-check').getByRole('link', { name: 'see the card' })).toHaveAttribute('href', '/en/alternatives/messagerie#alt-proton-mail');
});
