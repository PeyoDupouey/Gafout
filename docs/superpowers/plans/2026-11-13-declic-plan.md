# Déclic — plan d'implémentation

> **Pour l'exécution :** sous-skill requis : superpowers:executing-plans (choisi par le
> porteur : une tâche à la fois, validation entre chaque). Les étapes utilisent des cases
> à cocher (`- [ ]`).

**Objectif :** livrer le site Déclic (V1, mode manuel) en ligne, complet et démontrable
pour janvier 2027.

**Architecture :** Astro en sortie statique ; JavaScript uniquement dans les îlots Preact
(bilan, générateur RGPD, assistant). Logique métier en TypeScript pur dans `src/lib`,
testée avec Vitest, séparée entre sources d'entrée (`sources/`) et analyse (`analysis/`).
Déploiement Cloudflare Workers (assets statiques + route `/api/assistant`).

**Stack :** Node 22.23, Astro 7.4, TypeScript 6, Preact 11, @astrojs/mdx, @astrojs/sitemap,
@astrojs/preact, Vitest 5, @playwright/test 1.63.0, @axe-core/playwright, Wrangler 4.

**Spec :** `CLAUDE.md` (sections 1 à 6) + `docs/superpowers/specs/2026-11-13-declic-design.md`.

**Niveau de détail :** la phase 1 est détaillée étape par étape. Les phases 2 à 7 sont
découpées en tâches (fichiers, interfaces, tests) ; chacune sera détaillée au même niveau
que la phase 1 au moment de la commencer, car elle dépend de ce que la phase précédente
aura réellement produit (noms, données de contenu).

## Contraintes globales

- Aucune requête vers un domaine Google, Meta ou Amazon depuis le site (polices, scripts,
  images, iframes). Aucun CDN tiers, aucune mesure d'audience.
- Aucune donnée envoyée à un serveur, sauf la requête explicite à l'assistant
  (`{ services: ServiceId[], question: string }`, rien d'autre).
- État du bilan dans localStorage, clé `declic:v1`.
- Tout champ factuel d'une alternative est sourcé (`sources`, `verifiedAt`).
- Aucun faux avis, faux chiffre ou `Review`/`AggregateRating` ; les chiffres d'exemple
  portent la mention « Exemple de bilan » ou « Chiffres d'exemple ».
- Copie : français, tutoiement, bienveillante, jamais culpabilisante.
- DA : `CLAUDE.md` section 3, à la lettre (tokens, espacements multiples de 8, aucune
  animation en boucle, `prefers-reduced-motion` coupe toutes les transitions).
- Pages de contenu : zéro JS. Un seul H1 par page, `lang="fr"`.
- Qualité : Lighthouse ≥ 95 sur les 4 axes, accessibilité 100, LCP < 1,5 s mobile.
- Tests : logique en TDD (test d'abord). Commit après chaque tâche verte.

## Points d'attention (non couverts par la spec, testés dans la tâche indiquée)

1. **localStorage indisponible ou corrompu** (navigation privée, quota, JSON cassé,
   ancienne version) → le site fonctionne, bilan vide, aucune erreur. *Tâche 1.4.*
2. **Catalogue modifié après sauvegarde** (service retiré ou renommé) → les identifiants
   inconnus sont ignorés par le score et l'affichage. *Tâches 1.3 et 1.4.*
3. **Parcours clavier seul + lecteur d'écran** sur l'inventaire, les onglets et les
   statuts → tout est atteignable, annoncé, et axe ne remonte aucune violation.
   *Tâche 3.5.*
4. **Adresse mail ou numéro de téléphone tapé dans la question à l'assistant** → masqué
   avant l'envoi et l'utilisateur est prévenu. *Tâche 7.1.*
5. **Mobile 390 px** avec des noms longs (« Android / Play Store → /e/OS ») → aucun
   défilement horizontal, cibles tactiles ≥ 44 px. *Tâches 2.4 et 3.5.*

---

## Phase 1 — Fondations

### Tâche 1.1 : Projet Astro, outillage et tests de fumée

**Fichiers :**
- Créer : `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`,
  `playwright.config.ts`, `.gitignore`, `.nvmrc`, `LICENSE` (AGPL-3.0), `README.md`,
  `src/pages/index.astro` (page temporaire), `tests/unit/smoke.test.ts`,
  `tests/e2e/smoke.spec.ts`
- Modifier : `CLAUDE.md` (ajouter les sections 7 « Skills » et « Méthode » du cahier
  des charges + lien vers le document de conception)

**Interfaces :**
- Produit : scripts npm `dev`, `build`, `preview`, `check` (`astro check`), `test`
  (`vitest run`), `test:e2e` (`playwright test --trace off`).

- [ ] **Étape 1 :** installer les dépendances aux versions de la stack (`npm install`),
  dont `@playwright/test@1.63.0` en version exacte. `astro.config.mjs` : `output: 'static'`,
  `site: process.env.PUBLIC_SITE_URL ?? 'https://declic.example'`, intégrations `preact()`,
  `mdx()`, `sitemap()`. `tsconfig` : `extends: "astro/tsconfigs/strict"`.
- [ ] **Étape 2 :** écrire `tests/unit/smoke.test.ts` : `expect(1 + 1).toBe(2)` ;
  `tests/e2e/smoke.spec.ts` : la page `/` répond 200 et `html` a `lang="fr"`.
- [ ] **Étape 3 :** `playwright.config.ts` : `webServer` = `npm run build && npm run
  preview`, projets `desktop` (1280×800) et `mobile` (390×844).
- [ ] **Étape 4 :** vérifier. Lancer `npm run check && npm test && npm run test:e2e`.
  Attendu : 0 erreur, 1 test unitaire et 2 tests e2e (desktop et mobile) verts.
- [ ] **Étape 5 :** commit `chore: initialise le projet Astro et l'outillage de test`.

### Tâche 1.2 : Types, schémas et catalogue des 15 services

**Fichiers :**
- Créer : `src/lib/core/types.ts`, `src/lib/core/schema.ts`, `src/content.config.ts`,
  `src/data/categories.json`, `src/data/services.json`, `src/data/alternatives.json`
  (tableau vide pour l'instant), `tests/unit/catalog.test.ts`

**Interfaces :**
- Produit (`types.ts`) :
  `type ServiceId = string` ;
  `type Company = 'google' | 'meta' | 'amazon'` ;
  `type EntryStatus = 'todo' | 'in_progress' | 'migrated'` ;
  `type EntryOrigin = 'manual'` ;
  `interface InventoryEntry { status: EntryStatus; origin: EntryOrigin; updatedAt: string }` ;
  `interface Inventory { version: 1; entries: Record<ServiceId, InventoryEntry> }` ;
  `const EMPTY_INVENTORY: Inventory`.
- Produit (`schema.ts`, zod via `astro/zod`) : `categorySchema`, `serviceSchema`,
  `alternativeSchema`, types inférés `Category`, `Service`, `Alternative`. Champs de
  `Service` et `Alternative` : voir document de conception §4. `gdpr` est optionnel
  jusqu'à la phase 5 ; `alternatives` peut être vide jusqu'à la phase 4.
- Produit (`content.config.ts`) : collections `categories`, `services`, `alternatives`
  (loader `file()`) utilisant ces schémas.

- [ ] **Étape 1 : écrire le test qui échoue**, `tests/unit/catalog.test.ts` :
  - `services.json` contient exactement 15 services dont les noms sont ceux de
    `CLAUDE.md` §4 « Services de départ » ;
  - chaque entrée passe `serviceSchema.parse` ;
  - identifiants uniques et en minuscules avec tirets (`/^[a-z0-9-]+$/`) ;
  - `weight` ∈ {1, 2, 3} et égal au barème du document de conception (ex. `gmail` → 3,
    `amazon` → 1) ; `weightReason` non vide ;
  - chaque `category` existe dans `categories.json` ;
  - `categories.json` contient les 11 catégories de `CLAUDE.md` §4 /bilan dans cet ordre,
    puis « téléphone » (12e).
- [ ] **Étape 2 :** `npx vitest run tests/unit/catalog.test.ts` → échec (fichiers absents).
- [ ] **Étape 3 :** écrire `types.ts`, `schema.ts`, `content.config.ts` et les JSON.
  Correspondance des catégories : Gmail → messagerie ; Google Photos → photos ;
  Drive → stockage ; Docs → documents ; Agenda → agenda ; Maps → cartes ;
  Chrome → navigateur ; YouTube, Facebook, Instagram → réseaux sociaux ;
  WhatsApp, Messenger → messageries instantanées ; Amazon → achats ;
  Alexa → assistants vocaux ; Android/Play Store → **téléphone** (12e catégorie ajoutée
  en dernière position : aucune des 11 de la spec ne convient ; le test de l'étape 1
  attend donc 12 catégories).
- [ ] **Étape 4 :** `npx vitest run` et `npm run check` → verts.
- [ ] **Étape 5 :** commit `feat: catalogue des 15 services avec barème de poids`.

### Tâche 1.3 : Source manuelle et analyse (score, résumé)

**Fichiers :**
- Créer : `src/lib/sources/manual.ts`, `src/lib/analysis/score.ts`,
  `src/lib/analysis/summary.ts`, `tests/unit/manual.test.ts`, `tests/unit/score.test.ts`,
  `tests/unit/summary.test.ts`

**Interfaces :**
- Consomme : `Inventory`, `EntryStatus`, `ServiceId`, `EMPTY_INVENTORY` (tâche 1.2).
- Produit :
  `type InventoryChoice = 'uses' | 'left' | null` ;
  `setChoice(inv: Inventory, id: ServiceId, choice: InventoryChoice, now: Date): Inventory`
  (`uses` → `todo`, `left` → `migrated`, `null` → retire l'entrée ; ne modifie jamais `inv`) ;
  `setStatus(inv: Inventory, id: ServiceId, status: EntryStatus, now: Date): Inventory`
  (sans effet si l'entrée n'existe pas) ;
  `choiceOf(inv: Inventory, id: ServiceId): InventoryChoice` ;
  `dependencyScore(inv: Inventory, services: Pick<Service, 'id' | 'weight'>[]): number | null` ;
  `summarize(inv: Inventory, services: Pick<Service, 'id'>[]): { total: number; toReplace: number; migrated: number }`.

- [ ] **Étape 1 : écrire les tests qui échouent.**
  `manual.test.ts` : `setChoice(EMPTY, 'gmail', 'uses', d)` → entrée `{ status: 'todo',
  origin: 'manual', updatedAt: d.toISOString() }` ; `'left'` → `migrated` ; `null` retire
  l'entrée ; l'objet d'origine n'est pas muté ; `setStatus` sur un id absent renvoie un
  inventaire égal ; `choiceOf` d'une entrée `in_progress` → `'uses'`.
  `score.test.ts` (poids : gmail 3, chrome 2, youtube 1, amazon 1) :
  - inventaire vide → `null` ;
  - gmail todo seul → `100` ;
  - gmail todo + youtube migrated + amazon migrated → `60` ;
  - gmail in_progress + chrome migrated → `60` (`in_progress` compte comme utilisé) ;
  - youtube todo + chrome migrated → `33` (arrondi de 33,3) ;
  - tout migré → `0` ;
  - entrée `ancien-service` inconnue du catalogue + gmail todo → `100` (ignorée) ;
  - seulement des ids inconnus → `null`.
  `summary.test.ts` : gmail todo, chrome in_progress, youtube migrated →
  `{ total: 3, toReplace: 2, migrated: 1 }` ; les ids inconnus ne sont pas comptés.
- [ ] **Étape 2 :** `npx vitest run tests/unit/{manual,score,summary}.test.ts` → échec.
- [ ] **Étape 3 :** implémenter. `dependencyScore` : `Math.round(100 * utilisé / total)`.
- [ ] **Étape 4 :** `npx vitest run` → vert.
- [ ] **Étape 5 :** commit `feat: inventaire manuel et score de dépendance pondéré`.

### Tâche 1.4 : Stockage local tolérant aux erreurs

**Fichiers :**
- Créer : `src/lib/storage/local.ts`, `tests/unit/storage.test.ts`

**Interfaces :**
- Consomme : `Inventory`, `EMPTY_INVENTORY`.
- Produit :
  `const STORAGE_KEY = 'declic:v1'` ;
  `loadInventory(storage?: Storage | null): Inventory` ;
  `saveInventory(inv: Inventory, storage?: Storage | null): boolean` (false si échec) ;
  `clearInventory(storage?: Storage | null): boolean`.
  Par défaut `storage` = `globalThis.localStorage` obtenu dans un `try/catch`.

- [ ] **Étape 1 : écrire les tests qui échouent** avec un faux `Storage` en mémoire :
  aller-retour `save` → `load` identique ; clé absente → `EMPTY_INVENTORY` ; JSON invalide
  → vide ; `version: 2` → vide ; entrée au statut inconnu (`'done'`) supprimée, les autres
  conservées ; `getItem` qui lève une exception → vide sans exception ; `setItem` qui
  lève (quota) → `saveInventory` renvoie `false` ; `storage` `null` → `load` vide,
  `save` `false` ; `clearInventory` retire la clé.
- [ ] **Étape 2 :** lancer le test → échec.
- [ ] **Étape 3 :** implémenter (validation manuelle légère, sans zod, pour garder l'îlot
  léger).
- [ ] **Étape 4 :** `npx vitest run` → vert.
- [ ] **Étape 5 :** commit `feat: sauvegarde locale du bilan tolérante aux erreurs`.

---

## Phase 2 — Design system et accueil

### Tâche 2.1 : Tokens, police et styles de base
- Fichiers : `public/fonts/inter-tight-latin-wght-normal.woff2` (copié depuis
  `@fontsource-variable/inter-tight`), `src/styles/tokens.css`, `src/styles/base.css`,
  `src/components/layout/BaseLayout.astro` (head : title, description, canonical, OG,
  preload police, `lang="fr"`, halos de fond), `tests/e2e/no-third-party.spec.ts`.
- Tests : chaque page construite ne déclenche aucune requête hors de l'origine (écoute
  `page.on('request')`) ; la police est servie depuis `/fonts/` ; `prefers-reduced-motion`
  émulé → `transition-duration` calculé à `0s` sur `.lift`.

### Tâche 2.2 : Composants d'interface
- Fichiers : `src/components/ui/{Button,Eyebrow,StatusPill,Field,Card}.astro`,
  `src/islands/ui/Switch.tsx`, `src/styles/components.css`, page interne
  `src/pages/_styleguide.astro` (exclue du sitemap et en `noindex`),
  `tests/e2e/components.spec.ts`.
- Tests : hauteurs (bouton 56/48, champ 56, interrupteur 56×32), rayons, couleurs
  calculées = tokens ; focus clavier → `outline` 3px `--focus` ; interrupteur `role="switch"`
  et `aria-checked` qui bascule à Espace ; état désactivé (#E9ECF5 / #5F6884) ; captures
  desktop et mobile via le skill `webapp-testing`.

### Tâche 2.3 : Illustrations SVG
- Fichiers : `src/components/illustrations/{Hero,StepInventory,StepAlternatives,StepMigrate,
  IconLock,IconCode,IconEyeOff,IconShield,CtaLockKey,Logo}.astro`.
- Tests : SVG inline (aucun `<img>`), `aria-hidden="true"` sur les décoratives ; survol
  d'une carte de compte du hero → `translateY(-8px)` sur elle seule ; contrôle visuel
  par captures.

### Tâche 2.4 : Page d'accueil
- Fichiers : `src/pages/index.astro`, `src/components/home/{Header,Hero,Overview,
  Commitments,HowItWorks,CtaBlock,Faq,Footer}.astro`, `tests/e2e/home.spec.ts`.
- Tests : un seul H1 « Coupe le cordon avec les GAFAM. » ; un seul bouton principal
  visible par écran ; mentions « Exemple de bilan » et « Chiffres d'exemple » présentes ;
  FAQ en `<details>` ; zéro `<script>` dans le HTML ; pas de défilement horizontal à
  390 px ; axe sans violation.

### Tâche 2.5 : Mise en ligne (avec le porteur)
- Fichiers : `wrangler.jsonc` (assets `./dist`, pas encore de worker), `README.md`
  (déploiement).
- Vérification : URL Cloudflare publique accessible ; Lighthouse mobile sur l'accueil
  ≥ 95 sur les 4 axes.

## Phase 3 — Bilan

### Tâche 3.1 : Export CSV (TDD)
- `src/lib/export/csv.ts` : `toCsv(inv, services, alternatives): string`. Tests : BOM,
  séparateur `;`, en-tête `Service;Catégorie;Statut;Alternative recommandée;Guide`,
  statuts en français, guillemets échappés, ids inconnus ignorés.

### Tâche 3.2 : État de l'îlot
- `src/islands/bilan/useInventory.ts` : hook Preact branché sur `manual.ts` et `local.ts`
  (sauvegarde à chaque changement). Tests Vitest + @testing-library/preact.

### Tâche 3.3 : Étape inventaire
- `src/islands/bilan/InventoryStep.tsx`, `ServiceChoiceCard.tsx` : cartes groupées par
  catégorie, trois états, sélection claire. Test : cocher Gmail « Je l'utilise » →
  sauvegardé et persistant après rechargement.

### Tâche 3.4 : Tableau de bord
- `Dashboard.tsx`, `SummaryCards.tsx`, `ServiceList.tsx`, `StatusRadio.tsx`,
  `AssistantPanel.tsx` (interrupteur seul, désactivé, sans appel réseau avant la phase 7),
  `Tabs.tsx`. Boutons « Exporter en CSV » et « Tout effacer » (avec confirmation), pastille
  `role="status"` après chaque action.

### Tâche 3.5 : Page /bilan et parcours e2e
- `src/pages/bilan.astro` (+ `<noscript>`), `tests/e2e/bilan.spec.ts` : parcours complet
  au clavier, filtres Tous/À faire/Migrés, export téléchargé, effacement confirmé, axe sans
  violation, 390 px sans défilement horizontal.

## Phase 4 — Contenu, alternatives et guides

### Tâche 4.1 : Recherche et données des alternatives
- Remplir `alternatives.json` et `services.json#alternatives` (2–3 par service), chaque
  champ sourcé. Tests : schéma, chaque `replaces` existe, chaque service a ≥ 1
  alternative, `verifiedAt` ≤ date du jour, `sources` non vide. **Relecture du porteur.**

### Tâche 4.2 : Pages /alternatives et /alternatives/[service]
- Génération statique depuis la collection ; réponse directe en tête, tableau comparatif,
  sources, « Mis à jour le », FAQ, liens vers guide et bilan. URL : `/alternatives/gmail`
  avec H1 « Alternative à Gmail ». Tests e2e : 15 pages, zéro JS, un H1.

### Tâche 4.3 : Guides MDX et /guides/[migration]
- 15 guides `src/content/guides/<service>-vers-<alternative>.mdx` + mise en page.
  Tests : chaque service a un guide ; frontmatter validé ; liens croisés.

## Phase 5 — RGPD et pages institutionnelles

### Tâche 5.1 : Générateur de lettre (TDD)
- `src/lib/gdpr/request.ts` : `buildErasureRequest({ service, fullName, accountEmail,
  date }): { subject: string; body: string }` citant l'article 17. Tests : champs insérés,
  date en français, champs vides → espaces réservés `[ton nom]`.
- Données `gdpr` sourcées pour les 15 services (schéma rendu obligatoire).

### Tâche 5.2 : Page /suppression-compte-rgpd
- Îlot Preact : choix du service (pré-rempli par `?service=`), champs, copie en un clic,
  pastille « Demande RGPD copiée ». Test : rien n'est écrit dans localStorage.

### Tâche 5.3 : Pages /confidentialite, /a-propos, /mentions-legales,
/comment-on-calcule-ton-score
- Le barème est généré depuis `services.json`. Texte « à propos » relu par le porteur.

## Phase 6 — SEO, GEO et qualité

### Tâche 6.1 : JSON-LD (TDD)
- `src/lib/seo/jsonld.ts` : `website()`, `organization()`, `softwareApplication()`,
  `faqPage(items)`, `howTo(guide)`, `breadcrumbs(trail)`, `itemList(alternatives)`.
  Tests : sorties valides, aucun `Review`/`AggregateRating`, `price: "0"`.

### Tâche 6.2 : robots.txt, llms.txt, sitemap
- `src/pages/robots.txt.ts`, `src/pages/llms.txt.ts`. Tests : bots IA autorisés, pages
  clés listées, `_styleguide` exclue.

### Tâche 6.3 : Audit qualité
- Skills `web-quality-audit`, `performance`, `core-web-vitals`, `accessibility`,
  `seo-geo`. Critère : Lighthouse ≥ 95 ×4 (accessibilité 100) sur accueil, bilan, une
  alternative, un guide, en mobile ; LCP < 1,5 s.

## Phase 7 — Assistant IA

### Tâche 7.1 : Logique du worker (TDD)
- `worker/assistant.ts` : `validateRequest(body, knownIds)`, `redactPersonalData(text)`,
  `buildMistralPayload(services, question)`. Tests : ids inconnus rejetés (400), question
  > 500 caractères rejetée, adresse mail et téléphone masqués, aucun autre champ transmis.

### Tâche 7.2 : Worker, limitation de débit, déploiement
- `worker/index.ts`, `wrangler.jsonc` (binding `ratelimits` 10/60 s, `observability`
  désactivée, secret `MISTRAL_API_KEY`). Tests : 11e requête → 429 ; aucun `console.*`
  dans `worker/`.

### Tâche 7.3 : Îlot assistant
- Activation explicite, encadré « Ce qu'il reçoit », état chargement (`aria-busy`),
  erreurs lisibles, réponse affichée. Test e2e avec réponse simulée : la requête ne
  contient que `services` et `question`.

### Tâche 7.4 : Revue de sécurité
- `/security-review` sur `worker/`, corrections, puis mise en ligne.
