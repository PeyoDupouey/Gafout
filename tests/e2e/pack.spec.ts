import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

/** Largeur et hauteur lues dans l'en-tête du PNG. */
const pngSize = (path: string) => {
  const b = readFileSync(path);
  expect(b.subarray(1, 4).toString()).toBe('PNG');
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};

test('mon pack : on choisit, l’image se télécharge (carré et story), et rien ne quitte Gafout', async ({ page, baseURL }) => {
  const sent: string[] = [];
  page.on('request', (r) => {
    if (r.method() !== 'GET' || !/^(data|blob):/.test(r.url()) && !r.url().startsWith(baseURL!)) sent.push(`${r.method()} ${r.url()}`);
  });
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/mon-pack');
  await expect(page.locator('h1')).toHaveText('Mon pack sans GAFAM');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await expect(page.getByText('Choisis une première appli')).toBeVisible();
  await page.getByLabel('Mail', { exact: true }).selectOption({ label: 'Proton Mail' });
  await page.getByLabel('Mail : service quitté').selectOption({ label: 'remplace Outlook' });
  await page.getByLabel('Navigateur', { exact: true }).selectOption({ label: 'Firefox' });
  await expect(page.getByRole('img', { name: /Outlook → Proton Mail, Chrome → Firefox/ })).toBeVisible();
  const button = page.getByRole('button', { name: 'Télécharger l’image' });
  for (const [format, size] of [['Carré', [1080, 1080]], ['Story', [1080, 1920]]] as const) {
    await page.getByRole('button', { name: format }).click();
    await expect(button).toBeEnabled();
    const [dl] = await Promise.all([page.waitForEvent('download'), button.click()]);
    expect(dl.suggestedFilename()).toBe('mon-pack-gafout.png');
    expect(pngSize((await dl.path())!)).toEqual(size);
  }
  expect(sent).toEqual([]);
  expect(errors).toEqual([]);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('le bilan mène au pack, déjà rempli avec les migrations en cours (EN)', async ({ page }) => {
  await page.goto('/en/check-up');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'Gmail', exact: true }).check();
  await page.getByRole('button', { name: 'See my check-up' }).click();
  await expect(page.getByRole('link', { name: 'Make my pack' })).toHaveCount(0); // rien à montrer encore
  await page.getByLabel('Replace Gmail with').selectOption({ label: 'Proton Mail' });
  await page.getByRole('link', { name: 'Make my pack' }).click();
  await expect(page).toHaveURL(/\/en\/my-pack$/);
  await expect(page.getByRole('img', { name: /Gmail → Proton Mail/ })).toBeVisible();
  await expect(page.getByText('We picked up the switches')).toBeVisible();
});
