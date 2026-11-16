import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function openBilan(page: Page) {
  await page.goto('/bilan');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
}

const usage = (page: Page, label: string) => page.locator('.usage-card', { has: page.getByRole('heading', { name: label, exact: true }) });

async function useAlternative(page: Page, usageLabel: string, alternative: string) {
  const card = usage(page, usageLabel);
  const details = card.locator('details');
  if (!(await details.getAttribute('open'))) await card.locator('summary').click();
  await card.getByRole('checkbox', { name: alternative, exact: true }).check();
}

async function fillGmailFirefox(page: Page) {
  await page.getByRole('checkbox', { name: 'Gmail', exact: true }).check();
  await useAlternative(page, 'Navigateur', 'Firefox');
  await page.getByRole('button', { name: 'Voir mon bilan' }).click();
  await expect(page.locator('h1')).toHaveText('Ton bilan');
}

const card = (page: Page, label: string) => page.locator('.summary-card', { hasText: label }).locator('.summary-card__value');

test.describe('bilan', () => {
  test('inventaire : une carte par usage, avec les logos à cocher', async ({ page }) => {
    await openBilan(page);
    await expect(page.locator('h1')).toHaveText('Fais ton inventaire');
    await expect(page.locator('.usage-card')).toHaveCount(19);
    const mail = usage(page, 'Mail');
    for (const name of ['Gmail', 'Outlook', 'iCloud Mail']) await expect(mail.getByRole('checkbox', { name, exact: true })).not.toBeChecked();
    await expect(mail.locator('.brand-logo img').first()).toBeVisible();
    await expect(usage(page, "Système de l'ordinateur").getByRole('checkbox', { name: 'Windows' })).toHaveCount(1);
  });

  test('score par usage : Gmail (mail, 3) et Firefox déjà utilisé (navigateur, 2) → 60 %, gardé après rechargement', async ({ page }) => {
    await openBilan(page);
    await fillGmailFirefox(page);
    await expect(card(page, 'Services GAFAM')).toHaveText('1');
    await expect(card(page, 'À remplacer')).toHaveText('1');
    await expect(card(page, 'Dépendance GAFAM')).toHaveText('60 %');
    await expect(page.getByText(/tu utilises déjà 1 alternative/)).toBeVisible();
    await page.reload();
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
    await expect(card(page, 'Dépendance GAFAM')).toHaveText('60 %');
  });

  test('statuts, filtres et lien RGPD après migration', async ({ page }) => {
    await openBilan(page);
    await page.getByRole('checkbox', { name: 'Gmail', exact: true }).check();
    await page.getByRole('checkbox', { name: 'Chrome', exact: true }).check();
    await page.getByRole('button', { name: 'Voir mon bilan' }).click();
    await page.getByRole('tab', { name: 'Migrations' }).click();
    await page.getByRole('radiogroup', { name: 'Statut de Chrome' }).getByRole('radio', { name: 'Migré' }).check();
    await expect(page.getByRole('status')).toHaveText('Statut mis à jour');
    await page.getByRole('tab', { name: 'Bilan' }).click();
    const rows = page.locator('.service-row');
    await expect(rows).toHaveCount(2);
    await page.getByRole('button', { name: 'Migrés', exact: true }).click();
    await expect(rows).toHaveCount(1);
    await expect(rows.first().getByRole('link', { name: 'Demande de suppression RGPD' })).toHaveAttribute('href', '/suppression-compte-rgpd?service=chrome');
    await page.getByRole('button', { name: 'À faire', exact: true }).click();
    await expect(rows.first().getByRole('link', { name: /Voir les alternatives/ })).toHaveAttribute('href', '/alternatives/messagerie');
  });

  test('onglet Alternatives : liens directs vers les sites officiels', async ({ page }) => {
    await openBilan(page);
    await fillGmailFirefox(page);
    await page.getByRole('tab', { name: 'Alternatives' }).click();
    const proton = page.getByRole('link', { name: /Proton Mail/ });
    await expect(proton).toHaveAttribute('href', 'https://proton.me/mail');
    await expect(proton).toHaveAttribute('rel', /noopener noreferrer/);
    await expect(page.getByText('Recommandée', { exact: true })).toHaveCount(0);
  });

  test('exporte le bilan en CSV', async ({ page }) => {
    await openBilan(page);
    await fillGmailFirefox(page);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exporter en CSV' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('declic-bilan.csv');
    const content = await readFile((await file.path())!, 'utf8');
    expect(content).toContain('Service GAFAM;Gmail;Mail;À faire');
    expect(content).toContain('Alternative utilisée;Firefox;Navigateur');
    await expect(page.getByRole('status')).toHaveText('Bilan exporté');
  });

  test('efface tout après confirmation, et l’inventaire se modifie sans perte', async ({ page }) => {
    await openBilan(page);
    await fillGmailFirefox(page);
    await page.getByRole('button', { name: 'Modifier mon inventaire' }).click();
    await expect(page.getByRole('checkbox', { name: 'Gmail', exact: true })).toBeChecked();
    await expect(usage(page, 'Navigateur').getByRole('checkbox', { name: 'Firefox', exact: true })).toBeChecked();
    await page.getByRole('button', { name: 'Voir mon bilan' }).click();
    await page.getByRole('button', { name: 'Tout effacer', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Effacer ton bilan ?' });
    await dialog.getByRole('button', { name: 'Annuler' }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: 'Tout effacer', exact: true }).click();
    await dialog.getByRole('button', { name: 'Oui, tout effacer' }).click();
    await expect(page.locator('h1')).toHaveText('Fais ton inventaire');
    expect(await page.evaluate(() => localStorage.getItem('declic:v1'))).toBeNull();
  });

  test('assistant éteint, rien ne part sur le réseau', async ({ page, baseURL }) => {
    const external: string[] = [];
    page.on('request', (r) => {
      if (!r.url().startsWith(new URL(baseURL!).origin)) external.push(r.url());
    });
    await openBilan(page);
    await fillGmailFirefox(page);
    const panel = page.getByRole('complementary', { name: 'Assistant IA' });
    await expect(panel.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
    expect(external).toEqual([]);
  });

  test('se coche au clavier', async ({ page, isMobile }) => {
    test.skip(isMobile, 'clavier testé sur ordinateur');
    await openBilan(page);
    await page.getByRole('checkbox', { name: 'Gmail', exact: true }).focus();
    await page.keyboard.press('Space');
    await expect(page.getByRole('checkbox', { name: 'Gmail', exact: true })).toBeChecked();
  });

  test('aucune violation d’accessibilité, ni débordement', async ({ page }) => {
    await openBilan(page);
    const axe = () => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect((await axe()).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target).join(' | ')}`)).toEqual([]);
    await fillGmailFirefox(page);
    expect((await axe()).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target).join(' | ')}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });
});

test('les statuts ont chacun leur couleur : rouge, orange, vert', async ({ page }) => {
  await page.goto('/bilan');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'Gmail', exact: true }).check();
  await page.getByRole('button', { name: 'Voir mon bilan' }).click();
  await page.getByRole('tab', { name: 'Migrations' }).click();
  const group = page.getByRole('radiogroup', { name: 'Statut de Gmail' });
  const colorOf = (label: string) => group.locator('.segmented__option', { hasText: label }).locator('span').evaluate((el) => getComputedStyle(el).color);
  await expect.poll(() => colorOf('À faire')).toBe('rgb(180, 35, 24)');
  await group.getByRole('radio', { name: 'En cours' }).check();
  await expect.poll(() => colorOf('En cours')).toBe('rgb(181, 71, 8)');
  await group.getByRole('radio', { name: 'Migré' }).check();
  await expect.poll(() => colorOf('Migré')).toBe('rgb(30, 122, 79)');
});

test('assistant activé : n’envoie que les services et la question masquée, puis affiche la réponse', async ({ page }) => {
  let sent: Record<string, unknown> | null = null;
  await page.route('**/api/assistant', async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ answer: 'Tu peux regarder Proton Mail ou Tuta.', redacted: true }) });
  });
  await page.goto('/bilan');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'Gmail', exact: true }).check();
  await page.getByRole('button', { name: 'Voir mon bilan' }).click();
  const panel = page.getByRole('complementary', { name: 'Assistant IA' });
  await panel.getByRole('button', { name: "Activer l'assistant" }).click();
  await expect(panel.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  await panel.getByLabel('Ta question').fill('Je suis camille@example.org, par quoi remplacer Gmail ?');
  await expect(panel.getByText('Ton adresse ou ton numéro sera masqué avant l’envoi.')).toBeVisible();
  await panel.getByRole('button', { name: 'Poser la question' }).click();
  await expect(panel.getByText('Tu peux regarder Proton Mail ou Tuta.')).toBeVisible();
  expect(Object.keys(sent!).sort()).toEqual(['question', 'services']);
  expect(sent!.services).toEqual(['gmail']);
  expect(sent!.question).toBe('Je suis [adresse masquée], par quoi remplacer Gmail ?');
});

test('assistant sans serveur (développement) : message clair', async ({ page }) => {
  await page.goto('/bilan');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'Gmail', exact: true }).check();
  await page.getByRole('button', { name: 'Voir mon bilan' }).click();
  const panel = page.getByRole('complementary', { name: 'Assistant IA' });
  await panel.getByRole('switch').click();
  await panel.getByLabel('Ta question').fill('Bonjour');
  await panel.getByRole('button', { name: 'Poser la question' }).click();
  await expect(panel.getByText(/n’est pas disponible sur ce serveur/)).toBeVisible();
});
