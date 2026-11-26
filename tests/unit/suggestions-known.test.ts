import { describe, expect, it } from 'vitest';
import { findKnown } from '../../src/lib/suggestions/known';

const data = {
  alternatives: [
    { id: 'proton-mail', name: 'Proton Mail', url: 'https://proton.me/mail', categories: ['messagerie'] },
    { id: 'proton-drive', name: 'Proton Drive', url: 'https://proton.me/drive', categories: ['stockage'] },
    { id: 'euria', name: 'Euria (Infomaniak)', url: 'https://www.infomaniak.com/en/euria', categories: ['ia'] },
    { id: 'heliboard', name: 'HeliBoard', url: 'https://f-droid.org/fr/packages/helium314.keyboard/', categories: ['clavier'] },
    { id: 'cryptpad', name: 'CryptPad', url: 'https://cryptpad.org/', categories: ['documents'] },
    { id: 'qwant', name: 'Qwant', url: 'https://www.qwant.com/', categories: ['recherche'] },
  ],
  excluded: [{ id: 'pandora', name: 'Pandora', reason: 'Financé par la publicité ciblée.' }],
};

describe('findKnown : l’alternative proposée est-elle déjà connue ?', () => {
  it('reconnaît une alternative en ligne, sans tenir compte des majuscules, espaces ni accents', () => {
    for (const name of ['Proton Mail', 'protonmail', 'PROTON-MAIL', ' proton  mail ']) {
      expect(findKnown(name, '', data), name).toEqual({ status: 'online', items: [{ id: 'proton-mail', name: 'Proton Mail', usage: 'messagerie' }] });
    }
    expect(findKnown('Qwänt', '', data)?.items[0]?.id).toBe('qwant');
  });

  it('ignore la précision entre parenthèses (« Euria (Infomaniak) » = « Euria »)', () => {
    expect(findKnown('euria', '', data)?.items[0]?.id).toBe('euria');
  });

  it('un début de nom d’au moins 4 lettres liste toutes les fiches correspondantes', () => {
    expect(findKnown('Proton', '', data)?.items.map((x) => x.id)).toEqual(['proton-drive', 'proton-mail']);
  });

  it('reconnaît le site officiel, sauf les hébergeurs partagés (F-Droid, GitHub…)', () => {
    expect(findKnown('', 'https://cryptpad.org/pad', data)?.items[0]?.id).toBe('cryptpad');
    expect(findKnown('', 'https://f-droid.org/packages/autre.appli/', data)).toBeNull();
    expect(findKnown('', 'pas une adresse', data)).toBeNull();
  });

  it('signale une alternative déjà écartée, avec sa raison', () => {
    expect(findKnown('pandora', '', data)).toEqual({ status: 'rejected', items: [{ id: 'pandora', name: 'Pandora', reason: 'Financé par la publicité ciblée.' }] });
  });

  it('ne dit rien pour une saisie trop courte ou une appli inconnue', () => {
    expect(findKnown('Pr', '', data)).toBeNull();
    expect(findKnown('Pro', '', data)).toBeNull();
    expect(findKnown('Appli inconnue', 'https://exemple.org/', data)).toBeNull();
  });
});
