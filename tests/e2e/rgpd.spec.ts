import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('générateur de demande RGPD', () => {
  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  });

  test('prérempli depuis ?service=, génère et copie la lettre', async ({ page, baseURL, isMobile }) => {
    const external: string[] = [];
    page.on('request', (r) => {
      if (!r.url().startsWith(new URL(baseURL!).origin)) external.push(r.url());
    });
    await page.goto('/suppression-compte-rgpd?service=gmail');
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
    await expect(page.locator('h1')).toHaveText('Demande de suppression de compte (RGPD)');
    await expect(page.getByLabel('Service à quitter')).toHaveValue('gmail');
    await page.getByLabel('Ton nom et prénom').fill('Camille Martin');
    await page.getByLabel('Adresse e-mail de ton compte').fill('camille@example.org');
    const preview = page.locator('.letter');
    await expect(preview).toContainText('À l’attention de Google Ireland Limited');
    await expect(preview).toContainText('camille@example.org');
    await expect(page.getByRole('link', { name: /Ouvrir le formulaire de contact/ })).toHaveAttribute('href', 'https://support.google.com/policies?p=privpol_privts&hl=fr');
    await page.getByRole('button', { name: 'Copier la demande' }).click();
    await expect(page.getByRole('status')).toHaveText('Demande RGPD copiée');
    if (!isMobile) {
      const copied = await page.evaluate(() => navigator.clipboard.readText());
      expect(copied).toContain('Objet : Demande d’effacement');
      expect(copied).toContain('Camille Martin');
    }
    expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
    expect(external).toEqual([]);
  });

  test('signale une adresse mal formée', async ({ page }) => {
    await page.goto('/suppression-compte-rgpd');
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
    const email = page.getByLabel('Adresse e-mail de ton compte');
    await email.fill('camille@');
    await email.blur();
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#rgpd-email-erreur')).toHaveText('Cette adresse ne semble pas complète, vérifie-la.');
  });

  test('par e-mail : adresse du DPO, messagerie pré-remplie, adresse copiable (Spotify)', async ({ page, isMobile }) => {
    await page.goto('/suppression-compte-rgpd?service=spotify');
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
    await page.getByLabel('Ton nom et prénom').fill('Camille Martin');
    await expect(page.locator('.letter')).toContainText('À l’attention de Spotify AB');
    await expect(page.locator('.gdpr__email')).toHaveText('privacy@spotify.com');
    const mail = page.getByRole('link', { name: 'Ouvrir dans ma messagerie' });
    const href = (await mail.getAttribute('href'))!;
    expect(href.startsWith('mailto:privacy@spotify.com?subject=')).toBe(true);
    expect(decodeURIComponent(href)).toContain('Camille Martin');
    await expect(mail).not.toHaveAttribute('target', /.*/);
    await page.getByRole('button', { name: 'Copier l’adresse' }).click();
    await expect(page.getByRole('status')).toHaveText('Adresse copiée');
    if (!isMobile) expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('privacy@spotify.com');
  });

  test('explique quand le contact n’est pas vérifié (Reddit)', async ({ page }) => {
    await page.goto('/suppression-compte-rgpd?service=reddit');
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
    await expect(page.locator('.letter')).not.toContainText('À l’attention de');
    await expect(page.getByText(/pas encore pu vérifier le contact officiel/)).toBeVisible();
  });

  test('aucune violation axe, pas de débordement', async ({ page }) => {
    await page.goto('/suppression-compte-rgpd?service=gmail');
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });
});
