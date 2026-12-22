import { expect, test } from '@playwright/test';

// Aucune page ne doit faire défiler horizontalement, du plus petit téléphone (320 px) à la tablette (768 px).
const PAGES = [
  '/',
  '/bilan',
  '/mon-pack',
  '/alternatives',
  '/alternatives/mail',
  '/alternatives/x',
  '/alternatives/gmail',
  '/pourquoi-quitter-les-gafam',
  '/suppression-compte-rgpd',
  '/nos-criteres',
  '/comment-on-calcule-ton-score',
  '/a-propos',
  '/suggerer-une-alternative',
  '/recuperer-ses-donnees',
  '/comptes-lies-google',
  '/se-degafamiser-gratuitement',
];

for (const width of [320, 768]) {
  test(`aucun débordement horizontal à ${width} px`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'les largeurs sont fixées par le test');
    await page.setViewportSize({ width, height: 900 });
    const overflowing: string[] = [];
    for (const path of PAGES) {
      await page.goto(path);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (extra > 1) overflowing.push(`${path} : +${extra} px`);
    }
    expect(overflowing).toEqual([]);
  });
}
