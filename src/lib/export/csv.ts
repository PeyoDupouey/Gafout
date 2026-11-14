/**
 * Export du bilan en CSV, pensé pour Excel en français : séparateur « ; », BOM UTF-8
 * (sinon les accents s'affichent mal), fins de ligne CRLF. Les cellules qui commencent
 * par = + - @ sont neutralisées pour qu'Excel ne les exécute pas comme des formules.
 */
import type { BilanService } from '../bilan/catalog';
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

export function toCsv(inv: Inventory, services: BilanService[], siteUrl: string): string {
  const rows = [['Service', 'Catégorie', 'Statut', 'Alternative recommandée', 'Guide']];
  for (const s of services) {
    const entry = inv.entries[s.id];
    if (!entry) continue;
    rows.push([
      s.name,
      s.category,
      STATUS_LABELS[entry.status],
      s.recommended?.name ?? '',
      s.guide ? new URL(s.guide.url, siteUrl).href : '',
    ]);
  }
  return '﻿' + rows.map((r) => r.map(cell).join(';')).join('\r\n');
}
