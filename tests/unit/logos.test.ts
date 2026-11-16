import { describe, expect, it } from 'vitest';
import { getLogo, initials } from '../../src/lib/logos';

describe('logos', () => {
  it('fournit le tracé SVG et une couleur lisible sur fond blanc', () => {
    const gmail = getLogo('gmail')!;
    expect(gmail.title).toBe('Gmail');
    expect(gmail.path.length).toBeGreaterThan(20);
    expect(gmail.color).toMatch(/^#[0-9A-F]{6}$/i);
  });

  it('remplace une couleur de marque trop claire par l’encre', () => {
    // Snapchat est jaune vif : illisible sur fond blanc.
    expect(getLogo('snapchat')!.color).toBe('#0B1533');
  });

  it('renvoie null pour un logo inconnu', () => {
    expect(getLogo('nexistepas')).toBeNull();
  });

  it('calcule des initiales lisibles', () => {
    expect(initials('Outlook')).toBe('Ou');
    expect(initials('Microsoft 365 (Word, Excel)')).toBe('M3');
    expect(initials('Edge')).toBe('Ed');
  });
});
