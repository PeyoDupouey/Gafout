/** Les moteurs coupent les titres au-delà d'environ 60-65 caractères : on garde l'essentiel en tête. */
export const MAX_TITLE = 65;
const SUFFIX = ' | Gafout';

/** Le premier titre qui tient ; sinon le dernier, raccourci (« | Gafout » d'abord, puis coupe à un mot). */
export function fitTitle(...candidates: string[]): string {
  const ok = candidates.find((t) => t.length <= MAX_TITLE);
  if (ok) return ok;
  const title = candidates.at(-1)!;
  const bare = title.endsWith(SUFFIX) ? title.slice(0, -SUFFIX.length) : title;
  if (bare.length <= MAX_TITLE) return bare;
  const cut = bare.slice(0, MAX_TITLE - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s:,;–-]+$/, '')}…`;
}
