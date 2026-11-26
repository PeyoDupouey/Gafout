/**
 * Formulaire de suggestion : l'alternative proposée est-elle déjà sur Gafout, ou déjà écartée ?
 * Comparaison sur le nom (sans accents, majuscules, espaces, ponctuation ni précision entre parenthèses)
 * et sur le domaine du site officiel. Tout se fait dans le navigateur : rien n'est envoyé.
 */
import { normalize } from '../search';

export interface KnownAlt {
  id: string;
  name: string;
  url: string;
  categories: string[];
}
export interface KnownExcluded {
  id: string;
  name: string;
  reason: string;
}
export type Known =
  | { status: 'online'; items: { id: string; name: string; usage: string }[] }
  | { status: 'rejected'; items: { id: string; name: string; reason: string }[] };

/** Sites qui hébergent les applis de beaucoup d'éditeurs : leur domaine ne désigne pas une appli précise. */
const SHARED_HOSTS = new Set(['f-droid.org', 'github.com', 'github.io', 'gitlab.com', 'codeberg.org', 'apple.com', 'google.com', 'sourceforge.net']);

const compact = (s: string) => normalize(s.replace(/\(.*?\)/g, '')).replace(/[^a-z0-9]/g, '');
const domainOf = (u: string) => {
  try {
    return new URL(u.trim()).hostname.split('.').slice(-2).join('.');
  } catch {
    return '';
  }
};
const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name);

export function findKnown(name: string, url: string, data: { alternatives: KnownAlt[]; excluded: KnownExcluded[] }): Known | null {
  const q = compact(name);
  const matches = (n: string) => q.length >= 3 && (compact(n) === q || (q.length >= 4 && compact(n).startsWith(q)));

  const rejected = data.excluded.filter((e) => matches(e.name));
  if (rejected.length) return { status: 'rejected', items: rejected.sort(byName).map(({ id, name, reason }) => ({ id, name, reason })) };

  const domain = domainOf(url);
  const byDomain = domain && !SHARED_HOSTS.has(domain) ? (a: KnownAlt) => domainOf(a.url) === domain : () => false;
  const online = data.alternatives.filter((a) => matches(a.name) || byDomain(a));
  if (online.length) return { status: 'online', items: online.sort(byName).map((a) => ({ id: a.id, name: a.name, usage: a.categories[0]! })) };
  return null;
}
