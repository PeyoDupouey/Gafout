import { describe, expect, it } from 'vitest';
import { EMPTY_INVENTORY } from '../../src/lib/core/types';
import { choiceOf, setChoice, setStatus } from '../../src/lib/sources/manual';

const d = new Date('2026-11-13T10:00:00.000Z');
const later = new Date('2026-11-14T10:00:00.000Z');

describe('setChoice', () => {
  it('« Je l’utilise » crée une entrée à faire', () => {
    const inv = setChoice(EMPTY_INVENTORY, 'gmail', 'uses', d);
    expect(inv.entries.gmail).toEqual({ status: 'todo', origin: 'manual', updatedAt: d.toISOString() });
  });

  it('« Je l’ai déjà quitté » crée une entrée migrée', () => {
    const inv = setChoice(EMPTY_INVENTORY, 'gmail', 'left', d);
    expect(inv.entries.gmail?.status).toBe('migrated');
  });

  it('null retire l’entrée', () => {
    const inv = setChoice(setChoice(EMPTY_INVENTORY, 'gmail', 'uses', d), 'gmail', null, d);
    expect(inv.entries).toEqual({});
  });

  it('ne modifie jamais l’inventaire reçu', () => {
    const before = setChoice(EMPTY_INVENTORY, 'gmail', 'uses', d);
    const snapshot = structuredClone(before);
    setChoice(before, 'chrome', 'left', d);
    setChoice(before, 'gmail', null, d);
    expect(before).toEqual(snapshot);
    expect(EMPTY_INVENTORY.entries).toEqual({});
  });

  it('garde le statut « en cours » si on recoche « Je l’utilise »', () => {
    let inv = setChoice(EMPTY_INVENTORY, 'gmail', 'uses', d);
    inv = setStatus(inv, 'gmail', 'in_progress', d);
    inv = setChoice(inv, 'gmail', 'uses', later);
    expect(inv.entries.gmail?.status).toBe('in_progress');
  });
});

describe('setStatus', () => {
  it('change le statut et la date', () => {
    const inv = setStatus(setChoice(EMPTY_INVENTORY, 'gmail', 'uses', d), 'gmail', 'migrated', later);
    expect(inv.entries.gmail).toEqual({ status: 'migrated', origin: 'manual', updatedAt: later.toISOString() });
  });

  it('est sans effet sur un service absent', () => {
    const inv = setStatus(EMPTY_INVENTORY, 'gmail', 'migrated', d);
    expect(inv).toEqual(EMPTY_INVENTORY);
  });
});

describe('choiceOf', () => {
  it('traduit les statuts en choix d’inventaire', () => {
    let inv = setChoice(EMPTY_INVENTORY, 'gmail', 'uses', d);
    inv = setStatus(inv, 'gmail', 'in_progress', d);
    inv = setChoice(inv, 'chrome', 'left', d);
    expect(choiceOf(inv, 'gmail')).toBe('uses');
    expect(choiceOf(inv, 'chrome')).toBe('left');
    expect(choiceOf(inv, 'youtube')).toBeNull();
  });
});
