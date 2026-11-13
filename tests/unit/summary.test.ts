import { describe, expect, it } from 'vitest';
import type { Inventory } from '../../src/lib/core/types';
import { summarize } from '../../src/lib/analysis/summary';

const at = '2026-11-13T10:00:00.000Z';
const SERVICES = [{ id: 'gmail' }, { id: 'chrome' }, { id: 'youtube' }];

describe('summarize', () => {
  it('compte les services, ceux à remplacer et ceux déjà migrés', () => {
    const inv: Inventory = {
      version: 1,
      entries: {
        gmail: { status: 'todo', origin: 'manual', updatedAt: at },
        chrome: { status: 'in_progress', origin: 'manual', updatedAt: at },
        youtube: { status: 'migrated', origin: 'manual', updatedAt: at },
        'ancien-service': { status: 'todo', origin: 'manual', updatedAt: at },
      },
    };
    expect(summarize(inv, SERVICES)).toEqual({ total: 3, toReplace: 2, migrated: 1 });
  });

  it('renvoie des zéros pour un inventaire vide', () => {
    expect(summarize({ version: 1, entries: {} }, SERVICES)).toEqual({ total: 0, toReplace: 0, migrated: 0 });
  });
});
