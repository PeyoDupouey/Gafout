import { describe, expect, it } from 'vitest';
import { countryLabel, formatDateFr, hostingLabel, jurisdictionLabel, latestDate, openSourceLabel, priceBadge, pricingLabel } from '../../src/lib/alternatives/format';

describe('libellés des alternatives', () => {
  it('traduit le modèle de prix, ou « Non vérifié »', () => {
    expect(pricingLabel('free')).toBe('Gratuit');
    expect(pricingLabel('freemium')).toBe('Gratuit, avec options payantes');
    expect(pricingLabel('paid')).toBe('Payant');
    expect(pricingLabel(null)).toBe('Non vérifié');
    // Avec un prix de départ vérifié, on l'affiche.
    expect(pricingLabel('freemium', '4,99 $/mois')).toBe('Gratuit, options dès 4,99 $/mois');
    expect(pricingLabel('paid', '1 €/mois')).toBe('Payant, dès 1 €/mois');
    expect(pricingLabel('free', '1 €/mois')).toBe('Gratuit');
  });

  it('badge de prix court sur les fiches', () => {
    expect(priceBadge('free')).toBe('Gratuit');
    expect(priceBadge('freemium')).toBe('Gratuit + options');
    expect(priceBadge('freemium', '4,99 $/mois')).toBe('Gratuit · options dès 4,99 $/mois');
    expect(priceBadge('paid')).toBe('Payant');
    expect(priceBadge('paid', '1 €/mois')).toBe('Payant · dès 1 €/mois');
    expect(priceBadge(null)).toBeNull();
  });

  it('traduit l’ouverture du code', () => {
    expect(openSourceLabel(true)).toBe('Oui');
    expect(openSourceLabel(false)).toBe('Non');
    expect(openSourceLabel(null)).toBe('Non vérifié');
  });

  it('donne le nom français d’un pays', () => {
    expect(countryLabel('CH')).toBe('Suisse');
    expect(countryLabel('DE')).toBe('Allemagne');
    expect(countryLabel(null)).toBe('Non vérifié');
  });

  it('explique les cas où le pays n’a pas de sens', () => {
    expect(hostingLabel('device')).toBe('Sur ton appareil');
    expect(hostingLabel('self-hosted')).toBe('Sur ton propre serveur');
    expect(hostingLabel('choice')).toBe('Sur le serveur que tu choisis');
    expect(hostingLabel('DE')).toBe('Allemagne');
    expect(hostingLabel(null)).toBe('Non vérifié');
    expect(hostingLabel(['CH', 'DE', 'NO'])).toBe('Suisse, Allemagne ou Norvège');
    expect(hostingLabel('EU')).toBe('Union européenne');
    expect(hostingLabel('worldwide')).toBe('Dans plusieurs pays');
    expect(openSourceLabel('partial')).toBe('En partie');
    expect(jurisdictionLabel('community')).toBe('Projet communautaire');
    expect(jurisdictionLabel('FR')).toBe('France');
  });

  it('formate une date en français et trouve la plus récente', () => {
    expect(formatDateFr('2026-11-14')).toBe('14 novembre 2026');
    expect(latestDate(['2026-10-02', '2026-11-14', '2026-11-01'])).toBe('2026-11-14');
  });
});
