/**
 * Dossier « Pourquoi le quitter ? » d'un service : ses faits propres, puis ceux de son
 * entreprise, chacun du plus récent au plus ancien.
 */
import type { Fact, Records } from './core/schema';

export const FACT_LABELS: Record<Fact['kind'], string> = {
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
