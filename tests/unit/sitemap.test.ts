import { describe, expect, it } from 'vitest';
import { sitemapItem } from '../../src/lib/seo/sitemap';

const SITE = 'https://gafout.com';
const dates = { 'proton-mail': '2026-11-16' };

describe('sitemap : versions FR / EN et date de vérification', () => {
  it('relie une page française à sa version anglaise (noms de pages différents compris)', () => {
    const item = sitemapItem({ url: `${SITE}/nos-criteres` }, dates);
    expect(item.links).toEqual([
      { lang: 'fr', url: `${SITE}/nos-criteres` },
      { lang: 'en', url: `${SITE}/en/our-criteria` },
      { lang: 'x-default', url: `${SITE}/nos-criteres` },
    ]);
  });

  it('fait de même depuis la page anglaise, et pour l’accueil', () => {
    expect(sitemapItem({ url: `${SITE}/en/alternatives/gmail` }, dates).links?.[0]).toEqual({ lang: 'fr', url: `${SITE}/alternatives/gmail` });
    expect(sitemapItem({ url: `${SITE}/` }, dates).links?.[1]).toEqual({ lang: 'en', url: `${SITE}/en` });
  });

  it('date une fiche d’alternative avec sa vérification, rien d’inventé ailleurs', () => {
    expect(sitemapItem({ url: `${SITE}/alternatives/fiche/proton-mail` }, dates).lastmod).toBe('2026-11-16');
    expect(sitemapItem({ url: `${SITE}/en/alternatives/fiche/proton-mail` }, dates).lastmod).toBe('2026-11-16');
    expect(sitemapItem({ url: `${SITE}/bilan` }, dates).lastmod).toBeUndefined();
  });
});
