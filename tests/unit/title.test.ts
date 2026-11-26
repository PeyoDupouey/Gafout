import { describe, expect, it } from 'vitest';
import { fitTitle, MAX_TITLE } from '../../src/lib/seo/title';

describe('titre de page : au plus 65 caractères (au-delà, les moteurs le coupent)', () => {
  it('garde un titre court tel quel', () => {
    expect(fitTitle('Guides de migration | Gafout')).toBe('Guides de migration | Gafout');
  });
  it('retire « | Gafout » d’abord quand le titre est trop long', () => {
    const t = 'Récupérer ses données Google, Apple et Meta avant de partir | Gafout';
    expect(fitTitle(t)).toBe('Récupérer ses données Google, Apple et Meta avant de partir');
  });
  it('coupe sinon à la fin d’un mot, avec des points de suspension', () => {
    const t = 'Un titre vraiment beaucoup trop long pour tenir dans la limite que les moteurs affichent vraiment';
    const out = fitTitle(t);
    expect(out.length).toBeLessThanOrEqual(MAX_TITLE);
    expect(out.endsWith('…')).toBe(true);
    expect(t.startsWith(out.slice(0, -1).trimEnd())).toBe(true);
  });
  it('prend la première formulation qui tient', () => {
    expect(fitTitle('Alternative à Gestionnaire de mots de passe Google : 5 options aux GAFAM | Gafout', 'Alternative à Gestionnaire de mots de passe Google | Gafout')).toBe('Alternative à Gestionnaire de mots de passe Google | Gafout');
  });
});

describe('toutes les pages construites', () => {
  it('ont un titre de 65 caractères au plus, jamais coupé par des points de suspension', async () => {
    const { readdirSync, readFileSync, statSync, existsSync } = await import('node:fs');
    const { join } = await import('node:path');
    const root = join(process.cwd(), 'dist');
    if (!existsSync(root)) return; // construit par `npm run build` avant les tests de bout en bout
    const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : f.endsWith('.html') ? [join(dir, f)] : []));
    const decode = (s: string) => s.replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"');
    const bad = walk(root)
      .map((f) => [f.slice(root.length), decode(/<title>(.*?)<\/title>/.exec(readFileSync(f, 'utf8'))?.[1] ?? '')] as const)
      .filter(([, t]) => t.length > 65 || t.endsWith('…'));
    expect(bad).toEqual([]);
  });
});
