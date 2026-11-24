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
/** Les suggestions sont lues puis triées ; elles s'effacent d'elles-mêmes au bout d'un an. */
const ONE_YEAR = 365 * 24 * 3600;
const MAX_BODY = 8000;
const SERVICE_IDS = new Set(services.map((s) => s.id));

export interface SuggestionEnv {
  SUGGESTIONS?: { put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void> };
  LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

const redirect = (location: string) => new Response(null, { status: 303, headers: { location, 'cache-control': 'no-store' } });

function isHttpsUrl(value: string): boolean {
  if (value.length > 200) return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export async function handleSuggestion(request: Request, env: SuggestionEnv, now = new Date()): Promise<Response> {
  if (request.method !== 'POST') return new Response('Méthode non autorisée', { status: 405, headers: { allow: 'POST' } });
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) return new Response('Envoi trop volumineux', { status: 413 });

  const form = await request.formData();
  const field = (name: string) => String(form.get(name) ?? '').trim();
  // Champ piège invisible : seuls les robots le remplissent. On fait comme si de rien n'était.
  if (field('site_web')) return redirect(SUCCESS_PATH);

  const suggestion = { name: field('name'), url: field('url'), replaces: field('replaces'), why: field('why') };
  const valid =
    suggestion.name.length >= 2 &&
    suggestion.name.length <= 80 &&
    (suggestion.url === '' || isHttpsUrl(suggestion.url)) &&
    (suggestion.replaces === '' || SERVICE_IDS.has(suggestion.replaces)) &&
    suggestion.why.length <= 1000;
  if (!valid) return redirect(`${FORM_PATH}#erreur`);

  if (!env.SUGGESTIONS) return redirect(`${FORM_PATH}#indisponible`);
  if (env.LIMITER) {
    const { success } = await env.LIMITER.limit({ key: request.headers.get('cf-connecting-ip') ?? 'inconnu' });
    if (!success) return redirect(`${FORM_PATH}#trop`);
  }

  const date = now.toISOString().slice(0, 10);
  await env.SUGGESTIONS.put(`${date}-${crypto.randomUUID()}`, JSON.stringify({ ...suggestion, date }), { expirationTtl: ONE_YEAR });
  return redirect(SUCCESS_PATH);
}
