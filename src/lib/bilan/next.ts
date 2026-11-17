/**
 * « Ta prochaine étape » : le service à traiter maintenant. Une migration commencée passe
 * avant tout ; sinon, le service « à faire » dont l'usage pèse le plus dans le score.
 */
import type { Inventory } from '../core/types';
import type { BilanCategory, BilanItem } from './catalog';

export interface NextStep {
  service: BilanItem;
  category: BilanCategory;
  target: BilanItem | null;
  started: boolean;
  weight: number;
}

export function nextStep(inv: Inventory, catalog: BilanCategory[]): NextStep | null {
  let best: NextStep | null = null;
  for (const category of catalog) {
    for (const service of category.services) {
      const entry = inv.entries[service.id];
      if (!entry || entry.status === 'migrated') continue;
      const candidate: NextStep = {
        service,
        category,
        target: category.alternatives.find((a) => a.id === entry.target) ?? null,
        started: entry.status === 'in_progress',
        weight: category.weight,
      };
      const better =
        !best || (candidate.started && !best.started) || (candidate.started === best.started && candidate.weight > best.weight);
      if (better) best = candidate;
    }
  }
  return best;
}
