/**
 * Adresses françaises ↔ anglaises. Le français reste à la racine (/alternatives/gmail) ; l'anglais vit sous /en,
 * avec des noms de pages anglais pour les pages de texte et les mêmes identifiants pour les données.
 */
export type Lang = 'fr' | 'en';
export const LANGS: Lang[] = ['fr', 'en'];

/** Pages de texte : chemin FR → chemin EN (sans le préfixe /en). */
const PAGES: Record<string, string> = {
  '/bilan': '/check-up',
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

export const langOf = (path: string): Lang => (path === '/en' || path.startsWith('/en/') ? 'en' : 'fr');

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
export const alternatePath = (path: string): string => (langOf(path) === 'en' ? enToFr(path) : frToEn(path));

/** Lien interne écrit en français dans le code (« /bilan#x »), adapté à la langue de la page. */
export function localizedPath(frPath: string, lang: Lang): string {
  if (lang === 'fr') return frPath;
  const [path, hash] = frPath.split('#');
  return frToEn(path!) + (hash ? `#${hash}` : '');
}
