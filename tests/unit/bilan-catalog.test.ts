import { describe, expect, it } from 'vitest';
import { buildBilanCatalog } from '../../src/lib/bilan/catalog';

const categories = [
  { id: 'messagerie', label: 'Mail', possessive: 'tes mails', icon: 'mail', weight: 3, weightReason: 'x' },
  { id: 'achats', label: 'Achats en ligne', possessive: 'tes achats', icon: 'cart', weight: 1, weightReason: 'x' },
  { id: 'vide', label: 'Vide', possessive: 'rien', icon: 'x', weight: 1, weightReason: 'x' },
];
const services = [
  { id: 'gmail', name: 'Gmail', company: 'google' as const, category: 'messagerie', logo: 'gmail' },
  { id: 'outlook', name: 'Outlook', company: 'microsoft' as const, category: 'messagerie', logo: null },
  { id: 'amazon', name: 'Amazon', company: 'amazon' as const, category: 'achats', logo: null },
];
const alternatives = [
  { id: 'tuta', name: 'Tuta', url: 'https://tuta.com', categories: ['messagerie'], logo: 'tuta' },
  { id: 'proton-mail', name: 'Proton Mail', url: 'https://proton.me/mail', categories: ['messagerie'], logo: 'protonmail' },
];

describe('buildBilanCatalog', () => {
  const catalog = buildBilanCatalog({ categories, services, alternatives });

  it('garde l’ordre des usages et retire ceux sans service GAFAM', () => {
    expect(catalog.map((c) => c.id)).toEqual(['messagerie', 'achats']);
  });

  it('donne pour chaque usage ses services, ses alternatives (par ordre alphabétique) et le lien vers leur page', () => {
    const mail = catalog[0]!;
    expect(mail.weight).toBe(3);
    expect(mail.alternativesUrl).toBe('/alternatives/messagerie');
    expect(mail.services.map((s) => s.id)).toEqual(['gmail', 'outlook']);
    expect(mail.alternatives.map((a) => a.name)).toEqual(['Proton Mail', 'Tuta']);
    expect(mail.alternatives[0]!.url).toBe('https://proton.me/mail');
  });

  it('fournit le logo SVG ou des initiales', () => {
    const [gmail, outlook] = catalog[0]!.services;
    expect(gmail!.logo?.src).toMatch(/gmail.*\.svg/);
    expect(outlook!.logo).toBeNull();
    expect(outlook!.initials).toBe('Ou');
  });

  it('transmet le lien de parrainage d’une alternative au bilan', () => {
    const cat = buildBilanCatalog({
      categories: [categories[0]!],
      services: [services[0]!],
      alternatives: [{ id: 'proton-mail', name: 'Proton Mail', url: 'https://proton.me/mail', categories: ['messagerie'], logo: null, referral: { url: 'https://pr.tn/ref/X' } }],
    });
    expect(cat[0]!.alternatives[0]!.referral).toBe('https://pr.tn/ref/X');
  });

  it('accepte un usage sans alternative', () => {
    expect(catalog[1]!.alternatives).toEqual([]);
  });
});

describe('inventaire raccourci', async () => {
  const { categories } = await import('../../src/lib/core/catalog-data');
  it('10 usages courants montrés d’emblée, les autres repliés', () => {
    const primary = categories.filter((c) => c.primary).map((c) => c.id);
    expect(primary).toHaveLength(10);
    expect(primary).toEqual(expect.arrayContaining(['messagerie', 'messageries-instantanees', 'reseaux-sociaux', 'navigateur']));
  });
});
