import { describe, expect, it } from 'vitest';
import { buildBilanCatalog } from '../../src/lib/bilan/catalog';
import { nextStep } from '../../src/lib/bilan/next';
import type { Inventory } from '../../src/lib/core/types';

const at = '2026-11-17T10:00:00.000Z';
const cat = (id: string, weight: number) => ({ id, label: id, possessive: id, icon: 'mail', weight, weightReason: 'x' });
const catalog = buildBilanCatalog({
  categories: [cat('agenda', 1), cat('messagerie', 3), cat('navigateur', 2)],
  services: [
    { id: 'google-agenda', name: 'Google Agenda', company: 'google', category: 'agenda', logo: null },
    { id: 'gmail', name: 'Gmail', company: 'google', category: 'messagerie', logo: null },
    { id: 'chrome', name: 'Chrome', company: 'google', category: 'navigateur', logo: null },
  ],
  alternatives: [{ id: 'firefox', name: 'Firefox', url: 'https://www.firefox.com/fr/', categories: ['navigateur'], logo: null }],
});
const e = (status: 'todo' | 'in_progress' | 'migrated', target?: string) => ({ status, origin: 'manual' as const, updatedAt: at, ...(target ? { target } : {}) });
const inv = (entries: Inventory['entries']): Inventory => ({ version: 2, entries, alternatives: {} });

describe('prochaine étape du tableau de bord', () => {
  it('reprend d’abord une migration commencée', () => {
    const n = nextStep(inv({ gmail: e('todo'), chrome: e('in_progress', 'firefox') }), catalog);
    expect(n).toMatchObject({ service: { id: 'chrome' }, target: { id: 'firefox' }, started: true });
  });

  it('sinon, propose le service « à faire » qui pèse le plus dans le score', () => {
    const n = nextStep(inv({ 'google-agenda': e('todo'), gmail: e('todo'), chrome: e('migrated') }), catalog);
    expect(n).toMatchObject({ service: { id: 'gmail' }, target: null, started: false, weight: 3 });
  });

  it('rien à proposer quand tout est migré ou que rien n’est coché', () => {
    expect(nextStep(inv({ gmail: e('migrated') }), catalog)).toBeNull();
    expect(nextStep(inv({}), catalog)).toBeNull();
  });
});
