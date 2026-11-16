/**
 * Point d'entrée Cloudflare Workers : /api/assistant pour l'assistant IA, tout le reste
 * est le site statique (dist/). Aucune journalisation.
 */
import services from '../src/data/services.json';
import { handleAssistant, type Env } from './assistant';

const KNOWN = new Map(services.map((s) => [s.id, s.name]));

export default {
  async fetch(request: Request, env: Env & { ASSETS: { fetch(r: Request): Promise<Response> } }) {
    const url = new URL(request.url);
    if (url.pathname === '/api/assistant') return handleAssistant(request, env, KNOWN);
    return env.ASSETS.fetch(request);
  },
};
