import { describe, expect, it } from 'vitest';
import records from '../../src/data/records.json';
import services from '../../src/data/services.json';
import companies from '../../src/data/companies.json';
import { recordsSchema, type Fact } from '../../src/lib/core/schema';
import { factStats, recordFor } from '../../src/lib/records';

const parsed = recordsSchema.parse(records);

describe('dossiers « Pourquoi le quitter ? »', () => {
  it('sont valides : type, date, texte et au moins une source https par fait', () => {
    expect(() => recordsSchema.parse(records)).not.toThrow();
  });

  it('ne visent que des entreprises et des services existants', () => {
    const companyIds = new Set(companies.map((c) => c.id));
    const serviceIds = new Set(services.map((s) => s.id));
    for (const id of Object.keys(parsed.companies)) expect(companyIds.has(id), id).toBe(true);
    for (const id of Object.keys(parsed.services)) expect(serviceIds.has(id), id).toBe(true);
  });

  it('chaque GAFAM a un dossier, et chaque service a au moins un fait (sauf exceptions assumées)', () => {
    for (const c of companies.filter((c) => c.group === 'gafam')) expect(parsed.companies[c.id]?.length, c.id).toBeGreaterThan(0);
    const sansFait = services.filter((s) => recordFor(s.id, s.company, parsed).total === 0).map((s) => s.id);
    // Aucune sanction ni fuite documentée trouvée : la page le dit honnêtement.
    expect(sansFait.sort()).toEqual(['1password', 'dashlane']);
  });

  it('recordFor : faits du service puis de l’entreprise, les plus récents d’abord', () => {
    const r = recordFor('gmail', 'google', parsed);
    expect(r.service[0]!.text).toContain('Gmail');
    expect(r.company.length).toBeGreaterThan(0);
    const dates = r.company.map((f) => f.date);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(r.total).toBe(r.service.length + r.company.length);
  });
});

describe('encadré « Pourquoi le quitter ? »', () => {
  it('sanctions et fuites d’abord, puis les usages, et les amendes annulées en dernier', async () => {
    const { orderedRecord } = await import('../../src/lib/records');
    const facts = orderedRecord(recordFor('alexa', 'amazon', parsed), 'Amazon');
    expect(facts[0]).toMatchObject({ kind: 'accord', scope: null });
    expect(facts.at(-1)!.outcome?.state).toBe('overturned');
    expect(facts.some((f) => f.scope === 'Amazon')).toBe(true);
    const kinds = facts.slice(0, -1).map((f) => ['collecte', 'pratique'].includes(f.kind));
    expect(kinds).toEqual([...kinds].sort());
  });

  it('une décision présente chez le service et chez l’entreprise n’apparaît qu’une fois', async () => {
    const { orderedRecord } = await import('../../src/lib/records');
    const cnil = orderedRecord(recordFor('gmail', 'google', parsed), 'Google').filter((f) => f.date === '2025-09');
    expect(cnil.map((f) => f.scope)).toEqual([null]);
  });

  it('montant court, arrondi vers le bas', async () => {
    const { shortAmount } = await import('../../src/lib/records');
    expect(shortAmount({ value: 325e6, currency: 'EUR' })).toBe('325\u00a0M€');
    expect(shortAmount({ value: 1375e6, currency: 'USD' })).toBe('1,3\u00a0Md$');
    expect(shortAmount({ value: 450000, currency: 'EUR' }, 'en')).toBe('€450,000');
    expect(shortAmount({ value: 391.5e6, currency: 'USD' }, 'en')).toBe('$391.5m');
  });

  it('chaque GAFAM dit ce qu’il collecte, d’après sa propre politique', () => {
    for (const c of ['google', 'apple', 'meta', 'amazon', 'microsoft']) expect(parsed.companies[c]!.some((f) => f.kind === 'collecte'), c).toBe(true);
  });
});

describe('montants des sanctions et accords', () => {
  const all = [...Object.values(parsed.companies).flat(), ...Object.values(parsed.services).flat()] as Fact[];
  const SUM = /(\d[\d\s ,.]*)\s*(milliards?|millions?)?\s*(d’euros|d'euros|euros|de dollars)/;

  it('chaque sanction ou accord qui cite une somme a le montant correspondant, et seulement eux', () => {
    for (const f of all) {
      const m = f.text.match(SUM);
      if (f.kind !== 'sanction' && f.kind !== 'accord') {
        expect(f.amount, f.text).toBeUndefined();
        continue;
      }
      if (!m) {
        expect(f.amount, f.text).toBeUndefined();
        continue;
      }
      const n = Number(m[1]!.replace(/[\s ]/g, '').replace(',', '.'));
      const mult = m[2]?.startsWith('milliard') ? 1e9 : m[2]?.startsWith('million') ? 1e6 : 1;
      expect(f.amount, f.text).toEqual({ value: Math.round(n * mult), currency: m[3]!.includes('dollars') ? 'USD' : 'EUR' });
    }
  });
});

describe('suites données aux sanctions', () => {
  const all = [...Object.values(parsed.companies).flat(), ...Object.values(parsed.services).flat()] as Fact[];
  it('une amende dont le texte dit qu’elle est annulée est marquée comme telle, et l’inverse', () => {
    for (const f of all) expect(f.outcome?.state === 'overturned', f.text).toBe(/a annulé (l’|cette )amende/.test(f.text));
  });
  it('Amazon (746 M€) et OpenAI (15 M€), annulées en mars 2026, ne sont plus dans le total', () => {
    expect(all.filter((f) => f.outcome?.state === 'overturned').map((f) => f.amount?.value).sort()).toEqual([15e6, 746e6]);
    expect(factStats(all).finesEur).toBe(4_292_250_000);
  });
});

describe('factStats', () => {
  const f = (kind: Fact['kind'], date: string, src: string, amount?: Fact['amount']): Fact => ({ kind, date, title: 'Un fait pour le test', text: 'x'.repeat(40), sources: [src], ...(amount ? { amount } : {}) });
  const facts = [
    f('sanction', '2019-01', 'https://a', { value: 50e6, currency: 'EUR' }),
    f('sanction', '2025-09', 'https://b', { value: 325e6, currency: 'EUR' }),
    f('sanction', '2025-09', 'https://b', { value: 325e6, currency: 'EUR' }), // même fait (entreprise + service)
    f('sanction', '2019-09', 'https://c', { value: 170e6, currency: 'USD' }),
    f('accord', '2022-11', 'https://d', { value: 391.5e6, currency: 'USD' }),
    f('fuite', '2013-08', 'https://e'),
  ];
  it('dédoublonne (même date, même source), donne la période et les totaux sans conversion', () => {
    const s = factStats(facts);
    expect(s.total).toBe(5);
    expect(s.from).toBe('2013');
    expect(s.to).toBe('2025');
    expect(s.finesEur).toBe(375e6);
    expect(s.finesUsd).toBe(170e6);
    expect(s.settlementsUsd).toBe(391.5e6);
    expect(s.byKind.sanction).toBe(3);
  });

  it('ne compte jamais une amende annulée ; compte celles en appel, en le disant', () => {
    const outcome = (state: 'overturned' | 'appealed') => ({ outcome: { state, source: 'https://z' } });
    const s = factStats([
      f('sanction', '2021-07', 'https://a', { value: 746e6, currency: 'EUR' }),
      { ...f('sanction', '2024-12', 'https://b', { value: 15e6, currency: 'EUR' }), ...outcome('overturned') },
      { ...f('sanction', '2023-05', 'https://c', { value: 1200e6, currency: 'EUR' }), ...outcome('appealed') },
    ]);
    expect(s.finesEur).toBe(1946e6);
    expect(s.finesEurAppealed).toBe(1200e6);
    expect(s.overturned).toBe(1);
    expect(s.byKind.sanction).toBe(2);
  });
});
