/**
 * Prépare au build les données de l'îlot du bilan : pour chaque usage, ses services GAFAM
 * et les alternatives (ordre alphabétique, aucune n'est mise en avant), avec leurs logos.
 * L'îlot reçoit ce résultat en props : il n'embarque ni le catalogue complet ni Simple Icons.
 */
import type { Alternative, Category, Service } from '../core/schema';
import { getLogo, initials, type LogoData } from '../logos';

export interface BilanItem {
  id: string;
  name: string;
  logo: LogoData | null;
  initials: string;
  /** Site officiel (alternatives uniquement). */
  url?: string;
  /** Alternative « avec réserves » : imparfaite, problème expliqué sur sa fiche. */
  reserved?: boolean;
  /** Services : alternatives qui reprennent le même concept, à mettre en tête (ex. X → Bluesky). */
  closest?: string[];
  /** Ce qu'on gagne et ce qu'on perd par rapport au service GAFAM (alternatives uniquement). */
  tradeoffs?: { gains: string[]; losses: string[] };
  /** Lien de parrainage, montré seulement une fois l'alternative choisie (alternatives uniquement). */
  referral?: string;
}

export interface BilanCategory {
  id: string;
  label: string;
  possessive: string;
  icon: string;
  weight: number;
  alternativesUrl: string;
  /** Usage courant : affiché d'emblée dans l'inventaire. */
  primary: boolean;
  /** Mise en garde de l'usage (ex. réseaux sociaux de substitution). */
  note?: string;
  services: BilanItem[];
  alternatives: BilanItem[];
}

interface Input {
  categories: Category[];
  services: Pick<Service, 'id' | 'name' | 'company' | 'category' | 'logo' | 'closest'>[];
  alternatives: Pick<Alternative, 'id' | 'name' | 'url' | 'categories' | 'logo' | 'caveats' | 'tradeoffs' | 'referral'>[];
}

const item = (x: { id: string; name: string; logo: string | null }): BilanItem => ({
  id: x.id,
  name: x.name,
  logo: x.logo ? getLogo(x.logo) : null,
  initials: initials(x.name),
});

export function buildBilanCatalog({ categories, services, alternatives }: Input): BilanCategory[] {
  return categories
    .map((c) => ({
      id: c.id,
      label: c.label,
      possessive: c.possessive,
      icon: c.icon,
      weight: c.weight,
      alternativesUrl: `/alternatives/${c.id}`,
      primary: Boolean(c.primary),
      ...(c.note ? { note: c.note } : {}),
      services: services
        .filter((s) => s.category === c.id)
        .map((s) => ({ ...item(s), ...(s.closest ? { closest: s.closest.map((x) => x.id) } : {}) })),
      alternatives: alternatives
        .filter((a) => a.categories.includes(c.id))
        .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
        .map((a) => ({ ...item(a), url: a.url, ...(a.caveats ? { reserved: true } : {}), ...(a.tradeoffs ? { tradeoffs: a.tradeoffs } : {}), ...(a.referral ? { referral: a.referral.url } : {}) })),
    }))
    .filter((c) => c.services.length > 0);
}

/** Modèle minimal pour le score, déduit du catalogue du bilan. */
export function scoreModel(catalog: BilanCategory[]) {
  const alternatives = new Map<string, string[]>();
  for (const c of catalog) for (const a of c.alternatives) alternatives.set(a.id, [...(alternatives.get(a.id) ?? []), c.id]);
  return {
    categories: catalog.map((c) => ({ id: c.id, weight: c.weight })),
    services: catalog.flatMap((c) => c.services.map((s) => ({ id: s.id, category: c.id }))),
    alternatives: [...alternatives].map(([id, categories]) => ({ id, categories })),
  };
}
