import { describe, expect, it } from 'vitest';
import alternatives from '../../src/data/alternatives.json';
import categories from '../../src/data/categories.json';
import services from '../../src/data/services.json';
import { alternativeSchema } from '../../src/lib/core/schema';
import { buildBilanCatalog } from '../../src/lib/bilan/catalog';

type Tradeoffs = { gains: string[]; losses: string[] };
const withTradeoffs = alternatives.filter((a) => 'tradeoffs' in a) as unknown as { id: string; tradeoffs: Tradeoffs }[];

describe('« + / − » : ce qu’on gagne et ce qu’on perd', () => {
  it('chaque alternative a ses + et −, courts et valides', () => {
    expect(withTradeoffs.length).toBe(alternatives.length);
    for (const a of withTradeoffs) {
      expect(() => alternativeSchema.parse(a), a.id).not.toThrow();
      expect(a.tradeoffs.gains.length, a.id).toBeGreaterThanOrEqual(1);
      for (const t of [...a.tradeoffs.gains, ...a.tradeoffs.losses]) expect(t.length, `${a.id} : ${t}`).toBeLessThanOrEqual(110);
    }
  });

  it('refuse plus de 4 points ou un point vide', () => {
    const base = alternatives.find((a) => a.id === 'proton-mail')!;
    expect(() => alternativeSchema.parse({ ...base, tradeoffs: { gains: ['a', 'b', 'c', 'd', 'e'].map((x) => `Point ${x} assez long`), losses: [] } })).toThrow();
    expect(() => alternativeSchema.parse({ ...base, tradeoffs: { gains: [''], losses: [] } })).toThrow();
  });

  it('sont transmis au bilan avec chaque alternative', () => {
    const catalog = buildBilanCatalog({ categories, services, alternatives } as never);
    const mail = catalog.find((c) => c.id === 'messagerie')!;
    const proton = mail.alternatives.find((a) => a.id === 'proton-mail')!;
    expect(proton.tradeoffs?.gains.length).toBeGreaterThan(0);
  });
});
