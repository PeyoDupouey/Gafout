/**
 * Export du bilan en CSV, pensé pour Excel en français : séparateur « ; », BOM UTF-8,
 * fins de ligne CRLF, formules neutralisées (cellules commençant par = + - @).
 */
import type { BilanCategory } from '../bilan/catalog';
import type { EntryStatus, Inventory } from '../core/types';

export const STATUS_LABELS: Record<EntryStatus, string> = {
  todo: 'À faire',
  in_progress: 'En cours',
  migrated: 'Migré',
};

function cell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[";\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function toCsv(inv: Inventory, catalog: BilanCategory[], siteUrl: string): string {
  const rows = [['Type', 'Nom', 'Usage', 'Statut', 'Alternative choisie', 'Alternatives']];
  for (const c of catalog) {
    for (const s of c.services) {
      const entry = inv.entries[s.id];
      if (!entry) continue;
      const target = c.alternatives.find((a) => a.id === entry.target)?.name ?? '';
      rows.push(['Service GAFAM', s.name, c.label, STATUS_LABELS[entry.status], target, new URL(c.alternativesUrl, siteUrl).href]);
    }
  }
  const seen = new Set<string>();
  for (const c of catalog) {
    for (const a of c.alternatives) {
      if (inv.alternatives[a.id] && !seen.has(a.id)) {
        seen.add(a.id);
        rows.push(['Alternative utilisée', a.name, c.label, '', '', a.url ?? '']);
      }
    }
  }
  return '﻿' + rows.map((r) => r.map(cell).join(';')).join('\r\n');
}
