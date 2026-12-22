# Gafout

Quitte les GAFAM à ton rythme : fais l'inventaire de tes services, découvre des alternatives
respectueuses de ta vie privée, suis des guides de migration pas à pas et envoie tes demandes
de suppression RGPD. Gratuit, open source, aucune donnée collectée.

Projet étudiant. Licence : [AGPL-3.0](LICENSE).

**Contribuer :** propose une alternative avec le [formulaire anonyme](https://gafout.com/suggerer-une-alternative)
ou par pull request sur `src/data/alternatives.json` : tout est expliqué dans [CONTRIBUTING.md](CONTRIBUTING.md)
(en anglais, résumé en français).

## Démarrer

Prérequis : Node.js 22.23.4 ou plus récent (voir `.nvmrc`).

```bash
npm install
npm run dev        # site en local sur http://localhost:4321
```

## Commandes

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Construit le site statique dans `dist/` |
| `npm run preview` | Sert la version construite |
| `npm run check` | Vérifie les types (TypeScript + Astro) |
| `npm test` | Tests de logique et du site construit (Vitest), après `npm run build` |
| `npm run test:e2e` | Tests de parcours dans un vrai navigateur (Playwright) |

## Mise en ligne (Cloudflare Workers)

Le site est 100 % statique (`dist/`), servi par Cloudflare Workers. Configuration : `wrangler.jsonc`,
en-têtes de sécurité : `public/_headers`. Ni journaux ni télémétrie ne sont activés.

1. Crée un compte Cloudflare (gratuit), puis connecte-toi : `npx wrangler login`.
2. Déploie : `npm run deploy`. Wrangler affiche l'adresse publique (`gafout.<ton-compte>.workers.dev`).
3. Bouton « Offre-moi un café » : ajoute `PUBLIC_DONATION_URL=https://…` (ta page de don) à la commande de build ;
   sans cette variable, le bouton n’apparaît pas.
4. L’adresse officielle est https://gafout.com (dans `astro.config.mjs`) : liens canoniques, sitemap et
   `llms.txt` pointent dessus. Pour un aperçu ailleurs, surcharge-la avec `PUBLIC_SITE_URL`.

Tu peux aussi connecter le dépôt GitHub dans le tableau de bord Cloudflare (Workers & Pages →
Créer → Importer un dépôt) avec la commande de build `npm run build`.

## Documentation du projet

- `CLAUDE.md` : cahier des charges (produit, direction artistique, pages, SEO).
- `CONTRIBUTING.md` : proposer une alternative ou du code.
- `docs/visibilite.md` : textes et canaux pour faire connaître le site.
