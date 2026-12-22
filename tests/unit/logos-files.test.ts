import { readFileSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const DIR = 'src/assets/logos';
const files = readdirSync(DIR).filter((f) => f.endsWith('.svg'));

describe('fichiers de logos', () => {
  it('pèsent 45 Ko au plus (affichés à 64 px maximum)', () => {
    expect(files.filter((f) => statSync(`${DIR}/${f}`).size > 45 * 1024)).toEqual([]);
  });
  it('ont tous leur source et leur licence dans CREDITS.md (certaines licences l’exigent)', () => {
    const credits = readFileSync(`${DIR}/CREDITS.md`, 'utf8');
    expect(files.map((f) => f.slice(0, -4)).filter((id) => !credits.includes(`| ${id} |`))).toEqual([]);
  });
});
