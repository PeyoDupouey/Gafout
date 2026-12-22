import { describe, expect, it } from 'vitest';
import { alternatives, categories, excluded, localized, records } from '../../src/lib/core/catalog-data';
import enAlternatives from '../../src/data/en/alternatives.json';
import enCategories from '../../src/data/en/categories.json';
import enRecords from '../../src/data/en/records.json';
import { enDict, frDict } from '../../src/i18n/ui';

const keysOf = (o: unknown, prefix = ''): string[] =>
  o && typeof o === 'object' && !Array.isArray(o)
    ? Object.entries(o).flatMap(([k, v]) => keysOf(v, `${prefix}${k}.`))
    : [prefix.slice(0, -1)];

describe('version anglaise : rien ne manque', () => {
  it('chaque usage, alternative, fait et service écarté a sa traduction', () => {
    for (const c of categories) expect(Object.keys(enCategories), c.id).toContain(c.id);
    for (const a of alternatives) expect(Object.keys(enAlternatives), a.id).toContain(a.id);
    for (const group of ['companies', 'services'] as const)
      for (const [id, items] of Object.entries(records[group])) items.forEach((_, i) => ['', '/title'].forEach((x) => expect(Object.keys(enRecords)).toContain(`${group}/${id}/${i}${x}`)));
    for (const e of excluded) expect(Object.keys(enRecords)).toContain(`excluded/${e.id}`);
  });
  it('les traductions gardent la même forme : mêmes points + / −, ≤ 110 caractères, mêmes réserves', () => {
    const en = localized('en').alternatives;
    alternatives.forEach((a, i) => {
      const b = en[i]!;
      expect(b.id).toBe(a.id);
      expect(b.sources).toEqual(a.sources); // les sources ne changent jamais
      expect(b.tradeoffs?.gains.length, a.id).toBe(a.tradeoffs?.gains.length);
      expect(b.tradeoffs?.losses.length, a.id).toBe(a.tradeoffs?.losses.length);
      for (const t of [...(b.tradeoffs?.gains ?? []), ...(b.tradeoffs?.losses ?? [])]) expect(t.length, a.id).toBeLessThanOrEqual(110);
      expect(b.caveats?.length, a.id).toBe(a.caveats?.length);
      expect(b.summary, a.id).not.toBe(a.summary);
    });
  });
  it('les dictionnaires d’interface ont les mêmes clés en français et en anglais', () => {
    expect(keysOf(enDict).sort()).toEqual(keysOf(frDict).sort());
  });
});
