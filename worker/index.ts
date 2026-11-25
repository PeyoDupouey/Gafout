/**
 * Petit Worker Cloudflare : la seule partie de Gafout qui tourne côté serveur.
 * Il traite l'envoi du formulaire anonyme de suggestion (/api/suggestion) et la redirection vers la version
 * anglaise selon la langue du navigateur ; tout le reste est servi tel quel depuis les fichiers statiques (dist/).
 */
import { handleSuggestion, type SuggestionEnv } from '../src/lib/suggestions/handle';
import { englishRedirect } from '../src/i18n/redirect';

interface Env extends SuggestionEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/suggestion') return handleSuggestion(request, env);
    // Navigateur en anglais, arrivée depuis un autre site : version anglaise si elle existe (aucun cookie).
    const redirect = await englishRedirect(request, async (path) => (await env.ASSETS.fetch(new Request(new URL(path, request.url), { method: 'HEAD' }))).ok);
    if (redirect) return redirect;
    return env.ASSETS.fetch(request);
  },
};
