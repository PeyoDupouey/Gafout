import { describe, expect, it } from 'vitest';
import { buildErasureRequest, mailtoLink } from '../../src/lib/gdpr/request';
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

  it('sont renseignés pour presque tous les services, par e-mail quand la politique en donne un', () => {
    const without = services.filter((s) => !('gdpr' in s)).map((s) => s.id);
    expect(without).not.toContain('gmail');
    expect(without.length).toBeLessThanOrEqual(3);
    const spotify = services.find((s) => s.id === 'spotify')!;
    expect(spotify.gdpr).toMatchObject({ channel: 'email', email: 'privacy@spotify.com' });
    const tiktok = services.find((s) => s.id === 'tiktok')!;
    expect(tiktok.gdpr).toMatchObject({ channel: 'form' });
  });

  it('refuse un canal « email » sans adresse', () => {
    const bad = { ...services.find((s) => s.id === 'spotify')!, gdpr: { channel: 'email', target: 'https://example.com/', controller: null, source: 'https://example.com/', verifiedAt: '2026-11-17' } };
    expect(() => serviceSchema.parse(bad)).toThrow();
  });
});

describe('lien mailto', () => {
  it('pré-remplit le destinataire, l’objet et le texte, encodés', () => {
    const link = mailtoLink('privacy@spotify.com', { subject: 'Demande d’effacement', body: 'Bonjour & merci\nLigne 2' });
    expect(link.startsWith('mailto:privacy@spotify.com?subject=')).toBe(true);
    expect(link).toContain('Demande%20d%E2%80%99effacement');
    expect(link).toContain('body=Bonjour%20%26%20merci%0D%0ALigne%202');
  });
});

describe('buildErasureRequest en anglais', () => {
  const input = { serviceName: 'Gmail', controller: 'Google Ireland Limited', fullName: 'Sam Lee', accountEmail: 'sam@example.org', date: new Date('2026-11-16T10:00:00Z') };
  const letter = buildErasureRequest(input, 'en');

  it('cite l’article 17 du GDPR, le délai d’un mois et l’autorité de contrôle', () => {
    expect(letter.subject).toBe('Request for erasure of my personal data (Article 17 GDPR) – Gmail');
    expect(letter.body).toMatch(/^For the attention of Google Ireland Limited/);
    expect(letter.body).toContain('Article 17 of the General Data Protection Regulation (GDPR)');
    expect(letter.body).toContain('the Gmail account associated with the address sam@example.org');
    expect(letter.body).toContain('within one month');
    expect(letter.body).toContain('supervisory authority');
    expect(letter.body.trim().endsWith('Sam Lee\n16 November 2026')).toBe(true);
  });

  it('laisse des repères en anglais quand un champ est vide', () => {
    const empty = buildErasureRequest({ ...input, controller: null, fullName: '', accountEmail: '' }, 'en');
    expect(empty.body).toMatch(/^Dear Sir or Madam,/);
    expect(empty.body).toContain('[your account email address]');
    expect(empty.body).toContain('[your full name]');
  });
});
