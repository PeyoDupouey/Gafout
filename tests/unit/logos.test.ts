import { describe, expect, it } from 'vitest';
import { getLogo, initials } from '../../src/lib/logos';

// Contenu brut des fichiers, pour vérifier les logos eux-mêmes.
const raw = import.meta.glob('../../src/assets/logos/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const svgOf = (id: string) => raw[`../../src/assets/logos/${id}.svg`] ?? '';

describe('logos', () => {
  it('donne l’adresse du fichier d’un logo connu', () => {
    expect(getLogo('gmail')?.src).toMatch(/gmail.*\.svg/);
    expect(getLogo('nexistepas')).toBeNull();
  });

  it('utilise le logo officiel en couleurs (Gmail : le « M » multicolore)', () => {
    expect(new Set(svgOf('gmail').match(/#[0-9a-f]{3,6}\b/gi)).size).toBeGreaterThanOrEqual(4);
  });

  it('ne contient aucun script, gestionnaire d’événement, style ni ressource externe', () => {
    const files = Object.entries(raw);
    expect(files.length).toBeGreaterThan(90);
    for (const [path, svg] of files) {
      expect(svg, path).not.toMatch(/<script|\son[a-z]+=|\sstyle=|<style/i);
      expect(svg, path).not.toMatch(/(href|src)="(?!#|data:image\/png;base64,)/i);
    }
  });

  it('calcule des initiales lisibles', () => {
    expect(initials('Outlook')).toBe('Ou');
    expect(initials('Microsoft 365 (Word, Excel)')).toBe('M3');
  });
});
