import { describe, expect, it } from 'vitest';
import categories from '../../src/data/categories.json';
import services from '../../src/data/services.json';
import alternatives from '../../src/data/alternatives.json';
import { alternativeSchema, categorySchema, serviceSchema } from '../../src/lib/core/schema';
import { getLogo } from '../../src/lib/logos';

const catIds = new Set(categories.map((c) => c.id));

describe('usages', () => {
  it('sont valides, uniques, avec un poids justifié de 1 à 3', () => {
    for (const c of categories) expect(() => categorySchema.parse(c), c.id).not.toThrow();
    expect(catIds.size).toBe(categories.length);
    expect(categories.find((c) => c.id === 'messagerie')!.weight).toBe(3);
  });

  it('couvrent les usages demandés, systèmes compris', () => {
    for (const id of ['messagerie', 'agenda', 'stockage', 'navigateur', 'recherche', 'telephone', 'ordinateur']) {
      expect(catIds.has(id), id).toBe(true);
    }
  });
});

describe('services GAFAM', () => {
  it('sont valides et rattachés à un usage existant', () => {
    for (const s of services) {
      expect(() => serviceSchema.parse(s), s.id).not.toThrow();
      expect(catIds.has(s.category), s.id).toBe(true);
    }
  });

  it('couvrent les cinq entreprises du GAFAM', () => {
    expect(new Set(services.map((s) => s.company))).toEqual(new Set(['google', 'apple', 'meta', 'amazon', 'microsoft']));
  });

  it('incluent Outlook et iCloud pour le mail, Windows et macOS pour l’ordinateur', () => {
    const byCat = (c: string) => services.filter((s) => s.category === c).map((s) => s.id);
    expect(byCat('messagerie')).toEqual(expect.arrayContaining(['gmail', 'outlook', 'icloud-mail']));
    expect(byCat('ordinateur')).toEqual(expect.arrayContaining(['windows', 'macos']));
  });

  it('ont des identifiants uniques, distincts de ceux des usages (URL /alternatives/…)', () => {
    const ids = services.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(catIds.has(id), id).toBe(false);
  });

  it('ont un logo existant quand un logo est indiqué', () => {
    for (const s of services) if (s.logo) expect(getLogo(s.logo), s.id).not.toBeNull();
  });
});

describe('alternatives', () => {
  it('sont valides, uniques, rattachées à des usages existants, avec un logo existant', () => {
    const ids = alternatives.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of alternatives) {
      expect(() => alternativeSchema.parse(a), a.id).not.toThrow();
      for (const c of a.categories) expect(catIds.has(c), `${a.id} : ${c}`).toBe(true);
      if (a.logo) expect(getLogo(a.logo), a.id).not.toBeNull();
    }
  });

  it('ne citent que des sources officielles, vérifiées au plus tard aujourd’hui', () => {
    const today = new Date().toISOString().slice(0, 10);
    for (const a of alternatives) {
      expect(a.verifiedAt <= today, a.id).toBe(true);
      // Même domaine officiel, sous-domaines compris (about.qwant.com pour qwant.com).
      const domain = (u: string) => new URL(u).hostname.split('.').slice(-2).join('.');
      for (const src of a.sources) expect(domain(src), `${a.id} : ${src}`).toBe(domain(a.url));
    }
  });

  it('existent pour chaque usage sauf les achats en ligne', () => {
    const covered = new Set(alternatives.flatMap((a) => a.categories));
    const missing = categories.map((c) => c.id).filter((id) => !covered.has(id));
    expect(missing).toEqual(['achats']);
  });

  it('refusent une alternative sans source, mal datée ou non https', () => {
    const base = {
      id: 'exemple', name: 'Exemple', url: 'https://exemple.org', categories: ['messagerie'], logo: null,
      pricing: 'free', openSource: true, jurisdiction: 'CH', hostingCountry: null,
      summary: 'Un service d’exemple.', sources: ['https://exemple.org/a-propos'], verifiedAt: '2026-11-13',
    };
    expect(() => alternativeSchema.parse(base)).not.toThrow();
    expect(() => alternativeSchema.parse({ ...base, sources: [] })).toThrow();
    expect(() => alternativeSchema.parse({ ...base, verifiedAt: '13/11/2026' })).toThrow();
    expect(() => alternativeSchema.parse({ ...base, sources: ['http://exemple.org'] })).toThrow();
    expect(() => alternativeSchema.parse({ ...base, categories: [] })).toThrow();
    expect(() => alternativeSchema.parse({ ...base, pricing: null, openSource: null })).not.toThrow();
  });
});
