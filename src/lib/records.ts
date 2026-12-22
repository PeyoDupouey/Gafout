/**
 * Dossier « Pourquoi le quitter ? » d'un service : ses faits propres, puis ceux de son
 * entreprise, chacun du plus récent au plus ancien.
 */
import type { Fact, Records } from './core/schema';

const newestFirst = (a: Fact, b: Fact) => b.date.localeCompare(a.date);

export function recordFor(serviceId: string, companyId: string, records: Records) {
  const service = [...(records.services[serviceId] ?? [])].sort(newestFirst);
  const company = [...(records.companies[companyId] ?? [])].sort(newestFirst);
  return { service, company, total: service.length + company.length };
}

/** Ce que le service fait de tes données, par opposition à ce qui a été sanctionné ou a fuité. */
const USES: readonly Fact['kind'][] = ['collecte', 'pratique'];

export interface TaggedFact extends Fact {
  /** « chez Google » : à qui se rattache le fait, si ce n'est pas le sujet de la page. */
  scope: string | null;
}

/** Tous les faits d'un dossier, dans l'ordre d'affichage : sanctions et fuites, usages, puis amendes annulées. */
export function orderedRecord(r: ReturnType<typeof recordFor>, companyLabel: string): TaggedFact[] {
  const all: TaggedFact[] = [...r.service.map((f) => ({ ...f, scope: null })), ...r.company.map((f) => ({ ...f, scope: companyLabel }))];
  // Une même décision peut figurer chez le service et chez son entreprise : on garde celle du service.
  const unique = factStats(all).unique as TaggedFact[];
  const rank = (f: Fact) => (f.outcome?.state === 'overturned' ? 2 : USES.includes(f.kind) ? 1 : 0);
  return unique.sort((a, b) => rank(a) - rank(b));
}

/** « 325 M€ », « 1,3 Md$ » : arrondi vers le bas, pour ne jamais gonfler un montant. */
export function shortAmount({ value, currency }: NonNullable<Fact['amount']>, lang: 'fr' | 'en' = 'fr'): string {
  const [div, fr, en] = value >= 1e9 ? [1e9, 'Md', 'bn'] : value >= 1e6 ? [1e6, 'M', 'm'] : [1, '', ''];
  const n = new Intl.NumberFormat(lang === 'en' ? 'en-GB' : 'fr-FR', { maximumFractionDigits: 1 }).format(Math.floor((value * 10) / div) / 10);
  const symbol = currency === 'EUR' ? '€' : '$';
  return lang === 'en' ? `${symbol}${n}${en}` : `${n}\u00a0${fr}${symbol}`;
}

/**
 * Chiffres clés de la page « Pourquoi les quitter » : un même fait peut figurer chez l'entreprise ET chez le service
 * (même date, même source) — il n'est compté qu'une fois. Montants additionnés par devise, jamais convertis.
 * Une amende annulée en justice reste dans son dossier, mais n'entre ni dans les totaux ni dans les compteurs.
 */
export function factStats(facts: Fact[]) {
  const seen = new Map<string, Fact>();
  for (const f of facts) {
    const key = `${f.date}|${f.sources[0]}`;
    if (!seen.has(key)) seen.set(key, f);
  }
  const unique = [...seen.values()];
  const standing = unique.filter((f) => f.outcome?.state !== 'overturned');
  const sum = (kind: Fact['kind'], currency: 'EUR' | 'USD', among = standing) =>
    among.filter((f) => f.kind === kind && f.amount?.currency === currency).reduce((a, f) => a + f.amount!.value, 0);
  const years = unique.map((f) => f.date.slice(0, 4)).sort();
  const byKind = {} as Record<Fact['kind'], number>;
  for (const f of standing) byKind[f.kind] = (byKind[f.kind] ?? 0) + 1;
  return {
    unique,
    total: unique.length,
    from: years[0] ?? '',
    to: years.at(-1) ?? '',
    byKind,
    overturned: unique.length - standing.length,
    finesEur: sum('sanction', 'EUR'),
    finesEurAppealed: sum('sanction', 'EUR', standing.filter((f) => f.outcome?.state === 'appealed')),
    finesUsd: sum('sanction', 'USD'),
    settlementsUsd: sum('accord', 'USD'),
  };
}
