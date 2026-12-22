import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const DIR = 'src/assets/logos/';
// Fond plein qui dépasse volontairement du cadre : rien n'est coupé.
const FULL_BLEED = ['leviia.svg'];

test('aucun logo n’est coupé par son cadre', async ({ page, isMobile }) => {
  test.skip(isMobile, 'mêmes fichiers sur mobile');
  const files = readdirSync(DIR).filter((f) => f.endsWith('.svg') && !FULL_BLEED.includes(f));
  const cut = await page.evaluate(
    async (logos) => {
      const bad: string[] = [];
      for (const [name, text] of logos) {
        const doc = new DOMParser().parseFromString(text!, 'image/svg+xml');
        const svg = doc.documentElement;
        const [x, y, w, h] = svg.getAttribute('viewBox')!.split(/[\s,]+/).map(Number) as [number, number, number, number];
        // On élargit le cadre de 25 % : tout pixel visible dans cette marge était coupé.
        const m = Math.max(w, h) / 4;
        const k = 300 / (Math.max(w, h) + 2 * m);
        svg.setAttribute('viewBox', [x - m, y - m, w + 2 * m, h + 2 * m].join(' '));
        svg.setAttribute('width', String((w + 2 * m) * k));
        svg.setAttribute('height', String((h + 2 * m) * k));
        const img = new Image();
        img.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(doc))}`;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 300;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0);
        const { data } = ctx.getImageData(0, 0, 300, 300);
        let out = 0;
        for (let i = 3; i < data.length; i += 4) {
          const px = ((i - 3) / 4) % 300;
          const py = Math.floor((i - 3) / 4 / 300);
          if (data[i]! > 40 && (px < m * k - 2 || px > (m + w) * k + 2 || py < m * k - 2 || py > (m + h) * k + 2)) out++;
        }
        // Mailo : le fichier officiel contient aussi le nom, à droite du symbole, laissé hors cadre exprès.
        if (out > 15 && name !== 'mailo.svg') bad.push(`${name} (${out} pixels)`);
      }
      return bad;
    },
    files.map((f) => [f, readFileSync(DIR + f, 'utf8')]),
  );
  expect(cut).toEqual([]);
});
