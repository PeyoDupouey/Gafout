import { expect, test, type Locator } from '@playwright/test';

const css = (l: Locator, prop: string) => l.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

test.describe('composants', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/styleguide');
  });

  test('boutons : tailles, rayon et couleurs de la DA', async ({ page }) => {
    const primary = page.locator('.sg-primary');
    expect((await primary.boundingBox())!.height).toBe(56);
    expect(await css(primary, 'border-radius')).toBe('12px');
    expect(await css(primary, 'background-color')).toBe('rgb(59, 91, 253)');
    expect(await css(primary, 'font-weight')).toBe('700');
    expect((await page.locator('.sg-compact').boundingBox())!.height).toBe(48);
    expect(await css(page.locator('.sg-secondary'), 'background-color')).toBe('rgb(255, 255, 255)');
  });

  test('bouton désactivé : fond #E9ECF5 et texte #5F6884', async ({ page }) => {
    const b = page.locator('.sg-disabled');
    await expect(b).toBeDisabled();
    expect(await css(b, 'background-color')).toBe('rgb(233, 236, 245)');
    expect(await css(b, 'color')).toBe('rgb(95, 104, 132)');
  });

  test('chargement : aria-busy présent', async ({ page }) => {
    await expect(page.locator('button[aria-busy="true"] .spinner')).toHaveCount(1);
  });

  test('focus clavier : contour 3px #2F6FEB décalé de 3px', async ({ page, isMobile }) => {
    test.skip(isMobile, 'navigation au clavier testée sur ordinateur');
    await page.locator('.sg-link').focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    const link = page.locator('.sg-link');
    await expect(link).toBeFocused();
    expect(await css(link, 'outline-style')).toBe('solid');
    expect(await css(link, 'outline-width')).toBe('3px');
    expect(await css(link, 'outline-color')).toBe('rgb(47, 111, 235)');
    expect(await css(link, 'outline-offset')).toBe('3px');
  });

  test('carte .lift : se soulève de 6px au survol', async ({ page, isMobile }) => {
    test.skip(isMobile, 'pas de survol sur mobile');
    const card = page.locator('.sg-card');
    await card.hover();
    await expect.poll(() => css(card, 'transform')).toBe('matrix(1, 0, 0, 1, 0, -6)');
  });

  test('champs : hauteur 56, bordure #8792B0, erreur reliée', async ({ page }) => {
    const input = page.locator('#sg-nom');
    expect((await input.boundingBox())!.height).toBe(56);
    expect(await css(input, 'border-top-color')).toBe('rgb(135, 146, 176)');
    await expect(page.getByLabel('Ton nom')).toHaveCount(1);
    const invalid = page.locator('#sg-mail');
    await expect(invalid).toHaveAttribute('aria-invalid', 'true');
    await expect(invalid).toHaveAttribute('aria-describedby', 'sg-mail-erreur');
    await expect(page.locator('#sg-mail-erreur')).toHaveText('Cette adresse ne semble pas complète.');
  });

  test('interrupteur : 56×32, role="switch", bascule au clavier', async ({ page }) => {
    // Attendre l'hydratation de l'îlot (Astro retire l'attribut ssr une fois le JS actif).
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
    const sw = page.getByRole('switch', { name: "Activer l'exemple" });
    await expect(sw).toHaveAttribute('aria-checked', 'false');
    const box = (await sw.boundingBox())!;
    expect([box.width, box.height]).toEqual([56, 32]);
    expect(await css(sw, 'background-color')).toBe('rgb(233, 236, 245)');
    await sw.focus();
    await page.keyboard.press('Space');
    await expect(sw).toHaveAttribute('aria-checked', 'true');
    await expect.poll(() => css(sw, 'background-color')).toBe('rgb(59, 91, 253)');
  });

  test('statuts : couleurs Migré, En cours, À faire, Alerte', async ({ page }) => {
    expect(await css(page.locator('.pill--migrated'), 'color')).toBe('rgb(30, 122, 79)');
    expect(await css(page.locator('.pill--in-progress'), 'color')).toBe('rgb(59, 91, 253)');
    expect(await css(page.locator('.pill--todo'), 'color')).toBe('rgb(79, 91, 122)');
    expect(await css(page.locator('.pill--alert'), 'color')).toBe('rgb(180, 35, 24)');
  });
});

test.describe('mouvement réduit', () => {
  test.use({ reducedMotion: 'reduce' });
  test('toutes les transitions sont coupées', async ({ page }) => {
    await page.goto('/styleguide');
    expect(await css(page.locator('.sg-card'), 'transition-duration')).toMatch(/^0s(, 0s)*$/);
    expect(await css(page.locator('.sg-primary'), 'transition-duration')).toMatch(/^0s(, 0s)*$/);
  });
});

test('la page interne est exclue des moteurs', async ({ page }) => {
  await page.goto('/styleguide');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
});

test.describe('illustrations', () => {
  test('SVG inline décoratifs, aucune image', async ({ page }) => {
    await page.goto('/styleguide');
    await expect(page.locator('main img')).toHaveCount(0);
    const svgs = page.locator('section[aria-labelledby="sg-illus"] svg');
    expect(await svgs.count()).toBeGreaterThanOrEqual(9);
    for (const svg of await svgs.all()) await expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  test('hero : chaque carte de compte monte de 8px, seule', async ({ page, isMobile }) => {
    test.skip(isMobile, 'pas de survol sur mobile');
    await page.goto('/styleguide');
    const cards = page.locator('.hero-acct');
    await expect(cards).toHaveCount(5);
    await cards.nth(1).hover();
    await expect.poll(() => css(cards.nth(1), 'transform')).toBe('matrix(1, 0, 0, 1, 0, -8)');
    expect(await css(cards.nth(0), 'transform')).toBe('none');
  });
});
