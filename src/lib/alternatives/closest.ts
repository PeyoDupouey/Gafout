/**
 * « Le plus proche » : sur la page d'un service (ex. X), les alternatives qui reprennent le même concept
 * (ex. Bluesky) passent en tête, avec un badge. Ce n'est pas une recommandation : le reste de la liste
 * garde l'ordre alphabétique. Choix voulu par le porteur du projet (réseaux sociaux).
 */
export type Closest = { id: string; reason: string }[];

export function orderForService<T extends { id: string; name: string }>(alts: T[], closest: Closest | undefined): T[] {
  const byName = [...alts].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  if (!closest?.length) return byName;
  const rank = new Map(closest.map((c, i) => [c.id, i]));
  const first = byName.filter((a) => rank.has(a.id)).sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
  return [...first, ...byName.filter((a) => !rank.has(a.id))];
}
