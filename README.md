# Déclic

Quitte les GAFAM à ton rythme : fais l'inventaire de tes services, découvre des alternatives
respectueuses de ta vie privée, suis des guides de migration pas à pas et envoie tes demandes
de suppression RGPD. Gratuit, open source, aucune donnée collectée.

Projet étudiant. Licence : [AGPL-3.0](LICENSE).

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
| `npm test` | Tests de logique (Vitest) |
| `npm run test:e2e` | Tests de parcours dans un vrai navigateur (Playwright) |

## Assistant IA en local

L'assistant passe par une fonction serveur (`worker/`) qui appelle l'API Mistral. Pour l'essayer en local :

1. Crée une clé sur la console Mistral, puis un fichier `.dev.vars` (ignoré par git) contenant `MISTRAL_API_KEY=ta-clé`.
   **Avant toute mise en ligne**, désactive dans la console Mistral (Admin → Privacy) l’utilisation des appels API pour
   améliorer leurs services : par défaut, elle peut être active.
2. Lance `npm run dev:full` : le site construit et la fonction tournent ensemble (http://localhost:8787).

Avec `npm run dev`, l'assistant affiche simplement qu'il n'est pas disponible.

## Mise en ligne (Cloudflare Workers)

Le site est 100 % statique (`dist/`), servi par Cloudflare Workers. Configuration : `wrangler.jsonc`,
en-têtes de sécurité : `public/_headers`. Ni journaux ni télémétrie ne sont activés.

1. Crée un compte Cloudflare (gratuit), puis connecte-toi : `npx wrangler login`.
2. Enregistre la clé Mistral comme secret : `npx wrangler secret put MISTRAL_API_KEY`.
3. Déploie : `npm run deploy`. Wrangler affiche l'adresse publique (`declic.<ton-compte>.workers.dev`).
4. Une fois le domaine choisi, construis avec `PUBLIC_SITE_URL=https://ton-domaine npm run deploy`
   pour que les liens canoniques et le sitemap pointent au bon endroit.

Tu peux aussi connecter le dépôt GitHub dans le tableau de bord Cloudflare (Workers & Pages →
Créer → Importer un dépôt) avec la commande de build `npm run build`.

## Documentation du projet

- `CLAUDE.md` : cahier des charges (produit, direction artistique, pages, SEO).
- `docs/superpowers/specs/` : document de conception et décisions.
- `docs/superpowers/plans/` : plan d'implémentation.
