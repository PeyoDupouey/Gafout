/** Libellés affichés dans les tableaux comparatifs. `null` = information non vérifiée. */
import type { Alternative } from '../core/schema';

export const NOT_VERIFIED = 'Non vérifié';

export function pricingLabel(pricing: Alternative['pricing']): string {
  if (pricing === null) return NOT_VERIFIED;
  return { free: 'Gratuit', freemium: 'Gratuit, avec options payantes', paid: 'Payant' }[pricing];
}

export function openSourceLabel(openSource: boolean | null): string {
  if (openSource === null) return NOT_VERIFIED;
  return openSource ? 'Oui' : 'Non';
}

const regions = new Intl.DisplayNames(['fr'], { type: 'region' });

export function countryLabel(code: string | null): string {
  return code === null ? NOT_VERIFIED : (regions.of(code) ?? code);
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
