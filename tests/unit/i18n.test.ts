import { describe, expect, it } from 'vitest';
import { EN_READY, alternatePath, langOf, localizedPath } from '../../src/i18n/routes';
import { englishRedirect } from '../../src/i18n/redirect';

describe('routes FR ↔ EN', () => {
  it('reconnaît la langue d’une adresse', () => {
    expect(langOf('/')).toBe('fr');
    expect(langOf('/alternatives/gmail')).toBe('fr');
    expect(langOf('/en')).toBe('en');
    expect(langOf('/en/alternatives/gmail')).toBe('en');
    expect(langOf('/english-tea')).toBe('fr');
    // Adresses telles qu'Astro les voit au build (format « fichier ») ou avec barre finale.
    expect(langOf('/en.html')).toBe('en');
    expect(langOf('/en/about.html')).toBe('en');
    expect(langOf('/en/')).toBe('en');
    expect(alternatePath('/en.html')).toBe('/');
    expect(alternatePath('/nos-criteres.html')).toBe('/en/our-criteria');
    expect(alternatePath('/index.html')).toBe('/en');
  });
  it('traduit les chemins dans les deux sens, pages de texte comprises', () => {
    expect(alternatePath('/')).toBe('/en');
    expect(alternatePath('/en')).toBe('/');
    expect(alternatePath('/alternatives/gmail')).toBe('/en/alternatives/gmail');
    expect(alternatePath('/en/alternatives/gmail')).toBe('/alternatives/gmail');
    expect(alternatePath('/nos-criteres')).toBe('/en/our-criteria');
    expect(alternatePath('/en/our-criteria')).toBe('/nos-criteres');
    expect(alternatePath('/guides/gmail-vers-proton-mail')).toBe('/en/guides/gmail-vers-proton-mail');
  });
  it('construit un lien interne dans une langue donnée (page pas encore traduite : version française)', () => {
    EN_READY.push('/bilan');
    expect(localizedPath('/bilan', 'en')).toBe('/en/check-up');
    expect(localizedPath('/page-non-traduite', 'en')).toBe('/page-non-traduite');
    expect(localizedPath('/bilan', 'fr')).toBe('/bilan');
    expect(localizedPath('/', 'en')).toBe('/en');
  });
});

describe('redirection automatique vers l’anglais', () => {
  const req = (path: string, headers: Record<string, string> = {}, method = 'GET') => new Request(`https://gafout.com${path}`, { method, headers });
  const ready = (p: string) => ['/en', '/en/alternatives/gmail'].includes(p);
  it('redirige un visiteur anglophone qui arrive de l’extérieur', async () => {
    const res = (await englishRedirect(req('/alternatives/gmail', { 'accept-language': 'en-US,en;q=0.9' }), ready))!;
    expect(res.status).toBe(302);
    for (const site of ['cross-site', 'none'])
      expect((await englishRedirect(req('/', { 'accept-language': 'en', 'sec-fetch-site': site }), ready))?.status, site).toBe(302);
    expect(res.headers.get('location')).toBe('/en/alternatives/gmail');
    expect(res.headers.get('vary')).toBe('Accept-Language');
  });
  it('ne redirige pas : francophone, robot, lien interne (choix FR respecté), page non traduite, fichier, POST', async () => {
    expect(await englishRedirect(req('/', { 'accept-language': 'fr-FR,fr;q=0.9,en;q=0.8' }), ready)).toBeNull();
    expect(await englishRedirect(req('/'), ready)).toBeNull();
    // Le site envoie Referrer-Policy: no-referrer : un clic interne n'a PAS de Referer, seulement Sec-Fetch-Site.
    expect(await englishRedirect(req('/', { 'accept-language': 'en', 'sec-fetch-site': 'same-origin' }), ready)).toBeNull();
    expect(await englishRedirect(req('/', { 'accept-language': 'en', referer: 'https://gafout.com/en' }), ready)).toBeNull();
    expect(await englishRedirect(req('/nos-criteres', { 'accept-language': 'en' }), ready)).toBeNull();
    expect(await englishRedirect(req('/favicon.ico', { 'accept-language': 'en' }), ready)).toBeNull();
    expect(await englishRedirect(req('/', { 'accept-language': 'en' }, 'POST'), ready)).toBeNull();
    expect(await englishRedirect(req('/en', { 'accept-language': 'en' }), ready)).toBeNull();
  });
  it('choisit la langue préférée selon l’ordre et les poids', async () => {
    expect((await englishRedirect(req('/', { 'accept-language': 'de-DE,en;q=0.8,fr;q=0.5' }), ready))?.status).toBe(302);
    expect(await englishRedirect(req('/', { 'accept-language': 'en;q=0.5,fr;q=0.9' }), ready)).toBeNull();
    expect(await englishRedirect(req('/', { 'accept-language': 'de-DE' }), ready)).toBeNull();
  });
});

describe('chaque page française a sa version anglaise', () => {
  it('toute page de src/pages (hors /en, API, 404) a un fichier anglais et figure dans EN_READY', async () => {
    const { readdirSync, existsSync } = await import('node:fs');
    const { join } = await import('node:path');
    const { alternatePath, EN_READY } = await import('../../src/i18n/routes');
    const root = join(process.cwd(), 'src/pages');
    const pages = readdirSync(root).filter((f) => f.endsWith('.astro') && f !== '404.astro' && f !== 'index.astro');
    for (const f of pages) {
      const fr = `/${f.replace(/\.astro$/, '')}`;
      const en = alternatePath(fr);
      expect(existsSync(join(root, `${en}.astro`)), `${fr} → ${en}`).toBe(true);
      expect(EN_READY.some((r) => fr === r || fr.startsWith(`${r}/`)), `${fr} dans EN_READY`).toBe(true);
    }
    for (const dir of ['alternatives', 'guides']) {
      for (const f of readdirSync(join(root, dir))) expect(existsSync(join(root, 'en', dir, f)), `${dir}/${f}`).toBe(true);
    }
  });
});
