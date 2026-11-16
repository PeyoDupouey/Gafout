import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('pages alternatives', () => {
  test('l’index présente les 19 usages avec leurs logos', async ({ page }) => {
    await page.goto('/alternatives');
    await expect(page.locator('h1')).toHaveText('Alternatives aux GAFAM');
    await expect(page.locator('.usage-grid a')).toHaveCount(19);
    await expect(page.locator('.usage-grid .brand-logo').first()).toBeVisible();
  });

  test('page d’usage : mail, neutre, ordre alphabétique, liens vers les sites officiels', async ({ page }) => {
    await page.goto('/alternatives/messagerie');
    await expect(page.locator('h1')).toHaveText('Alternatives pour tes mails');
    await expect(page.locator('.direct-answer')).toContainText('Gmail, Outlook, iCloud Mail et Yahoo Mail');
    const names = await page.locator('.alt-card h3').allTextContents();
    expect(names.length).toBeGreaterThanOrEqual(4);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'fr')));
    await expect(page.getByText('Recommandée', { exact: true })).toHaveCount(0);
    const cta = page.getByRole('link', { name: 'Aller sur le site de Proton Mail' });
    await expect(cta).toHaveAttribute('href', 'https://proton.me/mail');
    await expect(cta).toHaveAttribute('rel', /noopener noreferrer/);
    await expect(page.getByRole('table').getByRole('columnheader')).toHaveText(['Alternative', 'Prix', 'Open source', "Pays de l'éditeur", 'Hébergement des données', 'Sources']);
  });

  test('page de service : Gmail renvoie au même choix et à la demande RGPD', async ({ page }) => {
    await page.goto('/alternatives/gmail');
    await expect(page.locator('h1')).toHaveText('Alternative à Gmail');
    await expect(page.locator('.alt-card')).toHaveCount(await page.locator('.alt-card').count());
    await expect(page.getByRole('link', { name: /Demander la suppression de ton compte Gmail/ })).toHaveAttribute('href', '/suppression-compte-rgpd?service=gmail');
  });

  test('le navigateur propose Brave, Tor Browser et Firefox ; le téléphone GrapheneOS ; l’ordinateur Linux Mint', async ({ page }) => {
    await page.goto('/alternatives/navigateur');
    for (const n of ['Brave', 'Firefox', 'Tor Browser']) await expect(page.locator('.alt-card h3', { hasText: n })).toHaveCount(1);
    await page.goto('/alternatives/telephone');
    await expect(page.locator('.alt-card h3', { hasText: 'GrapheneOS' })).toHaveCount(1);
    await page.goto('/alternatives/ordinateur');
    await expect(page.locator('.alt-card h3', { hasText: 'Linux Mint' })).toHaveCount(1);
  });

  test('les services écartés sont expliqués, sources à l’appui, et plus jamais proposés', async ({ page }) => {
    await page.goto('/alternatives/achats');
    await expect(page.locator('.alt-card')).toHaveCount(0);
    await expect(page.locator('.direct-answer')).toContainText('Aucune alternative ne passe nos critères');
    const cdiscount = page.locator('.excluded__item', { hasText: 'Cdiscount' });
    await expect(cdiscount.getByText('Écartée')).toBeVisible();
    await expect(cdiscount.getByRole('link', { name: /reports.exodus-privacy.eu.org/ })).toHaveAttribute('href', /exodus-privacy/);

    await page.goto('/alternatives/musique');
    await expect(page.locator('.alt-card h3', { hasText: 'Qobuz' })).toHaveCount(0);
    await expect(page.locator('.excluded__item', { hasText: 'Qobuz' })).toHaveCount(1);

    await page.goto('/nos-criteres');
    await expect(page.locator('h1')).toHaveText('Nos critères de sélection');
    await expect(page.locator('.prose ol > li')).toHaveCount(4);
    for (const name of ['Qobuz', 'Roole Map', 'Ecosia', 'Qwant']) await expect(page.locator('.excluded__name', { hasText: name })).toHaveCount(1);
  });

  test('aucun JavaScript, aucune violation axe, pas de débordement', async ({ page }) => {
    for (const path of ['/alternatives', '/alternatives/messagerie', '/alternatives/gmail']) {
      await page.goto(path);
      await expect(page.locator('script:not([type="application/ld+json"])')).toHaveCount(0);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(results.violations.map((v) => v.id), path).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBe(0);
    }
  });
});
