/**
 * Source d'entrée V1 : la saisie manuelle.
 *
 * Toutes les fonctions sont pures : elles renvoient un nouvel inventaire et ne
 * modifient jamais celui qu'elles reçoivent (indispensable pour l'interface Preact,
 * qui détecte un changement en comparant les références).
 */
import type { EntryStatus, Inventory, ServiceId } from '../core/types';

/** Ce que la personne coche à l'inventaire. */
export type InventoryChoice = 'uses' | 'left' | null;

export function setChoice(inv: Inventory, id: ServiceId, choice: InventoryChoice, now: Date): Inventory {
  const entries = { ...inv.entries };
  if (choice === null) {
    delete entries[id];
    return { version: 1, entries };
  }
  const current = entries[id];
  // Recocher « Je l'utilise » ne doit pas effacer une migration en cours.
  if (choice === 'uses' && current && current.status !== 'migrated') return inv;
  entries[id] = {
    status: choice === 'uses' ? 'todo' : 'migrated',
    origin: 'manual',
    updatedAt: now.toISOString(),
  };
  return { version: 1, entries };
}

export function setStatus(inv: Inventory, id: ServiceId, status: EntryStatus, now: Date): Inventory {
  const current = inv.entries[id];
  if (!current) return inv;
  return {
    version: 1,
    entries: { ...inv.entries, [id]: { ...current, status, updatedAt: now.toISOString() } },
  };
}

export function choiceOf(inv: Inventory, id: ServiceId): InventoryChoice {
  const entry = inv.entries[id];
  if (!entry) return null;
  return entry.status === 'migrated' ? 'left' : 'uses';
}
