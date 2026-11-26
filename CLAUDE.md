# Projet Gafout (anciennement « Déclic »)

Ce fichier décrit le site TEL QU'IL EST (mis à jour le 25/11/2026). Les documents de conception
`docs/superpowers/…-declic-*.md` sont historiques : en cas d'écart, ce fichier fait foi.

## 1. Produit
Site qui aide les gens à quitter les GAFAM (Google, Apple, Meta, Amazon, Microsoft) et d'autres géants :
inventaire des services utilisés, score de dépendance, alternatives sourcées, dossiers « Pourquoi le quitter ? »,
guides de migration, demandes de suppression RGPD prêtes à envoyer. Projet étudiant (présentation en
janvier 2027 ; ne pas le présenter comme « entrepreneurial » sur le site), open source (AGPL-3.0), gratuit. Cible : des non-experts. Ton : tutoiement,
bienveillant, jamais culpabilisant. Le porteur du projet communique en français : réponds en français.

### Contraintes non négociables
- Aucune donnée collectée. Le bilan vit dans le navigateur (localStorage, clé `gafout:v1` ; l'ancienne clé
  `declic:v1` est reprise puis supprimée ; les sauvegardes « declic » restent acceptées).
- Site 100 % statique : aucune fonction serveur (SEULE exception, choix du porteur du 24/11 : le Worker `worker/index.ts`
  qui reçoit le formulaire anonyme /suggerer-une-alternative → KV `SUGGESTIONS`, sans IP ni en-tête enregistrés,
  logique dans src/lib/suggestions/handle.ts : texte nettoyé (NFKC, invisibles, HTML), liens refusés dans le message,
  URL piégées et envois d'un autre site refusés ; lecture : `npm run suggestions [-- --api --json]` ; tri hebdomadaire
  par une tâche Claude qui ouvre une pull request, JAMAIS de publication sans relecture humaine), aucun script tiers, aucun CDN tiers, polices auto-hébergées,
  pas de mesure d'audience. CSP stricte (`script-src 'self'`, pas d'attribut style en ligne).
- Pas de faux avis, faux témoignages, fausses notes ni chiffres inventés présentés comme réels
  (chiffres d'exemple toujours signalés comme tels).
- Toute info sur une alternative, un fait ou un contact RGPD est sourcée dans les données (`sources`/`source`
  et `verifiedAt`) ; `null` = affiché « Non vérifié ». Ne jamais deviner une adresse, un prix ou un pays.
- Assistant IA : SUPPRIMÉ (décision du porteur). Ne pas le réintroduire.
- Ne jamais publier l'identifiant de compte Stripe que le porteur a partagé.

## 2. Stack et commandes
- Astro (statique, `build.format: 'file'`, `trailingSlash: 'never'` : pages servies sans barre finale,
  ex. /alternatives/gmail) + TypeScript ; îlots Preact uniquement pour le bilan et le générateur RGPD.
- Données : `src/data/` (categories, services, alternatives, excluded, records = faits sourcés, companies) ;
  guides en MDX dans `src/content/guides`. Logos : `scripts/logos/manifest.json` → `npm run logos`
  (SVG nettoyés dans `src/assets/logos`, crédits dans `CREDITS.md` ; styles neutres d'Inkscape retirés, tout autre style refusé par la CSP).
- Hébergement : Cloudflare (Workers, assets statiques, `wrangler.jsonc`), domaine https://gafout.com. Choix assumé du
  porteur (24/11) : gratuit et seul service gratuit qui fait site + formulaire ; alternatives européennes étudiées
  (Bunny.net ~1-2 $/mois, statichost.eu + Scaleway Functions, Codeberg Pages sans formulaire), expliqué sur /confidentialite.
  Dépôt : github.com/PeyoDupouey/Gafout ; pousser sur `phase-1-fondations` ET `main` (main = déployé).
- Commandes : `npm run check`, `npm test` (Vitest), `npm run test:e2e` (Playwright desktop + mobile 390),
  `npm run build`, `npm run check:sources` (liens morts ; tâche mensuelle automatique le 1er du mois). Commande de mise à jour à donner au porteur, en une ligne :
  `git checkout -- package-lock.json && git pull && npm ci && npm run build && npm run preview`
- Don : bouton « Offre-moi un café ☕ » (vert, en-tête) = simple lien vers https://liberapay.com/Peyo/donate
  (surchargeable par PUBLIC_DONATION_URL). Aucun widget ni image Liberapay.
- Parrainage (choix du porteur, 25/11) : champ `referral` (Proton uniquement, https://pr.tn/ref/TNJQVAZQ, 20 $ de crédit
  Proton pour le filleul et le porteur si offre payante). Affiché SEULEMENT dans le bilan après le choix de l'alternative,
  jamais sur les fiches/comparatifs (testé) ; règle expliquée sur /nos-criteres#parrainage.
- Contact : gafout_contact@proton.me (mentions légales + lien « Contact » du pied de page, en mailto).

## 3. Direction artistique « A0 violette »
- Fond lavande #F4F3FA, cartes blanches sans bordure à ombre douce. Violet --brand #6A4CF5 (liens #4128C2,
  fond doux #EDE9FF), encre #17142B, texte doux #4A4663, discret #6B6785.
- Statuts : À faire rouge (--danger #B42318 / #FDE8E6), En cours orange (--warning #B54708 / #FEF0C7),
  Migré vert (--success #1E7A4F / #E4F2EA).
- Polices : Instrument Sans (texte, titres 700, letter-spacing -0.04em) + Instrument Serif italique violet
  pour 1 à 3 mots d'accent (classe `.serif`) ; drapeaux via la police Twemoji Country Flags (unicode-range).
- Échelle : H1 clamp(40px, 5.2vw, 64px) · H2 clamp(32px, 3.4vw, 40px) · H3 22 · intro 18 · texte 16 · libellés 14.
- Rayons : 16 (boutons, champs), 20 (petites cartes), 24-28 (panneaux), 999 (pilules). Espacements multiples de 8.
- Bouton principal violet (UN SEUL par écran), secondaire blanc à ombre, bouton sombre (encre) dans l'en-tête.
- Logo (18/11, choix du porteur) : « gaf » + pictogramme de sortie de secours en violet --brand (ISO 7010 E002, domaine
  public, src/lib/brand/exit-sign.ts) à la place du « o » + « ut », en Instrument Sans 700 ;
  favicon et image de partage reprennent le même panneau.
- Interactions : transitions cubic-bezier(.2,.8,.2,1) 180-280 ms ; focus clavier visible partout ;
  prefers-reduced-motion coupe tout. Seule animation en boucle autorisée : les tapis roulants de logos
  de l'accueil (ordinateur uniquement, pause au survol/clavier + case « Mettre en pause… » sans JS).
- Mobile : marges 16 px, grands espacements 64 px ; grilles de cartes et murs de logos en bandes horizontales
  (`.rail` / marquee) — une bande doit avoir `position: relative`, `width: 100%` et un parent en `min-width: 0`.
- Liens : nouvel onglet UNIQUEMENT pour les sites externes (`target="_blank" rel="noopener noreferrer external"`),
  jamais pour les pages de Gafout (testé par tests/e2e/links.spec.ts).

## 4. Pages (état actuel)
- Accueil : hero avec le tableau de bord dans une fenêtre de navigateur + cartes flottantes ; tapis roulant des
  96 services (→ /alternatives/[service]) ; cartes « avant → après » des services du quotidien (Gmail, Chrome, WhatsApp, Drive, Photos, Maps → 4 logos
  d'alternatives par ordre alphabétique + « +N », sans mise en avant, → /alternatives/[service]) + « … Découvrir
  les N alternatives » ; « Pourquoi se dégafamiser ? » ; « Par où commencer ? » (usages) ; engagements ; CTA ; FAQ.
- /bilan : inventaire par usage (grille d'icônes, 10 usages `primary` dépliés, autres sous « Autres usages »),
  puis tableau de bord : carte violette du score + prochaine étape à gauche, « Tes migrations » à droite
  (lignes « Gmail → Proton Mail » dépliables : choix de l'alternative, statut, guide, RGPD), outils
  (sauvegarde/reprise JSON, tout effacer).
- /alternatives : barre « Quel service veux-tu quitter ? » (src/components/content/ServiceFinder.astro + src/lib/search.ts,
  filtre en direct nom/usage sans accents, Entrée = 1er résultat ; sans JS, liste A→Z dépliable).
- /alternatives, /alternatives/[usage], /alternatives/[service] : fiches compactes (badges prix, code, pays avec
  drapeau, 🇪🇺 Européenne ; « En savoir plus » à déplier), tableau comparatif, ordre alphabétique, AUCUNE
  alternative « recommandée ». « Avec réserves » = champ `caveats` (problème expliqué et sourcé) ;
  services trop proches des GAFAM écartés dans `excluded.json`. Services Framasoft (Framapad, Framacalc, Framagenda,
  Framatalk, Framaforms, Framadate ; usage « formulaires ») : sources sur leur site + framasoft.org/fr/legals (exception
  « même éditeur » SAME_PUBLISHER dans tests/unit/catalog.test.ts). Inspiration : degooglisons-internet.org (Framasoft),
  mais Gafout reste neutre (pas de « Passer à X »). PrivacyPack (Ente) aussi : usages Notes, Clavier, Traduction,
  Contacts, Podcasts (25/11), enrichis le 25/11 (DeepL avec réserves, LibreTranslate, translateLocally, RTranslator,
  FlorisBoard, AnySoftKeyboard, DAVx⁵, gPodder, Kasts, Podverse, LimeSurvey, Obsidian avec réserves, Logseq, Trilium,
  Simplenote, Fossify Notes, Dicio ; Nextcloud → contacts + formulaires, CryptPad → formulaires ; Tally écarté faute de logo libre ; retours Reddit : FUTO Keyboard (licence source disponible → openSource partial, prix non vérifié),
  Proton Docs, Proton Authenticator ; Pandora écarté dans excluded.json, pub ciblée SiriusXM ; PrivacyPack complet (25/11) : Fossify Messages, Yubico Authenticator,
  Aurora Store avec réserves, Obtainium, Euria, Grayjay, Tuta → agenda ; 5 usages créés : VPN (Mullvad, Proton VPN, IVPN, Tor VPN),
  DNS (Quad9, NextDNS), Paiements et crypto (Cake Wallet, Monero ; PayPal/Coinbase), Films et séries perso (Jellyfin ; Plex),
  Noms de domaine (Gandi, OVHcloud ; GoDaddy). Écartés faute de source/logo : GameVox, Obscura VPN, Njalla, Wero, 1984 Hosting ; e-mail de Dishan (26/11) : Vela Maps,
  Helium, Kagi avec réserves (requêtes anonymisées à Google/Bing), Ensu (Ente), FUTO Notes) ; outils techniques marqués self-hosted (Vaultwarden, Radicale, Nextcloud Talk, Ollama).
  Logos de services en attente (initiales) : Apple Notes, Gboard, SwiftKey, Microsoft Translator. Dossier « Pourquoi quitter X ? » (#pourquoi).
  Badge « 🌱 Engagement écologique » (champ `ecology`, niveaux certified/declared, src/lib/alternatives/ecology.ts),
  indépendant de la vie privée, expliqué sur /nos-criteres#ecologie ; jamais sur un simple slogan.
  « + / − » (champ `tradeoffs` : gains / losses, 4 points max, ≤ 110 caractères) : ce qu'on gagne et perd par rapport
  au service GAFAM, d'après le site officiel (sans lien par point, choix du porteur) ; affiché sur la fiche et dans le bilan.
  « ★ Le plus proche » (champ `closest` du service, src/lib/alternatives/closest.ts) : sur la page d'un réseau social,
  l'alternative qui reprend son concept passe en tête avec un badge (X → Bluesky…), le reste alphabétique ; idem dans le bilan.
- /alternatives/fiche/[id] (+ /en/…) : fiche complète de chaque alternative (AltDetail.astro, src/lib/alternatives/detail.ts) :
  titre ≤ 60 car., réponse directe, carte dépliée, services remplacés, guides, autres alternatives, FAQ calculée,
  JSON-LD SoftwareApplication SANS note ni avis ; lien « Fiche complète de X » sur chaque carte.
- /guides : classés « J’ai quelques minutes » / « J’ai plus de temps » (champ `effort` quick|long, libellés EFFORT dans
  src/lib/guides.ts, jamais de durée chiffrée inventée) ; HowTo JSON-LD et ancres #etape-N sur chaque guide.
- /nos-criteres (4 critères + section #europe), /pourquoi-quitter-les-gafam (faits sourcés, dédoublonnés par date+source ; total des amendes depuis le champ `amount`,
  par devise sans conversion, période et « sélection non exhaustive » affichées), /guides/[slug],
  /suppression-compte-rgpd (lettre art. 17, contact officiel : e-mail du DPO avec lien mailto pré-rempli,
  ou formulaire), /comment-on-calcule-ton-score, /confidentialite, /mentions-legales, /a-propos,
  /suggerer-une-alternative (formulaire anonyme, envoi sans JS ; vérification en direct « déjà sur Gafout / déjà écartée »
  par SuggestCheck.astro + src/lib/suggestions/known.ts, lien vers la fiche #alt-<id> ou #ecartees ; mis en avant par une
  carte « Une appli manque ? » sous la barre de recherche de /alternatives) → /suggestion-envoyee, /recuperer-ses-donnees (Takeout & co),
  /comptes-lies-google (« Se connecter avec Google/Facebook »), /se-degafamiser-gratuitement (tableau calculé depuis les fiches).
- Score : poids 1 à 3 par usage ; un usage est « dépendant » tant qu'un service GAFAM y est coché et pas migré.

## 4 bis. Version anglaise (25/11, choix du porteur)
- Français à la racine, anglais sous /en (pages de texte aux noms anglais : /en/check-up, /en/our-criteria,
  /en/why-leave-big-tech, /en/delete-account-gdpr… ; mêmes ids pour /en/alternatives/[x] et /en/guides/[slug]).
  Table unique `src/i18n/routes.ts` (PAGES, EN_READY, localizedPath) ; textes d'interface `src/i18n/ui.ts` ;
  données traduites dans `src/data/en/` (categories, services, alternatives, records, guides.json) via `localized(lang)`.
- Pages à logique partagée : `src/components/pages/` (AltPage, AltIndex, BilanPage, GuidePage, GuidesIndex, GdprPage,
  WhyPage) ; pages de pure prose : un fichier FR + un fichier `src/pages/en/…` avec `translated`.
- Redirection automatique (Worker, `src/i18n/redirect.ts`) : 302 vers /en seulement pour une arrivée externe dont
  Accept-Language préfère l'anglais, si la page EN existe ; aucun cookie ; expliqué sur /confidentialite.
- RÈGLE : toute nouvelle page, fiche ou guide doit avoir sa version anglaise (testé dans tests/unit/i18n.test.ts et
  i18n-data.test.ts). Lettre RGPD anglaise : art. 17, délai art. 12(3), plainte art. 77 (source EUR-Lex).
- /en/llms.txt (llmsTxtEn) ; formulaire de suggestion anglais : champ caché lang=en → /en/suggestion-sent.

## 5. SEO & GEO
HTML statique, Lighthouse ≥ 95 partout (accessibilité 100), un seul H1, title/description uniques, canonical
sans .html ni barre finale, Open Graph + image public/og.png, JSON-LD (WebSite, Organization, WebApplication,
FAQPage, BreadcrumbList, ItemList, Article, HowTo sur les guides), sitemap, robots.txt (bots IA autorisés), llms.txt
(+ pages de service) et llms-full.txt (toutes les alternatives). FAQ « gratuite ? européenne ? » calculée par
src/lib/alternatives/faq.ts. « Comment citer Gafout » sur /a-propos (CITATION dans src/lib/seo/files.ts).
Kit annuaires/communautés : docs/visibilite.md. Veille hebdo (jeudi) : tâche Claude qui prépare réponses et posts, ne publie rien.
Titres ≤ 65 caractères (fitTitle, src/lib/seo/title.ts, testé sur tout dist) ; sitemap avec hreflang FR/EN et lastmod des fiches
(src/lib/seo/sitemap.ts) ; IndexNow : clé publique public/<clé>.txt, `npm run indexnow` après chaque mise en ligne (à lancer
par le porteur, gafout.com n'est pas joignable depuis les sessions cloud).
Chaque page commence par une réponse directe, puis listes/tableaux sourcés et « Mis à jour le ».
Aucun Review ni AggregateRating.

## 6. Skills à utiliser
- Cadrage : superpowers `brainstorming` puis `writing-plans` ; exécution : `executing-plans`, sans pause.
- Logique (score, stockage, données, RGPD) : `test-driven-development`, test d'abord.
- Bugs : `systematic-debugging` avant toute correction.
- Interface : `frontend-design` en respectant la section 3 ; vérification : `webapp-testing`
  (captures desktop + mobile 390 px).
- Qualité : `web-quality-audit`, `performance`, `core-web-vitals`, `accessibility`.
- SEO : claude-seo (`seo-schema`, `seo-sitemap`, `seo-geo`, `seo-programmatic`) ; pas de skills dépendant de
  services Google ou tiers sans accord.
- Avant de dire qu'une tâche est finie : `verification-before-completion`.

## Méthode
- Petites étapes testables ; commit + push après chaque étape qui fonctionne.
- Le porteur a demandé d'enchaîner sans poser de questions et de faire les meilleurs choix ; demander
  seulement pour une décision vraiment à lui ou une action risquée/irréversible.
- Expliquer simplement les choix techniques importants.

## Contribution
- `CONTRIBUTING.md` (anglais + résumé FR) : formulaire anonyme ou pull request sur `src/data/alternatives.json`.
- Le dépôt GitHub doit être PUBLIC (le site se dit open source et y renvoie) : passage en public demandé au porteur le 26/11.

## Décisions en attente (côté porteur)
- Codeberg plutôt que GitHub (Microsoft) ? (les tâches automatiques Claude ne marchent qu'avec GitHub : miroir Codeberg possible)
- Logo manquant : Roole Map (Commons et roole.fr limitent le débit ; relancer `npm run logos -- roole-map`).
