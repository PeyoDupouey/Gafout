/**
 * Score de dépendance aux GAFAM (document de conception §2).
 *
 *   score = Σ poids des services encore utilisés (à faire + en cours)
 *         ÷ Σ poids de tous les services inventoriés
 *
 * Renvoie un pourcentage entier, ou null si rien n'est inventorié.
 * Les services absents du catalogue (retirés depuis la sauvegarde) sont ignorés.
 */
import type { Service } from '../core/schema';
import type { Inventory } from '../core/types';

export function dependencyScore(inv: Inventory, services: Pick<Service, 'id' | 'weight'>[]): number | null {
  let used = 0;
  let total = 0;
  for (const { id, weight } of services) {
    const entry = inv.entries[id];
    if (!entry) continue;
    total += weight;
    if (entry.status !== 'migrated') used += weight;
  }
  return total === 0 ? null : Math.round((100 * used) / total);
}
