// Vérifie que les sources citées (alternatives, services, contacts RGPD, faits) répondent encore.
// Lecture seule : n'écrit rien dans les données. Usage : npm run check:sources
// Affiche les liens en erreur (4xx/5xx/injoignables) ; un site qui bloque les robots (403/429) est signalé à part.
import { readFile } from 'node:fs/promises';

const read = async (f) => JSON.parse(await readFile(new URL(`../src/data/${f}`, import.meta.url), 'utf8'));
const [alternatives, services, records] = await Promise.all([read('alternatives.json'), read('services.json'), read('records.json')]);

const urls = new Map(); // url → où elle est citée
const add = (url, where) => {
  if (typeof url !== 'string' || !/^https?:/.test(url)) return;
  if (!urls.has(url)) urls.set(url, new Set());
  urls.get(url).add(where);
};
for (const a of alternatives) {
  for (const s of a.sources ?? []) add(s, `alternative ${a.id}`);
  for (const s of a.ecology?.sources ?? []) add(s, `écologie ${a.id}`);
  for (const c of a.caveats ?? []) for (const s of c.sources ?? []) add(s, `réserve ${a.id}`);
}
for (const s of services) {
  add(s.gdpr?.source, `RGPD ${s.id}`);
  if (s.gdpr?.channel === 'form') add(s.gdpr?.target, `formulaire RGPD ${s.id}`);
}
(function walk(node, where) {
  if (Array.isArray(node)) return node.forEach((n) => walk(n, where));
  if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if ((k === 'sources' || k === 'source') && v) [].concat(v).forEach((u) => add(u, `fait ${where}`));
      else walk(v, k.length < 30 ? k : where);
    }
  }
})(records, 'records');

async function check(url) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(url, { method, redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Mozilla/5.0 (verification des sources Gafout)' } });
      if (res.ok) return { ok: true, status: res.status };
      if (method === 'GET') return { ok: false, status: res.status };
    } catch (e) {
      if (method === 'GET') return { ok: false, status: e.name === 'TimeoutError' ? 'délai dépassé' : 'injoignable' };
    }
  }
}

const list = [...urls.keys()];
const results = [];
for (let i = 0; i < list.length; i += 8) {
  const batch = list.slice(i, i + 8);
  results.push(...(await Promise.all(batch.map(async (u) => ({ url: u, ...(await check(u)) })))));
}
// « injoignable » ou délai dépassé : souvent le réseau de l'environnement (pare-feu), pas le site.
const unreachable = results.filter((r) => !r.ok && typeof r.status === 'string');
const blocked = results.filter((r) => !r.ok && [401, 403, 429].includes(r.status));
const broken = results.filter((r) => !r.ok && !blocked.includes(r) && !unreachable.includes(r));
const line = (r) => `  [${r.status}] ${r.url}\n        ↳ ${[...urls.get(r.url)].join(', ')}`;
const ok = results.filter((r) => r.ok).length;
console.log(`${results.length} sources : ${ok} OK, ${broken.length} en erreur, ${blocked.length} refusées aux robots, ${unreachable.length} injoignables d'ici.`);
if (broken.length) console.log(`\n${broken.length} en erreur (à revérifier) :\n${broken.map(line).join('\n')}`);
if (unreachable.length) console.log(`\n${unreachable.length} injoignables depuis cet environnement (réseau ?) :\n${unreachable.map((r) => `  ${r.url}`).join('\n')}`);
if (blocked.length) console.log(`\n${blocked.length} refusées aux robots (vérifier à la main si besoin) :\n${blocked.map(line).join('\n')}`);
