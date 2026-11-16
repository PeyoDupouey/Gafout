import { describe, expect, it } from 'vitest';
import { interleave } from '../../src/lib/interleave';

describe('interleave', () => {
  it('prend un élément de chaque groupe à tour de rôle', () => {
    expect(interleave([['g1', 'g2', 'g3'], ['a1'], ['m1', 'm2']])).toEqual(['g1', 'a1', 'm1', 'g2', 'm2', 'g3']);
  });
  it('ignore les groupes vides et ne perd rien', () => {
    expect(interleave([[], ['x'], []])).toEqual(['x']);
    expect(interleave([])).toEqual([]);
  });
});
