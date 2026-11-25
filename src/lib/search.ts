/**
 * Recherche d'un service à quitter (page /alternatives) : tout se passe dans le navigateur, rien n'est envoyé.
 * Accents et majuscules ignorés ; chaque mot tapé doit se retrouver dans le nom ou l'usage du service.
 */
export interface Searchable {
  id: string;
  name: string;
  usage: string;
}

export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

/** 0 = le nom commence par la requête, 1 = un mot du nom, 2 = ailleurs dans le nom, 3 = dans l'usage. */
function rank(query: string, item: Searchable): number | null {
  const name = normalize(item.name);
  const usage = normalize(item.usage);
  const words = query.split(' ');
  if (!words.every((w) => name.includes(w) || usage.includes(w))) return null;
  if (name.startsWith(query)) return 0;
  if (name.split(' ').some((w) => w.startsWith(words[0]!)) && words.every((w) => name.includes(w))) return 1;
  if (words.every((w) => name.includes(w))) return 2;
  return 3;
}

export function searchServices<T extends Searchable>(raw: string, items: T[]): T[] {
  const query = normalize(raw);
  if (!query) return [];
  return items
    .map((item) => ({ item, r: rank(query, item) }))
    .filter((x): x is { item: T; r: number } => x.r !== null)
    .sort((a, b) => a.r - b.r || a.item.name.localeCompare(b.item.name))
    .map((x) => x.item);
}
