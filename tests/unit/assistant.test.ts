import { describe, expect, it, vi } from 'vitest';
import { redactPersonalData } from '../../src/lib/assistant/redact';
import { buildMistralPayload, handleAssistant, validateRequest, MAX_QUESTION } from '../../worker/assistant';

const KNOWN = new Map([
  ['gmail', 'Gmail'],
  ['chrome', 'Chrome'],
]);

describe('masquage des données personnelles', () => {
  it('masque adresses mail et numéros de téléphone', () => {
    const r = redactPersonalData('Mon mail est camille.martin@example.org, appelle-moi au 06 12 34 56 78 ou +33 6 12 34 56 78.');
    expect(r.text).toBe('Mon mail est [adresse masquée], appelle-moi au [numéro masqué] ou [numéro masqué].');
    expect(r.redacted).toBe(true);
  });

  it('laisse intact un texte sans donnée personnelle', () => {
    const r = redactPersonalData('Comment exporter mes photos de Google Photos en 2026 ?');
    expect(r).toEqual({ text: 'Comment exporter mes photos de Google Photos en 2026 ?', redacted: false });
  });
});

describe('validation des requêtes', () => {
  it('accepte une liste de services connus et une question', () => {
    expect(validateRequest({ services: ['gmail'], question: '  Par quoi remplacer Gmail ?  ' }, KNOWN)).toEqual({
      ok: true,
      services: ['gmail'],
      question: 'Par quoi remplacer Gmail ?',
    });
  });

  it('refuse tout champ en plus (jamais autre chose que services et question)', () => {
    expect(validateRequest({ services: ['gmail'], question: 'Salut', email: 'a@b.c' }, KNOWN).ok).toBe(false);
  });

  it('refuse un service inconnu, une question vide ou trop longue', () => {
    expect(validateRequest({ services: ['inconnu'], question: 'Salut' }, KNOWN).ok).toBe(false);
    expect(validateRequest({ services: [], question: '   ' }, KNOWN).ok).toBe(false);
    expect(validateRequest({ services: [], question: 'x'.repeat(MAX_QUESTION + 1) }, KNOWN).ok).toBe(false);
    expect(validateRequest('pas un objet', KNOWN).ok).toBe(false);
  });
});

describe('message envoyé à Mistral', () => {
  it('contient seulement les noms des services et la question, avec le prompt système', () => {
    const payload = buildMistralPayload(['Gmail', 'Chrome'], 'Par quoi remplacer Gmail ?');
    expect(payload.model).toBe('mistral-small-latest');
    expect(payload.messages).toHaveLength(2);
    expect(payload.messages[0]!.role).toBe('system');
    expect(payload.messages[1]).toEqual({ role: 'user', content: 'Services cochés : Gmail, Chrome\n\nQuestion : Par quoi remplacer Gmail ?' });
  });
});

describe('fonction serveur', () => {
  const env = (limit = true) => ({
    MISTRAL_API_KEY: 'cle-de-test',
    RATE_LIMITER: { limit: vi.fn(async () => ({ success: limit })) },
  });
  const post = (body: unknown) =>
    new Request('https://declic.example/api/assistant', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.7' },
      body: JSON.stringify(body),
    });
  const mistralOk = () =>
    vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: 'Essaie Proton Mail ou Tuta.' } }] }), { status: 200 }));

  it('répond avec la réponse de Mistral, après avoir masqué les données personnelles', async () => {
    const fetchMock = mistralOk();
    const res = await handleAssistant(post({ services: ['gmail'], question: 'Je suis a@b.fr, que faire ?' }), env(), KNOWN, fetchMock);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ answer: 'Essaie Proton Mail ou Tuta.', redacted: true });
    const sent = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(sent.messages[1].content).toContain('[adresse masquée]');
    expect(JSON.stringify(sent)).not.toContain('a@b.fr');
    expect((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].headers).toMatchObject({ Authorization: 'Bearer cle-de-test' });
  });

  it('limite le débit (429) sans appeler Mistral', async () => {
    const fetchMock = mistralOk();
    const res = await handleAssistant(post({ services: [], question: 'Salut' }), env(false), KNOWN, fetchMock);
    expect(res.status).toBe(429);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuse une méthode autre que POST et une requête invalide', async () => {
    expect((await handleAssistant(new Request('https://declic.example/api/assistant'), env(), KNOWN, mistralOk())).status).toBe(405);
    expect((await handleAssistant(post({ services: ['inconnu'], question: 'x' }), env(), KNOWN, mistralOk())).status).toBe(400);
  });

  it('renvoie une erreur claire si la clé manque ou si Mistral échoue', async () => {
    const noKey = { ...env(), MISTRAL_API_KEY: '' };
    expect((await handleAssistant(post({ services: [], question: 'Salut' }), noKey, KNOWN, mistralOk())).status).toBe(503);
    const failing = vi.fn(async () => new Response('erreur', { status: 500 }));
    expect((await handleAssistant(post({ services: [], question: 'Salut' }), env(), KNOWN, failing)).status).toBe(502);
  });
});

describe('aucun journal côté serveur', () => {
  it('le code de l’assistant n’écrit jamais dans la console', async () => {
    const { readFile } = await import('node:fs/promises');
    for (const f of ['worker/assistant.ts', 'worker/index.ts', 'src/lib/assistant/redact.ts']) {
      expect(await readFile(f, 'utf8'), f).not.toMatch(/console\./);
    }
  });
});
