import { expect, test } from '@playwright/test';

// Pages construites à vérifier (complétée au fil des phases).
export const PAGES = ['/'];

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

  test('la police Inter Tight est auto-hébergée et chargée', async ({ page }) => {
    const fontRequests: string[] = [];
    page.on('request', (req) => {
      if (req.resourceType() === 'font') fontRequests.push(new URL(req.url()).pathname);
    });
    await page.goto('/', { waitUntil: 'networkidle' });
    expect(fontRequests).toEqual(['/fonts/inter-tight-latin-wght.woff2']);
    expect(await page.evaluate(() => document.fonts.check('800 64px "Inter Tight"'))).toBe(true);
    await expect(page.locator('link[rel="preload"][as="font"]')).toHaveAttribute('href', '/fonts/inter-tight-latin-wght.woff2');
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
