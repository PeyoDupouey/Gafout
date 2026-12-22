/**
 * Dossier « Pourquoi le quitter ? » d'un service : ses faits propres, puis ceux de son
 * entreprise, chacun du plus récent au plus ancien.
 */
import type { Fact, Records } from './core/schema';

export const FACT_LABELS: Record<Fact['kind'], string> = {
  collecte: 'Ce qu’ils collectent',
  sanction: 'Sanction',
  accord: 'Accord financier',
  fuite: 'Fuite de données',
  pratique: 'Pratique documentée',
  enquete: 'Enquête en cours',
};

const newestFirst = (a: Fact, b: Fact) => b.date.localeCompare(a.date);

export function recordFor(serviceId: string, companyId: string, records: Records) {
  const service = [...(records.services[serviceId] ?? [])].sort(newestFirst);
  const company = [...(records.companies[companyId] ?? [])].sort(newestFirst);
  return { service, company, total: service.length + company.length };
}

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
/** « 2025-09 » → « septembre 2025 ». */
export function monthYear(date: string): string {
  const [y, m] = date.split('-');
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

/** Ce que le service fait de tes données (collecte, pratiques) vs ce qui a été sanctionné ou a fuité. */
export const USES: readonly Fact['kind'][] = ['collecte', 'pratique'];

export interface TaggedFact extends Fact {
  /** Nom de l'entreprise quand le fait la concerne dans son ensemble (« chez Google »). */
  scope: string | null;
}

export function splitRecord(r: ReturnType<typeof recordFor>, companyLabel: string) {
  const all: TaggedFact[] = [...r.service.map((f) => ({ ...f, scope: null })), ...r.company.map((f) => ({ ...f, scope: companyLabel }))];
  return { uses: all.filter((f) => USES.includes(f.kind)), cases: all.filter((f) => !USES.includes(f.kind)) };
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
