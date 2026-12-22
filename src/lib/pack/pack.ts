/**
 * « Mon pack » : les remplacements choisis (un par usage) et la mise en page de l'image à partager.
 * Logique pure, sans navigateur ; le dessin est dans draw.ts.
 */
import type { BilanCategory, BilanItem } from '../bilan/catalog';
import { buildBilanCatalog } from '../bilan/catalog';
import type { Inventory } from '../core/types';

export type PackItem = Pick<BilanItem, 'id' | 'name' | 'logo' | 'initials'>;
export interface PackCategory extends Pick<BilanCategory, 'id' | 'label' | 'icon' | 'primary'> {
  services: PackItem[];
  alternatives: PackItem[];
}
/** Usage → service quitté et alternative choisie. */
export type Pack = Record<string, { service: string; alt: string }>;
export type Format = 'square' | 'story';

/** Au-delà, les logos et les noms deviennent illisibles sur l'image. */
export const MAX_PACK = 12;

const slim = ({ id, name, logo, initials }: BilanItem): PackItem => ({ id, name, logo, initials });

/** Données de l'îlot, préparées au build : le strict nécessaire. */
export const packCatalog = (input: Parameters<typeof buildBilanCatalog>[0]): PackCategory[] =>
  buildBilanCatalog(input)
    .filter((c) => c.alternatives.length > 0)
    .map(({ id, label, icon, primary, services, alternatives }) => ({ id, label, icon, primary, services: services.map(slim), alternatives: alternatives.map(slim) }));

export function choose(pack: Pack, catalog: PackCategory[], usage: string, change: { alt?: string; service?: string }): Pack {
  const category = catalog.find((c) => c.id === usage);
  if (!category) return pack;
  const { [usage]: current, ...others } = pack;
  const alt = change.alt ?? current?.alt;
  if (!alt) return others;
  if (!current && Object.keys(pack).length >= MAX_PACK) return pack;
  return { ...pack, [usage]: { service: change.service ?? current?.service ?? category.services[0]!.id, alt } };
}

/** Reprend le bilan : ce qui est migré, puis ce qui est en cours. Ce qui est « à faire » n'est jamais montré comme fait. */
export function packFromInventory(catalog: PackCategory[], inventory: Inventory): Pack {
  let pack: Pack = {};
  for (const status of ['migrated', 'in_progress'] as const)
    for (const c of catalog)
      for (const s of c.services) {
        const entry = inventory.entries[s.id];
        if (pack[c.id] || entry?.status !== status || !c.alternatives.some((a) => a.id === entry.target)) continue;
        pack = choose(pack, catalog, c.id, { service: s.id, alt: entry.target! });
      }
  return pack;
}

export const packItems = (catalog: PackCategory[], pack: Pack) =>
  catalog.flatMap((c) => {
    const service = c.services.find((s) => s.id === pack[c.id]?.service);
    const alt = c.alternatives.find((a) => a.id === pack[c.id]?.alt);
    return service && alt ? [{ service, alt }] : [];
  });

const GAP = 16;
/** Positions en pixels. Carré : deux colonnes au-delà de 5 lignes. Story : marges hautes et basses pour l'interface des applis. */
export function packLayout(count: number, format: Format) {
  const width = 1080;
  const pad = 56;
  const [height, titleY, footerY] = format === 'square' ? [1080, 120, 1010] : [1920, 300, 1690];
  const top = titleY + 60;
  const bottom = footerY - 64;
  const cols = format === 'square' && count > 5 ? 2 : 1;
  const rows = Math.ceil(count / cols);
  const w = (width - 2 * pad - (cols - 1) * GAP) / cols;
  const h = Math.min(150, (bottom - top - (rows - 1) * GAP) / rows);
  const start = top + (bottom - top - rows * h - (rows - 1) * GAP) / 2;
  const cards = Array.from({ length: count }, (_, i) => ({ x: pad + (i % cols) * (w + GAP), y: start + Math.floor(i / cols) * (h + GAP), w, h }));
  return { width, height, pad, titleY, footerY, cards };
}
