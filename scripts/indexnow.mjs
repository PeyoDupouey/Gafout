/**
 * Après une mise en ligne : `npm run indexnow` envoie les adresses du sitemap publié à IndexNow.
 * La clé est le nom du fichier public/<32 caractères hexadécimaux>.txt.
 */
import { readdirSync } from 'node:fs';
import { indexNowPayload, urlsFromSitemap } from './lib/indexnow.mjs';

const site = process.env.PUBLIC_SITE_URL ?? 'https://gafout.com';
const keyFile = readdirSync(new URL('../public/', import.meta.url)).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) throw new Error('Clé IndexNow introuvable dans public/');
const key = keyFile.slice(0, -4);

const xml = await (await fetch(`${site}/sitemap-0.xml`)).text();
const payload = indexNowPayload(urlsFromSitemap(xml), site, key);
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
});
// 200 = reçu ; 202 = reçu, clé en cours de vérification (premier envoi).
console.log(`IndexNow : ${payload.urlList.length} adresses envoyées → HTTP ${res.status}`);
if (!res.ok) process.exitCode = 1;
