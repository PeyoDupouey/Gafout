/** Chiffres des cartes du tableau de bord : Services GAFAM, À remplacer, Déjà migrés. */
import type { Service } from '../core/schema';
import type { Inventory } from '../core/types';

export interface Summary {
  total: number;
  toReplace: number;
  migrated: number;
}

export function summarize(inv: Inventory, services: Pick<Service, 'id'>[]): Summary {
  const summary: Summary = { total: 0, toReplace: 0, migrated: 0 };
  for (const { id } of services) {
    const entry = inv.entries[id];
    if (!entry) continue;
    summary.total += 1;
    if (entry.status === 'migrated') summary.migrated += 1;
    else summary.toReplace += 1;
  }
  return summary;
}
