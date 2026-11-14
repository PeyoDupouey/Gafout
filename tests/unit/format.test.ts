import { describe, expect, it } from 'vitest';
import { countryLabel, formatDateFr, latestDate, openSourceLabel, pricingLabel } from '../../src/lib/alternatives/format';

describe('libellés des alternatives', () => {
  it('traduit le modèle de prix, ou « Non vérifié »', () => {
    expect(pricingLabel('free')).toBe('Gratuit');
    expect(pricingLabel('freemium')).toBe('Gratuit, avec options payantes');
    expect(pricingLabel('paid')).toBe('Payant');
    expect(pricingLabel(null)).toBe('Non vérifié');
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

  it('formate une date en français et trouve la plus récente', () => {
    expect(formatDateFr('2026-11-14')).toBe('14 novembre 2026');
    expect(latestDate(['2026-10-02', '2026-11-14', '2026-11-01'])).toBe('2026-11-14');
  });
});
