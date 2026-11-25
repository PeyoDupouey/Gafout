/**
 * Données structurées (JSON-LD) lues par les moteurs de recherche et les moteurs IA.
 * Uniquement des faits vérifiables : jamais d'avis ni de note (Review, AggregateRating).
 * HowTo n'est plus exploité par Google depuis 2023 : les guides sont décrits en Article.
 */
const CONTEXT = 'https://schema.org';
const NAME = 'Gafout';
const REPO = 'https://github.com/PeyoDupouey/Gafout';

const abs = (path: string, site: string) => new URL(path, site).href;
const stripHtml = (html: string) => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

export function website(site: string) {
  return { '@context': CONTEXT, '@type': 'WebSite', '@id': abs('/#website', site), name: NAME, alternateName: 'gafout.com', url: abs('/', site), inLanguage: 'fr-FR' };
}

export function organization(site: string) {
  return {
    '@context': CONTEXT,
    '@type': 'Organization',
    '@id': abs('/#organisation', site),
    name: NAME,
    url: abs('/', site),
    logo: abs('/logo.png', site),
    description: 'Projet étudiant open source qui aide à quitter les GAFAM.',
    sameAs: [REPO],
  };
}

export function softwareApplication(site: string) {
  return {
    '@context': CONTEXT,
    '@type': 'WebApplication',
    name: `${NAME} : bilan de dépendance aux GAFAM`,
    url: abs('/bilan', site),
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Tous (navigateur web)',
    inLanguage: 'fr-FR',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    publisher: { '@id': abs('/#organisation', site) },
  };
}

export function faqPage(items: { question: string; answer: string }[]) {
  return {
    '@context': CONTEXT,
    '@type': 'FAQPage',
    mainEntity: items.map((i) => ({
      '@type': 'Question',
      name: i.question,
      acceptedAnswer: { '@type': 'Answer', text: stripHtml(i.answer) },
    })),
  };
}

/** Fil d'Ariane : la dernière étape (sans lien) pointe sur la page courante. */
export function breadcrumbs(trail: { label: string; href?: string }[], site: string, currentPath: string) {
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.label, item: abs(t.href ?? currentPath, site) })),
  };
}

export function itemList(name: string, items: { name: string; url: string }[]) {
  return {
    '@context': CONTEXT,
    '@type': 'ItemList',
    name,
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, url: it.url })),
  };
}

export function article(g: { title: string; description: string; updated: string; path: string }, site: string) {
  return {
    '@context': CONTEXT,
    '@type': 'Article',
    headline: g.title,
    description: g.description,
    dateModified: g.updated,
    inLanguage: 'fr-FR',
    url: abs(g.path, site),
    mainEntityOfPage: abs(g.path, site),
    author: { '@id': abs('/#organisation', site) },
    publisher: { '@id': abs('/#organisation', site) },
  };
}

/** Étapes d'un guide de migration (HowTo) : chaque étape pointe vers son ancre #etape-N sur la page. */
export function howTo(g: { title: string; description: string; path: string; steps: { title: string; text: string }[] }, site: string) {
  return {
    '@context': CONTEXT,
    '@type': 'HowTo',
    name: g.title,
    description: g.description,
    inLanguage: 'fr-FR',
    url: abs(g.path, site),
    step: g.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.title, text: s.text, url: abs(`${g.path}#etape-${i + 1}`, site) })),
  };
}

/** JSON sûr à insérer dans une balise <script> : « < » est échappé, rien ne peut fermer la balise. */
export function serialize(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
