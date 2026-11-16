/**
 * Tableau de suivi de migration : à partir de l'inventaire, ce qui est fait
 * (« Gmail → Proton Mail »), ce qui est en cours, et les usages qui restent.
 * Fonction pure, utilisée par l'îlot du bilan.
 */
import type { EntryStatus, Inventory } from '../core/types';
import type { BilanCategory, BilanItem } from './catalog';

export interface Move {
  service: BilanItem;
  category: Pick<BilanCategory, 'id' | 'label' | 'icon' | 'alternativesUrl'>;
  /** Alternative choisie, si elle fait bien partie des alternatives de cet usage. */
  target: BilanItem | null;
  status: EntryStatus;
}

export interface Board {
  done: Move[];
  inProgress: Move[];
  todo: Move[];
  /** Usages où au moins un service n'est pas encore migré. */
  remaining: Pick<BilanCategory, 'id' | 'label' | 'icon' | 'alternativesUrl'>[];
  /** Usages cochés dont tous les services sont migrés. */
  freed: number;
  /** Usages où au moins un service GAFAM est coché. */
  total: number;
}

export function migrationBoard(inv: Inventory, catalog: BilanCategory[]): Board {
  const board: Board = { done: [], inProgress: [], todo: [], remaining: [], freed: 0, total: 0 };
  for (const c of catalog) {
    const category = { id: c.id, label: c.label, icon: c.icon, alternativesUrl: c.alternativesUrl };
    const moves: Move[] = c.services.flatMap((service) => {
      const entry = inv.entries[service.id];
      if (!entry) return [];
      const target = c.alternatives.find((a) => a.id === entry.target) ?? null;
      return [{ service, category, target, status: entry.status }];
    });
    if (moves.length === 0) continue;
    board.total += 1;
    for (const m of moves) (m.status === 'migrated' ? board.done : m.status === 'in_progress' ? board.inProgress : board.todo).push(m);
    if (moves.every((m) => m.status === 'migrated')) board.freed += 1;
    else board.remaining.push(category);
  }
  return board;
}
