import { describe, expect, it } from 'vitest';
import { interleave, spreadDuplicates } from '../../src/lib/interleave';

describe('interleave', () => {
  it('prend un élément de chaque groupe à tour de rôle', () => {
    expect(interleave([['g1', 'g2', 'g3'], ['a1'], ['m1', 'm2']])).toEqual(['g1', 'a1', 'm1', 'g2', 'm2', 'g3']);
  });
  it('ignore les groupes vides et ne perd rien', () => {
    expect(interleave([[], ['x'], []])).toEqual(['x']);
    expect(interleave([])).toEqual([]);
  });
});

describe('spreadDuplicates', () => {
  const minGap = (list: string[]) => {
    let gap = Infinity;
    list.forEach((x, i) => list.forEach((y, j) => j > i && x === y && (gap = Math.min(gap, j - i))));
    return gap;
  };
  it('éloigne les logos identiques, même regroupés en fin de liste, sans rien perdre', () => {
    const items = [...'abcdefghijklmnopqrst'.split(''), 'A', 'A', 'A'];
    const out = spreadDuplicates(items, (x) => x);
    expect([...out].sort()).toEqual([...items].sort());
    expect(minGap(out)).toBeGreaterThanOrEqual(6);
  });
  it('garde l’ordre des éléments uniques', () => {
    const out = spreadDuplicates(['a', 'b', 'c', 'd'], (x) => x);
    expect(out).toEqual(['a', 'b', 'c', 'd']);
  });
});
