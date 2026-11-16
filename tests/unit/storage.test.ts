import { describe, expect, it } from 'vitest';
import { EMPTY_INVENTORY, type Inventory } from '../../src/lib/core/types';
import { LEGACY_STORAGE_KEY, STORAGE_KEY, clearInventory, fromBackup, loadInventory, saveInventory, toBackup } from '../../src/lib/storage/local';

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length() { return this.data.size; }
  clear() { this.data.clear(); }
  getItem(k: string) { return this.data.get(k) ?? null; }
  key(i: number) { return [...this.data.keys()][i] ?? null; }
  removeItem(k: string) { this.data.delete(k); }
  setItem(k: string, v: string) { this.data.set(k, String(v)); }
}

const at = '2026-11-13T10:00:00.000Z';
const sample: Inventory = {
  version: 2,
  entries: {
    gmail: { status: 'todo', origin: 'manual', updatedAt: at },
    chrome: { status: 'migrated', origin: 'manual', updatedAt: at },
  },
  alternatives: { firefox: { updatedAt: at } },
};

describe('stockage local', () => {
  it('utilise la clé gafout:v1', () => {
    expect(STORAGE_KEY).toBe('gafout:v1');
  });

  it('reprend un bilan enregistré sous l’ancien nom (declic:v1) et le déplace sous le nouveau', () => {
    const s = new MemoryStorage();
    s.setItem(LEGACY_STORAGE_KEY, JSON.stringify(sample));
    expect(loadInventory(s)).toEqual(sample);
    saveInventory(sample, s);
    expect(s.getItem(STORAGE_KEY)).not.toBeNull();
    expect(s.getItem(LEGACY_STORAGE_KEY)).toBeNull();
  });

  it('tout effacer supprime aussi l’ancienne clé', () => {
    const s = new MemoryStorage();
    s.setItem(LEGACY_STORAGE_KEY, JSON.stringify(sample));
    clearInventory(s);
    expect(s.getItem(LEGACY_STORAGE_KEY)).toBeNull();
  });

  it('relit ce qui a été sauvegardé', () => {
    const s = new MemoryStorage();
    expect(saveInventory(sample, s)).toBe(true);
    expect(loadInventory(s)).toEqual(sample);
  });

  it('renvoie un inventaire vide si rien n’est sauvegardé', () => {
    expect(loadInventory(new MemoryStorage())).toEqual(EMPTY_INVENTORY);
  });

  it('renvoie un inventaire vide si le JSON est cassé', () => {
    const s = new MemoryStorage();
    s.setItem(STORAGE_KEY, '{pas du json');
    expect(loadInventory(s)).toEqual(EMPTY_INVENTORY);
  });

  it('renvoie un inventaire vide pour une version inconnue', () => {
    const s = new MemoryStorage();
    s.setItem(STORAGE_KEY, JSON.stringify({ ...sample, version: 3 }));
    expect(loadInventory(s)).toEqual(EMPTY_INVENTORY);
  });

  it('reprend un bilan de l’ancienne version (v1) sans rien perdre', () => {
    const s = new MemoryStorage();
    s.setItem(STORAGE_KEY, JSON.stringify({ version: 1, entries: sample.entries }));
    expect(loadInventory(s)).toEqual({ version: 2, entries: sample.entries, alternatives: {} });
  });

  it('écarte les alternatives mal formées', () => {
    const s = new MemoryStorage();
    s.setItem(STORAGE_KEY, JSON.stringify({ version: 2, entries: {}, alternatives: { firefox: { updatedAt: at }, brave: 'oui' } }));
    expect(loadInventory(s).alternatives).toEqual({ firefox: { updatedAt: at } });
  });

  it('écarte les entrées invalides et garde les autres', () => {
    const s = new MemoryStorage();
    s.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 2,
        alternatives: {},
        entries: {
          gmail: { status: 'todo', origin: 'manual', updatedAt: at },
          chrome: { status: 'done', origin: 'manual', updatedAt: at },
          youtube: { status: 'todo', origin: 'import', updatedAt: at },
          amazon: { status: 'todo', origin: 'manual' },
          alexa: 'n’importe quoi',
        },
      }),
    );
    expect(loadInventory(s)).toEqual({ version: 2, entries: { gmail: sample.entries.gmail }, alternatives: {} });
  });

  it('ne plante pas si la lecture lève une exception', () => {
    const s = new MemoryStorage();
    s.getItem = () => { throw new Error('SecurityError'); };
    expect(loadInventory(s)).toEqual(EMPTY_INVENTORY);
  });

  it('signale un échec d’écriture (quota dépassé)', () => {
    const s = new MemoryStorage();
    s.setItem = () => { throw new Error('QuotaExceededError'); };
    expect(saveInventory(sample, s)).toBe(false);
  });

  it('fonctionne sans stockage disponible', () => {
    expect(loadInventory(null)).toEqual(EMPTY_INVENTORY);
    expect(saveInventory(sample, null)).toBe(false);
    expect(clearInventory(null)).toBe(false);
  });

  it('efface le bilan', () => {
    const s = new MemoryStorage();
    saveInventory(sample, s);
    expect(clearInventory(s)).toBe(true);
    expect(s.getItem(STORAGE_KEY)).toBeNull();
  });

  it('fonctionne sans localStorage global (rendu côté serveur)', () => {
    expect(loadInventory()).toEqual(EMPTY_INVENTORY);
  });
});

describe('suivi de migration et sauvegarde dans un fichier', () => {
  it('garde l’alternative choisie, écarte une cible mal formée', () => {
    const s = new MemoryStorage();
    s.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 2,
        alternatives: {},
        entries: {
          gmail: { status: 'in_progress', origin: 'manual', updatedAt: at, target: 'proton-mail' },
          chrome: { status: 'todo', origin: 'manual', updatedAt: at, target: '<script>' },
        },
      }),
    );
    expect(loadInventory(s).entries).toEqual({
      gmail: { status: 'in_progress', origin: 'manual', updatedAt: at, target: 'proton-mail' },
      chrome: { status: 'todo', origin: 'manual', updatedAt: at },
    });
  });

  it('un fichier de sauvegarde se relit à l’identique', () => {
    const withTarget: Inventory = { ...sample, entries: { ...sample.entries, gmail: { ...sample.entries.gmail!, target: 'tuta' } } };
    const file = toBackup(withTarget, new Date(at));
    expect(JSON.parse(file)).toMatchObject({ app: 'gafout', exportedAt: at });
    expect(fromBackup(file.replace('"gafout"', '"declic"'))).toEqual(withTarget);
    expect(fromBackup(file)).toEqual(withTarget);
  });

  it('un fichier invalide est refusé (null), sans plantage', () => {
    expect(fromBackup('{pas du json')).toBeNull();
    expect(fromBackup(JSON.stringify({ app: 'autre', inventory: sample }))).toBeNull();
    expect(fromBackup(JSON.stringify({ app: 'declic', inventory: { version: 9 } }))).toBeNull();
  });
});
