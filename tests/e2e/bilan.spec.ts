import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function openBilan(page: Page) {
  await page.goto('/bilan');
  // L'îlot est actif quand Astro a retiré l'attribut ssr.
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
}

async function choose(page: Page, service: string, option: string) {
  await page.getByRole('group', { name: service, exact: true }).getByRole('radio', { name: option }).check();
}

async function fillGmailChrome(page: Page) {
  await choose(page, 'Gmail', "Je l'utilise");
  await choose(page, 'Chrome', "Je l'ai déjà quitté");
  await page.getByRole('button', { name: 'Voir mon bilan' }).click();
  await expect(page.locator('h1')).toHaveText('Ton bilan');
}

const card = (page: Page, label: string) => page.locator('.summary-card', { hasText: label }).locator('.summary-card__value');

test.describe('bilan', () => {
  test('commence par l’inventaire, groupé par catégorie', async ({ page }) => {
    await openBilan(page);
    await expect(page.locator('h1')).toHaveText('Fais ton inventaire');
    await expect(page.locator('h1')).toHaveCount(1);
    const headings = await page.locator('main h2').allTextContents();
    expect(headings.slice(0, 3)).toEqual(['Messagerie', 'Photos', 'Stockage']);
    await expect(page.getByRole('group')).toHaveCount(15);
    await expect(page.getByRole('group', { name: 'Gmail', exact: true }).getByRole('radio', { name: "Je ne l'utilise pas" })).toBeChecked();
  });

  test('calcule le bilan pondéré et le garde après rechargement', async ({ page }) => {
    await openBilan(page);
    await fillGmailChrome(page);
    await expect(card(page, 'Services GAFAM')).toHaveText('2');
    await expect(card(page, 'À remplacer')).toHaveText('1');
    await expect(card(page, 'Déjà migrés')).toHaveText('1');
    // Gmail (3) encore utilisé, Chrome (2) quitté : 3 / 5 = 60 %.
    await expect(card(page, 'Dépendance GAFAM')).toHaveText('60 %');
    await expect(page.getByRole('progressbar', { name: 'Dépendance GAFAM' })).toHaveAttribute('aria-valuenow', '60');
    await page.reload();
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
    await expect(page.locator('h1')).toHaveText('Ton bilan');
    await expect(card(page, 'Dépendance GAFAM')).toHaveText('60 %');
  });

  test('filtre la liste de services', async ({ page }) => {
    await openBilan(page);
    await fillGmailChrome(page);
    const rows = page.locator('.service-row');
    await expect(rows).toHaveCount(2);
    await page.getByRole('button', { name: 'À faire', exact: true }).click();
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('Gmail');
    await expect(rows.first().getByRole('link', { name: /Commencer le guide|Voir les alternatives/ })).toHaveCount(1);
    await page.getByRole('button', { name: 'Migrés', exact: true }).click();
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('Chrome');
    await expect(rows.first().locator('.pill--migrated')).toHaveText('Migré');
    await expect(rows.first().getByRole('link', { name: 'Demande de suppression RGPD' })).toHaveAttribute('href', '/suppression-compte-rgpd?service=chrome');
  });

  test('met à jour un statut depuis l’onglet Migrations, avec confirmation', async ({ page }) => {
    await openBilan(page);
    await fillGmailChrome(page);
    await page.getByRole('tab', { name: 'Migrations' }).click();
    const gmail = page.getByRole('radiogroup', { name: 'Statut de Gmail' });
    await gmail.getByRole('radio', { name: 'En cours' }).check();
    await expect(page.getByRole('status')).toHaveText('Statut mis à jour');
    await gmail.getByRole('radio', { name: 'Migré' }).check();
    await page.getByRole('tab', { name: 'Bilan' }).click();
    await expect(card(page, 'Dépendance GAFAM')).toHaveText('0 %');
  });

  test('exporte le bilan en CSV', async ({ page }) => {
    await openBilan(page);
    await fillGmailChrome(page);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exporter en CSV' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('declic-bilan.csv');
    const content = await readFile((await file.path())!, 'utf8');
    expect(content).toContain('Gmail;Messagerie;À faire');
    expect(content).toContain('Chrome;Navigateur;Migré');
    await expect(page.getByRole('status')).toHaveText('Bilan exporté');
  });

  test('efface tout après confirmation', async ({ page }) => {
    await openBilan(page);
    await fillGmailChrome(page);
    await page.getByRole('button', { name: 'Tout effacer', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Effacer ton bilan ?' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Annuler' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator('h1')).toHaveText('Ton bilan');
    await page.getByRole('button', { name: 'Tout effacer', exact: true }).click();
    await dialog.getByRole('button', { name: 'Oui, tout effacer' }).click();
    await expect(page.locator('h1')).toHaveText('Fais ton inventaire');
    expect(await page.evaluate(() => localStorage.getItem('declic:v1'))).toBeNull();
  });

  test('permet de modifier l’inventaire sans perdre les choix', async ({ page }) => {
    await openBilan(page);
    await fillGmailChrome(page);
    await page.getByRole('button', { name: 'Modifier mon inventaire' }).click();
    await expect(page.getByRole('group', { name: 'Gmail', exact: true }).getByRole('radio', { name: "Je l'utilise" })).toBeChecked();
  });

  test('l’assistant IA est désactivé par défaut et rien ne part sur le réseau', async ({ page, baseURL }) => {
    const external: string[] = [];
    page.on('request', (r) => {
      if (!r.url().startsWith(new URL(baseURL!).origin)) external.push(r.url());
    });
    await openBilan(page);
    await fillGmailChrome(page);
    const panel = page.getByRole('complementary', { name: 'Assistant IA' });
    await expect(panel.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
    await expect(panel).toContainText("Ce qu'il reçoit si tu l'actives");
    await expect(panel).toContainText('Tout le reste de Déclic fonctionne sans lui');
    expect(external).toEqual([]);
  });

  test('l’inventaire se remplit entièrement au clavier', async ({ page, isMobile }) => {
    test.skip(isMobile, 'clavier testé sur ordinateur');
    await openBilan(page);
    await page.getByRole('group', { name: 'Gmail', exact: true }).getByRole('radio', { name: "Je ne l'utilise pas" }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('group', { name: 'Gmail', exact: true }).getByRole('radio', { name: "Je l'ai déjà quitté" })).toBeChecked();
  });

  test('aucune violation d’accessibilité, ni débordement', async ({ page }) => {
    await openBilan(page);
    const axe = () => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect((await axe()).violations.map((v) => v.id)).toEqual([]);
    await fillGmailChrome(page);
    expect((await axe()).violations.map((v) => v.id)).toEqual([]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBe(0);
  });
});
