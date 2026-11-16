/**
 * Mélange équitable et reproductible : un élément de chaque groupe à tour de rôle.
 * Sert aux murs de logos (aucune entreprise ni aucune alternative regroupée en bloc),
 * sans hasard : la page générée est identique à chaque build.
 */
export function interleave<T>(groups: T[][]): T[] {
  const out: T[] = [];
  const longest = Math.max(0, ...groups.map((g) => g.length));
  for (let i = 0; i < longest; i++) for (const g of groups) if (i < g.length) out.push(g[i]!);
  return out;
}
