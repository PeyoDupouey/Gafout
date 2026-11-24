import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import services from '../../src/data/services.json';
import alternatives from '../../src/data/alternatives.json';
import { guideSchema } from '../../src/lib/core/schema';
import { guideSlug, guideIndex } from '../../src/lib/guides';

const DIR = 'src/content/guides';
const files = readdirSync(DIR).filter((f) => f.endsWith('.mdx'));
/** Lit le frontmatter des guides, écrit en JSON (du YAML valide) pour être lisible sans dépendance. */
const frontmatter = (f: string) => {
  const raw = readFileSync(`${DIR}/${f}`, 'utf8');
  const yaml = raw.split('---')[1]!;
  return JSON.parse(yaml); // frontmatter écrit en JSON (qui est du YAML valide)
};

describe('guides de migration', () => {
  it('existent pour les 12 migrations prioritaires', () => {
    expect(files.map((f) => f.replace('.mdx', '')).sort()).toEqual(
      [
        'chrome-vers-firefox',
        'gmail-vers-proton-mail',
        'google-agenda-vers-proton-calendar',
        'google-drive-vers-proton-drive',
        'google-maps-vers-organic-maps',
        'google-photos-vers-ente',
        'mots-de-passe-google-vers-bitwarden',
        'whatsapp-vers-signal',
        'google-recherche-vers-duckduckgo',
        'youtube-vers-freetube',
        'google-authenticator-vers-aegis',
        'outlook-vers-proton-mail',
      ].sort(),
    );
  });

  it('ont un frontmatter valide : service et alternative existants, du même usage, chaque étape sourcée', () => {
    for (const f of files) {
      const g = guideSchema.parse(frontmatter(f));
      const service = services.find((s) => s.id === g.from);
      const alt = alternatives.find((a) => a.id === g.to);
      expect(service, f).toBeDefined();
      expect(alt, f).toBeDefined();
      expect(alt!.categories, f).toContain(service!.category);
      expect(guideSlug(g), f).toBe(f.replace('.mdx', ''));
      for (const step of g.steps) expect(step.sources.length, `${f} : ${step.title}`).toBeGreaterThan(0);
    }
  });

  it('guideIndex : retrouve le guide d’une migration, ou rien', () => {
    const index = guideIndex([{ from: 'gmail', to: 'proton-mail' }]);
    expect(index['gmail']).toEqual([{ to: 'proton-mail', slug: 'gmail-vers-proton-mail' }]);
    expect(index['chrome']).toBeUndefined();
  });
});
