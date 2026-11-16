import { describe, expect, it } from 'vitest';
import { llmsTxt, robotsTxt } from '../../src/lib/seo/files';

const SITE = 'https://declic.example/';

describe('robots.txt', () => {
  const txt = robotsTxt(SITE);
  it('autorise nommément les robots des moteurs IA', () => {
    for (const bot of ['GPTBot', 'OAI-SearchBot', 'PerplexityBot', 'ClaudeBot', 'Google-Extended']) {
      expect(txt).toMatch(new RegExp(`User-agent: ${bot}\\nAllow: /`));
    }
  });
  it('exclut la page interne du styleguide et donne le sitemap', () => {
    expect(txt).toContain('Disallow: /styleguide');
    expect(txt).toContain('Sitemap: https://declic.example/sitemap-index.xml');
  });
});

describe('llms.txt', () => {
  const txt = llmsTxt(SITE, {
    usages: [{ id: 'messagerie', label: 'Mail' }],
    guides: [{ slug: 'gmail-vers-proton-mail', title: 'Migrer de Gmail vers Proton Mail' }],
  });
  it('suit le format llms.txt : titre, résumé, sections de liens absolus', () => {
    expect(txt.startsWith('# Déclic\n\n> ')).toBe(true);
    expect(txt).toContain('## Pages clés');
    expect(txt).toContain('- [Faire mon bilan](https://declic.example/bilan)');
    expect(txt).toContain('- [Alternatives pour Mail](https://declic.example/alternatives/messagerie)');
    expect(txt).toContain('- [Migrer de Gmail vers Proton Mail](https://declic.example/guides/gmail-vers-proton-mail)');
    expect(txt).toContain('https://declic.example/pourquoi-quitter-les-gafam');
  });
});
