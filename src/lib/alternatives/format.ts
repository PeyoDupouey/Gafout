/** Libellés affichés dans les tableaux comparatifs. `null` = information non vérifiée. */
import type { Alternative } from '../core/schema';
import { flagEmoji } from './europe';

/** `flags: true` ajoute le drapeau devant chaque pays (fiches et tableaux) ; `lang` : langue des libellés. */
type Lang = 'fr' | 'en';
type Options = { flags?: boolean; lang?: Lang };

export const NOT_VERIFIED = 'Non vérifié';
const NV: Record<Lang, string> = { fr: NOT_VERIFIED, en: 'Not verified' };
export const notVerified = (lang: Lang = 'fr') => NV[lang];

/** `priceFrom` : prix de départ vérifié sur le site officiel (ex. « 1 €/mois »), affiché s'il est connu. */
export function pricingLabel(pricing: Alternative['pricing'], priceFrom?: string, lang: Lang = 'fr'): string {
  if (pricing === null) return NV[lang];
  if (lang === 'en') {
    if (priceFrom && pricing === 'freemium') return `Free, options from ${priceFrom}`;
    if (priceFrom && pricing === 'paid') return `Paid, from ${priceFrom}`;
    return { free: 'Free', freemium: 'Free, with paid options', paid: 'Paid' }[pricing];
  }
  if (priceFrom && pricing === 'freemium') return `Gratuit, options dès ${priceFrom}`;
  if (priceFrom && pricing === 'paid') return `Payant, dès ${priceFrom}`;
  return { free: 'Gratuit', freemium: 'Gratuit, avec options payantes', paid: 'Payant' }[pricing];
}

/** Badge court des fiches ; `null` si le modèle de prix n'est pas vérifié. */
export function priceBadge(pricing: Alternative['pricing'], priceFrom?: string, lang: Lang = 'fr'): string | null {
  if (pricing === null) return null;
  if (lang === 'en') {
    if (priceFrom && pricing === 'freemium') return `Free · options from ${priceFrom}`;
    if (priceFrom && pricing === 'paid') return `Paid · from ${priceFrom}`;
    return { free: 'Free', freemium: 'Free + options', paid: 'Paid' }[pricing];
  }
  if (priceFrom && pricing === 'freemium') return `Gratuit · options dès ${priceFrom}`;
  if (priceFrom && pricing === 'paid') return `Payant · dès ${priceFrom}`;
  return { free: 'Gratuit', freemium: 'Gratuit + options', paid: 'Payant' }[pricing];
}

export function openSourceLabel(openSource: Alternative['openSource'], lang: Lang = 'fr'): string {
  if (openSource === null) return NV[lang];
  if (openSource === 'partial') return lang === 'en' ? 'Partly' : 'En partie';
  if (lang === 'en') return openSource ? 'Yes' : 'No';
  return openSource ? 'Oui' : 'Non';
}

const REGIONS: Record<Lang, Intl.DisplayNames> = {
  fr: new Intl.DisplayNames(['fr'], { type: 'region' }),
  en: new Intl.DisplayNames(['en'], { type: 'region' }),
};

export function countryLabel(code: string | null, { flags = false, lang = 'fr' }: Options = {}): string {
  if (code === null) return NV[lang];
  const name = REGIONS[lang].of(code) ?? code;
  return flags ? `${flagEmoji(code)} ${name}` : name;
}

/** Où sont tes données : un pays, ou un cas où le pays n'a pas de sens. */
export function hostingLabel(value: Alternative['hostingCountry'], options: Options = {}): string {
  if (Array.isArray(value)) {
    const names = value.map((c) => countryLabel(c, options));
    return `${names.slice(0, -1).join(', ')} ${options.lang === 'en' ? 'or' : 'ou'} ${names.at(-1)}`;
  }
  const en = options.lang === 'en';
  if (value === 'worldwide') return en ? 'In several countries' : 'Dans plusieurs pays';
  if (value === 'device') return en ? 'On your device' : 'Sur ton appareil';
  if (value === 'self-hosted') return en ? 'On your own server' : 'Sur ton propre serveur';
  if (value === 'choice') return en ? 'On the server you choose' : 'Sur le serveur que tu choisis';
  return countryLabel(value, options);
}

/** Pays de l'éditeur, ou projet communautaire. */
export function jurisdictionLabel(value: Alternative['jurisdiction'], options: Options = {}): string {
  if (value === 'community') return options.lang === 'en' ? 'Community project' : 'Projet communautaire';
  return countryLabel(value, options);
}

/** « 2026-11-14 » → « 14 novembre 2026 » (date lue en UTC pour éviter tout décalage). */
export function formatDateFr(isoDate: string, lang: Lang = 'fr'): string {
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
}

export function latestDate(isoDates: string[]): string {
  return [...isoDates].sort().at(-1) ?? '';
}
