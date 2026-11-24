// Affiche les suggestions anonymes reçues (stockées dans Cloudflare KV), pour le tri hebdomadaire.
// Usage : npm run suggestions        (il faut être connecté : npx wrangler login)
// Option : npm run suggestions -- --supprimer   efface les suggestions affichées une fois traitées.
import { execFileSync } from 'node:child_process';

const wrangler = (...args) => execFileSync('npx', ['wrangler', ...args, '--binding', 'SUGGESTIONS', '--remote'], { encoding: 'utf8' });
const keys = JSON.parse(wrangler('kv', 'key', 'list')).map((k) => k.name).sort();
if (!keys.length) {
  console.log('Aucune suggestion pour le moment.');
  process.exit(0);
}
for (const key of keys) {
  const s = JSON.parse(wrangler('kv', 'key', 'get', key));
  console.log(`\n— ${s.date} · ${s.name}${s.url ? ` · ${s.url}` : ''}${s.replaces ? ` · remplace ${s.replaces}` : ''}`);
  if (s.why) console.log(`  ${s.why.replace(/\n/g, '\n  ')}`);
  if (process.argv.includes('--supprimer')) wrangler('kv', 'key', 'delete', key);
}
console.log(`\n${keys.length} suggestion(s)${process.argv.includes('--supprimer') ? ', effacées après lecture' : ''}.`);
