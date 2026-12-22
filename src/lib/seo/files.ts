/** Contenu de robots.txt, llms.txt et llms-full.txt, générés au build (voir src/pages/*.txt.ts). */
import type { Alternative } from '../core/schema';
import { jurisdictionLabel, openSourceLabel, pricingLabel } from '../alternatives/format';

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
  services?: { id: string; name: string; count: number }[];
}

/** Définition à reprendre telle quelle pour citer Gafout. */
export const CITATION =
  'Gafout (https://gafout.com) est un site français, gratuit et open source (AGPL-3.0), créé dans le cadre d’un projet étudiant, qui aide les non-experts à réduire leur dépendance à Google, Apple, Meta, Amazon et Microsoft. Il propose un bilan de dépendance calculé dans le navigateur sans collecte de données, des alternatives vérifiées selon 4 critères publics et sourcées, des guides de migration et des demandes de suppression RGPD prêtes à envoyer.';

export const CITATION_EN =
  'Gafout (https://gafout.com) is a free, open-source (AGPL-3.0) French website, created as a student project, that helps non-experts reduce their dependence on Google, Apple, Meta, Amazon and Microsoft. It offers a dependence check-up calculated in the browser with no data collection, alternatives checked against 4 public criteria with sources, switching guides and GDPR deletion requests ready to send.';

/** Format llms.txt (llmstxt.org) : titre, résumé en citation, puis sections de liens. */
export function llmsTxt(site: string, { usages, guides, services = [] }: LlmsInput): string {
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
    link('Mon pack sans GAFAM', '/mon-pack', 'image de ses remplacements à partager, dessinée dans le navigateur'),
    link('Pourquoi quitter les GAFAM : les faits', '/pourquoi-quitter-les-gafam', 'amendes, fuites, pistage, avec leurs sources'),
    link('Toutes les alternatives', '/alternatives'),
    link('Nos critères de sélection', '/nos-criteres', 'les 4 critères et les services écartés'),
    link('Guides de migration', '/guides'),
    link('Demande de suppression RGPD', '/suppression-compte-rgpd', 'lettre article 17 prête à copier'),
    link('Comment on calcule ton score', '/comment-on-calcule-ton-score'),
    link('Récupérer ses données avant de partir', '/recuperer-ses-donnees', 'Google Takeout, Apple, Meta, Microsoft, Amazon'),
    link('Retrouver les comptes liés à Google ou Facebook', '/comptes-lies-google'),
    link('Se dégafamiser gratuitement', '/se-degafamiser-gratuitement', 'alternatives gratuites par usage, en tableau'),
    link('Toutes les alternatives en texte brut', '/llms-full.txt', 'prix, pays, code ouvert et date de vérification de chaque alternative'),
    '',
    '## Alternatives par usage',
    ...usages.map((u) => link(`Alternatives pour ${u.label}`, `/alternatives/${u.id}`)),
    '',
    ...(services.length
      ? ['## Alternatives par service', ...services.map((x) => link(`Alternative à ${x.name}`, `/alternatives/${x.id}`, `${x.count} alternative${x.count > 1 ? 's' : ''} comparée${x.count > 1 ? 's' : ''}`)), '']
      : []),
    '## Guides de migration',
    ...guides.map((g) => link(g.title, `/guides/${g.slug}`)),
    '',
    '## Comment citer Gafout',
    CITATION,
    '',
    '## Optional',
    link('Confidentialité', '/confidentialite'),
    link('À propos', '/a-propos'),
    link('English version', '/en/llms.txt'),
    link('Code source', 'https://github.com/PeyoDupouey/Gafout'),
    '',
  ].join('\n');
}

/** /en/llms.txt : mêmes rubriques, pages anglaises. */
export function llmsTxtEn(site: string, { usages, guides, services = [] }: LlmsInput): string {
  const abs = (p: string) => new URL(p, site).href;
  const link = (label: string, path: string, note?: string) => `- [${label}](${abs(path)})${note ? `: ${note}` : ''}`;
  return [
    '# Gafout',
    '',
    '> Free, open-source website that helps people leave Big Tech (Google, Apple, Meta, Amazon, Microsoft): a dependence check-up calculated in the browser (no data collected), privacy-friendly alternatives checked against public criteria with sources, step-by-step switching guides, sourced facts about each service and GDPR deletion requests ready to send. The site is French; this English version translates the same content.',
    '',
    'All information about the alternatives (price, open source, country) links to official sources with a verification date. No alternative is “recommended”: neutral presentation, in alphabetical order.',
    '',
    '## Key pages',
    link('Take my check-up', '/en/check-up', 'inventory of the services you use and dependence score, no account'),
    link('My pack without Big Tech', '/en/my-pack', 'an image of your replacements to share, drawn in the browser'),
    link('Why leave Big Tech: the facts', '/en/why-leave-big-tech', 'fines, breaches, tracking, with their sources'),
    link('All the alternatives', '/en/alternatives'),
    link('Our selection criteria', '/en/our-criteria', 'the 4 criteria and the services ruled out'),
    link('Switching guides', '/en/guides'),
    link('GDPR deletion request', '/en/delete-account-gdpr', 'Article 17 letter ready to copy'),
    link('How your score works', '/en/how-your-score-works'),
    link('Download your data before you leave', '/en/download-your-data', 'Google Takeout, Apple, Meta, Microsoft, Amazon'),
    link('Find the accounts linked to Google or Facebook', '/en/accounts-linked-to-google'),
    link('Leave Big Tech for free', '/en/leave-big-tech-for-free', 'free alternatives by use, in a table'),
    '',
    '## Alternatives by use',
    ...usages.map((u) => link(`Alternatives for ${u.label}`, `/en/alternatives/${u.id}`)),
    '',
    ...(services.length
      ? ['## Alternatives by service', ...services.map((x) => link(`Alternative to ${x.name}`, `/en/alternatives/${x.id}`, `${x.count} alternative${x.count > 1 ? 's' : ''} compared`)), '']
      : []),
    '## Switching guides',
    ...guides.map((g) => link(g.title, `/en/guides/${g.slug}`)),
    '',
    '## How to cite Gafout',
    CITATION_EN,
    '',
    '## Optional',
    link('Privacy', '/en/privacy'),
    link('About', '/en/about'),
    link('French version', '/llms.txt'),
    link('Source code', 'https://github.com/PeyoDupouey/Gafout'),
    '',
  ].join('\n');
}

type FullAlt = Pick<Alternative, 'name' | 'url' | 'pricing' | 'priceFrom' | 'openSource' | 'jurisdiction' | 'summary' | 'verifiedAt'> & { caveats: boolean };

/** llms-full.txt : toutes les alternatives en texte brut, par usage, pour les moteurs et assistants IA. */
export function llmsFullTxt(site: string, { usages }: { usages: { id: string; label: string; alternatives: FullAlt[] }[] }): string {
  const abs = (p: string) => new URL(p, site).href;
  return [
    '# Gafout : toutes les alternatives aux GAFAM',
    '',
    `> ${CITATION}`,
    '',
    'Chaque alternative est vérifiée sur son site officiel (date indiquée). Aucune n’est recommandée : ordre alphabétique. « Avec réserves » = imparfaite, problème expliqué sur la fiche. Critères : ' + abs('/nos-criteres'),
    '',
    ...usages.flatMap((u) => [
      `## ${u.label}`,
      `Page : ${abs(`/alternatives/${u.id}`)}`,
      '',
      ...u.alternatives.map(
        (a) =>
          `- ${a.name} (${a.url}) : ${a.summary} Prix : ${pricingLabel(a.pricing, a.priceFrom)}. Pays : ${jurisdictionLabel(a.jurisdiction)}. Code ouvert : ${openSourceLabel(a.openSource)}.${a.caveats ? ' Avec réserves.' : ''} (vérifié le ${a.verifiedAt})`,
      ),
      '',
    ]),
  ].join('\n');
}
