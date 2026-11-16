import { describe, expect, it } from 'vitest';
import type { EntryStatus, Inventory } from '../../src/lib/core/types';
import { categoryStates, dependencyScore } from '../../src/lib/analysis/score';

const MODEL = {
  categories: [
    { id: 'messagerie', weight: 3 },
    { id: 'navigateur', weight: 2 },
    { id: 'video', weight: 1 },
  ],
  services: [
    { id: 'gmail', category: 'messagerie' },
    { id: 'outlook', category: 'messagerie' },
    { id: 'chrome', category: 'navigateur' },
    { id: 'youtube', category: 'video' },
  ],
  alternatives: [
    { id: 'proton-mail', categories: ['messagerie'] },
    { id: 'firefox', categories: ['navigateur'] },
  ],
};
const at = '2026-11-16T10:00:00.000Z';

function inv(statuses: Record<string, EntryStatus>, alts: string[] = []): Inventory {
  const entries: Inventory['entries'] = {};
  for (const [id, status] of Object.entries(statuses)) entries[id] = { status, origin: 'manual', updatedAt: at };
  return { version: 2, entries, alternatives: Object.fromEntries(alts.map((a) => [a, { updatedAt: at }])) };
}

describe('score de dépendance par usage', () => {
  it('vaut null quand rien n’est coché', () => {
    expect(dependencyScore(inv({}), MODEL)).toBeNull();
  });

  it('vaut 100 quand chaque usage coché dépend d’un GAFAM', () => {
    expect(dependencyScore(inv({ gmail: 'todo', chrome: 'todo' }), MODEL)).toBe(100);
  });

  it('pondère par usage : mail (3) dépendant, navigateur (2) libre grâce à Firefox → 60', () => {
    expect(dependencyScore(inv({ gmail: 'todo' }, ['firefox']), MODEL)).toBe(60);
  });

  it('un usage reste dépendant tant qu’un de ses services GAFAM n’est pas migré', () => {
    const i = inv({ gmail: 'migrated', outlook: 'in_progress', chrome: 'migrated' });
    expect(categoryStates(i, MODEL)).toEqual({ messagerie: 'dependent', navigateur: 'free', video: 'none' });
    expect(dependencyScore(i, MODEL)).toBe(60);
  });

  it('cocher Gmail et Proton Mail : le mail reste dépendant', () => {
    expect(categoryStates(inv({ gmail: 'todo' }, ['proton-mail']), MODEL).messagerie).toBe('dependent');
  });

  it('arrondit : vidéo (1) dépendante, navigateur (2) libre → 33', () => {
    expect(dependencyScore(inv({ youtube: 'todo' }, ['firefox']), MODEL)).toBe(33);
  });

  it('vaut 0 quand tout est migré ou remplacé', () => {
    expect(dependencyScore(inv({ gmail: 'migrated' }, ['firefox']), MODEL)).toBe(0);
  });

  it('ignore services et alternatives inconnus du catalogue', () => {
    expect(dependencyScore(inv({ 'ancien-service': 'todo' }, ['ancienne-alt']), MODEL)).toBeNull();
  });
});
