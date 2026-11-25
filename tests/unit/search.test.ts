import { describe, expect, it } from 'vitest';
import { normalize, searchServices } from '../../src/lib/search';

const items = [
  { id: 'gmail', name: 'Gmail', usage: 'Mail' },
  { id: 'outlook', name: 'Outlook', usage: 'Mail' },
  { id: 'google-drive', name: 'Google Drive', usage: 'Stockage en ligne' },
  { id: 'google-maps', name: 'Google Maps', usage: 'Cartes et GPS' },
  { id: 'whatsapp', name: 'WhatsApp', usage: 'Messagerie instantanée' },
];

describe('recherche de services', () => {
  it('normalise : minuscules, sans accents ni espaces superflus', () => {
    expect(normalize('  Messagerie Instantanée ')).toBe('messagerie instantanee');
  });

  it('trouve par nom, sans tenir compte de la casse', () => {
    expect(searchServices('GMA', items).map((x) => x.id)).toEqual(['gmail']);
  });

  it('classe : début du nom, puis début d’un mot du nom, puis milieu du nom, puis usage', () => {
    expect(searchServices('ma', items).map((x) => x.id)).toEqual(['google-maps', 'gmail', 'outlook']);
  });

  it('trouve par usage, accents ignorés', () => {
    expect(searchServices('instantanee', items).map((x) => x.id)).toEqual(['whatsapp']);
    expect(searchServices('stockage', items).map((x) => x.id)).toEqual(['google-drive']);
  });

  it('tous les mots doivent correspondre', () => {
    expect(searchServices('google dri', items).map((x) => x.id)).toEqual(['google-drive']);
  });

  it('requête vide ou introuvable', () => {
    expect(searchServices('  ', items)).toEqual([]);
    expect(searchServices('proton', items)).toEqual([]);
  });
});
