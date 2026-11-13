import { describe, expect, it } from 'vitest';
import type { EntryStatus, Inventory } from '../../src/lib/core/types';
import { dependencyScore } from '../../src/lib/analysis/score';

const SERVICES = [
  { id: 'gmail', weight: 3 },
  { id: 'chrome', weight: 2 },
  { id: 'youtube', weight: 1 },
  { id: 'amazon', weight: 1 },
];

function inv(statuses: Record<string, EntryStatus>): Inventory {
  const entries: Inventory['entries'] = {};
  for (const [id, status] of Object.entries(statuses)) {
    entries[id] = { status, origin: 'manual', updatedAt: '2026-11-13T10:00:00.000Z' };
  }
  return { version: 1, entries };
}

describe('dependencyScore', () => {
  it('renvoie null pour un inventaire vide', () => {
    expect(dependencyScore(inv({}), SERVICES)).toBeNull();
  });

  it('vaut 100 quand tout est encore utilisé', () => {
    expect(dependencyScore(inv({ gmail: 'todo' }), SERVICES)).toBe(100);
  });

  it('pondère les services : 3 / (3 + 1 + 1) = 60', () => {
    expect(dependencyScore(inv({ gmail: 'todo', youtube: 'migrated', amazon: 'migrated' }), SERVICES)).toBe(60);
  });

  it('compte « en cours » comme encore utilisé', () => {
    expect(dependencyScore(inv({ gmail: 'in_progress', chrome: 'migrated' }), SERVICES)).toBe(60);
  });

  it('arrondit à l’entier : 1 / 3 → 33', () => {
    expect(dependencyScore(inv({ youtube: 'todo', chrome: 'migrated' }), SERVICES)).toBe(33);
  });

  it('vaut 0 quand tout est migré', () => {
    expect(dependencyScore(inv({ gmail: 'migrated', chrome: 'migrated' }), SERVICES)).toBe(0);
  });

  it('ignore les services inconnus du catalogue', () => {
    expect(dependencyScore(inv({ 'ancien-service': 'migrated', gmail: 'todo' }), SERVICES)).toBe(100);
    expect(dependencyScore(inv({ 'ancien-service': 'todo' }), SERVICES)).toBeNull();
  });
});
