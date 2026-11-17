/** Libellés affichés dans les tableaux comparatifs. `null` = information non vérifiée. */
import type { Alternative } from '../core/schema';
import { flagEmoji } from './europe';

/** `flags: true` ajoute le drapeau devant chaque pays (fiches et tableaux ; pas l'export CSV). */
type Options = { flags?: boolean };

export const NOT_VERIFIED = 'Non vérifié';

export function pricingLabel(pricing: Alternative['pricing']): string {
  if (pricing === null) return NOT_VERIFIED;
  return { free: 'Gratuit', freemium: 'Gratuit, avec options payantes', paid: 'Payant' }[pricing];
}

export function openSourceLabel(openSource: Alternative['openSource']): string {
  if (openSource === null) return NOT_VERIFIED;
  if (openSource === 'partial') return 'En partie';
  return openSource ? 'Oui' : 'Non';
}

const regions = new Intl.DisplayNames(['fr'], { type: 'region' });

export function countryLabel(code: string | null, { flags = false }: Options = {}): string {
  if (code === null) return NOT_VERIFIED;
  const name = regions.of(code) ?? code;
  return flags ? `${flagEmoji(code)} ${name}` : name;
}

/** Où sont tes données : un pays, ou un cas où le pays n'a pas de sens. */
export function hostingLabel(value: Alternative['hostingCountry'], options: Options = {}): string {
  if (Array.isArray(value)) {
    const names = value.map((c) => countryLabel(c, options));
    return `${names.slice(0, -1).join(', ')} ou ${names.at(-1)}`;
  }
  if (value === 'worldwide') return 'Dans plusieurs pays';
  if (value === 'device') return 'Sur ton appareil';
  if (value === 'self-hosted') return 'Sur ton propre serveur';
  if (value === 'choice') return 'Sur le serveur que tu choisis';
  return countryLabel(value, options);
}

/** Pays de l'éditeur, ou projet communautaire. */
export function jurisdictionLabel(value: Alternative['jurisdiction'], options: Options = {}): string {
  return value === 'community' ? 'Projet communautaire' : countryLabel(value, options);
}

/** « 2026-11-14 » → « 14 novembre 2026 » (date lue en UTC pour éviter tout décalage). */
export function formatDateFr(isoDate: string): string {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
}

export function latestDate(isoDates: string[]): string {
  return [...isoDates].sort().at(-1) ?? '';
}
