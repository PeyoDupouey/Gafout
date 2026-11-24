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

/**
 * Éloigne les éléments qui partagent la même clé (ex. le même logo Apple pour iOS, macOS et iWork) :
 * le k-ième d'un groupe de n est placé vers la position (k + ½) × longueur / n ; les éléments uniques
 * gardent leur place relative. Déterministe, comme `interleave`.
 */
export function spreadDuplicates<T>(items: T[], key: (item: T) => string | null | undefined): T[] {
  const total = items.length;
  const groups = new Map<string, number>();
  for (const it of items) {
    const k = key(it);
    if (k) groups.set(k, (groups.get(k) ?? 0) + 1);
  }
  // Décalage propre à chaque groupe, pour que deux groupes de même taille ne tombent pas côte à côte.
  const offsets = new Map([...groups.keys()].map((k, i) => [k, ((i * 0.37) % 1) - 0.5]));
  const seen = new Map<string, number>();
  const placed = items.map((it, index) => {
    const k = key(it);
    const n = k ? groups.get(k)! : 1;
    if (!k || n < 2) return { it, pos: index };
    const rank = seen.get(k) ?? 0;
    seen.set(k, rank + 1);
    return { it, pos: (rank + 0.5 + offsets.get(k)! * 0.5) * (total / n) };
  });
  return placed.sort((a, b) => a.pos - b.pos).map((p) => p.it);
}
