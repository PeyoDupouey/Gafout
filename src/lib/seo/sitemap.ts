/**
 * Entrées du sitemap (@astrojs/sitemap, option `serialize`) : chaque page indique sa version dans l'autre langue
 * (xhtml:link hreflang, même quand les noms de pages diffèrent : /nos-criteres ↔ /en/our-criteria) et, pour les
 * fiches d'alternatives, la date de leur dernière vérification. Aucune autre date n'est inventée.
 */
import { alternatePath, langOf } from '../../i18n/routes';

interface Item {
  url: string;
  links?: { lang: string; url: string }[];
  lastmod?: string;
}

export function sitemapItem<T extends Item>(item: T, verifiedAt: Record<string, string>): T & Item {
  const url = new URL(item.url);
  const path = url.pathname;
  const other = new URL(alternatePath(path), url.origin).href;
  const fr = langOf(path) === 'fr' ? item.url : other;
  const en = langOf(path) === 'en' ? item.url : other;
  const fiche = path.match(/\/alternatives\/fiche\/([a-z0-9-]+)$/);
  const lastmod = fiche ? verifiedAt[fiche[1]!] : undefined;
  return {
    ...item,
    links: [
      { lang: 'fr', url: fr },
      { lang: 'en', url: en },
      { lang: 'x-default', url: fr },
    ],
    ...(lastmod ? { lastmod } : {}),
  };
}
