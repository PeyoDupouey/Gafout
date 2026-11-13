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

## Documentation du projet

- `CLAUDE.md` : cahier des charges (produit, direction artistique, pages, SEO).
- `docs/superpowers/specs/` : document de conception et décisions.
- `docs/superpowers/plans/` : plan d'implémentation.
