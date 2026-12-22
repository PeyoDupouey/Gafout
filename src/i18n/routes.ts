/**
 * Adresses françaises ↔ anglaises. Le français reste à la racine (/alternatives/gmail) ; l'anglais vit sous /en,
 * avec des noms de pages anglais pour les pages de texte et les mêmes identifiants pour les données.
 */
export type Lang = 'fr' | 'en';
export const LANGS: Lang[] = ['fr', 'en'];

/** Pages de texte : chemin FR → chemin EN (sans le préfixe /en). */
const PAGES: Record<string, string> = {
  '/bilan': '/check-up',
  '/mon-pack': '/my-pack',
  '/pourquoi-quitter-les-gafam': '/why-leave-big-tech',
  '/suppression-compte-rgpd': '/delete-account-gdpr',
  '/nos-criteres': '/our-criteria',
  '/comment-on-calcule-ton-score': '/how-your-score-works',
  '/confidentialite': '/privacy',
  '/mentions-legales': '/legal-notice',
  '/a-propos': '/about',
  '/suggerer-une-alternative': '/suggest-an-alternative',
  '/suggestion-envoyee': '/suggestion-sent',
  '/recuperer-ses-donnees': '/download-your-data',
  '/comptes-lies-google': '/accounts-linked-to-google',
  '/se-degafamiser-gratuitement': '/leave-big-tech-for-free',
};
const EN_TO_FR = Object.fromEntries(Object.entries(PAGES).map(([fr, en]) => [en, fr]));

/** Adresse « publique » : sans .html, sans index, sans barre finale (comme au build en format fichier). */
const clean = (path: string) => path.replace(/\.html$/, '').replace(/\/index$/, '/').replace(/(.)\/$/, '$1') || '/';

export const langOf = (raw: string): Lang => {
  const path = clean(raw);
  return path === '/en' || path.startsWith('/en/') ? 'en' : 'fr';
};

/** Chemin FR (sans ancre) → équivalent EN. Les rubriques à identifiants (/alternatives, /guides) gardent leurs ids. */
function frToEn(path: string): string {
  if (path === '/' || path === '') return '/en';
  if (PAGES[path]) return `/en${PAGES[path]}`;
  return `/en${path}`;
}
function enToFr(path: string): string {
  const rest = path.slice(3) || '/';
  if (rest === '/') return '/';
  return EN_TO_FR[rest] ?? rest;
}

/** Même page dans l'autre langue. */
export const alternatePath = (raw: string): string => {
  const path = clean(raw);
  return langOf(path) === 'en' ? enToFr(path) : frToEn(path);
};

/**
 * Pages déjà traduites (chemins FR ; une rubrique couvre ses sous-pages). Tant qu'une page n'est pas dans
 * cette liste, les liens des pages anglaises mènent à sa version française : rien n'est jamais cassé.
 */
export const EN_READY: string[] = ['/', '/alternatives', '/bilan', '/mon-pack', '/guides', '/suppression-compte-rgpd', '/comment-on-calcule-ton-score', '/confidentialite', '/mentions-legales', '/a-propos', '/suggerer-une-alternative', '/suggestion-envoyee', '/recuperer-ses-donnees', '/comptes-lies-google', '/se-degafamiser-gratuitement', '/nos-criteres', '/pourquoi-quitter-les-gafam'];
const isReady = (frPath: string) => EN_READY.some((r) => (r === '/' ? frPath === '/' : frPath === r || frPath.startsWith(`${r}/`)));

/** Lien interne écrit en français dans le code (« /bilan#x »), adapté à la langue de la page. */
export function localizedPath(frPath: string, lang: Lang): string {
  if (lang === 'fr') return frPath;
  const [path, hash] = frPath.split('#');
  if (!isReady(path!)) return frPath;
  return frToEn(path!) + (hash ? `#${hash}` : '');
}
