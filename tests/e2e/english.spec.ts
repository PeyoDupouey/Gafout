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

test('bilan en anglais : inventaire, tableau de bord, choix et parrainage traduits', async ({ page }) => {
  await page.goto('/en/check-up');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await expect(page.locator('h1')).toHaveText('Take your inventory');
  await page.getByRole('checkbox', { name: 'Gmail', exact: true }).check();
  await page.getByRole('button', { name: 'See my check-up' }).click();
  await expect(page.getByRole('heading', { name: 'Your switches' })).toBeVisible();
  await page.getByLabel('Replace Gmail with').selectOption({ label: 'Proton Mail' });
  await expect(page.getByRole('status')).toHaveText('Alternative chosen');
  await expect(page.getByRole('link', { name: 'Open Proton Mail with the referral' })).toBeVisible();
  await expect(page.getByRole('radiogroup', { name: 'Status of Gmail' }).getByRole('radio', { name: 'In progress' })).toBeChecked();
});

test('guides en anglais : index, guide traduit, liens restés en anglais', async ({ page }) => {
  await page.goto('/en/guides');
  await expect(page.locator('h1')).toHaveText('Switching guides');
  await expect(page.getByRole('heading', { name: 'I have a few minutes' })).toBeVisible();
  await page.getByRole('link', { name: /Switch from Gmail to Proton Mail/ }).click();
  await expect(page).toHaveURL(/\/en\/guides\/gmail-vers-proton-mail$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Before you start' })).toBeVisible();
  await expect(page.locator('.lang-switch')).toHaveAttribute('href', '/guides/gmail-vers-proton-mail');
  await expect(page.getByRole('link', { name: 'Open my check-up' })).toHaveAttribute('href', '/en/check-up');
});

test('demande RGPD en anglais : lettre en anglais, service présélectionné', async ({ page }) => {
  await page.goto('/en/delete-account-gdpr?service=gmail');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('h1')).toHaveText('Account deletion request (GDPR)');
  await expect(page.getByLabel('Service to leave')).toHaveValue('gmail');
  await page.getByLabel('Your full name').fill('Sam Lee');
  await expect(page.locator('.letter__body')).toContainText('Under Article 17 of the General Data Protection Regulation (GDPR)');
  await expect(page.locator('.letter__body')).toContainText('Sam Lee');
  await expect(page.locator('.lang-switch')).toHaveAttribute('href', '/suppression-compte-rgpd');
});

test('pages de texte en anglais : score, confidentialité, à propos, suggestion (formulaire en anglais)', async ({ page }) => {
  for (const [path, h1, fr] of [
    ['/en/how-your-score-works', 'How your score works', '/comment-on-calcule-ton-score'],
    ['/en/privacy', 'Privacy policy', '/confidentialite'],
    ['/en/about', 'About Gafout', '/a-propos'],
    ['/en/legal-notice', 'Legal notice', '/mentions-legales'],
  ]) {
    await page.goto(path!);
    await expect(page.locator('h1')).toHaveText(h1!);
    await expect(page.locator('.lang-switch')).toHaveAttribute('href', fr!);
  }
  await page.goto('/en/suggest-an-alternative');
  await expect(page.locator('input[name="lang"]')).toHaveValue('en');
  await expect(page.getByLabel('Name of the alternative (required)')).toBeVisible();
  await page.goto('/confidentialite');
  await expect(page.locator('.lang-switch')).toHaveAttribute('href', '/en/privacy');
});

test('critères, données, comptes liés et version gratuite en anglais', async ({ page }) => {
  for (const [path, h1, fr] of [
    ['/en/our-criteria', 'Our selection criteria', '/nos-criteres'],
    ['/en/download-your-data', 'Download your data before you leave', '/recuperer-ses-donnees'],
    ['/en/accounts-linked-to-google', 'Find the accounts linked to Google or Facebook', '/comptes-lies-google'],
    ['/en/leave-big-tech-for-free', 'Leave Big Tech for free', '/se-degafamiser-gratuitement'],
  ]) {
    await page.goto(path!);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('h1')).toHaveText(h1!);
    await expect(page.locator('.lang-switch')).toHaveAttribute('href', fr!);
  }
});

test('pourquoi quitter : total des amendes et période affichés (FR et EN)', async ({ page }) => {
  await page.goto('/pourquoi-quitter-les-gafam');
  await expect(page.locator('.why-total__n')).toHaveText(/^Plus de \d+(,\d)? milliards d’euros$/);
  await expect(page.locator('.why-scope')).toContainText('pas un inventaire complet');
  await page.goto('/en/why-leave-big-tech');
  await expect(page.locator('.why-total__n')).toHaveText(/^Over \d+(\.\d)? billion euros$/);
  await expect(page.locator('.why-scope')).toContainText('not a complete list');
});
