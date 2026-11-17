# Projet Gafout (anciennement « Déclic », renommé le 16/11/2026)

## 1. Produit
Site web qui aide les gens à quitter les GAFAM : inventaire des services utilisés, alternatives
respectueuses de la vie privée, guides de migration pas à pas, demandes de suppression RGPD prêtes
à envoyer, score de dépendance aux GAFAM. Projet d'entrepreneuriat étudiant (présentation en janvier),
open source, gratuit. Cible : des gens qui veulent reprendre la main sur leurs données mais ne savent
pas par où commencer (pas des experts). Ton : tutoiement, bienveillant, jamais culpabilisant.

### Périmètre
- V1 : MODE MANUEL. L'utilisateur coche les services qu'il utilise. Aucun import, aucun compte.
- Agent IA : PROPOSÉ, JAMAIS IMPOSÉ. Désactivé par défaut. Tout le site fonctionne sans lui.
- V2 (ne pas coder, mais prévoir l'architecture) : import .mbox Gmail, Outlook via Microsoft Graph,
  import de gestionnaire de mots de passe, vérification des fuites (Have I Been Pwned).
  → Séparer dès maintenant les « sources d'entrée » (V1 : manuel) de la logique d'analyse.

### Contraintes non négociables
- Aucune donnée collectée. L'état du bilan vit dans le navigateur (localStorage).
- Zéro service Google/Meta/Amazon dans le site : polices auto-hébergées (pas de Google Fonts),
  pas de Google Analytics, pas de CDN tiers. Pas de mesure d'audience pour l'instant.
- Agent IA : reçoit UNIQUEMENT la liste des services cochés + la question posée. Jamais d'adresse
  mail ni d'identifiant. Fonction serverless (clé API côté serveur), aucun log du contenu,
  limitation de débit. Fournisseur : API Mistral.
- Pas de faux avis, faux témoignages, fausses notes ni chiffres inventés présentés comme réels.
- Toute info sur une alternative (prix, open source, pays d'hébergement) est sourcée dans les
  données (champs `source` et `verifiedAt`).

## 2. Stack
- Astro (sortie statique) + TypeScript. JS uniquement dans les îlots interactifs (bilan, agent).
- Données : src/data/services.json, src/data/alternatives.json, guides en MDX.
- Hébergement statique (Netlify ou Cloudflare Pages) + 1 fonction serverless pour l'agent.
- Tests : Vitest (logique) et Playwright (parcours).

## 3. Direction artistique « Bleu confiance » (à respecter précisément)
Esprit : clair, lumineux, rassurant, façon néobanque, avec des illustrations plates qui donnent
de la personnalité. Premium mais chaleureux. AUCUNE animation en boucle : uniquement des
micro-interactions au survol et au clic.

### Tokens (variables CSS centralisées)
- Police UNIQUE : Inter Tight, auto-hébergée en woff2 (400/500/600/700/800), preload.
- Échelle (6 tailles max) : H1 clamp(40px, 5.2vw, 64px) · H2 clamp(32px, 3.4vw, 40px) · H3 22 ·
  intro 18 · texte 16 · libellés 14. Titres graisse 800 (H1/H2) ou 700 (H3), letter-spacing -0.03em
  (H3 -0.02em), line-height 1.08–1.15. Texte line-height 1.6. Chiffres en tabular-nums.
- Couleurs : --bg #FFFFFF · --bg-soft #F7F8FC · --ink #0B1533 · --ink-soft #4F5B7A · --line #E3E7F5 ·
  --brand #3B5BFD · --brand-soft #EEF1FF · --halo-1 #DCE4FF · --halo-2 #EEEBFF ·
  --success #1E7A4F (fond #E4F2EA) · --danger #B42318 (fond #FDE8E6) · --focus #2F6FEB ·
  --night #0B1533 ; sur fond sombre : cartes #16224A, bordures #263466, texte doux #C3CAD6.
  Bordure des champs #8792B0 (contraste ≥ 3:1).
- Espacements : multiples de 8 uniquement (8/16/24/32/48/64/96). Padding des cartes : 24 ou 32.
- Rayons : 12 (boutons, champs) · 16 (petites cartes) · 24–28 (grandes cartes, panneaux) · 999 (pilules).
- Bordures 1px var(--line). Ombres douces uniquement :
  repos 0 1px 2px rgba(11,21,51,.06), 0 8px 20px -10px rgba(11,21,51,.25) ·
  panneau mis en avant 0 40px 80px -40px rgba(59,91,253,.45) ·
  bouton principal 0 8px 20px -8px rgba(59,91,253,.7).
- Fond de page : blanc + deux grands halos flous fixes (ellipse #DCE4FF en haut à droite,
  ellipse #EEEBFF à gauche vers 30 % de hauteur).

### Composants
- Bouton principal : fond --brand, texte blanc 16px/700, hauteur 56 (48 en compact), padding 0 24px,
  rayon 12. UN SEUL par écran.
- Bouton secondaire : fond blanc, bordure --line, texte --ink 600, ombre de repos.
- Lien tertiaire : --ink 600 avec soulignement animé.
- Pastille « eyebrow » : fond blanc, bordure --line, rayon 999, 14px/600, padding 8px 16px,
  point vert 8px entouré d'un anneau #E4F2EA.
- Statuts (pilule 14px/600, padding 4px 8px) : Migré (vert/#E4F2EA), En cours (--brand/--brand-soft),
  À faire (--ink-soft/#F1F3F9), Alerte (rouge/#FDE8E6).
- Interrupteur : 56×32, pilule, fond #E9ECF5 (off) / --brand (on), rond blanc 24px,
  role="switch" + aria-checked.
- Champs : hauteur 56, bordure #8792B0, rayon 12, libellé visible au-dessus (14px/600), erreur en
  rouge en dessous, aria-invalid + aria-describedby. Focus : bordure --ink + anneau 4px rgba(59,91,253,.2).

### Interactions (transitions cubic-bezier(.2,.8,.2,1), 180–280 ms)
- Cartes (.lift) : survol → translateY(-6px), ombre 0 28px 50px -22px rgba(59,91,253,.45), bordure
  #C9D3FF ; l'icône de la carte fait rotate(-6deg) scale(1.08) ; l'illustration fait scale(1.05) translateY(-4px).
- Boutons : survol translateY(-2px) (+ halo bleu pour le principal) ; clic translateY(1px) scale(.98).
- Liens : soulignement 2px qui se dessine de gauche à droite (background-size 0% → 100%).
- Lignes de liste : survol translateX(6px) + fond légèrement teinté.
- Focus clavier visible partout : outline 3px --focus, offset 3px.
- États obligatoires : défaut, survol, actif, focus, désactivé (fond #E9ECF5, texte #5F6884),
  chargement (spinner + aria-busy). Confirmation immédiate après chaque action
  (ex. pastille verte role="status" « Demande RGPD copiée »).
- prefers-reduced-motion : toutes les transitions désactivées.

### Illustrations (SVG inline dessinés à la main, aucune image)
Style plat, contours --ink 2,5px, coins arrondis, remplissages blanc / dégradé blanc → #F4F6FD /
--brand / --brand-soft, petites étincelles à 4 branches. Vert uniquement pour les coches.
- Hero : un ordinateur portable au centre (écran en dégradé #26346A → #0B1533 avec un reflet discret,
  enveloppe blanche à l'écran avec une pastille bleue). Six fils en pointillés partent de l'écran vers
  cinq cartes de compte inclinées (-8° à +9°) tout autour (logo rond, triangle ou carré + deux barres
  de texte). Deux cartes ont une coche verte (migrées). Des ciseaux bleus coupent un des fils.
  Derrière l'ordinateur : un disque blanc translucide et un fin cercle pointillé.
  Au survol, chaque carte de compte monte de 8px individuellement.
- Étape 1 : deux enveloppes empilées + une grande loupe au manche bleu.
- Étape 2 : deux cartes reliées par une flèche ; celle de droite porte un bouclier vert coché.
- Étape 3 : une checklist (2 cases vertes cochées, 1 vide) + un avion en papier à pointe bleue.
- Engagements : icônes 64px dans un disque --brand-soft (cadenas, chevrons de code, œil barré,
  bouclier vert coché).
- CTA final : cadenas ouvert + clé.

## 4. Pages

### Accueil (conteneur max 1200px, padding latéral 32px)
1. En-tête : logo (carré arrondi bleu 32px avec une clé stylisée + « Gafout » 22px/800), liens
   « Comment ça marche », « Confidentialité », « Alternatives », bouton secondaire « Commencer ».
2. Hero, 2 colonnes (padding 48 haut / 96 bas) :
   gauche : pastille « Open source · Aucune donnée collectée » ; H1 « Coupe le cordon avec les GAFAM. »
   (« GAFAM. » souligné d'un trait bleu épais style feutre) ; intro 18px ; bouton principal
   « Commencer mon bilan » + bouton secondaire « Voir les alternatives » ; note 14px
   « Environ 5 minutes. Aucun compte à créer, aucun fichier à importer. »
   droite : panneau rayon 28, fond --brand-soft avec halos, ombre de panneau, contenant l'illustration
   hero + un encart en verre dépoli (blanc 78 %, backdrop-filter blur 10px) avec 3 chiffres séparés
   par des traits : 14 services GAFAM / 9 à remplacer (bleu) / 5 déjà migrés (vert),
   et la mention « Exemple de bilan ».
3. Section sombre « Ton bilan en un coup d'œil » (fond --night, halo bleu flou fixe à gauche) :
   gauche : jauge circulaire 380px (anneau 22px en dégradé #9DB0FF → --brand, lueur floue derrière,
   cercle pointillé extérieur, « 63 % » en 64px au centre + « dépendance aux GAFAM ») ;
   droite : eyebrow bleu, H2 « Toute ta vie numérique, cartographiée en 5 minutes. », 4 lignes
   (fond blanc 5 %, bordure #263466, rayon 16, pastille ronde 32px à gauche) : 14 services Google,
   Meta ou Amazon utilisés / 3 services qui lisent tes messages ou tes photos / 9 alternatives
   proposées / un assistant IA, seulement si tu le veux. Mention « Chiffres d'exemple ».
4. « Nos engagements » (fond --bg-soft, bordures haut/bas --line) : H2 « Un outil de vie privée doit
   d'abord respecter la tienne. » + 4 cartes blanches .lift : Rien ne sort de chez toi / Code ouvert /
   Ni pub, ni traceur / L'IA, si tu veux.
5. « Comment ça marche » : H2 « Trois étapes, à ton rythme. » + 3 cartes .lift (illustration en haut
   sur fond --brand-soft, puis « Étape N » en bleu, H3, texte) : Fais ton inventaire /
   Choisis tes alternatives / Migre pas à pas.
6. Bloc CTA : panneau rayon 28, fond #F4F6FF avec halos, H2 « Prêt à reprendre la main ? »,
   texte, bouton « Commencer mon bilan » (fond --ink, texte blanc), illustration cadenas + clé à droite.
7. FAQ (accordéons accessibles), puis pied de page : « Gafout · projet étudiant open source »,
   liens Code source / Politique de confidentialité / Contact.

### /bilan (îlot interactif)
- Étape inventaire : services groupés par catégorie (messagerie, photos, stockage, documents,
  agenda, cartes, navigateur, réseaux sociaux, messageries instantanées, achats, assistants vocaux),
  cartes cochables avec un état sélectionné clair.
- Tableau de bord : en-tête (onglets Bilan / Migrations / Alternatives + pastille verte « Tes données
  restent sur ton appareil »), H1 « Ton bilan », 4 cartes .lift (Services GAFAM, À remplacer,
  Déjà migrés, Dépendance GAFAM avec barre de progression), liste « Tes services » avec filtres
  en pilules (Tous / À faire / Migrés) ; chaque ligne : « Gmail → Proton Mail », catégorie et durée,
  puis une action (« Commencer le guide », « Demande de suppression RGPD ») ou un statut.
- Panneau « Assistant IA » à droite : interrupteur désactivé par défaut, encadré « Ce qu'il reçoit
  si tu l'actives » (✓ la liste des services cochés, ✓ les questions posées, ✕ jamais ton adresse
  mail ni tes identifiants), bouton « Activer l'assistant », note « Tout le reste de Gafout
  fonctionne sans lui ».
- Sauvegarde locale, bouton « Exporter en CSV », bouton « Tout effacer » avec confirmation.

### Autres pages
- /alternatives et /alternatives/[service] : une page par service (« Alternative à Google Drive »),
  générée depuis les données, avec un tableau comparatif.
- /guides/[migration] : guides pas à pas (« Migrer de Google Photos vers Ente »).
- /suppression-compte-rgpd : générateur de demande (article 17 RGPD), copie en un clic.
- /confidentialite, /a-propos (qui fait le projet et pourquoi).
- Services de départ (15) : Gmail, Google Drive, Google Photos, Google Agenda, Google Docs,
  Google Maps, Chrome, YouTube, Android/Play Store, WhatsApp, Instagram, Facebook, Messenger,
  Amazon, Alexa.

## 5. Agent IA (optionnel)
Fonction serverless vers l'API Mistral : prompt système en français, réponses courtes et
actionnables, limitation de débit, aucun log du contenu. Capacités : conseiller des alternatives
selon les services cochés, répondre aux questions de migration, rédiger les demandes RGPD.
Il ne reçoit JAMAIS autre chose que la liste des services et la question.

## 6. SEO & GEO
Objectif : être la source citée par Google et par les moteurs IA (ChatGPT, Perplexity, Claude,
Gemini) pour « alternative à [service] », « comment quitter Google », « supprimer mon compte
[service] RGPD ».
- Technique : HTML statique, Lighthouse ≥ 95 sur les 4 axes (accessibilité = 100),
  LCP < 1,5 s sur mobile, mobile-first, aucun JS sur les pages de contenu, SVG inline.
- Balises : title et meta description uniques, canonical, Open Graph, lang="fr", un seul H1,
  hiérarchie Hn propre, URLs lisibles en français.
- JSON-LD : WebSite, Organization, SoftwareApplication (gratuit, price 0), FAQPage, HowTo (guides),
  BreadcrumbList, ItemList (comparatifs). Aucun Review ni AggregateRating sans vrais avis.
- GEO : chaque page commence par une réponse directe de 2-3 phrases, puis des tableaux comparatifs
  factuels, des listes claires, des sources citées, une date « Mis à jour le » visible et une FAQ.
- Fichiers : sitemap.xml, robots.txt (autoriser GPTBot, OAI-SearchBot, PerplexityBot, ClaudeBot,
  Google-Extended), llms.txt (résumé du site + pages clés).
- Maillage interne : alternative ↔ guide ↔ bilan.

## 7. Skills à utiliser pour chaque tâche
- Cadrage et plan : superpowers `brainstorming` puis `writing-plans`.
- Exécution du plan : superpowers `executing-plans`, tâches enchaînées sans pause (consigne du 13/11/2026).
- Logique (score, stockage, génération des pages, demandes RGPD) : superpowers
  `test-driven-development` : test d'abord, toujours.
- Bugs : superpowers `systematic-debugging` avant toute correction.
- Interface et composants : `frontend-design`, en respectant STRICTEMENT la section 3
  (le skill sert la qualité d'exécution, pas à changer la DA).
- Vérification visuelle et parcours : `webapp-testing` (captures desktop + mobile 390px de chaque
  page, parcours complet du bilan, vérification des états de survol et de focus).
- Performance, accessibilité, Core Web Vitals : `web-quality-audit`, puis `performance`,
  `core-web-vitals` et `accessibility` (addyosmani/web-quality-skills).
- SEO et GEO : claude-seo (`seo-schema` pour le JSON-LD, `seo-sitemap`, `seo-geo`,
  `seo-programmatic` pour les pages /alternatives et /guides générées).
  Ne pas utiliser les skills claude-seo qui dépendent de services Google ou tiers
  (`seo-google`, `seo-dataforseo`, `seo-backlinks`, `seo-image-gen`, `seo-maps`…) sans accord.
- Fonction serverless de l'agent : `/security-review` avant chaque mise en ligne.
- Avant de dire qu'une tâche est finie : superpowers `verification-before-completion`.

## Méthode
- Petites étapes testables, commit après chaque étape qui fonctionne.
- Explique-moi les choix techniques importants : je veux comprendre le code.
- Ordre : données et design system → accueil → bilan → pages alternatives/guides → RGPD →
  SEO/GEO → agent IA.
- Si une instruction de ce document te paraît contradictoire ou risquée, demande avant d'agir.

## Décisions et plan
- Conception (décisions qui complètent ce fichier) : `docs/superpowers/specs/2026-11-13-declic-design.md`
- Plan d'implémentation : `docs/superpowers/plans/2026-11-13-declic-plan.md`
- Commandes : `npm run check`, `npm test`, `npm run test:e2e` (voir README).

## Mise à jour du 16/11/2026 (retours du porteur après le premier essai en local)
Ces points remplacent les passages correspondants des sections 2 à 4.
- GAFAM complet : Google, Apple, Meta, Amazon ET Microsoft (Outlook, OneDrive, Windows, Edge, Bing, LinkedIn…).
  Les « 15 services de départ » sont remplacés par environ 40 services rangés par usage.
- Inventaire : par usage (Mail, Calendrier, Stockage…), une grille de logos à cocher (services GAFAM ET
  alternatives déjà utilisées). Plus de « Je l'utilise / Je l'ai quitté / Je ne l'utilise pas ».
- Score : le poids (1 à 3) porte sur l'usage. Un usage est « dépendant » tant qu'un service GAFAM y est
  utilisé et pas encore migré ; il compte dans le total dès qu'on y a coché quelque chose.
- Alternatives : pages par usage (/alternatives/[usage]) + pages par service pour le SEO ; AUCUNE
  alternative « recommandée » : présentation neutre, ordre alphabétique. Beaucoup plus d'alternatives,
  toujours sourcées (champ null = « Non vérifié »). Ajout des systèmes : téléphone (GrapheneOS, /e/OS…)
  et ordinateur (Linux…), du moteur de recherche et des mots de passe.
- Logos partout (Simple Icons, CC0, auto-hébergés en SVG inline ; pastille à initiales quand le logo
  n'est pas disponible, ex. Microsoft et Amazon), icônes d'usage dessinées dans la DA.
- Hero : tout le texte doit tenir dans le premier écran (rien de coupé en bas sur un portable).
- Accueil plus engageant : logos des services à quitter, accès direct aux usages.
- Statuts (16/11 soir) : À faire en rouge (--danger), En cours en orange (--warning #B54708 sur #FEF0C7),
  Migré en vert. Hero : proposition « téléphone avant / après » avec cadenas ouvert rouge et fermé vert.
  Section sombre « Ton bilan en un coup d'œil » retirée ; section « Pourquoi se dégafamiser ? » ajoutée.
  Logos du bandeau cliquables vers /alternatives/[service].
- 16/11 (3e retour) : les liens vers d'autres pages (sites officiels, pages d'alternatives depuis l'accueil ou le
  bilan) s'ouvrent dans un nouvel onglet. Bilan = tableau de suivi (C'est fait / En cours / À faire, « Gmail → Proton
  Mail » avec logos), choix de l'alternative par service, sauvegarde/reprise dans un fichier JSON local.
  Sélection des alternatives : 4 critères publics (/nos-criteres) : indépendante des GAFAM, données pas le produit,
  aucun pisteur publicitaire connu (Exodus Privacy), vérifiable. Une alternative imparfaite mais bien moins intrusive
  que les GAFAM reste affichée « Avec réserves » (champ `caveats` : problème expliqué et sourcé, ex. Le Chat, Roole Map,
  Qobuz). Seuls les services trop proches des GAFAM sont écartés (src/data/excluded.json, ex. Cdiscount).
- 16/11 (4e retour) : ASSISTANT IA SUPPRIMÉ (décision du porteur, jugé pas pertinent). Ceci remplace toutes les
  mentions de l'agent IA (sections 1, 2, 4, 5, 7 et Méthode) : site 100 % statique, aucune fonction serveur.
  Engagement « L'IA, si tu veux » remplacé par « Des faits, sourcés ». Chaque service GAFAM a un dossier
  « Pourquoi le quitter ? » : faits prouvés (amendes, fuites, pisteurs, usages des données), datés et sourcés.
- 16/11 (6e retour) : NOUVELLE DA « A0 violette » (choisie par le porteur sur le canevas de pistes), qui remplace les
  valeurs de la section 3 : fond lavande #F4F3FA, cartes blanches sans bordure à ombre douce, violet --brand #6A4CF5
  (texte de lien #4128C2, fond doux #EDE9FF), encre #17142B, texte doux #4A4663, discret #6B6785. Polices auto-hébergées :
  Instrument Sans (texte, titres 700, letter-spacing -0.04em) + Instrument Serif italique pour 1 à 3 mots d'accent en
  violet dans les titres (classe .serif). Rayons : 16 (boutons, champs), 20 (petites cartes), 24-28 (panneaux).
  Bouton principal violet (un seul par écran), secondaire blanc à ombre, bouton sombre (encre) pour l'en-tête.
  Plus de halos de fond. Hero : le tableau de bord dans une FENÊTRE DE NAVIGATEUR (pas de téléphone : Gafout n'est pas
  une appli) + cartes flottantes inclinées. Statuts inchangés (rouge / orange / vert).
  Bouton « Offre-moi un café » : simple lien (aucun script tiers), réglé par PUBLIC_DONATION_URL, masqué si vide.
- 16/11 (7e retour) : le projet s'appelle désormais GAFOUT (ancien nom : Déclic). Stockage : clé gafout:v1, l'ancienne
  clé declic:v1 est reprise puis supprimée ; les fichiers de sauvegarde « declic » restent acceptés. Le dépôt GitHub
  garde son adresse PeyoDupouey/declic tant que le porteur ne le renomme pas. Réseaux sociaux : mise en garde
  « réseaux de substitution » ; Snapchat rangé dans les messageries. Bouton « Offre-moi un café ☕ » vert dans
  l'en-tête, vers Liberapay (lien à fournir par le porteur).
- Logo (16/11) : mot-symbole « gaf » (Instrument Sans 700) + « out » (Instrument Serif italique violet), sans
  pictogramme ; icône d'onglet : « g » italique blanc (tracé vectoriel de la police) sur carré violet arrondi.
- 16/11 (8e retour) : UX MOBILE. Sur petit écran, les grilles de cartes et les murs de logos deviennent des bandes
  horizontales qu'on fait glisser (classe .rail, sans JS ; une bande doit avoir position: relative et width 100 %).
  Marges latérales 16 px et grands espacements réduits à 64 px sur mobile. Inventaire du bilan : icônes d'applis,
  10 usages courants dépliés (champ `primary`), les autres sous « Autres usages ». Proton Drive compte aussi pour les photos.
- 17/11 : tableau de bord du bilan dans la DA de l'aperçu de l'accueil (carte violette du score + lignes « Gmail → Proton Mail »
  dépliables avec pastille de statut). Exception voulue par le porteur à « aucune animation en boucle » : sur ordinateur, le mur
  des logos de l'accueil défile en 3 rangées (tapis roulant), avec pause au survol/clavier, case « Mettre le défilement en
  pause » (sans JS) et arrêt complet si prefers-reduced-motion. Sur mobile, bande à faire glisser, sans défilement auto.
- 17/11 : section « Trois étapes, à ton rythme » retirée de l'accueil (décision du porteur).
- 17/11 : dépôt GitHub renommé PeyoDupouey/Gafout (liens du site mis à jour).
