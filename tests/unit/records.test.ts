import { describe, expect, it } from 'vitest';
import records from '../../src/data/records.json';
import services from '../../src/data/services.json';
import companies from '../../src/data/companies.json';
import { recordsSchema } from '../../src/lib/core/schema';
import { recordFor } from '../../src/lib/records';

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
  it('sépare ce qu’ils font de tes données (collecte, pratiques) des sanctions et fuites', async () => {
    const { splitRecord } = await import('../../src/lib/records');
    const { uses, cases } = splitRecord(recordFor('alexa', 'amazon', parsed), 'Amazon');
    expect(uses.length).toBeGreaterThan(0);
    expect(uses.every((f) => ['collecte', 'pratique'].includes(f.kind))).toBe(true);
    expect(cases.every((f) => !['collecte', 'pratique'].includes(f.kind))).toBe(true);
    expect(uses.find((f) => f.scope === null)?.text).toContain('Alexa');
    expect(uses.some((f) => f.scope === 'Amazon')).toBe(true);
  });

  it('chaque GAFAM dit ce qu’il collecte, d’après sa propre politique', () => {
    for (const c of ['google', 'apple', 'meta', 'amazon', 'microsoft']) expect(parsed.companies[c]!.some((f) => f.kind === 'collecte'), c).toBe(true);
  });
});
