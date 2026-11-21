import { describe, expect, it } from 'vitest';
import banks from '../../src/data/banks.json';
import { bankSchema } from '../../src/lib/core/schema';
import { BANK_SOURCE_WHITELIST } from '../../src/lib/banks/sources';

const domain = (u: string) => new URL(u).hostname.split('.').slice(-2).join('.');
type Bank = { id: string; name: string; url: string } & Record<string, unknown>;
const allSources = (b: Bank): string[] =>
  JSON.stringify(b)
    .match(/https:\/\/[^"]+/g)!
    .filter((u) => u !== b.url);

describe('rubrique Banques', () => {
  it('chaque fiche est valide, avec un identifiant unique', () => {
    expect(banks.length).toBeGreaterThanOrEqual(8);
    for (const b of banks) expect(() => bankSchema.parse(b), b.id).not.toThrow();
    expect(new Set(banks.map((b) => b.id)).size).toBe(banks.length);
  });

  it('présentation neutre : ordre alphabétique', () => {
    const names = banks.map((b) => b.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'fr')));
  });

  it('ne cite que le site officiel de la banque ou une source indépendante reconnue', () => {
    const today = new Date().toISOString().slice(0, 10);
    for (const b of banks as Bank[]) {
      expect((b.verifiedAt as string) <= today, b.id).toBe(true);
      for (const src of allSources(b)) {
        const host = new URL(src).hostname;
        const allowed = domain(src) === domain(b.url) || BANK_SOURCE_WHITELIST.some((d) => host === d || host.endsWith(`.${d}`));
        expect(allowed, `${b.id} : ${src}`).toBe(true);
      }
    }
  });

  it('les pisteurs renvoient à un rapport Exodus Privacy', () => {
    for (const b of banks as Bank[]) {
      const t = b.trackers as { report: string } | null;
      if (t) expect(t.report, b.id).toMatch(/^https:\/\/reports\.exodus-privacy\.eu\.org\//);
    }
  });

  it('refuse une politique « énergies fossiles » sans source', () => {
    const base = banks[0]!;
    expect(() => bankSchema.parse({ ...base, fossil: { level: 'excludes', text: 'Exclut tout financement fossile.', sources: [] } })).toThrow();
  });
});
