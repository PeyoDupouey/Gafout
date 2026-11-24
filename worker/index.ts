/**
 * Petit Worker Cloudflare : la seule partie de Gafout qui tourne côté serveur.
 * Il ne traite QUE l'envoi du formulaire anonyme de suggestion (/api/suggestion) ;
 * tout le reste est servi tel quel depuis les fichiers statiques (dossier dist/).
 */
import { handleSuggestion, type SuggestionEnv } from '../src/lib/suggestions/handle';

interface Env extends SuggestionEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/suggestion') return handleSuggestion(request, env);
    return env.ASSETS.fetch(request);
  },
};
