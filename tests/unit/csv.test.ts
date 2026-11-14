import { describe, expect, it } from 'vitest';
import { toCsv } from '../../src/lib/export/csv';
import type { BilanService } from '../../src/lib/bilan/catalog';
import type { Inventory } from '../../src/lib/core/types';

const at = '2026-11-13T10:00:00.000Z';
const services: BilanService[] = [
  { id: 'gmail', name: 'Gmail', weight: 3, category: 'Messagerie', recommended: { id: 'proton-mail', name: 'Proton Mail' }, guide: { url: '/guides/gmail-vers-proton-mail', durationMinutes: 45 }, alternativesUrl: '/alternatives/gmail' },
  { id: 'chrome', name: 'Chrome', weight: 2, category: 'Navigateur', recommended: null, guide: null, alternativesUrl: '/alternatives/chrome' },
  { id: 'youtube', name: 'YouTube', weight: 1, category: 'Réseaux sociaux', recommended: { id: 'x', name: 'Nom "piégé"; avec séparateur' }, guide: null, alternativesUrl: '/alternatives/youtube' },
];
const inv: Inventory = {
  version: 1,
  entries: {
    gmail: { status: 'todo', origin: 'manual', updatedAt: at },
    chrome: { status: 'migrated', origin: 'manual', updatedAt: at },
    youtube: { status: 'in_progress', origin: 'manual', updatedAt: at },
    'ancien-service': { status: 'todo', origin: 'manual', updatedAt: at },
  },
};

describe('toCsv', () => {
  const csv = toCsv(inv, services, 'https://declic.example');
  const lines = csv.replace('﻿', '').split('\r\n');

  it('commence par un BOM UTF-8 pour Excel', () => {
    expect(csv.startsWith('﻿')).toBe(true);
  });

  it('a l’en-tête attendu, séparé par des points-virgules', () => {
    expect(lines[0]).toBe('Service;Catégorie;Statut;Alternative recommandée;Guide');
  });

  it('écrit une ligne par service inventorié, statuts en français, URL absolues', () => {
    expect(lines[1]).toBe('Gmail;Messagerie;À faire;Proton Mail;https://declic.example/guides/gmail-vers-proton-mail');
    expect(lines[2]).toBe('Chrome;Navigateur;Migré;;');
  });

  it('échappe guillemets et séparateurs', () => {
    expect(lines[3]).toBe('YouTube;Réseaux sociaux;En cours;"Nom ""piégé""; avec séparateur";');
  });

  it('neutralise les formules Excel en tête de cellule', () => {
    const evil: BilanService[] = [{ ...services[1]!, name: '=HYPERLINK("x")' }];
    const out = toCsv({ version: 1, entries: { chrome: inv.entries.chrome! } }, evil, 'https://declic.example');
    expect(out.split('\r\n')[1]).toBe(`"'=HYPERLINK(""x"")";Navigateur;Migré;;`);
  });

  it('ignore les services inconnus et ne contient que ces lignes', () => {
    expect(lines).toHaveLength(4);
  });
});
