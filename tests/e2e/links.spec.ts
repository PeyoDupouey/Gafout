import { expect, test } from '@playwright/test';

// Parcourt le site depuis l'accueil et vérifie que chaque lien interne mène à une page existante.
test('aucun lien interne cassé', async ({ request, isMobile }) => {
  test.skip(isMobile, 'indépendant de la taille d’écran');
  const toVisit = ['/'];
  const seen = new Set<string>();
  const broken: string[] = [];
  while (toVisit.length) {
    const path = toVisit.pop()!;
    if (seen.has(path)) continue;
    seen.add(path);
    const res = await request.get(path);
    if (res.status() !== 200) {
      broken.push(`${path} → ${res.status()}`);
      continue;
    }
    if (!(res.headers()['content-type'] ?? '').includes('text/html')) continue;
    const html = await res.text();
    for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
      if (!href!.startsWith('/') || href!.startsWith('//')) continue;
      const clean = href!.split('#')[0]!.split('?')[0]!;
      if (clean && !seen.has(clean)) toVisit.push(clean);
    }
  }
  expect(broken).toEqual([]);
  expect(seen.size).toBeGreaterThan(20);
});
