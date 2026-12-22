import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('pages alternatives', () => {
  test('l’index range les 31 usages en 6 thèmes', async ({ page }) => {
    await page.goto('/alternatives');
    await expect(page.locator('h1')).toHaveText('Alternatives aux GAFAM');
    await expect(page.locator('.theme')).toHaveCount(6);
    await expect(page.locator('.theme a')).toHaveCount(31);
    // Liste complète : toutes les applis nommées, avec un lien vers leur fiche, repliées par défaut.
    const list = page.locator('.full-list');
    await expect(list.locator('dl')).toBeHidden();
    await list.locator('summary').click();
    await expect(list.locator('dl > div')).toHaveCount(31);
    await expect(list.getByRole('link', { name: 'Proton Mail', exact: true })).toHaveAttribute('href', '/alternatives/fiche/proton-mail');
  });

  test('page d’usage : mail, neutre, ordre alphabétique, liens vers les sites officiels', async ({ page }) => {
    await page.goto('/alternatives/messagerie');
    await expect(page.locator('h1')).toHaveText('Alternatives pour tes mails');
    await expect(page.locator('.direct-answer')).toContainText('Gmail, Outlook, iCloud Mail et Yahoo Mail');
    // « Remplace : » chaque service mène à sa page, dans le même onglet.
    const outlook = page.locator('.replaced').getByRole('link', { name: 'Outlook' });
    await expect(outlook).toHaveAttribute('href', '/alternatives/outlook');
    await expect(outlook).not.toHaveAttribute('target', /.*/);
    const names = await page.locator('.alt-row h3').allTextContents();
    expect(names.length).toBeGreaterThanOrEqual(4);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'fr')));
    await expect(page.getByText('Recommandée', { exact: true })).toHaveCount(0);
    await page.locator('#alt-proton-mail > summary').click();
    const cta = page.getByRole('link', { name: 'Aller sur le site de Proton Mail' });
    await expect(cta).toHaveAttribute('href', 'https://proton.me/mail');
    await expect(cta).toHaveAttribute('rel', /noopener noreferrer/);
  });

  test('drapeaux des pays et mention « Alternative européenne », expliquée sur /nos-criteres', async ({ page }) => {
    await page.goto('/alternatives/messagerie');
    const card = (name: string) => page.locator('.alt-row', { has: page.getByRole('heading', { name, exact: true }) });
    await expect(card('Mailo').locator('.alt-row__head')).toContainText('🇫🇷 France');
    await expect(card('Mailo').locator('.europe-note')).toContainText('Alternative européenne');
    await expect(card('Proton Mail').locator('.europe-note')).toContainText('Européenne, hors UE (Suisse)');
    await expect(card('mailbox.org').locator('.alt-row__head')).toContainText('🇩🇪 Allemagne');
    // Le détail est replié : on le déplie pour lire la mention et suivre le lien.
    await expect(card('Mailo')).not.toHaveAttribute('open', '');
    await card('Mailo').locator('summary').click();
    await expect(card('Mailo').locator('.caveat')).toBeVisible();
    await card('Mailo').getByRole('link', { name: 'Ce que ça implique' }).click();
    await expect(page).toHaveURL(/\/nos-criteres#europe$/);
    await expect(page.locator('#europe')).toContainText('Alternative européenne et souveraineté numérique');
  });

  test('page de service : Gmail renvoie au même choix et à la demande RGPD', async ({ page }) => {
    await page.goto('/alternatives/gmail');
    await expect(page.locator('h1')).toHaveText('Alternative à Gmail');
    await expect(page.getByRole('link', { name: /Demander la suppression de ton compte Gmail/ })).toHaveAttribute('href', '/suppression-compte-rgpd?service=gmail');
  });

  test('le navigateur propose Brave, Tor Browser et Firefox ; le téléphone GrapheneOS ; l’ordinateur Linux Mint', async ({ page }) => {
    await page.goto('/alternatives/navigateur');
    for (const n of ['Brave', 'Firefox', 'Tor Browser']) await expect(page.locator('.alt-row h3', { hasText: n })).toHaveCount(1);
    await page.goto('/alternatives/telephone');
    await expect(page.locator('.alt-row h3', { hasText: 'GrapheneOS' })).toHaveCount(1);
    await page.goto('/alternatives/ordinateur');
    await expect(page.locator('.alt-row h3', { hasText: 'Linux Mint' })).toHaveCount(1);
  });

  test('les alternatives imparfaites restent, « avec réserves », problème expliqué ; Cdiscount reste écarté', async ({ page }) => {
    await page.goto('/alternatives/musique');
    const qobuz = page.locator('.alt-row', { has: page.locator('h3', { hasText: 'Qobuz' }) });
    await expect(qobuz.getByText('Avec réserves', { exact: true })).toBeVisible();
    await qobuz.locator('summary').click();
    await expect(qobuz.locator('.caveat')).toContainText('pisteurs');
    await expect(qobuz.locator('.caveat').getByRole('link').first()).toHaveAttribute('href', /exodus-privacy/);
    await expect(page.locator('.alt-row', { has: page.locator('h3', { hasText: 'Navidrome' }) }).getByText('Avec réserves', { exact: true })).toHaveCount(0);

    await page.goto('/alternatives/achats');
    await expect(page.locator('.alt-row h3', { hasText: 'Leslibraires.fr' })).toHaveCount(1);
    await expect(page.locator('.alt-row h3', { hasText: 'Cdiscount' })).toHaveCount(0);
    await expect(page.locator('.excluded__item', { hasText: 'Cdiscount' }).getByText('Écartée')).toBeVisible();

    await page.goto('/nos-criteres');
    await expect(page.locator('h1')).toHaveText('Nos critères de sélection');
    await expect(page.locator('.prose ol > li')).toHaveCount(4);
    for (const name of ['Le Chat (Mistral)', 'Roole Map', 'Qobuz', 'Qwant']) await expect(page.locator('.reserved strong', { hasText: name })).toHaveCount(1);
  });

  test('« Pourquoi quitter Gmail ? » : faits datés et sourcés, puis ceux de Google ; page de synthèse', async ({ page }) => {
    await page.goto('/alternatives/gmail');
    const why = page.locator('section', { has: page.getByRole('heading', { name: 'Pourquoi quitter Gmail ?' }) });
    // Une ligne par fait : montant et titre court ; le texte et les sources se déplient.
    await expect(why.locator('.fact:visible')).toHaveCount(4);
    const cnil = why.locator('.fact').first();
    await expect(cnil.locator('summary')).toContainText(/325.M€.*pubs glissées.*Recours en cours/s);
    await expect(cnil.locator('.fact__body')).toBeHidden();
    await cnil.locator('summary').click();
    await expect(cnil.locator('.fact__sources').getByRole('link').first()).toHaveAttribute('href', /cnil\.fr/);
    await expect(why.locator('.fact__meta', { hasText: 'chez Google' }).first()).toBeVisible();
    await page.goto('/alternatives/1password');
    await expect(page.getByText('On n’a trouvé ni sanction ni fuite documentée pour 1Password')).toBeVisible();
    await page.goto('/pourquoi-quitter-les-gafam');
    for (const name of ['Google', 'Meta', 'Amazon', 'Microsoft', 'Apple']) await expect(page.getByRole('heading', { level: 3, name, exact: true })).toBeVisible();
    const google = page.locator('#google');
    await google.locator('summary').first().click();
    await expect(google.locator('.fact:visible').first()).toBeVisible();
    await expect(google.getByRole('link', { name: 'Gmail', exact: true })).toHaveAttribute('href', '/alternatives/gmail');
  });

  test('réseaux sociaux : mise en garde « réseaux de substitution » ; Snapchat avec les messageries', async ({ page }) => {
    await page.goto('/alternatives/reseaux-sociaux');
    await expect(page.locator('.usage-note')).toContainText('réseaux de substitution');
    await page.goto('/alternatives/instagram');
    await expect(page.locator('.usage-note')).toContainText('réseaux de substitution');
    await page.goto('/alternatives/snapchat');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Alternative à Snapchat');
    await expect(page.locator('.alt-row h3', { hasText: 'Signal' })).toHaveCount(1);
  });

  test('aucun JavaScript, aucune violation axe, pas de débordement', async ({ page }) => {
    for (const path of ['/alternatives', '/alternatives/messagerie', '/alternatives/gmail']) {
      await page.goto(path);
      // Seule exception : le script de recherche de /alternatives, servi par Gafout (/_astro, CSP 'self').
      const scripts = page.locator('script:not([type="application/ld+json"])');
      if (path === '/alternatives') {
        await expect(scripts).toHaveCount(1);
        await expect(scripts).toHaveAttribute('src', /^\/_astro\//);
      } else await expect(scripts).toHaveCount(0);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(results.violations.map((v) => v.id), path).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBe(0);
    }
  });
});

test('badge « Engagement écologique » : visible, sourcé, expliqué sur /nos-criteres#ecologie', async ({ page }) => {
  await page.goto('/alternatives/recherche');
  const ecosia = page.locator('.alt-row', { has: page.getByRole('heading', { name: 'Ecosia', exact: true }) });
  // Indépendant de la vie privée : Ecosia reste « avec réserves ».
  await expect(ecosia.getByText('Avec réserves', { exact: true })).toBeVisible();
  await ecosia.locator('summary').click();
  await expect(ecosia.locator('.eco-note')).toContainText('certifié');
  await expect(ecosia.locator('.eco-note').getByRole('link', { name: 'bcorporation.net' })).toHaveAttribute('target', '_blank');
  await ecosia.locator('.eco-note').getByRole('link', { name: 'Notre critère' }).click();
  await expect(page).toHaveURL(/\/nos-criteres#ecologie$/);
  await expect(page.locator('#ecologie')).toBeVisible();
});

test('filtres sans JavaScript : ils se combinent, et le disent quand rien ne correspond', async ({ page }) => {
  await page.goto('/alternatives/messagerie');
  const rows = page.locator('.alt-row:visible');
  const all = await rows.count();
  const free = page.getByRole('checkbox', { name: /^Gratuit/ });
  await free.check({ force: true });
  await expect(page.locator('#alt-posteo')).toBeHidden(); // payant
  expect(await rows.count()).toBeLessThan(all);
  await page.getByRole('checkbox', { name: /^Open source/ }).check({ force: true });
  await expect(page.locator('#alt-mailfence')).toBeHidden(); // gratuit, mais code fermé
  await expect(page.locator('#alt-proton-mail')).toBeVisible();
  await expect(page.locator('.alt-list__none')).toBeHidden();
  // Podcasts, notes… : le message n'apparaît que si aucune ligne n'est visible.
  for (const usage of ['ordinateur', 'telephone', 'ia', 'recherche', 'vpn', 'cartes']) {
    await page.goto(`/alternatives/${usage}`);
    const boxes = await page.locator('.filters input').all();
    for (const box of boxes) await box.check({ force: true });
    expect(await page.locator('.alt-list__none').isVisible(), usage).toBe((await rows.count()) === 0);
  }
});

test('« + / − » : ce qu’on gagne et ce qu’on perd, sur la fiche et dans le bilan', async ({ page }) => {
  await page.goto('/alternatives/gmail');
  const proton = page.locator('.alt-row', { has: page.getByRole('heading', { name: 'Proton Mail', exact: true }) });
  await proton.locator('summary').click();
  await expect(proton.locator('.tradeoffs__title')).toHaveText('Par rapport à Gmail');
  await expect(proton.getByRole('list', { name: 'Ce que tu gagnes' }).locator('li').first()).toBeVisible();
  await expect(proton.getByRole('list', { name: 'Ce que tu perds' }).locator('li').first()).toBeVisible();
});

test('« Le plus proche » : sur /alternatives/x, Bluesky en tête avec son badge ; dans le bilan aussi', async ({ page }) => {
  await page.goto('/alternatives/x');
  const first = page.locator('.alt-row').first();
  await expect(first.locator('h3')).toHaveText('Bluesky');
  await expect(first.locator('.closest-badge')).toHaveText('★ Le plus proche de X (Twitter)');
  await expect(page.locator('.direct-answer')).toContainText('en commençant par Bluesky et Mastodon');
  // Sur une page d'usage, l'ordre reste alphabétique et sans badge.
  await page.goto('/alternatives/reseaux-sociaux');
  await expect(page.locator('.closest-badge')).toHaveCount(0);

  await page.goto('/bilan');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'X (Twitter)', exact: true }).check();
  await page.getByRole('button', { name: 'Voir mon bilan' }).click();
  const options = await page.getByLabel('Remplacer X (Twitter) par').locator('option').allTextContents();
  expect(options[1]).toBe('★ Bluesky (le plus proche)');
});
