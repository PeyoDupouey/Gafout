/** Filtres des pages d'alternatives. Une information non vérifiée (`null`) ne fait jamais passer un filtre. */
import type { Alternative } from '../core/schema';
import { europeStatus } from './europe';

export const FILTERS = ['free', 'open', 'europe'] as const;
export type Filter = (typeof FILTERS)[number];

export function filterTags(alt: Pick<Alternative, 'pricing' | 'openSource' | 'jurisdiction'>): Filter[] {
  const ok: Record<Filter, boolean> = {
    free: alt.pricing === 'free' || alt.pricing === 'freemium',
    open: alt.openSource === true,
    europe: ['eu', 'adequate'].includes(europeStatus(alt.jurisdiction) ?? ''),
  };
  return FILTERS.filter((f) => ok[f]);
}
