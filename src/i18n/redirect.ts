/**
 * Redirection vers la version anglaise selon la langue du navigateur, sans cookie :
 * seulement pour un visiteur qui arrive de l'extérieur (un clic sur « Français » depuis Gafout n'est jamais annulé),
 * dont le navigateur préfère l'anglais au français, et si la page existe en anglais.
 */
import { alternatePath, langOf } from './routes';

/** Langues acceptées, de la préférée à la moins préférée (en-US → en). */
export function preferredLangs(header: string | null): string[] {
  if (!header) return [];
  return header
    .split(',')
    .map((part, i) => {
      const [tag, ...params] = part.trim().split(';');
      const q = Number(params.find((p) => p.trim().startsWith('q='))?.split('=')[1] ?? 1);
      return { lang: tag!.trim().toLowerCase().split('-')[0]!, q: Number.isNaN(q) ? 0 : q, i };
    })
    .filter((x) => x.lang && x.q > 0)
    .sort((a, b) => b.q - a.q || a.i - b.i)
    .map((x) => x.lang);
}

export async function englishRedirect(request: Request, existsInEnglish: (path: string) => boolean | Promise<boolean>): Promise<Response | null> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  const url = new URL(request.url);
  const path = url.pathname.replace(/\.html$/, '') || '/';
  if (langOf(path) === 'en' || /\.[a-z0-9]+$/i.test(path) || path.startsWith('/api/')) return null;
  // Clic depuis Gafout : le choix de langue est respecté. Le site n'envoie aucun Referer (public/_headers,
  // no-referrer), donc c'est Sec-Fetch-Site qui le dit ; le Referer ne sert que de secours.
  if (request.headers.get('sec-fetch-site') === 'same-origin') return null;
  const referer = request.headers.get('referer');
  if (referer && new URL(referer, url).host === url.host) return null;
  const langs = preferredLangs(request.headers.get('accept-language'));
  const en = langs.indexOf('en');
  const fr = langs.indexOf('fr');
  if (en === -1 || (fr !== -1 && fr < en)) return null;
  const target = alternatePath(path);
  if (!(await existsInEnglish(target))) return null;
  return new Response(null, { status: 302, headers: { location: target + url.search, vary: 'Accept-Language', 'cache-control': 'no-store' } });
}
