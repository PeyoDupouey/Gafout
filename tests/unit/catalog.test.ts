import { describe, expect, it } from 'vitest';
import categories from '../../src/data/categories.json';
import services from '../../src/data/services.json';
import alternatives from '../../src/data/alternatives.json';
import { alternativeSchema, categorySchema, serviceSchema } from '../../src/lib/core/schema';

// Noms exacts de CLAUDE.md §4 « Services de départ ».
const EXPECTED_NAMES = [
  'Gmail',
  'Google Drive',
  'Google Photos',
  'Google Agenda',
  'Google Docs',
  'Google Maps',
  'Chrome',
  'YouTube',
  'Android/Play Store',
  'WhatsApp',
  'Instagram',
  'Facebook',
  'Messenger',
  'Amazon',
  'Alexa',
];

// Barème du document de conception §2.
const EXPECTED_WEIGHTS: Record<string, number> = {
  gmail: 3,
  android: 3,
  'google-drive': 2,
  'google-photos': 2,
  'google-maps': 2,
  chrome: 2,
  whatsapp: 2,
  facebook: 2,
  alexa: 2,
  'google-agenda': 1,
  'google-docs': 1,
  youtube: 1,
  instagram: 1,
  messenger: 1,
  amazon: 1,
};

// 11 catégories de CLAUDE.md §4 /bilan, dans l'ordre, puis « téléphone » (décision de conception).
const EXPECTED_CATEGORIES = [
  'Messagerie',
  'Photos',
  'Stockage',
  'Documents',
  'Agenda',
  'Cartes',
  'Navigateur',
  'Réseaux sociaux',
  'Messageries instantanées',
  'Achats',
  'Assistants vocaux',
  'Téléphone',
];

describe('catalogue des catégories', () => {
  it('contient les 12 catégories dans l’ordre prévu', () => {
    expect(categories.map((c) => categorySchema.parse(c).label)).toEqual(EXPECTED_CATEGORIES);
  });
});

describe('catalogue des services', () => {
  it('contient exactement les 15 services de départ', () => {
    expect(services.map((s) => s.name)).toEqual(EXPECTED_NAMES);
  });

  it('chaque service respecte le schéma', () => {
    for (const s of services) {
      expect(() => serviceSchema.parse(s), s.id).not.toThrow();
    }
  });

  it('a des identifiants uniques en minuscules avec tirets', () => {
    const ids = services.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/);
  });

  it('applique le barème de poids, chacun justifié', () => {
    for (const s of services) {
      expect(s.weight, s.id).toBe(EXPECTED_WEIGHTS[s.id]);
      expect(s.weightReason.trim().length, s.id).toBeGreaterThan(0);
    }
  });

  it('rattache chaque service à une catégorie existante', () => {
    const categoryIds = new Set(categories.map((c) => c.id));
    for (const s of services) expect(categoryIds.has(s.category), s.id).toBe(true);
  });

  it('refuse un poids hors de 1 à 3', () => {
    expect(() => serviceSchema.parse({ ...services[0], weight: 4 })).toThrow();
    expect(() => serviceSchema.parse({ ...services[0], weight: 0 })).toThrow();
  });
});

describe('catalogue des alternatives', () => {
  it('est valide', () => {
    for (const a of alternatives) expect(() => alternativeSchema.parse(a), a.id).not.toThrow();
  });

  it('a des identifiants uniques', () => {
    const ids = alternatives.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('relie services et alternatives dans les deux sens', () => {
    const altIds = new Set(alternatives.map((a) => a.id));
    const serviceIds = new Set(services.map((s) => s.id));
    for (const s of services) for (const id of s.alternatives) expect(altIds.has(id), `${s.id} → ${id}`).toBe(true);
    for (const a of alternatives) {
      for (const id of a.replaces) {
        expect(serviceIds.has(id), `${a.id} remplace ${id}`).toBe(true);
        expect(services.find((s) => s.id === id)!.alternatives, `${id} doit lister ${a.id}`).toContain(a.id);
      }
    }
  });

  it('ne cite que des sources officielles, vérifiées au plus tard aujourd’hui', () => {
    const today = new Date().toISOString().slice(0, 10);
    for (const a of alternatives) {
      expect(a.verifiedAt <= today, a.id).toBe(true);
      const host = new URL(a.url).host;
      for (const src of a.sources) expect(new URL(src).host, `${a.id} : ${src}`).toBe(host);
    }
  });

  it('propose au moins une alternative pour 13 des 15 services (Instagram et Amazon en attente)', () => {
    const without = services.filter((s) => s.alternatives.length === 0).map((s) => s.id);
    expect(without).toEqual(['instagram', 'amazon']);
  });

  it('refuse une alternative sans source ni date de vérification', () => {
    const base = {
      id: 'exemple',
      name: 'Exemple',
      url: 'https://exemple.org',
      replaces: ['gmail'],
      pricing: 'free',
      openSource: true,
      jurisdiction: 'CH',
      hostingCountry: null,
      summary: 'Un service d’exemple.',
      sources: ['https://exemple.org/a-propos'],
      verifiedAt: '2026-11-13',
    };
    expect(() => alternativeSchema.parse(base)).not.toThrow();
    expect(() => alternativeSchema.parse({ ...base, sources: [] })).toThrow();
    expect(() => alternativeSchema.parse({ ...base, verifiedAt: '13/11/2026' })).toThrow();
    expect(() => alternativeSchema.parse({ ...base, sources: ['http://exemple.org'] })).toThrow();
    expect(() => alternativeSchema.parse({ ...base, url: 'pas une url' })).toThrow();
    expect(() => alternativeSchema.parse({ ...base, pricing: null, openSource: null })).not.toThrow();
    expect(() => alternativeSchema.parse({ ...base, jurisdiction: 'Suisse' })).toThrow();
  });
});
