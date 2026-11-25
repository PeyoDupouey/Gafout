/** Repères des guides de migration : adresse d'un guide et index « service → guides ». */
import type { Guide } from './core/schema';
import enGuides from '../data/en/guides.json';

export const guideSlug = (g: Pick<Guide, 'from' | 'to'>) => `${g.from}-vers-${g.to}`;

export type GuideIndex = Record<string, { to: string; slug: string }[]>;

export function guideIndex(guides: Pick<Guide, 'from' | 'to'>[]): GuideIndex {
  const index: GuideIndex = {};
  for (const g of guides) (index[g.from] ??= []).push({ to: g.to, slug: guideSlug(g) });
  return index;
}

/** Temps demandé par un guide, en mots (pas de durée chiffrée inventée). */
export const EFFORT = { quick: 'Quelques minutes', long: 'À prévoir sur une soirée ou plus' } as const;

export const EFFORT_EN = { quick: 'A few minutes', long: 'Plan an evening or more' } as const;

/** Guide dans la langue de la page : mêmes étapes et sources, textes traduits (src/data/en/guides.json). */
type GuideText = Pick<Guide, 'title' | 'description' | 'before' | 'after'> & { steps: { title: string; text: string }[] };
export function localizeGuide(slug: string, g: Guide, lang: 'fr' | 'en'): Guide {
  const t = (enGuides as Record<string, GuideText>)[slug];
  if (lang === 'fr' || !t) return g;
  return { ...g, title: t.title, description: t.description, before: t.before, after: t.after, steps: g.steps.map((s, i) => ({ ...s, title: t.steps[i]!.title, text: t.steps[i]!.text })) };
}
