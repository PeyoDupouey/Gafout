/**
 * Page « fiche » d'une alternative (/alternatives/fiche/[id]) : titre, réponse directe et FAQ, calculés
 * uniquement depuis les données sourcées. Une info inconnue est dite « Non vérifié », jamais devinée.
 */
import type { Alternative } from '../core/schema';
import { hostingLabel, jurisdictionLabel, notVerified, openSourceLabel, pricingLabel } from './format';

type Lang = 'fr' | 'en';
type Alt = Pick<Alternative, 'name' | 'pricing' | 'priceFrom' | 'priceNote' | 'openSource' | 'jurisdiction' | 'hostingCountry'>;

const MAX_TITLE = 60;
const list = (names: string[], lang: Lang) =>
  names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} ${lang === 'en' ? 'and' : 'et'} ${names.at(-1)}`;

/** Le titre le plus complet qui tient en 60 caractères (au-delà, Google le coupe). */
export function detailTitle(alt: Pick<Alternative, 'name'>, replaced: string[], lang: Lang): string {
  const svc = replaced[0];
  const sep = lang === 'en' ? ':' : ' :';
  const candidates = [
    svc && (lang === 'en' ? `${alt.name}: price, privacy, alternative to ${svc} | Gafout` : `${alt.name} : prix, vie privée, alternative à ${svc} | Gafout`),
    svc && (lang === 'en' ? `${alt.name}: alternative to ${svc} | Gafout` : `${alt.name} : alternative à ${svc} | Gafout`),
    svc && (lang === 'en' ? `${alt.name}: alternative to ${svc}` : `${alt.name} : alternative à ${svc}`),
    `${alt.name}${sep} ${lang === 'en' ? 'price and privacy' : 'prix et vie privée'} | Gafout`,
    `${alt.name} | Gafout`,
  ].filter((t): t is string => Boolean(t));
  return candidates.find((t) => t.length <= MAX_TITLE) ?? alt.name.slice(0, MAX_TITLE);
}

/** Réponse directe en tête de page : ce qu'elle remplace, son prix, son éditeur. */
export function detailAnswer(alt: Alt, replaced: string[], lang: Lang): string {
  const price = pricingLabel(alt.pricing, alt.priceFrom, lang);
  const publisher = jurisdictionLabel(alt.jurisdiction, { lang });
  if (lang === 'en') {
    return `${alt.name} is an alternative to ${list(replaced, lang)}. Price: ${price}. Publisher: ${publisher}. Everything below comes from its official website, with the sources.`;
  }
  return `${alt.name} est une alternative à ${list(replaced, lang)}. Prix : ${price}. Éditeur : ${publisher}. Tout ce qui suit vient de son site officiel, avec les sources.`;
}

export function detailFaq(alt: Alt, lang: Lang): { question: string; answer: string }[] {
  const nv = notVerified(lang);
  const unknown = lang === 'en' ? ' — we could not confirm it on an official page.' : ' : on n’a pas pu le confirmer sur une page officielle.';
  const or = (value: string) => (value === nv ? `${nv}${unknown}` : value);
  const price = or(pricingLabel(alt.pricing, alt.priceFrom, lang)) + (alt.priceNote ? (lang === 'en' ? `. ${alt.priceNote}` : `. ${alt.priceNote}`) : '');
  if (lang === 'en') {
    return [
      { question: `Is ${alt.name} free?`, answer: price },
      { question: `Is ${alt.name} open source?`, answer: or(openSourceLabel(alt.openSource, lang)) },
      { question: `Who publishes ${alt.name}?`, answer: or(jurisdictionLabel(alt.jurisdiction, { lang })) },
      { question: `Where is my data stored with ${alt.name}?`, answer: or(alt.hostingCountry === null ? nv : hostingLabel(alt.hostingCountry, { lang })) },
    ];
  }
  return [
    { question: `${alt.name} est-il gratuit ?`, answer: price },
    { question: `${alt.name} est-il open source ?`, answer: or(openSourceLabel(alt.openSource, lang)) },
    { question: `Qui édite ${alt.name} ?`, answer: or(jurisdictionLabel(alt.jurisdiction, { lang })) },
    { question: `Où sont stockées mes données avec ${alt.name} ?`, answer: or(alt.hostingCountry === null ? nv : hostingLabel(alt.hostingCountry, { lang })) },
  ];
}
