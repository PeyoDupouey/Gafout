/**
 * Score de dépendance aux GAFAM, par usage (mail, navigateur…).
 *
 * Un usage est :
 *  - « dépendant » si au moins un de ses services GAFAM est coché et pas encore migré ;
 *  - « libre » si on y a coché quelque chose mais plus rien de dépendant
 *    (service migré, ou alternative déjà utilisée) ;
 *  - absent du calcul si rien n'y est coché.
 *
 *   score = Σ poids des usages dépendants ÷ Σ poids des usages renseignés
 *
 * Renvoie un pourcentage entier, ou null si rien n'est renseigné.
 */
import type { Inventory } from '../core/types';

export interface ScoreModel {
  categories: { id: string; weight: number }[];
  services: { id: string; category: string }[];
  alternatives: { id: string; categories: string[] }[];
}

export type CategoryState = 'dependent' | 'free' | 'none';

export function categoryStates(inv: Inventory, model: ScoreModel): Record<string, CategoryState> {
  const states: Record<string, CategoryState> = Object.fromEntries(model.categories.map((c) => [c.id, 'none']));
  const mark = (category: string, state: CategoryState) => {
    if (!(category in states)) return;
    if (state === 'dependent' || states[category] === 'none') states[category] = state;
  };
  for (const s of model.services) {
    const entry = inv.entries[s.id];
    if (entry) mark(s.category, entry.status === 'migrated' ? 'free' : 'dependent');
  }
  for (const a of model.alternatives) {
    if (inv.alternatives[a.id]) for (const c of a.categories) mark(c, 'free');
  }
  return states;
}

export function dependencyScore(inv: Inventory, model: ScoreModel): number | null {
  const states = categoryStates(inv, model);
  let dependent = 0;
  let total = 0;
  for (const { id, weight } of model.categories) {
    if (states[id] === 'none') continue;
    total += weight;
    if (states[id] === 'dependent') dependent += weight;
  }
  return total === 0 ? null : Math.round((100 * dependent) / total);
}
