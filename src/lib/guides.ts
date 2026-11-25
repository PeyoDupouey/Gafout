/** Repères des guides de migration : adresse d'un guide et index « service → guides ». */
import type { Guide } from './core/schema';

export const guideSlug = (g: Pick<Guide, 'from' | 'to'>) => `${g.from}-vers-${g.to}`;

export type GuideIndex = Record<string, { to: string; slug: string }[]>;

export function guideIndex(guides: Pick<Guide, 'from' | 'to'>[]): GuideIndex {
  const index: GuideIndex = {};
  for (const g of guides) (index[g.from] ??= []).push({ to: g.to, slug: guideSlug(g) });
  return index;
}

/** Temps demandé par un guide, en mots (pas de durée chiffrée inventée). */
export const EFFORT = { quick: 'Quelques minutes', long: 'À prévoir sur une soirée ou plus' } as const;
