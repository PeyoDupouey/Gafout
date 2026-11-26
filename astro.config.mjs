// @ts-check
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { readFileSync } from 'node:fs';
import { sitemapItem } from './src/lib/seo/sitemap.ts';

// Date de vérification de chaque alternative : « lastmod » de sa fiche dans le sitemap.
const VERIFIED = Object.fromEntries(
  JSON.parse(readFileSync(new URL('./src/data/alternatives.json', import.meta.url), 'utf8')).map((/** @type {{ id: string; verifiedAt: string }} */ a) => [a.id, a.verifiedAt]),
);

// Le domaine définitif n'est pas encore choisi : on le passe par variable d'environnement.
// Adresse officielle (surchargeable par PUBLIC_SITE_URL, ex. pour un aperçu).
const site = process.env.PUBLIC_SITE_URL ?? 'https://gafout.com';

// Pages internes ou en noindex, jamais listées dans le sitemap.
const INTERNAL_PAGES = ['/mentions-legales', '/suggestion-envoyee', '/en/legal-notice', '/en/suggestion-sent'];

export default defineConfig({
  site,
  output: 'static',
  // Adresses sans barre finale (/alternatives/gmail), comme tous les liens internes : sans ça,
  // Cloudflare redirigeait chaque clic vers /alternatives/gmail/ (une requête de plus).
  trailingSlash: 'never',
  integrations: [
    preact(),
    mdx(),
    sitemap({
      filter: (page) => !INTERNAL_PAGES.some((p) => new URL(page).pathname === p),
      // Versions FR / EN (hreflang) et date de vérification des fiches : src/lib/seo/sitemap.ts.
      serialize: (item) => sitemapItem(item, VERIFIED),
    }),
  ],
  // CSS intégré dans chaque page : une requête de moins avant l'affichage (LCP).
  build: { inlineStylesheets: 'always', format: 'file' },
  // Les logos restent des fichiers à part (mis en cache) au lieu d'être intégrés dans le HTML.
  vite: { build: { assetsInlineLimit: 0 } },
  // Politique de sécurité du contenu : Astro calcule l'empreinte (hash) de chaque script et
  // style de la page ; tout le reste est bloqué. Seul notre propre domaine est autorisé.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "form-action 'self'",
        "base-uri 'self'",
        "object-src 'none'",
      ],
    },
  },
});
