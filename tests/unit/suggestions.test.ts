import { describe, expect, it } from 'vitest';
import { handleSuggestion, SUCCESS_PATH, FORM_PATH } from '../../src/lib/suggestions/handle';

type Stored = { key: string; value: string; ttl?: number };
function env(limitOk = true) {
  const stored: Stored[] = [];
  return {
    stored,
    env: {
      SUGGESTIONS: { put: async (key: string, value: string, o?: { expirationTtl?: number }) => void stored.push({ key, value, ttl: o?.expirationTtl }) },
      LIMITER: { limit: async () => ({ success: limitOk }) },
    },
  };
}
const post = (fields: Record<string, string>, headers: Record<string, string> = {}) =>
  new Request('https://gafout.com/api/suggestion', { method: 'POST', body: new URLSearchParams(fields), headers: { 'cf-connecting-ip': '203.0.113.7', 'user-agent': 'Test', ...headers } });
const NOW = new Date('2026-11-24T15:42:00Z');

describe('suggestions anonymes', () => {
  it('enregistre une suggestion valide, sans IP ni navigateur, avec la date du jour seulement, puis redirige', async () => {
    const { env: e, stored } = env();
    const res = await handleSuggestion(post({ name: 'Mon appli', url: 'https://exemple.org', replaces: 'gmail', why: 'Libre et européenne' }), e, NOW);
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe(SUCCESS_PATH);
    expect(stored).toHaveLength(1);
    const v = JSON.parse(stored[0]!.value);
    expect(v).toEqual({ name: 'Mon appli', url: 'https://exemple.org', replaces: 'gmail', why: 'Libre et européenne', date: '2026-11-24' });
    expect(stored[0]!.value).not.toContain('203.0.113.7');
    expect(stored[0]!.value).not.toContain('Test');
    expect(stored[0]!.key).toMatch(/^2026-11-24-/);
    expect(stored[0]!.ttl).toBeGreaterThan(0);
  });

  it('le nom seul suffit', async () => {
    const { env: e, stored } = env();
    const res = await handleSuggestion(post({ name: 'Mon appli' }), e, NOW);
    expect(res.headers.get('location')).toBe(SUCCESS_PATH);
    expect(JSON.parse(stored[0]!.value)).toEqual({ name: 'Mon appli', url: '', replaces: '', why: '', date: '2026-11-24' });
  });

  it('refuse un nom manquant, une adresse non https, un service inconnu ou un texte trop long', async () => {
    const cases: Record<string, string>[] = [{ name: '' }, { name: 'A', url: 'http://x.org' }, { name: 'Appli', url: 'javascript:alert(1)' }, { name: 'Appli', replaces: 'nimporte' }, { name: 'Appli', why: 'x'.repeat(1001) }, { name: 'x'.repeat(81) }];
    for (const fields of cases) {
      const { env: e, stored } = env();
      const res = await handleSuggestion(post(fields), e, NOW);
      expect(res.headers.get('location'), JSON.stringify(fields)).toBe(`${FORM_PATH}#erreur`);
      expect(stored).toHaveLength(0);
    }
  });

  it('ignore en silence les robots qui remplissent le champ piège', async () => {
    const { env: e, stored } = env();
    const res = await handleSuggestion(post({ name: 'Spam', site_web: 'http://spam' }), e, NOW);
    expect(res.headers.get('location')).toBe(SUCCESS_PATH);
    expect(stored).toHaveLength(0);
  });

  it('limite les envois répétés', async () => {
    const { env: e, stored } = env(false);
    const res = await handleSuggestion(post({ name: 'Appli' }), e, NOW);
    expect(res.headers.get('location')).toBe(`${FORM_PATH}#trop`);
    expect(stored).toHaveLength(0);
  });

  it('refuse les autres méthodes et les envois trop gros', async () => {
    const { env: e } = env();
    expect((await handleSuggestion(new Request('https://gafout.com/api/suggestion'), e, NOW)).status).toBe(405);
    const big = post({ name: 'A', why: 'x'.repeat(20000) }, { 'content-length': '20030' });
    expect((await handleSuggestion(big, e, NOW)).status).toBe(413);
  });

  it('redirige vers « indisponible » si le stockage n’est pas configuré', async () => {
    const res = await handleSuggestion(post({ name: 'Appli' }), {}, NOW);
    expect(res.headers.get('location')).toBe(`${FORM_PATH}#indisponible`);
  });
});
