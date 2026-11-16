/** Repères des guides de migration : adresse d'un guide et index « service → guides ». */
import type { Guide } from './core/schema';

export const guideSlug = (g: Pick<Guide, 'from' | 'to'>) => `${g.from}-vers-${g.to}`;

export type GuideIndex = Record<string, { to: string; slug: string }[]>;

export function guideIndex(guides: Pick<Guide, 'from' | 'to'>[]): GuideIndex {
  const index: GuideIndex = {};
  for (const g of guides) (index[g.from] ??= []).push({ to: g.to, slug: guideSlug(g) });
  return index;
}
