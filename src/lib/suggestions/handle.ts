/**
 * Réception d'une suggestion d'alternative (formulaire anonyme de /suggerer-une-alternative).
 * Exécuté par le petit Worker Cloudflare (worker/index.ts) : seule partie du site qui tourne côté serveur.
 *
 * Anonymat : on n'enregistre QUE ce que la personne a tapé et la date du jour. Ni adresse IP, ni navigateur,
 * ni heure précise, ni cookie. L'IP sert seulement, en mémoire, au limiteur anti-abus de Cloudflare.
 */
import services from '../../data/services.json';

export const FORM_PATH = '/suggerer-une-alternative';
export const SUCCESS_PATH = '/suggestion-envoyee';
/** Pages du formulaire anglais (champ caché lang=en ; toute autre valeur = français). */
const PATHS = { fr: { form: FORM_PATH, success: SUCCESS_PATH }, en: { form: '/en/suggest-an-alternative', success: '/en/suggestion-sent' } };
/** Les suggestions sont lues puis triées ; elles s'effacent d'elles-mêmes au bout d'un an. */
const ONE_YEAR = 365 * 24 * 3600;
const MAX_BODY = 8000;
const SERVICE_IDS = new Set(services.map((s) => s.id));

export interface SuggestionEnv {
  SUGGESTIONS?: { put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void> };
  LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

const redirect = (location: string) => new Response(null, { status: 303, headers: { location, 'cache-control': 'no-store' } });
const text = (body: string, status: number) =>
  new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store' } });

/** Un lien dans un texte libre : refusé (spam, liens piégés). Le site se donne dans le champ prévu. */
const LINK = /(https?:\/\/|www\.)/i;
// Caractères invisibles ou trompeurs : contrôles, zéro-largeur, inversion du sens du texte, marque d'ordre.
const INVISIBLE = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;

/** Nettoie un champ : forme Unicode normale, sans caractère invisible ni balise HTML, espaces resserrés. */
export function clean(value: string): string {
  return value
    .normalize('NFKC')
    .replace(INVISIBLE, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .trim();
}

function isSafeHttpsUrl(value: string): boolean {
  if (value.length > 200) return false;
  try {
    const url = new URL(value);
    const host = url.hostname;
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      host.includes('.') &&
      !host.startsWith('[') &&
      !/^\d+(\.\d+){3}$/.test(host) &&
      host !== 'localhost' &&
      !host.endsWith('.localhost')
    );
  } catch {
    return false;
  }
}

/** Refuse un envoi fait depuis un autre site (formulaire piégé ailleurs, robot). */
function fromOtherSite(request: Request): boolean {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return true;
  const origin = request.headers.get('origin');
  if (!origin || origin === 'null') return false;
  try {
    return new URL(origin).host !== new URL(request.url).host;
  } catch {
    return true;
  }
}

export async function handleSuggestion(request: Request, env: SuggestionEnv, now = new Date()): Promise<Response> {
  if (request.method !== 'POST') {
    const res = text('Méthode non autorisée', 405);
    res.headers.set('allow', 'POST');
    return res;
  }
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) return text('Envoi trop volumineux', 413);
  if (fromOtherSite(request)) return text('Envoi refusé : il doit venir du formulaire de Gafout.', 403);

  const form = await request.formData();
  const field = (name: string) => clean(String(form.get(name) ?? ''));
  const { form: FORM, success: SUCCESS } = PATHS[field('lang') === 'en' ? 'en' : 'fr'];
  // Champ piège invisible : seuls les robots le remplissent. On fait comme si de rien n'était.
  if (field('site_web')) return redirect(SUCCESS);

  const suggestion = { name: field('name'), url: field('url'), replaces: field('replaces'), why: field('why') };
  const valid =
    suggestion.name.length >= 2 &&
    suggestion.name.length <= 80 &&
    !/[<>{}]/.test(suggestion.name) &&
    !LINK.test(suggestion.name) &&
    !LINK.test(suggestion.why) &&
    (suggestion.url === '' || isSafeHttpsUrl(suggestion.url)) &&
    (suggestion.replaces === '' || SERVICE_IDS.has(suggestion.replaces)) &&
    suggestion.why.length <= 1000;
  if (!valid) return redirect(`${FORM}#erreur`);

  if (!env.SUGGESTIONS) return redirect(`${FORM}#indisponible`);
  if (env.LIMITER) {
    const { success } = await env.LIMITER.limit({ key: request.headers.get('cf-connecting-ip') ?? 'inconnu' });
    if (!success) return redirect(`${FORM}#trop`);
  }

  const date = now.toISOString().slice(0, 10);
  await env.SUGGESTIONS.put(`${date}-${crypto.randomUUID()}`, JSON.stringify({ ...suggestion, date }), { expirationTtl: ONE_YEAR });
  return redirect(SUCCESS);
}
