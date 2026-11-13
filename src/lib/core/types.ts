/**
 * Types partagés par toute la logique de Déclic.
 *
 * L'inventaire (`Inventory`) est le seul format que l'analyse connaît : les sources
 * d'entrée (V1 : saisie manuelle ; V2 : imports) produisent un Inventory, l'analyse
 * le consomme. Ainsi, ajouter une source ne touche jamais au calcul du score.
 */

/** Identifiant d'un service du catalogue, ex. `gmail`. */
export type ServiceId = string;

export type Company = 'google' | 'meta' | 'amazon';

/** À faire, En cours, Migré. */
export type EntryStatus = 'todo' | 'in_progress' | 'migrated';

/** D'où vient l'entrée. V1 : uniquement la saisie manuelle. */
export type EntryOrigin = 'manual';

export interface InventoryEntry {
  status: EntryStatus;
  origin: EntryOrigin;
  /** Date ISO 8601 de la dernière modification. */
  updatedAt: string;
}

export interface Inventory {
  version: 1;
  entries: Record<ServiceId, InventoryEntry>;
}

export const EMPTY_INVENTORY: Inventory = Object.freeze({
  version: 1,
  entries: Object.freeze({}) as Record<ServiceId, InventoryEntry>,
}) as Inventory;
