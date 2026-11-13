# Déclic — document de conception

Date : 13 novembre 2026 · Statut : à approuver
Référence produit : `CLAUDE.md` (sections 1 à 6). Ce document ne la répète pas : il fixe
les décisions qu'elle laisse ouvertes. Les décisions marquées **(choix Claude)** ont été
prises sans validation explicite, à la demande du porteur de projet (« fais les meilleurs
choix ») ; elles sont toutes réversibles.

## 1. Intention

Aider des non-experts à quitter les GAFAM, sans culpabiliser, sans collecter quoi que ce
soit. Projet étudiant présenté en janvier 2027 : le site doit être **en ligne, crédible et
démontrable de bout en bout** (accueil → bilan → alternative → guide → demande RGPD).

### Objectifs
- Parcours complet utilisable sans compte ni IA, sur mobile comme sur ordinateur.
- Contenu factuel et sourcé pour les 15 services de départ.
- Lighthouse ≥ 95 partout, accessibilité 100, LCP < 1,5 s mobile.

### Non-objectifs (V1)
- Imports (mbox, Microsoft Graph, gestionnaires de mots de passe), Have I Been Pwned.
- Comptes, synchronisation entre appareils, mesure d'audience.
- Traduction (français uniquement).

### Anti-objectifs (échec même si « ça marche »)
- Une seule requête vers Google/Meta/Amazon depuis le site.
- Un chiffre, un avis ou une caractéristique d'alternative non sourcé présenté comme réel.
- Un ton qui culpabilise (« Tu donnes toutes tes données à Google ! »).
- L'agent IA qui reçoit autre chose que des identifiants de services et une question.

## 2. Score de dépendance (décidé avec le porteur)

- Chaque service a un `weight` entier de 1 à 3 et une `weightReason` (une phrase) dans
  `services.json`. Barème publié sur `/comment-on-calcule-ton-score`, lié sous la jauge.
- L'inventaire propose trois états par service : « Je l'utilise », « Je l'ai déjà quitté »,
  ou rien.
- Chaque service inventorié a un statut : `todo` (À faire), `in_progress` (En cours),
  `migrated` (Migré). « Je l'utilise » → `todo` ; « Je l'ai déjà quitté » → `migrated`.
- **Score = Σ poids (todo + in_progress) ÷ Σ poids (tous les services inventoriés)**,
  arrondi à l'entier, en %. `in_progress` compte encore comme utilisé. Inventaire vide →
  pas de score (`null`), l'interface invite à cocher.
- Cartes du tableau de bord : « Services GAFAM » = nombre de services inventoriés ;
  « À remplacer » = todo + in_progress ; « Déjà migrés » = migrated.
- Action de chaque ligne « Service → alternative recommandée » **(choix Claude)** :
  `todo` → « Commencer le guide » ; `in_progress` → « Continuer le guide » ;
  `migrated` → pastille « Migré » + « Demande de suppression RGPD » (on supprime l'ancien
  compte une fois la migration faite, jamais avant).
- Sans JavaScript, `/bilan` affiche un message `<noscript>` et renvoie vers /alternatives.

Barème initial **(choix Claude, justifications à publier)** :

| Service | Poids | Raison |
|---|---|---|
| Gmail | 3 | Sert à récupérer presque tous tes autres comptes |
| Android / Play Store | 3 | Le système entier de ton téléphone |
| Google Drive | 2 | Tes fichiers personnels et administratifs |
| Google Photos | 2 | Tes photos, souvent géolocalisées |
| Google Maps | 2 | Tes déplacements |
| Chrome | 2 | Tout ton historique de navigation |
| WhatsApp | 2 | Ton carnet d'adresses et tes groupes |
| Facebook | 2 | Ton réseau social et ton historique |
| Alexa | 2 | Un micro chez toi |
| Google Agenda | 1 | Ton emploi du temps |
| Google Docs | 1 | Tes documents de travail |
| YouTube | 1 | Tes goûts et ton historique de visionnage |
| Instagram | 1 | Tes photos publiées et tes abonnements |
| Messenger | 1 | Tes conversations privées Facebook |
| Amazon | 1 | Tes achats |

## 3. Approches envisagées

| Approche | Pour | Contre | Verdict |
|---|---|---|---|
| **A. Astro statique + îlots Preact + Cloudflare Workers (assets statiques + une route `/api/assistant`)** | HTML pur sur les pages de contenu, îlots légers (Preact ≈ 4 Ko), limitation de débit native (binding `ratelimits`) sans base ni journal, gratuit | Compte Cloudflare nécessaire | **Retenue (choix Claude)** |
| B. Astro + îlots en TypeScript sans framework | Zéro dépendance UI | Le bilan (états, filtres, onglets) devient du code DOM difficile à tester et à expliquer | Écartée |
| C. Netlify + fonction | Simple | Limitation de débit sans stockage peu fiable → il faudrait un service tiers ou des journaux | Écartée |

La spec citait « Netlify ou Cloudflare Pages » ; Cloudflare Workers avec assets statiques
est la forme actuelle recommandée par Cloudflare pour un site statique + une fonction.

## 4. Architecture

```
src/
  data/            services.json, alternatives.json, categories.json (données sourcées)
  content.config.ts  collections Astro validées par schéma (zod) au build
  content/guides/  guides MDX
  lib/
    core/          types partagés (ServiceId, Inventory, EntryStatus…)
    sources/       sources d'entrée → Inventory. V1 : manual.ts. V2 : mbox.ts, graph.ts…
    analysis/      score.ts, summary.ts : ne connaissent QUE Inventory + catalogue
    storage/       local.ts (localStorage versionné, tolérant aux erreurs)
    export/        csv.ts
    gdpr/          request.ts (lettre article 17)
    seo/           jsonld.ts, meta.ts
  styles/          tokens.css, base.css, components.css
  components/      ui/ (Button, Eyebrow, StatusPill, Field, Card…), illustrations/, layout/
  islands/         bilan/ (Preact), gdpr/ (Preact), assistant/ (Preact)
  pages/           routes en français
worker/            index.ts (routage), assistant.ts (logique pure testable)
tests/unit, tests/e2e
```

Règle de séparation V2 : `analysis/*` ne prend jamais de source en paramètre, seulement un
`Inventory`. Chaque entrée porte `origin: 'manual'` pour que la V2 puisse en ajouter
d'autres sans toucher à l'analyse.

### Modèle de données (résumé)
- `Service` : `id` (slug), `name`, `company` (`google|meta|amazon`), `category`, `weight`,
  `weightReason`, `alternatives` (ids, ordre = recommandation), `gdpr` (`channel`:
  `form|email`, `target`, `source`, `verifiedAt`).
- `Alternative` : `id`, `name`, `url`, `replaces` (ids de services), `pricing`
  (`free|freemium|paid` + `priceNote`), `openSource` (bool), `hostingCountry` (code ISO ou
  `self-hosted`), `summary`, `sources` (liste d'URL), `verifiedAt` (AAAA-MM-JJ).
- `Guide` (MDX, frontmatter) : `from` (service), `to` (alternative), `durationMinutes`
  (estimation affichée « environ »), `difficulty`, `updatedAt`, `sources`, `steps`.
- `Inventory` : `{ version: 1, entries: Record<ServiceId, { status, origin, updatedAt }> }`.

### Stockage
Clé `declic:v1` dans localStorage. Lecture validée : données corrompues ou d'une version
inconnue → inventaire vide, sans planter. Écriture dans `try/catch` (navigation privée,
quota). Les champs personnels du générateur RGPD (nom, adresse du compte) ne sont
**jamais** enregistrés, seulement gardés en mémoire **(choix Claude)**.

### Export CSV **(choix Claude)**
Séparateur `;`, BOM UTF-8 (ouverture correcte dans Excel français), colonnes : Service,
Catégorie, Statut, Alternative recommandée, Guide. Échappement des guillemets.

### Agent IA
- Worker `/api/assistant`, POST JSON `{ services: ServiceId[], question: string }`.
- Validation stricte : `services` ⊂ liste blanche du catalogue, `question` ≤ 500
  caractères ; toute adresse mail ou numéro de téléphone détecté dans la question est
  **masqué avant envoi** (`[adresse masquée]`), et l'interface prévient l'utilisateur.
- Mistral `mistral-small-latest`, `max_tokens` 600, prompt système en français.
- Limitation : binding Cloudflare `ratelimits`, 10 requêtes / 60 s par IP (clé éphémère,
  rien n'est stocké par Déclic). `observability` désactivée, aucun `console.log` du contenu.
- Clé `MISTRAL_API_KEY` en secret Cloudflare. Plafond de dépense à régler côté Mistral.
- Interrupteur désactivé par défaut ; activation mémorisée localement ; consentement
  explicite avant la première requête.

### Choix techniques notables **(choix Claude)**
- Versions : Astro 7.4, TypeScript 6 (requis par `@astrojs/check`), Preact 11, Vitest 5,
  `@playwright/test` **1.63.0** (calé sur le Chromium préinstallé), `@axe-core/playwright`.
- Police : `@fontsource-variable/inter-tight` (un seul woff2 variable couvrant 400–800,
  sous-ensemble latin), copié dans `public/fonts/`, un seul preload, `font-display: swap`
  et police de secours ajustée (`size-adjust`) pour éviter le décalage de mise en page.
- FAQ en `<details>/<summary>` : accessibles et sans JS.
- Onglets du bilan : composant ARIA `tablist` ; changement de statut par groupe de 3
  boutons radio (À faire / En cours / Migré).
- Contact : lien vers les issues GitHub du dépôt (pas d'adresse personnelle publiée).
- Ajout d'une 12e catégorie « téléphone » pour Android / Play Store (aucune des 11
  catégories de la spec ne lui correspond).
- Ajout de `/mentions-legales` (obligation légale française pour un site publié).
- URL du site via la variable `PUBLIC_SITE_URL` (domaine pas encore choisi).

### Contenu
- Recherche faite par Claude sur le web, **chaque champ factuel cité** (`sources`,
  `verifiedAt`) ; le porteur relit avant publication. Aucun champ rempli de mémoire.
- 2 à 3 alternatives par service, de préférence européennes et/ou open source.
- 15 guides (un par service, vers l'alternative recommandée). Chaque guide : réponse
  directe, étapes, durée estimée, sources, FAQ, « Mis à jour le ».

## 5. Calendrier (choix Claude)

| Phase | Contenu | Fin visée |
|---|---|---|
| 1 | Fondations : dépôt, outillage, modèle de données, score, stockage | 20 nov. |
| 2 | Design system + accueil + mise en ligne de la première version | 27 nov. |
| 3 | Bilan (inventaire, tableau de bord, export, effacement) | 5 déc. |
| 4 | Contenu + pages /alternatives et /guides | 12 déc. |
| 5 | Générateur RGPD + pages confidentialité, à propos, mentions légales, barème | 16 déc. |
| 6 | SEO/GEO, audit qualité et performance | 19 déc. |
| 7 | Agent IA + revue de sécurité | 9 janv. |

Gel des fonctionnalités le 19 décembre ; l'agent est la seule pièce optionnelle pour la
démo. Mise en ligne dès la phase 2 pour que le référencement démarre tôt.

## 6. Actions du porteur (ce que Claude ne peut pas faire)
- Créer le dépôt GitHub (public, licence) et l'attacher à la session.
- Créer le compte Cloudflare et connecter le dépôt (phase 2).
- Clé API Mistral et plafond de dépense (phase 7).
- Relire le contenu sourcé et la page « à propos » (qui porte le projet).

## 7. Laissé au constructeur
Noms internes des composants, découpage CSS fin, textes de micro-copie non fixés par la
spec (dans le ton : tutoiement, bienveillant).
