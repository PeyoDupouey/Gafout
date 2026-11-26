import { describe, expect, it } from 'vitest';
import { detailTitle, detailFaq, detailAnswer } from '../../src/lib/alternatives/detail';
import { alternatives } from '../../src/lib/core/catalog-data';

const proton = alternatives.find((a) => a.id === 'proton-mail')!;

describe('page fiche d’une alternative', () => {
  it('titre ≤ 60 caractères, nom et service remplacé en tête', () => {
    expect(detailTitle(proton, ['Gmail', 'Outlook'], 'fr')).toBe('Proton Mail : prix, vie privée, alternative à Gmail | Gafout');
    expect(detailTitle(proton, ['Gmail'], 'en')).toBe('Proton Mail: price, privacy, alternative to Gmail | Gafout');
    for (const a of alternatives) for (const lang of ['fr', 'en'] as const) {
      expect(detailTitle(a, ['Google Authenticator'], lang).length, `${a.id} ${lang}`).toBeLessThanOrEqual(60);
    }
  });

  it('réponse directe : alternative à…, prix et pays d’après les données', () => {
    const fr = detailAnswer(proton, ['Gmail', 'Outlook', 'iCloud Mail'], 'fr');
    expect(fr).toMatch(/^Proton Mail est une alternative à Gmail, Outlook et iCloud Mail\./);
    expect(fr).toContain('Suisse');
  });

  it('FAQ calculée : gratuit, open source, pays, données — « Non vérifié » si on ne sait pas', () => {
    const faq = detailFaq(proton, 'fr');
    expect(faq.map((q) => q.question)).toEqual([
      'Proton Mail est-il gratuit ?',
      'Proton Mail est-il open source ?',
      'Qui édite Proton Mail ?',
      'Où sont stockées mes données avec Proton Mail ?',
    ]);
    const unknown = { ...proton, jurisdiction: null, hostingCountry: null };
    expect(detailFaq(unknown, 'fr')[2]!.answer).toContain('Non vérifié');
    expect(detailFaq(proton, 'en')[0]!.question).toBe('Is Proton Mail free?');
  });
});
