import { describe, expect, it } from 'vitest';
import { europeStatus, flagEmoji } from '../../src/lib/alternatives/europe';
import { hostingLabel, jurisdictionLabel } from '../../src/lib/alternatives/format';

describe('drapeaux', () => {
  it('transforme un code pays en emoji drapeau', () => {
    expect(flagEmoji('FR')).toBe('🇫🇷');
    expect(flagEmoji('CH')).toBe('🇨🇭');
    expect(flagEmoji('EU')).toBe('🇪🇺');
  });

  it('ajoute le drapeau devant les pays, sur demande', () => {
    expect(jurisdictionLabel('FR', { flags: true })).toBe('🇫🇷 France');
    expect(jurisdictionLabel('FR')).toBe('France');
    expect(jurisdictionLabel('community', { flags: true })).toBe('Projet communautaire');
    expect(hostingLabel(['CH', 'DE'], { flags: true })).toBe('🇨🇭 Suisse ou 🇩🇪 Allemagne');
    expect(hostingLabel('EU', { flags: true })).toBe('🇪🇺 Union européenne');
    expect(hostingLabel('device', { flags: true })).toBe('Sur ton appareil');
  });
});

describe('alternative européenne', () => {
  it('éditeur dans l’UE ou l’EEE : le RGPD s’applique directement', () => {
    expect(europeStatus('FR')).toBe('eu');
    expect(europeStatus('NO')).toBe('eu'); // Norvège : Espace économique européen
    expect(europeStatus('EE')).toBe('eu');
  });

  it('Suisse et Royaume-Uni : européens hors UE, protection reconnue équivalente', () => {
    expect(europeStatus('CH')).toBe('adequate');
    expect(europeStatus('GB')).toBe('adequate');
  });

  it('ni l’un ni l’autre ailleurs, ni pour un projet communautaire', () => {
    expect(europeStatus('US')).toBeNull();
    expect(europeStatus('CA')).toBeNull();
    expect(europeStatus('community')).toBeNull();
    expect(europeStatus(null)).toBeNull();
  });
});
