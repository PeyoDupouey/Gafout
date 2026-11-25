import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PROSE = ['/confidentialite', '/comment-on-calcule-ton-score', '/nos-criteres', '/pourquoi-quitter-les-gafam', '/a-propos', '/mentions-legales', '/recuperer-ses-donnees', '/comptes-lies-google', '/se-degafamiser-gratuitement'];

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
  await expect(page.getByRole('row')).toHaveCount(27);
});

test('robots.txt, llms.txt et sitemap sont servis et cohérents', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('User-agent: GPTBot\nAllow: /');
  const llms = await request.get('/llms.txt');
  expect(llms.headers()['content-type']).toContain('text/plain');
  expect(await llms.text()).toContain('## Guides de migration');
  const sitemap = await (await request.get('/sitemap-0.xml')).text();
  // Adresses sans barre finale ni .html, comme les liens internes (aucune redirection).
  expect(sitemap).toContain('<loc>https://gafout.com/guides/gmail-vers-proton-mail</loc>');
  expect(sitemap).toContain('<loc>https://gafout.com/pourquoi-quitter-les-gafam</loc>');
  expect(sitemap).not.toContain('.html');
  expect(sitemap).not.toContain('/mentions-legales');
});

test('« Offre-moi un café » est dans l’en-tête, en vert, et mène à la page Liberapay (nouvel onglet, sans script)', async ({ page }) => {
  await page.goto('/');
  const donate = page.locator('.site-header').getByRole('link', { name: 'Offre-moi un café' });
  await expect(donate).toBeVisible();
  await expect(donate).toHaveAttribute('href', 'https://liberapay.com/Peyo/donate');
  await expect(donate).toHaveAttribute('target', '_blank');
  expect(await donate.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(30, 122, 79)');
  await expect(page.locator('script[src*="liberapay"], img[src*="liberapay"]')).toHaveCount(0);
  await page.goto('/a-propos');
  await expect(page.locator('#soutenir ~ p').getByRole('link', { name: 'Offre-moi un café' })).toHaveAttribute('href', 'https://liberapay.com/Peyo/donate');
});

test('menu : liens sur ordinateur, burger sur mobile, rubrique en cours signalée', async ({ page, isMobile }) => {
  await page.goto('/alternatives/gmail');
  const NAV = ['Alternatives', 'Guides', 'Pourquoi les quitter', 'Supprimer un compte'];
  let nav;
  if (isMobile) {
    await expect(page.getByRole('navigation', { name: 'Navigation principale' })).toBeHidden();
    const burger = page.locator('.burger');
    await expect(burger).not.toHaveAttribute('open', '');
    await burger.locator('summary').click();
    await expect(burger).toHaveAttribute('open', '');
    nav = page.getByRole('navigation', { name: 'Menu' });
    await expect(nav.getByRole('link', { name: 'Faire mon bilan' })).toBeVisible();
  } else {
    await expect(page.locator('.burger')).toBeHidden();
    nav = page.getByRole('navigation', { name: 'Navigation principale' });
  }
  for (const name of NAV) await expect(nav.getByRole('link', { name })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Alternatives' })).toHaveAttribute('aria-current', 'page');
  await expect(nav.getByRole('link', { name: 'Guides' })).not.toHaveAttribute('aria-current', /.*/);
  await expect(page.getByRole('navigation', { name: 'Le site' }).getByRole('link', { name: 'Supprimer un compte' })).toHaveAttribute('href', '/suppression-compte-rgpd');
});

test('chaque entrée du menu a sa section sur l’accueil', async ({ page }) => {
  await page.goto('/');
  const main = page.locator('main');
  for (const href of ['/bilan', '/alternatives', '/guides', '/pourquoi-quitter-les-gafam', '/suppression-compte-rgpd']) {
    expect(await main.locator(`a[href="${href}"]`).count(), href).toBeGreaterThan(0);
  }
});

test('guides : balisage HowTo avec les étapes, ancres d’étapes présentes', async ({ page }) => {
  await page.goto('/guides/chrome-vers-firefox');
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const howto = blocks.map((b) => JSON.parse(b)).flat().find((d) => d['@type'] === 'HowTo');
  expect(howto.step.length).toBeGreaterThan(1);
  await expect(page.locator('#etape-1')).toHaveCount(1);
});

test('kit gratuit : tableau calculé depuis les fiches, lien vers chaque usage', async ({ page }) => {
  await page.goto('/se-degafamiser-gratuitement');
  const mail = page.getByRole('row').filter({ has: page.getByRole('link', { name: 'Mail' }) });
  await expect(mail).toContainText('Thunderbird');
  await expect(mail.getByRole('link', { name: 'Mail' })).toHaveAttribute('href', '/alternatives/messagerie');
});

test('llms-full.txt liste toutes les alternatives, /a-propos explique comment citer Gafout', async ({ page, request }) => {
  const full = await request.get('/llms-full.txt');
  expect(full.status()).toBe(200);
  const txt = await full.text();
  expect(txt).toContain('## Mail');
  expect(txt).toContain('Proton Mail (https://proton.me/mail)');
  expect(txt).not.toContain('pr.tn'); // jamais de lien de parrainage hors du bilan
  await page.goto('/a-propos');
  await expect(page.locator('#citer')).toHaveText('Comment citer Gafout');
  await expect(page.locator('blockquote.citation')).toContainText('Gafout (https://gafout.com) est un site français');
});
