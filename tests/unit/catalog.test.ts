import { describe, expect, it } from 'vitest';
import categories from '../../src/data/categories.json';
import services from '../../src/data/services.json';
import alternatives from '../../src/data/alternatives.json';
import { alternativeSchema, categorySchema, serviceSchema } from '../../src/lib/core/schema';
import companies from '../../src/data/companies.json';
import excluded from '../../src/data/excluded.json';
import { excludedSchema } from '../../src/lib/core/schema';
import { getLogo } from '../../src/lib/logos';

const catIds = new Set(categories.map((c) => c.id));
const FRAMASOFT = ['framapad.org', 'framacalc.org', 'framagenda.org', 'framatalk.org', 'framaforms.org', 'framadate.org'];
const SAME_PUBLISHER: Record<string, string> = Object.fromEntries(FRAMASOFT.map((d) => [d, 'framasoft.org']));
const LOGOS_EN_ATTENTE = ['roole-map'];

describe('usages', () => {
  it('sont valides, uniques, avec un poids justifié de 1 à 3', () => {
    for (const c of categories) expect(() => categorySchema.parse(c), c.id).not.toThrow();
    expect(catIds.size).toBe(categories.length);
    expect(categories.find((c) => c.id === 'messagerie')!.weight).toBe(3);
  });

  it('couvrent les usages demandés, systèmes compris', () => {
    for (const id of ['messagerie', 'agenda', 'stockage', 'navigateur', 'recherche', 'telephone', 'ordinateur', 'musique', 'visio', 'ia']) {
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

  it('couvrent les cinq entreprises du GAFAM, et d’autres services problématiques', () => {
    const companyIds = new Set(companies.map((c) => c.id));
    for (const s of services) expect(companyIds.has(s.company), s.id).toBe(true);
    const used = new Set(services.map((s) => s.company));
    for (const c of ['google', 'apple', 'meta', 'amazon', 'microsoft', 'spotify']) expect(used.has(c), c).toBe(true);
  });

  it('ont tous un vrai logo (sauf ceux en attente d’une source libre : initiales en attendant)', () => {
    const waiting = ['apple-notes', 'gboard', 'swiftkey', 'microsoft-translator'];
    for (const s of services) if (!waiting.includes(s.id)) expect(s.logo && getLogo(s.logo), s.id).toBeTruthy();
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
      // Logos en attente (Wikimedia Commons limite le débit) : affichés en initiales pour l'instant.
      if (!LOGOS_EN_ATTENTE.includes(a.id)) expect(a.logo && getLogo(a.logo), `logo de ${a.id}`).toBeTruthy();
    }
  });

  it('ne citent que des sources officielles, vérifiées au plus tard aujourd’hui', () => {
    const today = new Date().toISOString().slice(0, 10);
    for (const a of alternatives) {
      expect(a.verifiedAt <= today, a.id).toBe(true);
      // Même domaine officiel, sous-domaines compris (about.qwant.com pour qwant.com).
      const domain = (u: string) => new URL(u).hostname.split('.').slice(-2).join('.');
      // Services d'un même éditeur : ses mentions légales officielles comptent aussi (ex. Framasoft pour Framapad).
      const publisher = SAME_PUBLISHER[domain(a.url)];
      for (const src of a.sources) expect([domain(a.url), publisher], `${a.id} : ${src}`).toContain(domain(src));
    }
  });

  it('existent pour chaque usage, achats en ligne compris', () => {
    const covered = new Set(alternatives.flatMap((a) => a.categories));
    expect(categories.map((c) => c.id).filter((id) => !covered.has(id))).toEqual([]);
  });

  it('« avec réserves » : les alternatives imparfaites restent, avec leurs problèmes expliqués et sourcés', () => {
    const withCaveats = alternatives.filter((a) => a.caveats?.length).map((a) => a.id);
    expect(withCaveats).toEqual(expect.arrayContaining(['le-chat', 'roole-map', 'qobuz', 'ecosia', 'qwant', 'bandcamp', 'leslibraires']));
    for (const a of alternatives) for (const c of a.caveats ?? []) {
      expect(c.text.length, a.id).toBeGreaterThan(20);
      expect(c.sources.length, a.id).toBeGreaterThan(0);
    }
  });

  it('couvrent les services courants demandés (Claude, DeepSeek, Deezer, SoundCloud, 1Password…)', () => {
    const ids = new Set(services.map((s) => s.id));
    for (const id of ['claude', 'deepseek', 'perplexity', 'deezer', 'soundcloud', '1password', 'lastpass', 'pinterest', 'reddit', 'twitch']) expect(ids.has(id), id).toBe(true);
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

describe('parrainages', () => {
  it('seulement chez Proton, sur un lien Proton, en plus du site officiel', () => {
    const withReferral = alternatives.filter((a) => a.referral);
    expect(withReferral.map((a) => a.id).sort()).toEqual(['lumo', 'proton-calendar', 'proton-drive', 'proton-mail', 'proton-meet', 'proton-pass']);
    for (const a of withReferral) {
      expect(new URL(a.referral!.url).hostname, a.id).toMatch(/^(pr\.tn|(.+\.)?proton\.me)$/);
      expect(a.url, a.id).not.toBe(a.referral!.url);
    }
  });
  it('ne sont jamais affichés sur les fiches (seulement dans le bilan, après le choix)', async () => {
    const { readFileSync } = await import('node:fs');
    expect(readFileSync('src/components/content/AlternativeCard.astro', 'utf8')).not.toMatch(/referral/);
    expect(readFileSync('src/components/content/ComparisonTable.astro', 'utf8')).not.toMatch(/referral/);
  });
});

describe('alternatives écartées', () => {
  it('sont valides, avec une raison, une date et au moins une source', () => {
    for (const e of excluded) expect(() => excludedSchema.parse(e), e.id).not.toThrow();
    for (const e of excluded) expect(catIds.has(e.category), e.id).toBe(true);
  });

  it('ne sont plus proposées nulle part', () => {
    const ids = new Set(alternatives.map((a) => a.id));
    for (const e of excluded) expect(ids.has(e.id), e.id).toBe(false);
  });

  it('ne gardent que les cas trop proches des GAFAM (Cdiscount ; Pandora, pub ciblée ; ShutVault, outils Google et Meta)', () => {
    expect(excluded.map((e) => e.id)).toEqual(['cdiscount', 'pandora', 'shutvault']);
  });
});

describe('retours du 16/11', () => {
  it('Snapchat est rangé dans les messageries instantanées', () => {
    expect(services.find((s) => s.id === 'snapchat')!.category).toBe('messageries-instantanees');
  });
  it('les réseaux sociaux portent une mise en garde : alternatives de substitution', () => {
    expect(categories.find((c) => c.id === 'reseaux-sociaux')!.note).toMatch(/substitution/);
  });
});

describe('Proton Drive', () => {
  it('compte aussi comme alternative pour les photos (sauvegarde des photos chiffrée)', () => {
    expect(alternatives.find((a) => a.id === 'proton-drive')!.categories).toEqual(expect.arrayContaining(['stockage', 'photos']));
  });
});
