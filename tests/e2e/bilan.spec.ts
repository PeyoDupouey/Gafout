import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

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

const score = (page: Page) => page.locator('.overview__value');
const stat = (page: Page, tone: string) => page.locator(`.stat--${tone} .stat__value`);
const freed = (page: Page) => page.locator('.stat:not([class*="--"]) .stat__value');

test.describe('bilan', () => {
  test('inventaire : une carte par usage, avec les logos à cocher', async ({ page }) => {
    await openBilan(page);
    await expect(page.locator('h1')).toHaveText('Fais ton inventaire');
    await expect(page.locator('.usage-card')).toHaveCount(20);
    // 10 usages courants dépliés, les 10 autres repliés sous « Autres usages ».
    await expect(page.locator('.inventory > .inventory__grid > .usage-card')).toHaveCount(10);
    await expect(page.locator('.inventory__more')).not.toHaveAttribute('open', '');
    const mail = usage(page, 'Mail');
    for (const name of ['Gmail', 'Outlook', 'iCloud Mail']) await expect(mail.getByRole('checkbox', { name, exact: true })).not.toBeChecked();
    await expect(mail.locator('.brand-logo img').first()).toBeVisible();
    await page.locator('.inventory__more > summary').click();
    await expect(usage(page, "Système de l'ordinateur").getByRole('checkbox', { name: 'Windows' })).toHaveCount(1);
  });

  test('score par usage : Gmail (mail, 3) et Firefox déjà utilisé (navigateur, 2) → 60 %, gardé après rechargement', async ({ page }) => {
    await openBilan(page);
    await fillGmailFirefox(page);
    await expect(score(page)).toHaveText('60 %');
    await expect(stat(page, 'todo')).toHaveText('1');
    await expect(stat(page, 'migrated')).toHaveText('0');
    await expect(page.getByRole('heading', { name: 'Tu utilises déjà' })).toBeVisible();
    await page.reload();
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
    await expect(score(page)).toHaveText('60 %');
  });

  test('tableau de bord sur une page : prochaine étape, choix de l’alternative, statut, suppression du compte', async ({ page }) => {
    await openBilan(page);
    await page.getByRole('checkbox', { name: 'Gmail', exact: true }).check();
    await page.locator('.inventory__more > summary').click(); // l'agenda est dans « Autres usages »
    await page.getByRole('checkbox', { name: 'Google Agenda', exact: true }).check();
    await page.getByRole('button', { name: 'Voir mon bilan' }).click();

    // Plus d'onglets : la prochaine étape propose l'usage qui pèse le plus (le mail, poids 3).
    await expect(page.getByRole('tab')).toHaveCount(0);
    const next = page.locator('.next');
    await expect(next.locator('.next__title')).toHaveText('Remplacer Gmail');
    const seeAlts = next.getByRole('link', { name: 'Voir les alternatives à Gmail' });
    await expect(seeAlts).toHaveAttribute('href', '/alternatives/gmail');
    await expect(seeAlts).not.toHaveAttribute('target', '_blank');
    await expect(freed(page)).toHaveText('0/2');

    // Choisir Proton Mail sur la carte de Gmail : la migration passe « en cours », le guide est proposé.
    await page.getByLabel('Remplacer Gmail par').selectOption({ label: 'Proton Mail' });
    await expect(page.getByRole('status')).toHaveText('Alternative choisie');
    await expect(page.getByRole('radiogroup', { name: 'Statut de Gmail' }).getByRole('radio', { name: 'En cours' })).toBeChecked();
    await expect(next.locator('.next__title')).toHaveText('Termine : Gmail → Proton Mail');
    await expect(next.getByRole('link', { name: 'Suivre le guide' })).toHaveAttribute('href', '/guides/gmail-vers-proton-mail');

    // Migré : la carte propose la suppression du compte, les compteurs suivent.
    await page.getByRole('radiogroup', { name: 'Statut de Gmail' }).getByRole('radio', { name: 'Migré' }).check();
    await expect(page.getByRole('link', { name: 'Supprimer mon compte Gmail' })).toHaveAttribute('href', '/suppression-compte-rgpd?service=gmail');
    await expect(stat(page, 'migrated')).toHaveText('1');
    await expect(freed(page)).toHaveText('1/2');
    await page.getByRole('button', { name: /^Migrés/ }).click();
    await expect(page.locator('.svc')).toHaveCount(1);

    // Revenir plus tard : tout est retrouvé.
    await page.reload();
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
    await expect(stat(page, 'migrated')).toHaveText('1');
    await expect(page.getByLabel('Remplacer Gmail par')).toHaveValue('proton-mail');
  });

  test('sauvegarde dans un fichier puis reprise sur un navigateur vide', async ({ page, browser }) => {
    await openBilan(page);
    await fillGmailFirefox(page);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Sauvegarder dans un fichier' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('gafout-sauvegarde.json');
    const path = (await file.path())!;

    const other = await browser.newPage();
    await other.goto('/bilan');
    await expect(other.locator('astro-island[ssr]')).toHaveCount(0);
    await other.locator('.inventory__restore input[type=file]').setInputFiles(path);
    await expect(other.locator('h1')).toHaveText('Ton bilan');
    await expect(other.getByRole('status')).toHaveText('Bilan repris depuis ta sauvegarde');
    await expect(other.locator('.overview__value')).toHaveText('60 %');
    await other.close();
  });

  test('un fichier qui n’est pas une sauvegarde est refusé', async ({ page }) => {
    await openBilan(page);
    await page.locator('.inventory__restore input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
    await expect(page.getByRole('status')).toHaveText('Ce fichier n’est pas une sauvegarde Gafout');
    await expect(page.locator('h1')).toHaveText('Fais ton inventaire');
  });

  test('ouvrir « J’utilise déjà une alternative » ne déplace pas les autres cartes', async ({ page }) => {
    await openBilan(page);
    const others = page.locator('.inventory > .inventory__grid > .usage-card').filter({ hasNot: page.getByRole('heading', { name: 'Navigateur', exact: true }) });
    const before = await others.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
    const summary = usage(page, 'Navigateur').locator('summary');
    await summary.scrollIntoViewIfNeeded();
    const top = async () => Math.round((await summary.boundingBox())!.y);
    const y = await top();
    await summary.click();
    await expect(usage(page, 'Navigateur').locator('details')).toHaveAttribute('open', '');
    // Le bouton cliqué reste sous le doigt, et aucune carte ne change de colonne.
    expect(await top()).toBe(y);
    const after = await others.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
    expect(after).toEqual(before);
  });

  test('liens : le site officiel s’ouvre dans un nouvel onglet, les pages de Gafout dans la même', async ({ page }) => {
    await openBilan(page);
    await fillGmailFirefox(page);
    const firefox = page.locator('.already').getByRole('link', { name: /Firefox/ });
    await expect(firefox).toHaveAttribute('href', /^https:\/\//);
    await expect(firefox).toHaveAttribute('target', '_blank');
    await expect(firefox).toHaveAttribute('rel', /noopener noreferrer/);
    const internalInNewTab = await page.locator('.dashboard a[href^="/"]').evaluateAll((as) => as.filter((a) => a.getAttribute('target')).length);
    expect(internalInNewTab).toBe(0);
    await expect(page.getByText('Recommandée', { exact: true })).toHaveCount(0);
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
    expect(await page.evaluate(() => localStorage.getItem('gafout:v1'))).toBeNull();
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
  const group = page.getByRole('radiogroup', { name: 'Statut de Gmail' });
  const colorOf = (label: string) => group.locator('.segmented__option', { hasText: label }).locator('span').evaluate((el) => getComputedStyle(el).color);
  await expect.poll(() => colorOf('À faire')).toBe('rgb(180, 35, 24)');
  await group.getByRole('radio', { name: 'En cours' }).check();
  await expect.poll(() => colorOf('En cours')).toBe('rgb(181, 71, 8)');
  await group.getByRole('radio', { name: 'Migré' }).check();
  await expect.poll(() => colorOf('Migré')).toBe('rgb(30, 122, 79)');
});

test('bilan : choisir une alternative affiche ce qu’on gagne et ce qu’on perd', async ({ page }) => {
  await page.goto('/bilan');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'Gmail', exact: true }).check();
  await page.getByRole('button', { name: 'Voir mon bilan' }).click();
  await page.getByLabel('Remplacer Gmail par').selectOption({ label: 'Proton Mail' });
  const box = page.locator('.svc .tradeoffs');
  await expect(box.locator('.tradeoffs__title')).toHaveText('Proton Mail par rapport à Gmail');
  await expect(box.getByRole('list', { name: 'Ce que tu gagnes' }).locator('li').first()).toBeVisible();
});

test('parrainage Proton : invisible avant le choix, affiché seulement après avoir choisi Proton', async ({ page }) => {
  // Jamais sur les fiches.
  await page.goto('/alternatives/gmail');
  await expect(page.locator('a[href*="pr.tn"]')).toHaveCount(0);

  await page.goto('/bilan');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'Gmail', exact: true }).check();
  await page.getByRole('button', { name: 'Voir mon bilan' }).click();
  await expect(page.locator('a[href*="pr.tn"]')).toHaveCount(0);

  await page.getByLabel('Remplacer Gmail par').selectOption({ label: 'Tuta' });
  await expect(page.locator('a[href*="pr.tn"]')).toHaveCount(0);

  await page.getByLabel('Remplacer Gmail par').selectOption({ label: 'Proton Mail' });
  const link = page.getByRole('link', { name: 'Ouvrir Proton Mail avec le parrainage' });
  await expect(link).toHaveAttribute('href', 'https://pr.tn/ref/TNJQVAZQ');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', /sponsored/);
  await expect(page.locator('.referral').getByRole('link', { name: 'Pourquoi ?' })).toHaveAttribute('href', '/nos-criteres#parrainage');
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
});
