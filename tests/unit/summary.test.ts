import { describe, expect, it } from 'vitest';
import type { Inventory } from '../../src/lib/core/types';
import { summarize } from '../../src/lib/analysis/summary';

const at = '2026-11-16T10:00:00.000Z';
const MODEL = { services: [{ id: 'gmail' }, { id: 'chrome' }, { id: 'youtube' }], alternatives: [{ id: 'firefox' }, { id: 'signal' }] };

describe('summarize', () => {
  it('compte services GAFAM, à remplacer, migrés et alternatives utilisées', () => {
    const inv: Inventory = {
      version: 2,
      entries: {
        gmail: { status: 'todo', origin: 'manual', updatedAt: at },
        chrome: { status: 'in_progress', origin: 'manual', updatedAt: at },
        youtube: { status: 'migrated', origin: 'manual', updatedAt: at },
        'ancien-service': { status: 'todo', origin: 'manual', updatedAt: at },
      },
      alternatives: { firefox: { updatedAt: at }, inconnue: { updatedAt: at } },
    };
    expect(summarize(inv, MODEL)).toEqual({ total: 3, toReplace: 2, migrated: 1, alternatives: 1 });
  });

  it('renvoie des zéros pour un inventaire vide', () => {
    expect(summarize({ version: 2, entries: {}, alternatives: {} }, MODEL)).toEqual({ total: 0, toReplace: 0, migrated: 0, alternatives: 0 });
  });
});
