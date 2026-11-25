import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('accueil', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('un seul H1, celui de la spec', async ({ page }) => {
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Coupe le cordon avec les GAFAM.');
  });

  test('les sections de la spec sont présentes, dans l’ordre', async ({ page }) => {
    const h2 = await page.locator('main h2').allTextContents();
    expect(h2).toEqual([
      'Google, Apple, Meta, Amazon, Microsoft et les autres : 76 services que tu peux remplacer.',
      'Tes services du quotidien, sans les GAFAM.',
      'Pourquoi se dégafamiser ?',
      'Par où commencer ?',
      'Prêt à reprendre la main ?',
      'Questions fréquentes',
    ]);
    await expect(page.locator('#comment-ca-marche')).toHaveCount(0); // section retirée le 17/11
  });

  test('un seul bouton principal sur la page', async ({ page }) => {
    await expect(page.locator('.btn--primary')).toHaveCount(1);
    await expect(page.locator('.btn--primary')).toHaveText('Commencer mon bilan');
    await expect(page.locator('.btn--primary')).toHaveAttribute('href', '/bilan');
  });

  test('le hero montre le tableau de bord dans une fenêtre de navigateur, chiffres signalés comme exemple (ordinateur seulement)', async ({ page, isMobile }) => {
    if (isMobile) {
      await expect(page.locator('.browser-scene')).toBeHidden();
      return;
    }
    await expect(page.getByRole('img', { name: /Exemple de tableau de bord Gafout/ })).toBeVisible();
    await expect(page.locator('.browser').getByText('Exemple de bilan', { exact: true })).toBeVisible();
  });

  test('la FAQ fonctionne sans JavaScript', async ({ page }) => {
    const first = page.locator('details.faq__item').first();
    await expect(first).not.toHaveAttribute('open', '');
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
  });

  test('montre les logos des services et les paires avant → après', async ({ page }) => {
    await expect(page.locator('.logo-wall-section .marquee__track:not(.marquee__clone) .brand-logo')).toHaveCount(76);
    // La copie qui rend la boucle continue est invisible au clavier et aux lecteurs d'écran.
    // La copie (boucle continue) est cliquable, mais cachée aux lecteurs d'écran et hors du parcours clavier.
    await expect(page.locator('.logo-wall-section .marquee__clone').first()).toHaveAttribute('aria-hidden', 'true');
    const cloneLinks = page.locator('.logo-wall-section .marquee__clone a');
    await expect(cloneLinks).toHaveCount(76);
    for (const tab of await cloneLinks.evaluateAll((as) => as.map((a) => a.getAttribute('tabindex')))) expect(tab).toBe('-1');
    await expect(cloneLinks.first()).toHaveAttribute('href', /^\/alternatives\//);
    await expect(page.getByRole('link', { name: 'Alternatives à Siri' })).toHaveAttribute('href', '/alternatives/siri');
    await expect(page.locator('.logo-wall-section .brand-logo img').first()).toHaveAttribute('src', /\.svg$/);
    await expect(page.locator('.usage-tiles a')).toHaveCount(8);
    await expect(page.locator('.usage-tiles a').first()).toHaveAttribute('href', /^\/alternatives\//);
    // Cartes « avant → après » des services du quotidien : logos d'alternatives sans mise en avant, lien interne.
    const pairs = page.locator('.showcase .pair');
    await expect(pairs).toHaveCount(6);
    await expect(pairs.first()).toContainText(/Gmail.*\d+ alternatives/);
    await expect(pairs.first().locator('.pair__stack .brand-logo')).toHaveCount(4);
    await expect(pairs.first()).toHaveAttribute('href', '/alternatives/gmail');
    await expect(pairs.first()).not.toHaveAttribute('target', /.*/);
    await expect(page.locator('.showcase .marquee')).toHaveCount(0);
    const more = page.getByRole('link', { name: /^… Découvrir les \d+ alternatives$|^Découvrir les \d+ alternatives$/ });
    await expect(more).toHaveAttribute('href', '/alternatives');
    await expect(more).not.toHaveAttribute('target', /.*/);
  });

  test('aucun script sur la page de contenu', async ({ page }) => {
    await expect(page.locator('script:not([type="application/ld+json"])')).toHaveCount(0);
  });

  test('pas de défilement horizontal', async ({ page }) => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBe(0);
  });

  test('aucune violation d’accessibilité (axe)', async ({ page }) => {
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  });

  test('page indexable avec un titre et une description uniques', async ({ page }) => {
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(page).toHaveTitle('Gafout : quitte les GAFAM à ton rythme');
  });
});

test.describe('hero sur écran de portable', () => {
  for (const [width, height] of [[1366, 768], [1440, 900], [1280, 720]] as const) {
    test(`tout le hero tient dans ${width}×${height}`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'tailles d’ordinateur');
      await page.setViewportSize({ width, height });
      await page.goto('/');
      const bottoms = await page.evaluate(() =>
        ['.hero__text', '.browser'].map((s) => document.querySelector(s)!.getBoundingClientRect().bottom),
      );
      for (const b of bottoms) expect(b).toBeLessThanOrEqual(height);
    });
  }
});

test('survol d’un logo du bandeau : il remonte et affiche le nom du service', async ({ page, isMobile }) => {
  test.skip(isMobile, 'pas de survol sur mobile');
  await page.goto('/');
  const gmail = page.locator('.logo-wall-section .marquee__track:not(.marquee__clone) .brand-logo[data-name="Gmail"]');
  // Le tapis roulant se met en pause avec la case prévue (sans JavaScript).
  const pause = page.getByRole('checkbox', { name: 'Mettre en pause le défilement des logos' });
  await expect(page.getByRole('checkbox', { name: /Mettre en pause/ })).toHaveCount(1);
  await pause.check();
  await expect.poll(() => page.locator('.logo-wall-section .marquee__track').first().evaluate((el) => getComputedStyle(el).animationPlayState)).toBe('paused');
  // Tout le carré blanc réagit, jusqu'à son coin inférieur (il n'est plus recouvert par la rangée suivante).
  await gmail.scrollIntoViewIfNeeded();
  const box = (await gmail.boundingBox())!;
  await page.mouse.move(box.x + box.width - 3, box.y + box.height - 3);
  await expect.poll(() => gmail.evaluate((el) => getComputedStyle(el).transform)).toBe('matrix(1, 0, 0, 1, 0, -4)');
  await page.mouse.move(0, 0);
  await gmail.hover();
  await expect.poll(() => gmail.evaluate((el) => getComputedStyle(el).transform)).toBe('matrix(1, 0, 0, 1, 0, -4)');
  await expect.poll(() => gmail.evaluate((el) => getComputedStyle(el, '::after').opacity)).toBe('1');
  expect(await gmail.evaluate((el) => getComputedStyle(el, '::after').content)).toBe('"Gmail"');
});
