import { describe, expect, it } from 'vitest';
import { buildBilanCatalog } from '../../src/lib/bilan/catalog';

const categories = [
  { id: 'messagerie', label: 'Messagerie' },
  { id: 'photos', label: 'Photos' },
  { id: 'achats', label: 'Achats' },
];
const services = [
  { id: 'gmail', name: 'Gmail', company: 'google' as const, category: 'messagerie', weight: 3, weightReason: 'x', alternatives: ['proton-mail', 'tuta'] },
  { id: 'google-photos', name: 'Google Photos', company: 'google' as const, category: 'photos', weight: 2, weightReason: 'x', alternatives: [] },
];
const alternatives = [
  { id: 'proton-mail', name: 'Proton Mail' },
  { id: 'tuta', name: 'Tuta' },
];
const guides = [{ slug: 'gmail-vers-proton-mail', from: 'gmail', to: 'proton-mail', durationMinutes: 45 }];

describe('buildBilanCatalog', () => {
  const catalog = buildBilanCatalog({ categories, services, alternatives, guides });

  it('groupe les services par catégorie dans l’ordre des catégories, sans catégorie vide', () => {
    expect(catalog.map((c) => c.id)).toEqual(['messagerie', 'photos']);
    expect(catalog[0]!.services.map((s) => s.id)).toEqual(['gmail']);
  });

  it('indique l’alternative recommandée (la première) et le guide correspondant', () => {
    expect(catalog[0]!.services[0]).toEqual({
      id: 'gmail',
      name: 'Gmail',
      weight: 3,
      category: 'Messagerie',
      recommended: { id: 'proton-mail', name: 'Proton Mail' },
      guide: { url: '/guides/gmail-vers-proton-mail', durationMinutes: 45 },
      alternativesUrl: '/alternatives/gmail',
    });
  });

  it('fonctionne sans alternative ni guide (contenu pas encore publié)', () => {
    const photos = catalog[1]!.services[0]!;
    expect(photos.recommended).toBeNull();
    expect(photos.guide).toBeNull();
    expect(photos.alternativesUrl).toBe('/alternatives/google-photos');
  });

  it('ignore une alternative référencée mais absente des données', () => {
    const c = buildBilanCatalog({ categories, services, alternatives: [], guides: [] });
    expect(c[0]!.services[0]!.recommended).toBeNull();
  });
});
