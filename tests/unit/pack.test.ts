import { describe, expect, it } from 'vitest';
import { alternatives, categories, services } from '../../src/lib/core/catalog-data';
import type { Inventory } from '../../src/lib/core/types';
import { MAX_PACK, choose, packCatalog, packFromInventory, packItems, packLayout } from '../../src/lib/pack/pack';

const catalog = packCatalog({ categories, services, alternatives });
const at = '2026-12-22T10:00:00.000Z';
const inv = (entries: Record<string, [string, string?]>): Inventory => ({
  version: 2,
  alternatives: {},
  entries: Object.fromEntries(Object.entries(entries).map(([id, [status, target]]) => [id, { status, origin: 'manual', updatedAt: at, ...(target ? { target } : {}) }])) as Inventory['entries'],
});

describe('mon pack : contenu', () => {
  it('reprend le bilan : seulement ce qui est migré ou en cours, avec une alternative choisie', () => {
    const pack = packFromInventory(catalog, inv({ gmail: ['migrated', 'proton-mail'], chrome: ['in_progress', 'firefox'], whatsapp: ['todo', 'signal'], 'google-drive': ['migrated'] }));
    expect(pack).toEqual({ messagerie: { service: 'gmail', alt: 'proton-mail' }, navigateur: { service: 'chrome', alt: 'firefox' } });
  });
  it('un seul remplacement par usage, le migré avant celui en cours ; une cible inconnue est ignorée', () => {
    const pack = packFromInventory(catalog, inv({ outlook: ['in_progress', 'tuta'], gmail: ['migrated', 'proton-mail'], chrome: ['migrated', 'inconnue'] }));
    expect(pack).toEqual({ messagerie: { service: 'gmail', alt: 'proton-mail' } });
  });
  it('choisir, changer, retirer ; jamais plus que la limite', () => {
    let pack = choose({}, catalog, 'messagerie', { alt: 'tuta' });
    expect(pack.messagerie).toEqual({ service: catalog.find((c) => c.id === 'messagerie')!.services[0]!.id, alt: 'tuta' });
    pack = choose(pack, catalog, 'messagerie', { service: 'outlook' });
    expect(pack.messagerie).toEqual({ service: 'outlook', alt: 'tuta' });
    expect(choose(pack, catalog, 'messagerie', { alt: '' })).toEqual({});
    let full = {};
    for (const c of catalog) full = choose(full, catalog, c.id, { alt: c.alternatives[0]!.id });
    expect(Object.keys(full)).toHaveLength(MAX_PACK);
  });
  it('packItems suit l’ordre du catalogue, avec les noms à dessiner', () => {
    const items = packItems(catalog, { navigateur: { service: 'chrome', alt: 'firefox' }, messagerie: { service: 'gmail', alt: 'proton-mail' } });
    expect(items.map((i) => `${i.service.name} → ${i.alt.name}`)).toEqual(['Gmail → Proton Mail', 'Chrome → Firefox']);
  });
});

describe('mon pack : mise en page', () => {
  it('aucune carte ne sort du cadre ni ne chevauche une autre, de 1 à la limite, aux deux formats', () => {
    for (const format of ['square', 'story'] as const)
      for (let n = 1; n <= MAX_PACK; n++) {
        const l = packLayout(n, format);
        expect(l.cards).toHaveLength(n);
        for (const [i, c] of l.cards.entries()) {
          expect(c.x >= l.pad && c.x + c.w <= l.width - l.pad && c.y >= l.titleY && c.y + c.h <= l.footerY - 40, `${format} ${n}`).toBe(true);
          expect(c.h).toBeGreaterThanOrEqual(90);
          for (const d of l.cards.slice(i + 1)) expect(c.x + c.w <= d.x || d.x + d.w <= c.x || c.y + c.h <= d.y || d.y + d.h <= c.y).toBe(true);
        }
      }
  });
});
