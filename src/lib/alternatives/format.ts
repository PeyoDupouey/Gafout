/** Libellés affichés dans les tableaux comparatifs. `null` = information non vérifiée. */
import type { Alternative } from '../core/schema';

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

export function countryLabel(code: string | null): string {
  return code === null ? NOT_VERIFIED : (regions.of(code) ?? code);
}

/** Où sont tes données : un pays, ou un cas où le pays n'a pas de sens. */
export function hostingLabel(value: Alternative['hostingCountry']): string {
  if (Array.isArray(value)) {
    const names = value.map((c) => countryLabel(c));
    return `${names.slice(0, -1).join(', ')} ou ${names.at(-1)}`;
  }
  if (value === 'worldwide') return 'Dans plusieurs pays';
  if (value === 'device') return 'Sur ton appareil';
  if (value === 'self-hosted') return 'Sur ton propre serveur';
  if (value === 'choice') return 'Sur le serveur que tu choisis';
  return countryLabel(value);
}

/** Pays de l'éditeur, ou projet communautaire. */
export function jurisdictionLabel(value: Alternative['jurisdiction']): string {
  return value === 'community' ? 'Projet communautaire' : countryLabel(value);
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
