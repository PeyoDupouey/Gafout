/**
 * Assistant IA de Déclic (fonction serveur Cloudflare Workers).
 *
 * Garanties, toutes testées (tests/unit/assistant.test.ts) :
 *  - la requête ne contient QUE `services` (identifiants du catalogue) et `question` ;
 *    tout autre champ est refusé ;
 *  - adresses mail et numéros de téléphone sont masqués avant l'envoi à Mistral ;
 *  - aucun journal : ce fichier n'écrit rien (ni console, ni stockage) ;
 *  - débit limité par adresse IP via le compteur éphémère de Cloudflare (rien n'est conservé par Déclic) ;
 *  - la clé Mistral reste sur le serveur (secret MISTRAL_API_KEY).
 */
import { redactPersonalData } from '../src/lib/assistant/redact';

export const MAX_QUESTION = 500;
const MAX_BODY = 4096;
const MISTRAL_URL = 'https://api.mistral.ai/v1/chat/completions';

export interface Env {
  MISTRAL_API_KEY: string;
  RATE_LIMITER: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

export const SYSTEM_PROMPT = `Tu es l'assistant de Déclic, un site gratuit et open source qui aide des personnes non expertes à réduire leur dépendance à Google, Apple, Meta, Amazon et Microsoft.
Règles :
- Réponds en français, en tutoyant, avec bienveillance et sans jamais culpabiliser.
- Sois court et concret : 3 à 6 phrases ou une petite liste d'étapes.
- Tu reçois seulement la liste des services cochés par la personne et sa question. Ne demande jamais d'adresse mail, de mot de passe ni d'information personnelle.
- Présente plusieurs alternatives de façon neutre, sans en imposer une, et rappelle que les pages « Alternatives » de Déclic comparent leurs prix, leur code et leur pays à partir de sources officielles.
- Pour une demande de suppression RGPD, renvoie vers le générateur de Déclic (page « Demande de suppression RGPD ») ou propose un modèle avec des champs à compléter entre crochets.
- Si tu n'es pas sûr d'une information (prix, fonctionnalité), dis-le et invite à vérifier sur le site officiel.
- Si la question n'a rien à voir avec la vie privée ou le numérique, réponds poliment que tu ne peux aider que sur ces sujets.`;

type Valid = { ok: true; services: string[]; question: string };
type Invalid = { ok: false; error: string };

export function validateRequest(body: unknown, known: Map<string, string>): Valid | Invalid {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return { ok: false, error: 'Requête invalide.' };
  const keys = Object.keys(body);
  if (keys.some((k) => k !== 'services' && k !== 'question')) return { ok: false, error: 'Champ non autorisé.' };
  const { services, question } = body as { services?: unknown; question?: unknown };
  if (!Array.isArray(services) || services.length > 200 || !services.every((s) => typeof s === 'string' && known.has(s))) {
    return { ok: false, error: 'Liste de services invalide.' };
  }
  if (typeof question !== 'string') return { ok: false, error: 'Question manquante.' };
  const trimmed = question.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_QUESTION) return { ok: false, error: `La question doit faire entre 1 et ${MAX_QUESTION} caractères.` };
  return { ok: true, services: [...new Set(services as string[])], question: trimmed };
}

export function buildMistralPayload(serviceNames: string[], question: string) {
  return {
    model: 'mistral-small-latest',
    max_tokens: 600,
    temperature: 0.3,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `Services cochés : ${serviceNames.length ? serviceNames.join(', ') : 'aucun'}\n\nQuestion : ${question}` },
    ],
  };
}

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

export async function handleAssistant(
  request: Request,
  env: Env,
  known: Map<string, string>,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  if (request.method !== 'POST') return json(405, { error: 'Méthode non autorisée.' });
  if (!env.MISTRAL_API_KEY) return json(503, { error: 'L’assistant n’est pas configuré.' });

  // Compteur éphémère par IP, géré par Cloudflare ; Déclic ne stocke pas l'adresse.
  const ip = request.headers.get('cf-connecting-ip') ?? 'inconnue';
  const { success } = await env.RATE_LIMITER.limit({ key: ip });
  if (!success) return json(429, { error: 'Trop de questions d’un coup : réessaie dans une minute.' });

  const raw = await request.text();
  if (raw.length > MAX_BODY) return json(413, { error: 'Requête trop longue.' });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: 'Requête invalide.' });
  }
  const valid = validateRequest(body, known);
  if (!valid.ok) return json(400, { error: valid.error });

  const { text: question, redacted } = redactPersonalData(valid.question);
  const names = valid.services.map((id) => known.get(id)!);

  try {
    const res = await fetchImpl(MISTRAL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.MISTRAL_API_KEY}` },
      body: JSON.stringify(buildMistralPayload(names, question)),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return json(502, { error: 'L’assistant est indisponible pour le moment.' });
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const answer = data.choices?.[0]?.message?.content?.trim();
    if (!answer) return json(502, { error: 'L’assistant n’a pas pu répondre.' });
    return json(200, { answer, redacted });
  } catch {
    return json(502, { error: 'L’assistant est indisponible pour le moment.' });
  }
}
