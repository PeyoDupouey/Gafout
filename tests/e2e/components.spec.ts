import { expect, test, type Locator } from '@playwright/test';

// Le design system est vérifié directement sur les pages du site (plus de page /styleguide).
const css = (l: Locator, prop: string) => l.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

test.describe('composants', () => {
  test('boutons : tailles, rayon et couleurs de la DA', async ({ page, isMobile }) => {
    await page.goto('/');
    const primary = page.locator('.hero .btn--primary');
    expect((await primary.boundingBox())!.height).toBe(56);
    expect(await css(primary, 'border-radius')).toBe('16px');
    expect(await css(primary, 'background-color')).toBe('rgb(106, 76, 245)');
    expect(await css(primary, 'font-weight')).toBe('600');
    expect(await css(page.locator('.hero .btn--secondary'), 'background-color')).toBe('rgb(255, 255, 255)');
    if (isMobile) return; // sur mobile, le bouton compact de l'en-tête est dans le menu burger
    await page.goto('/alternatives');
    expect((await page.locator('.site-header .btn--compact').boundingBox())!.height).toBe(48);
  });

  test('focus clavier : contour 3px #4128C2 décalé de 3px', async ({ page, isMobile }) => {
    test.skip(isMobile, 'navigation au clavier testée sur ordinateur');
    await page.goto('/a-propos');
    const link = page.locator('.site-footer .link').first();
    await link.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
    expect(await css(link, 'outline-style')).toBe('solid');
    expect(await css(link, 'outline-width')).toBe('3px');
    expect(await css(link, 'outline-color')).toBe('rgb(65, 40, 194)');
    expect(await css(link, 'outline-offset')).toBe('3px');
  });

  test('carte .lift : se soulève de 6px au survol', async ({ page, isMobile }) => {
    test.skip(isMobile, 'pas de survol sur mobile');
    await page.goto('/alternatives/messagerie');
    const card = page.locator('.alt-card').first();
    await card.hover();
    await expect.poll(() => css(card, 'transform')).toBe('matrix(1, 0, 0, 1, 0, -6)');
  });

  test('champs : hauteur 56, bordure #8A86A3, libellé visible', async ({ page }) => {
    await page.goto('/suppression-compte-rgpd');
    const input = page.locator('#rgpd-email');
    expect((await input.boundingBox())!.height).toBe(56);
    expect(await css(input, 'border-top-color')).toBe('rgb(138, 134, 163)');
    await expect(page.getByLabel('Adresse e-mail de ton compte')).toHaveCount(1);
  });

  test('statuts : couleurs Nos critères (vert), Avec réserves (orange), Écartée (rouge)', async ({ page }) => {
    await page.goto('/nos-criteres');
    expect(await css(page.locator('.pill--migrated').first(), 'color')).toBe('rgb(30, 122, 79)');
    expect(await css(page.locator('.pill--in-progress').first(), 'color')).toBe('rgb(181, 71, 8)');
    expect(await css(page.locator('.pill--alert').first(), 'color')).toBe('rgb(180, 35, 24)');
  });
});

test.describe('mouvement réduit', () => {
  test.use({ reducedMotion: 'reduce' });
  test('toutes les transitions sont coupées', async ({ page }) => {
    await page.goto('/alternatives/messagerie');
    expect(await css(page.locator('.alt-card').first(), 'transition-duration')).toMatch(/^0s(, 0s)*$/);
    expect(await css(page.locator('.alt-card__cta').first(), 'transition-duration')).toMatch(/^0s(, 0s)*$/);
  });
});
