import { describe, expect, it } from 'vitest';
import { article, breadcrumbs, faqPage, itemList, organization, serialize, softwareApplication, website } from '../../src/lib/seo/jsonld';

const SITE = 'https://gafout.example/';
const all = () => [
  website(SITE),
  organization(SITE),
  softwareApplication(SITE),
  faqPage([{ question: 'C’est gratuit ?', answer: 'Oui, voir <a href="/a-propos">à propos</a>.' }]),
  breadcrumbs([{ label: 'Accueil', href: '/' }, { label: 'Alternatives', href: '/alternatives' }, { label: 'Gmail' }], SITE, '/alternatives/gmail'),
  itemList('Alternatives à Gmail', [{ name: 'Proton Mail', url: 'https://proton.me/mail' }]),
  article({ title: 'Migrer de Gmail vers Proton Mail', description: 'd', updated: '2026-11-16', path: '/guides/gmail-vers-proton-mail' }, SITE),
];

describe('JSON-LD', () => {
  it('chaque bloc a @context schema.org et un @type', () => {
    for (const block of all()) {
      expect(block['@context']).toBe('https://schema.org');
      expect(typeof block['@type']).toBe('string');
    }
  });

  it('n’invente ni avis ni note (aucun Review / AggregateRating)', () => {
    const text = JSON.stringify(all());
    expect(text).not.toMatch(/Review|AggregateRating|ratingValue/);
  });

  it('l’application est gratuite : prix "0" en euros', () => {
    expect(softwareApplication(SITE).offers).toMatchObject({ '@type': 'Offer', price: '0', priceCurrency: 'EUR' });
  });

  it('toutes les URL sont absolues', () => {
    const urls = JSON.stringify(all()).match(/"(item|url|@id|logo)":"[^"]+"/g)!;
    for (const u of urls) expect(u, u).toMatch(/":"https:\/\//);
  });

  it('le fil d’Ariane numérote les étapes, la dernière pointe sur la page', () => {
    const b = breadcrumbs([{ label: 'Accueil', href: '/' }, { label: 'Gmail' }], SITE, '/alternatives/gmail');
    expect(b.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://gafout.example/' },
      { '@type': 'ListItem', position: 2, name: 'Gmail', item: 'https://gafout.example/alternatives/gmail' },
    ]);
  });

  it('la FAQ retire le HTML des réponses', () => {
    const f = faqPage([{ question: 'Q ?', answer: 'Voir <a href="/x">ici</a>.' }]);
    expect(f.mainEntity[0].acceptedAnswer.text).toBe('Voir ici.');
  });

  it('serialize neutralise « </script> » pour qu’un texte ne puisse pas fermer la balise', () => {
    expect(serialize({ a: '</script><script>alert(1)</script>' })).not.toContain('</script>');
  });
});

describe('howTo', () => {
  it('décrit les étapes d’un guide, dans l’ordre, avec leur page', async () => {
    const { howTo } = await import('../../src/lib/seo/jsonld');
    const h = howTo({ title: 'Migrer de A vers B', description: 'd', path: '/guides/a-vers-b', steps: [{ title: 'Un', text: 'Premier' }, { title: 'Deux', text: 'Second' }] }, 'https://gafout.example/');
    expect(h['@type']).toBe('HowTo');
    expect(h.step).toEqual([
      { '@type': 'HowToStep', position: 1, name: 'Un', text: 'Premier', url: 'https://gafout.example/guides/a-vers-b#etape-1' },
      { '@type': 'HowToStep', position: 2, name: 'Deux', text: 'Second', url: 'https://gafout.example/guides/a-vers-b#etape-2' },
    ]);
  });
});
