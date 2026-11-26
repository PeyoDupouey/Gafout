import { describe, expect, it } from 'vitest';
import { indexNowPayload, urlsFromSitemap } from '../../scripts/lib/indexnow.mjs';

const XML = '<urlset><url><loc>https://gafout.com/</loc></url><url><loc>https://gafout.com/alternatives/gmail</loc><xhtml:link href="https://gafout.com/en/alternatives/gmail"/></url></urlset>';

describe('IndexNow', () => {
  it('lit les adresses du sitemap (balises loc seulement)', () => {
    expect(urlsFromSitemap(XML)).toEqual(['https://gafout.com/', 'https://gafout.com/alternatives/gmail']);
  });

  it('prépare l’envoi : hôte, clé publique et son emplacement, 10 000 adresses au plus', () => {
    const many = Array.from({ length: 10_050 }, (_, i) => `https://gafout.com/p${i}`);
    const p = indexNowPayload(many, 'https://gafout.com', 'abc123');
    expect(p).toMatchObject({ host: 'gafout.com', key: 'abc123', keyLocation: 'https://gafout.com/abc123.txt' });
    expect(p.urlList).toHaveLength(10_000);
  });

  it('refuse des adresses d’un autre site', () => {
    expect(() => indexNowPayload(['https://autre.example/x'], 'https://gafout.com', 'abc123')).toThrow();
  });
});
