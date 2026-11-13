// @ts-check
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

// Le domaine définitif n'est pas encore choisi : on le passe par variable d'environnement.
const site = process.env.PUBLIC_SITE_URL ?? 'https://declic.example';

export default defineConfig({
  site,
  output: 'static',
  integrations: [preact(), mdx(), sitemap()],
  // CSS intégré dans chaque page : une requête de moins avant l'affichage (LCP).
  build: { inlineStylesheets: 'always' },
});
