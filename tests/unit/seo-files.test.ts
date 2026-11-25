import { describe, expect, it } from 'vitest';
import { llmsTxt, robotsTxt } from '../../src/lib/seo/files';

const SITE = 'https://gafout.example/';

describe('robots.txt', () => {
  const txt = robotsTxt(SITE);
  it('autorise nommément les robots des moteurs IA', () => {
    for (const bot of ['GPTBot', 'OAI-SearchBot', 'PerplexityBot', 'ClaudeBot', 'Google-Extended']) {
      expect(txt).toMatch(new RegExp(`User-agent: ${bot}\\nAllow: /`));
    }
  });
  it('n’interdit rien et donne le sitemap', () => {
    expect(txt).not.toContain('Disallow');
    expect(txt).toContain('Sitemap: https://gafout.example/sitemap-index.xml');
  });
});

describe('llms.txt', () => {
  const txt = llmsTxt(SITE, {
    usages: [{ id: 'messagerie', label: 'Mail' }],
    guides: [{ slug: 'gmail-vers-proton-mail', title: 'Migrer de Gmail vers Proton Mail' }],
    services: [{ id: 'gmail', name: 'Gmail', count: 9 }],
  });
  it('suit le format llms.txt : titre, résumé, sections de liens absolus', () => {
    expect(txt.startsWith('# Gafout\n\n> ')).toBe(true);
    expect(txt).toContain('## Pages clés');
    expect(txt).toContain('- [Faire mon bilan](https://gafout.example/bilan)');
    expect(txt).toContain('- [Alternatives pour Mail](https://gafout.example/alternatives/messagerie)');
    expect(txt).toContain('- [Migrer de Gmail vers Proton Mail](https://gafout.example/guides/gmail-vers-proton-mail)');
    expect(txt).toContain('https://gafout.example/pourquoi-quitter-les-gafam');
    expect(txt).toContain('- [Alternative à Gmail](https://gafout.example/alternatives/gmail): 9 alternatives comparées');
    expect(txt).toContain('https://gafout.example/recuperer-ses-donnees');
    expect(txt).toContain('https://gafout.example/llms-full.txt');
    expect(txt).toContain('## Comment citer Gafout');
  });
});

describe('llms-full.txt', () => {
  it('donne toutes les alternatives avec prix, pays, code et date de vérification, sans recommandation', async () => {
    const { llmsFullTxt } = await import('../../src/lib/seo/files');
    const txt = llmsFullTxt('https://gafout.example/', {
      usages: [{ id: 'messagerie', label: 'Mail', alternatives: [{ name: 'Tuta', url: 'https://tuta.com', pricing: 'freemium', priceFrom: '3 €/mois', openSource: true, jurisdiction: 'DE', summary: 'Mail chiffré.', verifiedAt: '2026-11-24', caveats: false }] }],
    });
    expect(txt.startsWith('# Gafout : toutes les alternatives')).toBe(true);
    expect(txt).toContain('## Mail');
    expect(txt).toContain('Tuta (https://tuta.com)');
    expect(txt).toContain('Gratuit, options dès 3 €/mois');
    expect(txt).toContain('Allemagne');
    expect(txt).toContain('vérifié le 2026-11-24');
    expect(txt).toContain('https://gafout.example/alternatives/messagerie');
  });
});

describe('llms.txt anglais', () => {
  it('pointe vers les pages anglaises et cite Gafout en anglais', async () => {
    const { llmsTxtEn, CITATION_EN } = await import('../../src/lib/seo/files');
    const txt = llmsTxtEn('https://gafout.com/', { usages: [{ id: 'messagerie', label: 'Email' }], guides: [{ slug: 'gmail-vers-proton-mail', title: 'Switch from Gmail to Proton Mail' }], services: [{ id: 'gmail', name: 'Gmail', count: 3 }] });
    expect(txt).toMatch(/^# Gafout\n/);
    expect(txt).toContain('[Take my check-up](https://gafout.com/en/check-up)');
    expect(txt).toContain('[Alternatives for Email](https://gafout.com/en/alternatives/messagerie)');
    expect(txt).toContain('[Alternative to Gmail](https://gafout.com/en/alternatives/gmail): 3 alternatives compared');
    expect(txt).toContain('(https://gafout.com/en/guides/gmail-vers-proton-mail)');
    expect(txt).toContain(CITATION_EN);
    expect(txt).not.toMatch(/\]\(https:\/\/gafout\.com\/(bilan|nos-criteres)\)/);
  });
});
