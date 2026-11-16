/**
 * Source d'entrée V1 : la saisie manuelle (cases à cocher de l'inventaire).
 * Fonctions pures : elles renvoient un nouvel inventaire sans jamais modifier celui reçu.
 */
import type { AlternativeId, EntryStatus, Inventory, ServiceId } from '../core/types';

/** Coche (ou décoche) un service GAFAM. Recocher garde le statut de migration en cours. */
export function toggleService(inv: Inventory, id: ServiceId, on: boolean, now: Date): Inventory {
  const entries = { ...inv.entries };
  if (!on) delete entries[id];
  else if (!entries[id]) entries[id] = { status: 'todo', origin: 'manual', updatedAt: now.toISOString() };
  return { ...inv, entries };
}

/** Coche (ou décoche) une alternative déjà utilisée. */
export function toggleAlternative(inv: Inventory, id: AlternativeId, on: boolean, now: Date): Inventory {
  const alternatives = { ...inv.alternatives };
  if (on) alternatives[id] = { updatedAt: now.toISOString() };
  else delete alternatives[id];
  return { ...inv, alternatives };
}

export function setStatus(inv: Inventory, id: ServiceId, status: EntryStatus, now: Date): Inventory {
  const current = inv.entries[id];
  if (!current) return inv;
  return { ...inv, entries: { ...inv.entries, [id]: { ...current, status, updatedAt: now.toISOString() } } };
}
