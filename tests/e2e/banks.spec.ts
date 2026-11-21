import { expect, test } from '@playwright/test';

test.describe('rubrique Banques', () => {
  test('fiches neutres et sourcées, ordre alphabétique, détail à déplier', async ({ page, isMobile }) => {
    await page.goto('/banques');
    await expect(page.locator('h1')).toHaveText('Choisir sa banque');
    const names = await page.locator('.bank-card h3').allTextContents();
    expect(names.length).toBeGreaterThanOrEqual(8);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'fr')));
    await expect(page.getByText(/recommandée/i)).toHaveCount(0);
    await expect(page.getByText(/aucune commission|ne paie Gafout/).first()).toBeAttached();

    const nef = page.locator('.bank-card', { has: page.getByRole('heading', { name: 'La Nef', exact: true }) });
    await expect(nef.locator('.badge--eco')).toBeVisible();
    await expect(nef.locator('.badge--fossil-excludes')).toHaveText('Exclut les énergies fossiles');
    const sg = page.locator('.bank-card', { has: page.getByRole('heading', { name: 'Société Générale', exact: true }) });
    await expect(sg.locator('.badge--fossil-finances')).toBeVisible();

    const ca = page.locator('.bank-card', { has: page.getByRole('heading', { name: 'Crédit Agricole', exact: true }) });
    await ca.locator('details.alt-card__more > summary').click();
    const report = ca.getByRole('link', { name: 'rapport Exodus Privacy' });
    await expect(report).toHaveAttribute('href', /reports\.exodus-privacy\.eu\.org/);
    await expect(report).toHaveAttribute('target', '_blank');

    if (isMobile) await expect(page.locator('.compare-section')).toBeHidden();
    else await expect(page.getByRole('table').getByRole('columnheader')).toHaveText(['Banque', 'Type', 'Énergies fossiles', 'Pisteurs (appli)', 'Wero', 'Apple Pay / Google Pay', 'Prix']);
  });

  test('le critère est expliqué sur /nos-criteres#banques', async ({ page }) => {
    await page.goto('/nos-criteres');
    await expect(page.locator('#banques')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Choisir sa banque' })).toHaveAttribute('href', '/banques');
  });
});
