/** Chiffres du tableau de bord : services GAFAM, à remplacer, déjà migrés, alternatives utilisées. */
import type { Inventory } from '../core/types';

export interface Summary {
  total: number;
  toReplace: number;
  migrated: number;
  alternatives: number;
}

export function summarize(inv: Inventory, model: { services: { id: string }[]; alternatives: { id: string }[] }): Summary {
  const summary: Summary = { total: 0, toReplace: 0, migrated: 0, alternatives: 0 };
  for (const { id } of model.services) {
    const entry = inv.entries[id];
    if (!entry) continue;
    summary.total += 1;
    if (entry.status === 'migrated') summary.migrated += 1;
    else summary.toReplace += 1;
  }
  summary.alternatives = model.alternatives.filter((a) => inv.alternatives[a.id]).length;
  return summary;
}
