import { expect, test } from '@playwright/test';

// Pages construites à vérifier (complétée au fil des phases).
export const PAGES = ['/', '/bilan', '/alternatives', '/alternatives/gmail', '/suppression-compte-rgpd', '/confidentialite', '/comment-on-calcule-ton-score', '/styleguide'];

test.describe('fondations', () => {
  for (const path of PAGES) {
    test(`${path} ne contacte aucun autre domaine`, async ({ page, baseURL }) => {
      const origin = new URL(baseURL!).origin;
      const external: string[] = [];
      page.on('request', (req) => {
        const url = req.url();
        if (!url.startsWith(origin) && !url.startsWith('data:')) external.push(url);
      });
      await page.goto(path, { waitUntil: 'networkidle' });
      expect(external).toEqual([]);
    });
  }

  for (const path of PAGES) {
    test(`${path} a une CSP et aucune erreur dans la console`, async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      page.on('pageerror', (err) => errors.push(err.message));
      await page.goto(path, { waitUntil: 'networkidle' });
      await expect(page.locator('meta[http-equiv="content-security-policy"]')).toHaveCount(1);
      const csp = await page.locator('meta[http-equiv="content-security-policy"]').getAttribute('content');
      expect(csp).toContain("default-src 'self'");
      expect(csp).not.toContain("'unsafe-inline'");
      expect(errors).toEqual([]);
    });
  }

  test('une page inconnue renvoie la page 404 du site', async ({ page }) => {
    const response = await page.goto('/cette-page-n-existe-pas');
    expect(response?.status()).toBe(404);
    await expect(page.locator('h1')).toHaveText('Cette page n’existe pas (ou plus).');
  });

  test('les polices Instrument Sans et Instrument Serif sont auto-hébergées et chargées', async ({ page }) => {
    const fontRequests: string[] = [];
    page.on('request', (req) => {
      if (req.resourceType() === 'font') fontRequests.push(new URL(req.url()).pathname);
    });
    await page.goto('/', { waitUntil: 'networkidle' });
    expect(fontRequests.sort()).toEqual(['/fonts/instrument-sans-latin-wght.woff2', '/fonts/instrument-serif-latin-italic.woff2']);
    expect(await page.evaluate(() => document.fonts.check('700 64px "Instrument Sans"'))).toBe(true);
    expect(await page.evaluate(() => document.fonts.check('italic 400 64px "Instrument Serif"'))).toBe(true);
    await expect(page.locator('link[rel="preload"][as="font"]')).toHaveAttribute('href', '/fonts/instrument-sans-latin-wght.woff2');
  });

  test('a les balises de base : canonical, description, Open Graph, lien d’évitement', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{50,}/);
    await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'fr_FR');
    await expect(page.locator('a.skip-link')).toHaveAttribute('href', '#contenu');
    await expect(page.locator('main#contenu')).toHaveCount(1);
  });
});
