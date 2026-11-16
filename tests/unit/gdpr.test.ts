import { describe, expect, it } from 'vitest';
import { buildErasureRequest } from '../../src/lib/gdpr/request';
import services from '../../src/data/services.json';
import { serviceSchema } from '../../src/lib/core/schema';

describe('buildErasureRequest', () => {
  const letter = buildErasureRequest({
    serviceName: 'Gmail',
    controller: 'Google Ireland Limited',
    fullName: 'Camille Martin',
    accountEmail: 'camille@example.org',
    date: new Date('2026-11-16T10:00:00Z'),
  });

  it('a un objet explicite citant l’article 17', () => {
    expect(letter.subject).toBe('Demande d’effacement de mes données personnelles (article 17 du RGPD) – Gmail');
  });

  it('s’adresse au responsable de traitement et cite les éléments du demandeur', () => {
    expect(letter.body).toMatch(/^À l’attention de Google Ireland Limited/);
    expect(letter.body).toContain('compte Gmail associé à l’adresse camille@example.org');
    expect(letter.body).toContain('article 17 du Règlement général sur la protection des données');
    expect(letter.body).toContain('au plus tard dans un délai d’un mois');
    expect(letter.body).toContain('saisir la CNIL');
    expect(letter.body.trim().endsWith('Camille Martin\nLe 16 novembre 2026')).toBe(true);
  });

  it('laisse des repères visibles quand un champ est vide', () => {
    const empty = buildErasureRequest({ serviceName: 'Alexa', controller: null, fullName: '  ', accountEmail: '', date: new Date('2026-11-16T10:00:00Z') });
    expect(empty.body).toMatch(/^Madame, Monsieur,/);
    expect(empty.body).toContain('[adresse e-mail de ton compte]');
    expect(empty.body).toContain('[ton nom et prénom]');
  });
});

describe('contacts RGPD des services', () => {
  it('sont valides et sourcés', () => {
    for (const s of services) expect(() => serviceSchema.parse(s), s.id).not.toThrow();
  });

  it('sont renseignés pour tous les services sauf ceux de Meta hors WhatsApp', () => {
    const without = services.filter((s) => !('gdpr' in s)).map((s) => s.id);
    expect(without).toEqual(['instagram', 'facebook', 'messenger']);
  });
});
