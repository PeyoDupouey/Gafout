/**
 * Catalogue validé, lu au build par les pages. Les fichiers JSON sont aussi validés par
 * les collections Astro ; ici on garde leur ordre, qui est significatif (catégories,
 * ordre de recommandation des alternatives).
 */
import { z } from 'astro/zod';
import categoriesJson from '../../data/categories.json';
import servicesJson from '../../data/services.json';
import alternativesJson from '../../data/alternatives.json';
import companiesJson from '../../data/companies.json';
import excludedJson from '../../data/excluded.json';
import recordsJson from '../../data/records.json';
import { alternativeSchema, categorySchema, companySchema, excludedSchema, recordsSchema, serviceSchema } from './schema';

export const categories = z.array(categorySchema).parse(categoriesJson);
export const services = z.array(serviceSchema).parse(servicesJson);
export const alternatives = z.array(alternativeSchema).parse(alternativesJson);
export const companies = z.array(companySchema).parse(companiesJson);
export const excluded = z.array(excludedSchema).parse(excludedJson);
export const records = recordsSchema.parse(recordsJson);

// ---------- Version anglaise ----------
// Les données FR font foi (sources, prix, pays) ; l'anglais ne remplace que nos textes, à partir de src/data/en/.
import enCategories from '../../data/en/categories.json';
import enServices from '../../data/en/services.json';
import enAlternatives from '../../data/en/alternatives.json';
import enRecords from '../../data/en/records.json';
import type { Lang } from '../../i18n/routes';

type EnAlt = { summary: string; priceNote?: string; priceFrom?: string; tradeoffs?: { gains: string[]; losses: string[] }; caveats?: string[]; ecology?: string };
const EN_CATS = enCategories as Record<string, { label: string; possessive: string; weightReason: string; note?: string }>;
const EN_ALTS = enAlternatives as Record<string, EnAlt>;
const EN_SERVICES = enServices as Record<string, string>;
const EN_RECORDS = enRecords as Record<string, string>;

function englishRecords(): typeof records {
  const tr = (group: 'companies' | 'services') =>
    Object.fromEntries(
      Object.entries(records[group]).map(([id, items]) => [id, items.map((it, i) => ({ ...it, text: EN_RECORDS[`${group}/${id}/${i}`] ?? it.text, title: EN_RECORDS[`${group}/${id}/${i}/title`] ?? it.title }))]),
    );
  return { ...records, companies: tr('companies'), services: tr('services') } as typeof records;
}

const EN = {
  categories: categories.map((c) => ({ ...c, ...EN_CATS[c.id] })),
  services: services.map((s) => ({ ...s, name: EN_SERVICES[s.id] ?? s.name })),
  alternatives: alternatives.map((a) => {
    const t = EN_ALTS[a.id];
    if (!t) return a;
    return {
      ...a,
      summary: t.summary,
      ...(a.priceNote ? { priceNote: t.priceNote ?? a.priceNote } : {}),
      ...(a.priceFrom ? { priceFrom: t.priceFrom ?? a.priceFrom } : {}),
      ...(a.tradeoffs && t.tradeoffs ? { tradeoffs: t.tradeoffs } : {}),
      ...(a.caveats ? { caveats: a.caveats.map((c, i) => ({ ...c, text: t.caveats?.[i] ?? c.text })) } : {}),
      ...(a.ecology ? { ecology: { ...a.ecology, text: t.ecology ?? a.ecology.text } } : {}),
    };
  }),
  excluded: excluded.map((e) => ({ ...e, reason: EN_RECORDS[`excluded/${e.id}`] ?? e.reason })),
  records: englishRecords(),
};
const FR = { categories, services, alternatives, excluded, records };

/** Données dans la langue de la page (mêmes identifiants, prix, pays et sources dans les deux langues). */
export const localized = (lang: Lang) => (lang === 'en' ? EN : FR);
