/**
 * Sauvegarde du bilan dans le navigateur (localStorage), et nulle part ailleurs.
 *
 * Tout est tolérant aux erreurs : navigation privée, stockage bloqué, quota dépassé,
 * données corrompues ou d'une ancienne version donnent un bilan vide, jamais un plantage.
 * La validation est écrite à la main (sans zod) pour garder l'îlot JavaScript léger.
 */
import { EMPTY_INVENTORY, type EntryStatus, type Inventory, type InventoryEntry } from '../core/types';

export const STORAGE_KEY = 'declic:v1';

const STATUSES: readonly EntryStatus[] = ['todo', 'in_progress', 'migrated'];

function defaultStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // l'accès lui-même peut lever une exception (cookies bloqués)
  }
}

function isEntry(value: unknown): value is InventoryEntry {
  if (typeof value !== 'object' || value === null) return false;
  const e = value as Record<string, unknown>;
  return (
    STATUSES.includes(e.status as EntryStatus) &&
    e.origin === 'manual' &&
    typeof e.updatedAt === 'string'
  );
}

export function loadInventory(storage: Storage | null = defaultStorage()): Inventory {
  if (!storage) return EMPTY_INVENTORY;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) return EMPTY_INVENTORY;
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return EMPTY_INVENTORY;
    const { version, entries } = data as Record<string, unknown>;
    if (version !== 1 || typeof entries !== 'object' || entries === null) return EMPTY_INVENTORY;
    const valid: Inventory['entries'] = {};
    for (const [id, entry] of Object.entries(entries)) {
      if (isEntry(entry)) valid[id] = { status: entry.status, origin: entry.origin, updatedAt: entry.updatedAt };
    }
    return { version: 1, entries: valid };
  } catch {
    return EMPTY_INVENTORY;
  }
}

export function saveInventory(inv: Inventory, storage: Storage | null = defaultStorage()): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(inv));
    return true;
  } catch {
    return false;
  }
}

export function clearInventory(storage: Storage | null = defaultStorage()): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
