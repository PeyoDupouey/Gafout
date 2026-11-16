import { describe, expect, it } from 'vitest';
import { buildBilanCatalog } from '../../src/lib/bilan/catalog';
import { migrationBoard } from '../../src/lib/bilan/progress';
import type { Inventory } from '../../src/lib/core/types';

const at = '2026-11-16T10:00:00.000Z';
const cat = (id: string, label: string, icon: string) => ({ id, label, possessive: label, icon, weight: 1, weightReason: 'x' });
const catalog = buildBilanCatalog({
  categories: [cat('messagerie', 'Mail', 'mail'), cat('agenda', 'Calendrier', 'calendar'), cat('musique', 'Musique', 'music'), cat('navigateur', 'Navigateur', 'browser')],
  services: [
    { id: 'gmail', name: 'Gmail', company: 'google', category: 'messagerie', logo: null },
    { id: 'outlook', name: 'Outlook', company: 'microsoft', category: 'messagerie', logo: null },
    { id: 'google-agenda', name: 'Google Agenda', company: 'google', category: 'agenda', logo: null },
    { id: 'spotify', name: 'Spotify', company: 'spotify', category: 'musique', logo: null },
    { id: 'chrome', name: 'Chrome', company: 'google', category: 'navigateur', logo: null },
  ],
  alternatives: [
    { id: 'proton-mail', name: 'Proton Mail', url: 'https://proton.me/mail', categories: ['messagerie'], logo: null },
    { id: 'firefox', name: 'Firefox', url: 'https://www.firefox.com/fr/', categories: ['navigateur'], logo: null },
  ],
});
const entry = (status: 'todo' | 'in_progress' | 'migrated', target?: string) => ({ status, origin: 'manual' as const, updatedAt: at, ...(target ? { target } : {}) });

describe('tableau de suivi de migration', () => {
  const inv: Inventory = {
    version: 2,
    entries: {
      gmail: entry('migrated', 'proton-mail'),
      outlook: entry('todo'),
      'google-agenda': entry('todo'),
      spotify: entry('in_progress'),
      chrome: entry('in_progress', 'firefox'),
      'service-disparu': entry('todo'),
    },
    alternatives: {},
  };
  const board = migrationBoard(inv, catalog);

  it('range chaque service : fait, en cours, à faire (ordre du catalogue)', () => {
    expect(board.done.map((m) => m.service.id)).toEqual(['gmail']);
    expect(board.inProgress.map((m) => m.service.id)).toEqual(['spotify', 'chrome']);
    expect(board.todo.map((m) => m.service.id)).toEqual(['outlook', 'google-agenda']);
  });

  it('associe l’alternative choisie (avec son logo et son site), ou rien', () => {
    expect(board.done[0]).toMatchObject({ service: { name: 'Gmail' }, target: { name: 'Proton Mail', url: 'https://proton.me/mail' }, category: { label: 'Mail' } });
    expect(board.inProgress[0]!.target).toBeNull();
    expect(board.inProgress[1]!.target?.name).toBe('Firefox');
  });

  it('ignore une cible qui n’est pas une alternative de cet usage', () => {
    const odd = migrationBoard({ version: 2, entries: { gmail: entry('in_progress', 'firefox') }, alternatives: {} }, catalog);
    expect(odd.inProgress[0]!.target).toBeNull();
  });

  it('liste les usages qui restent, et compte les usages libérés', () => {
    expect(board.remaining.map((c) => c.label)).toEqual(['Mail', 'Calendrier', 'Musique', 'Navigateur']);
    expect(board.freed).toBe(0);
    expect(board.total).toBe(4);
    const later = migrationBoard({ ...inv, entries: { ...inv.entries, outlook: entry('migrated'), chrome: entry('migrated', 'firefox') } }, catalog);
    expect(later.remaining.map((c) => c.label)).toEqual(['Calendrier', 'Musique']);
    expect(later.freed).toBe(2);
  });

  it('un inventaire vide donne un tableau vide', () => {
    expect(migrationBoard({ version: 2, entries: {}, alternatives: {} }, catalog)).toEqual({ done: [], inProgress: [], todo: [], remaining: [], freed: 0, total: 0 });
  });
});
