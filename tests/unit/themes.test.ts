import { describe, expect, it } from 'vitest';
import categories from '../../src/data/categories.json';
import { alternatives } from '../../src/lib/core/catalog-data';
import { THEMES } from '../../src/lib/themes';
import { filterTags } from '../../src/lib/alternatives/filters';

describe('thèmes de /alternatives', () => {
  it('chaque usage est rangé dans un thème, une seule fois', () => {
    expect(THEMES.flatMap((t) => t.usages).sort()).toEqual(categories.map((c) => c.id).sort());
  });
});

describe('filtres des pages d’alternatives', () => {
  const tags = (id: string) => filterTags(alternatives.find((a) => a.id === id)!);
  it('gratuit = offre gratuite (options payantes comprises) ; européen = UE, Suisse, Royaume-Uni', () => {
    expect(tags('proton-mail')).toEqual(['free', 'open', 'europe']);
    expect(tags('mullvad-vpn')).toEqual(['open', 'europe']);
    expect(tags('thunderbird')).toEqual(['free', 'open']);
  });
  it('une info non vérifiée ne fait jamais passer un filtre', () => {
    expect(filterTags({ pricing: null, openSource: null, jurisdiction: null })).toEqual([]);
    expect(filterTags({ pricing: 'paid', openSource: 'partial', jurisdiction: 'community' })).toEqual([]);
  });
});
