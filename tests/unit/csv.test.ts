import { describe, expect, it } from 'vitest';
import { toCsv } from '../../src/lib/export/csv';
import { buildBilanCatalog } from '../../src/lib/bilan/catalog';
import type { Inventory } from '../../src/lib/core/types';

const at = '2026-11-16T10:00:00.000Z';
const catalog = buildBilanCatalog({
  categories: [
    { id: 'messagerie', label: 'Mail', possessive: 'tes mails', icon: 'mail', weight: 3, weightReason: 'x' },
    { id: 'navigateur', label: 'Navigateur', possessive: 'ton navigateur', icon: 'browser', weight: 2, weightReason: 'x' },
  ],
  services: [
    { id: 'gmail', name: 'Gmail', company: 'google', category: 'messagerie', logo: 'gmail' },
    { id: 'chrome', name: 'Chrome', company: 'google', category: 'navigateur', logo: 'googlechrome' },
    { id: 'piege', name: '=HYPERLINK("x"); "nom"', company: 'google', category: 'navigateur', logo: null },
  ],
  alternatives: [{ id: 'firefox', name: 'Firefox', url: 'https://www.firefox.com/fr/', categories: ['navigateur'], logo: 'firefox' }],
});
const inv: Inventory = {
  version: 2,
  entries: {
    gmail: { status: 'todo', origin: 'manual', updatedAt: at },
    chrome: { status: 'migrated', origin: 'manual', updatedAt: at, target: 'firefox' },
    piege: { status: 'in_progress', origin: 'manual', updatedAt: at },
    'ancien-service': { status: 'todo', origin: 'manual', updatedAt: at },
  },
  alternatives: { firefox: { updatedAt: at } },
};

describe('toCsv', () => {
  const csv = toCsv(inv, catalog, 'https://declic.example');
  const lines = csv.replace('﻿', '').split('\r\n');

  it('commence par un BOM UTF-8 et l’en-tête attendu', () => {
    expect(csv.startsWith('﻿')).toBe(true);
    expect(lines[0]).toBe('Type;Nom;Usage;Statut;Alternative choisie;Alternatives');
  });

  it('liste les services GAFAM avec leur statut et le lien vers les alternatives', () => {
    expect(lines[1]).toBe('Service GAFAM;Gmail;Mail;À faire;;https://declic.example/alternatives/messagerie');
    expect(lines[2]).toBe('Service GAFAM;Chrome;Navigateur;Migré;Firefox;https://declic.example/alternatives/navigateur');
  });

  it('échappe et neutralise les formules', () => {
    expect(lines[3]).toBe(`Service GAFAM;"'=HYPERLINK(""x""); ""nom""";Navigateur;En cours;;https://declic.example/alternatives/navigateur`);
  });

  it('liste ensuite les alternatives déjà utilisées, et ignore les inconnus', () => {
    expect(lines[4]).toBe('Alternative utilisée;Firefox;Navigateur;;;https://www.firefox.com/fr/');
    expect(lines).toHaveLength(5);
  });
});
