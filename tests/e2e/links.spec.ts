import { expect, test } from '@playwright/test';

// Parcourt le site depuis l'accueil et vérifie que chaque lien interne mène à une page existante.
test('aucun lien interne cassé ; seuls les liens externes ouvrent un nouvel onglet', async ({ request, isMobile }) => {
  test.skip(isMobile, 'indépendant de la taille d’écran');
  const toVisit = ['/'];
  const seen = new Set<string>();
  const broken: string[] = [];
  const wrongTarget: string[] = [];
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
    // Règle : un lien vers un autre site (site officiel, source) s'ouvre dans un nouvel onglet ;
    // un lien qui reste sur Gafout s'ouvre dans la même page.
    for (const [tag] of html.matchAll(/<a\b[^>]*>/g)) {
      const href = /href="([^"]+)"/.exec(tag!)?.[1] ?? '';
      const blank = /target="_blank"/.test(tag!);
      if (href.startsWith('/') && blank) wrongTarget.push(`${path} : ${href} s'ouvre dans un nouvel onglet`);
      if (/^https?:/.test(href) && !blank) wrongTarget.push(`${path} : ${href} devrait s'ouvrir dans un nouvel onglet`);
    }
    for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
      if (!href!.startsWith('/') || href!.startsWith('//')) continue;
      const clean = href!.split('#')[0]!.split('?')[0]!;
      if (clean && !seen.has(clean)) toVisit.push(clean);
    }
  }
  expect(broken).toEqual([]);
  expect([...new Set(wrongTarget)].slice(0, 10)).toEqual([]);
  expect(seen.size).toBeGreaterThan(20);
});
