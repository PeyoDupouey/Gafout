import { describe, expect, it } from 'vitest';
import { EMPTY_INVENTORY } from '../../src/lib/core/types';
import { chooseAlternative, setStatus, toggleAlternative, toggleService } from '../../src/lib/sources/manual';

const d = new Date('2026-11-16T10:00:00.000Z');
const later = new Date('2026-11-17T10:00:00.000Z');

describe('saisie manuelle', () => {
  it('cocher un service GAFAM crée une entrée « à faire »', () => {
    const inv = toggleService(EMPTY_INVENTORY, 'gmail', true, d);
    expect(inv.entries.gmail).toEqual({ status: 'todo', origin: 'manual', updatedAt: d.toISOString() });
  });

  it('recocher un service garde son statut ; décocher le retire', () => {
    let inv = setStatus(toggleService(EMPTY_INVENTORY, 'gmail', true, d), 'gmail', 'in_progress', d);
    inv = toggleService(inv, 'gmail', true, later);
    expect(inv.entries.gmail?.status).toBe('in_progress');
    expect(toggleService(inv, 'gmail', false, later).entries).toEqual({});
  });

  it('cocher une alternative déjà utilisée l’enregistre', () => {
    const inv = toggleAlternative(EMPTY_INVENTORY, 'proton-mail', true, d);
    expect(inv.alternatives).toEqual({ 'proton-mail': { updatedAt: d.toISOString() } });
    expect(toggleAlternative(inv, 'proton-mail', false, d).alternatives).toEqual({});
  });

  it('ne modifie jamais l’inventaire reçu', () => {
    const before = toggleService(EMPTY_INVENTORY, 'gmail', true, d);
    const snapshot = structuredClone(before);
    toggleService(before, 'chrome', true, d);
    toggleAlternative(before, 'firefox', true, d);
    setStatus(before, 'gmail', 'migrated', d);
    expect(before).toEqual(snapshot);
    expect(EMPTY_INVENTORY).toEqual({ version: 2, entries: {}, alternatives: {} });
  });

  it('setStatus est sans effet sur un service absent', () => {
    expect(setStatus(EMPTY_INVENTORY, 'gmail', 'migrated', d)).toEqual(EMPTY_INVENTORY);
  });
});

describe('choix de l’alternative (suivi de migration)', () => {
  it('choisir une alternative la retient et passe le service « en cours »', () => {
    const inv = chooseAlternative(toggleService(EMPTY_INVENTORY, 'gmail', true, d), 'gmail', 'proton-mail', later);
    expect(inv.entries.gmail).toEqual({ status: 'in_progress', origin: 'manual', updatedAt: later.toISOString(), target: 'proton-mail' });
  });

  it('changer d’avis garde un statut déjà « migré »', () => {
    let inv = setStatus(toggleService(EMPTY_INVENTORY, 'gmail', true, d), 'gmail', 'migrated', d);
    inv = chooseAlternative(inv, 'gmail', 'tuta', later);
    expect(inv.entries.gmail?.status).toBe('migrated');
    expect(inv.entries.gmail?.target).toBe('tuta');
  });

  it('retirer le choix efface la cible sans toucher au statut', () => {
    let inv = chooseAlternative(toggleService(EMPTY_INVENTORY, 'gmail', true, d), 'gmail', 'proton-mail', d);
    inv = chooseAlternative(inv, 'gmail', null, later);
    expect(inv.entries.gmail).toEqual({ status: 'in_progress', origin: 'manual', updatedAt: later.toISOString() });
  });

  it('est sans effet sur un service non coché, et décocher puis recocher garde le choix', () => {
    expect(chooseAlternative(EMPTY_INVENTORY, 'gmail', 'tuta', d)).toEqual(EMPTY_INVENTORY);
    const inv = chooseAlternative(toggleService(EMPTY_INVENTORY, 'gmail', true, d), 'gmail', 'tuta', d);
    expect(toggleService(inv, 'gmail', true, later).entries.gmail?.target).toBe('tuta');
  });
});
