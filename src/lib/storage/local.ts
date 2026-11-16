/**
 * Sauvegarde du bilan dans le navigateur (localStorage), et nulle part ailleurs.
 *
 * Tout est tolérant aux erreurs : navigation privée, stockage bloqué, quota dépassé,
 * données corrompues ou d'une ancienne version donnent un bilan vide, jamais un plantage.
 * La validation est écrite à la main (sans zod) pour garder l'îlot JavaScript léger.
 */
import { EMPTY_INVENTORY, type EntryStatus, type Inventory, type InventoryEntry } from '../core/types';

/** Clé de stockage (le format est versionné à l'intérieur, champ version). */
export const STORAGE_KEY = 'gafout:v1';
/** Clé utilisée avant le renommage du projet (Déclic → Gafout) : reprise puis supprimée. */
export const LEGACY_STORAGE_KEY = 'declic:v1';

const STATUSES: readonly EntryStatus[] = ['todo', 'in_progress', 'migrated'];
const SLUG = /^[a-z0-9-]{1,64}$/;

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

function validEntries(raw: unknown): Inventory['entries'] {
  const valid: Inventory['entries'] = {};
  if (typeof raw !== 'object' || raw === null) return valid;
  for (const [id, entry] of Object.entries(raw)) {
    if (!isEntry(entry)) continue;
    valid[id] = { status: entry.status, origin: entry.origin, updatedAt: entry.updatedAt };
    // Seul un identifiant du catalogue (lettres, chiffres, tirets) est repris comme cible.
    if (typeof entry.target === 'string' && SLUG.test(entry.target)) valid[id].target = entry.target;
  }
  return valid;
}

function validAlternatives(raw: unknown): Inventory['alternatives'] {
  const valid: Inventory['alternatives'] = {};
  if (typeof raw !== 'object' || raw === null) return valid;
  for (const [id, value] of Object.entries(raw)) {
    const updatedAt = (value as { updatedAt?: unknown } | null)?.updatedAt;
    if (typeof updatedAt === 'string') valid[id] = { updatedAt };
  }
  return valid;
}

/**
 * Lit le bilan. Version 1 (ancienne, sans alternatives) : reprise telle quelle, sans perte.
 */
export function loadInventory(storage: Storage | null = defaultStorage()): Inventory {
  if (!storage) return EMPTY_INVENTORY;
  try {
    const raw = storage.getItem(STORAGE_KEY) ?? storage.getItem(LEGACY_STORAGE_KEY);
    if (raw === null) return EMPTY_INVENTORY;
    return parseInventory(JSON.parse(raw)) ?? EMPTY_INVENTORY;
  } catch {
    return EMPTY_INVENTORY;
  }
}

/** Valide un inventaire venu de l'extérieur (stockage ou fichier). null s'il est inutilisable. */
function parseInventory(data: unknown): Inventory | null {
  if (typeof data !== 'object' || data === null) return null;
  const { version, entries, alternatives } = data as Record<string, unknown>;
  if (version === 1) return { version: 2, entries: validEntries(entries), alternatives: {} };
  if (version === 2) return { version: 2, entries: validEntries(entries), alternatives: validAlternatives(alternatives) };
  return null;
}

/**
 * Fichier de sauvegarde (JSON) : pour garder son bilan si on vide son navigateur,
 * ou le reprendre sur un autre appareil. Il ne contient que l'inventaire.
 */
export function toBackup(inv: Inventory, now: Date): string {
  return JSON.stringify({ app: 'gafout', exportedAt: now.toISOString(), inventory: inv }, null, 2);
}

export function fromBackup(text: string): Inventory | null {
  try {
    const data = JSON.parse(text) as { app?: unknown; inventory?: unknown } | null;
    // « declic » : sauvegardes faites avant le renommage du projet, toujours acceptées.
    if (data?.app !== 'gafout' && data?.app !== 'declic') return null;
    return parseInventory(data.inventory);
  } catch {
    return null;
  }
}

export function saveInventory(inv: Inventory, storage: Storage | null = defaultStorage()): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(inv));
    storage.removeItem(LEGACY_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function clearInventory(storage: Storage | null = defaultStorage()): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(STORAGE_KEY);
    storage.removeItem(LEGACY_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
