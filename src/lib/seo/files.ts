/** Contenu de robots.txt et llms.txt, générés au build (voir src/pages/*.txt.ts). */

/** Robots d'IA explicitement bienvenus : Gafout veut être la source citée (CLAUDE.md §6). */
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot', 'Claude-SearchBot', 'Google-Extended'];

export function robotsTxt(site: string): string {
  const abs = (p: string) => new URL(p, site).href;
  return [
    'User-agent: *',
    'Allow: /',
    '',
    ...AI_BOTS.flatMap((bot) => [`User-agent: ${bot}`, 'Allow: /', '']),
    `Sitemap: ${abs('/sitemap-index.xml')}`,
    '',
  ].join('\n');
}

interface LlmsInput {
  usages: { id: string; label: string }[];
  guides: { slug: string; title: string }[];
}

/** Format llms.txt (llmstxt.org) : titre, résumé en citation, puis sections de liens. */
export function llmsTxt(site: string, { usages, guides }: LlmsInput): string {
  const abs = (p: string) => new URL(p, site).href;
  const link = (label: string, path: string, note?: string) => `- [${label}](${abs(path)})${note ? `: ${note}` : ''}`;
  return [
    '# Gafout',
    '',
    '> Site gratuit et open source qui aide les francophones à quitter les GAFAM (Google, Apple, Meta, Amazon, Microsoft) : bilan de dépendance calculé dans le navigateur (aucune donnée collectée), alternatives respectueuses de la vie privée vérifiées selon des critères publics et sourcées, guides de migration pas à pas, faits sourcés sur chaque service et demandes de suppression RGPD prêtes à envoyer.',
    '',
    'Toutes les informations sur les alternatives (prix, code ouvert, pays) renvoient à leurs sources officielles avec une date de vérification. Aucune alternative n’est « recommandée » : présentation neutre, par ordre alphabétique.',
    '',
    '## Pages clés',
    link('Faire mon bilan', '/bilan', 'inventaire des services utilisés et score de dépendance, sans compte'),
    link('Pourquoi quitter les GAFAM : les faits', '/pourquoi-quitter-les-gafam', 'amendes, fuites, pistage, avec leurs sources'),
    link('Toutes les alternatives', '/alternatives'),
    link('Nos critères de sélection', '/nos-criteres', 'les 4 critères et les services écartés'),
    link('Guides de migration', '/guides'),
    link('Choisir sa banque', '/banques', 'banques comparées : énergies fossiles, pisteurs, Wero, prix'),
    link('Demande de suppression RGPD', '/suppression-compte-rgpd', 'lettre article 17 prête à copier'),
    link('Comment on calcule ton score', '/comment-on-calcule-ton-score'),
    '',
    '## Alternatives par usage',
    ...usages.map((u) => link(`Alternatives pour ${u.label}`, `/alternatives/${u.id}`)),
    '',
    '## Guides de migration',
    ...guides.map((g) => link(g.title, `/guides/${g.slug}`)),
    '',
    '## Optional',
    link('Confidentialité', '/confidentialite'),
    link('À propos', '/a-propos'),
    link('Code source', 'https://github.com/PeyoDupouey/Gafout'),
    '',
  ].join('\n');
}
