# Kit visibilité de Gafout

À soumettre **toi-même** (un compte par site). Chiffres au 25/11/2026 : 87 services, 115 alternatives, 26 usages,
12 guides. Mets-les à jour avant de copier.

## Textes prêts à coller

**Nom :** Gafout
**Adresse :** https://gafout.com
**Code source :** https://github.com/PeyoDupouey/Gafout (AGPL-3.0)
**Langue :** français
**Prix :** gratuit, sans compte, sans publicité

**Description courte (≤ 160 caractères)**
> Fais le bilan de ta dépendance aux GAFAM et trouve des alternatives vérifiées et sourcées. Gratuit, open source, aucune donnée collectée.

**Description longue**
> Gafout est un site français, gratuit et open source, qui aide les non-experts à réduire leur dépendance à Google,
> Apple, Meta, Amazon et Microsoft. On coche les services qu'on utilise et on obtient un score de dépendance, calculé
> dans le navigateur, sans compte ni collecte de données. Pour chacun des 87 services, Gafout compare des alternatives
> (prix, pays, code ouvert, ce qu'on gagne et ce qu'on perd), vérifiées selon 4 critères publics et toutes sourcées
> sur les sites officiels, sans en recommander aucune. Le site propose aussi des guides de migration pas à pas et des
> lettres de suppression de compte RGPD prêtes à envoyer.

**Mots-clés / étiquettes :** degoogle, dégafamiser, vie privée, alternatives, RGPD, open source, GAFAM, privacy

## Annuaires et listes (du plus utile au moins utile)

| Où | Quoi soumettre | Comment |
|---|---|---|
| Framalibre (Framasoft) | fiche « Gafout » (catégorie vie privée / services) | formulaire « Ajouter une ressource » sur framalibre.org (compte gratuit) |
| AlternativeTo | Gafout comme alternative à « Privacy Guides », « European Alternatives », « Switching.software » | bouton « Suggest new application » (compte gratuit) |
| european-alternatives.eu | Gafout comme ressource / outil de migration | formulaire de contact du site |
| awesome-privacy (GitHub) | une ligne dans la section « guides / ressources » | pull request en suivant leur CONTRIBUTING |
| Listes « degoogle » sur GitHub | une ligne « French guide & dependency check » | pull request, en anglais |
| Hacker News | « Show HN: Gafout – a dependency check to leave Big Tech (French) » | une seule fois, un jour de semaine le matin (heure US) |

## Communautés (lire les règles d'autopromotion avant)

- **Reddit :** r/degoogle (anglais, flair « Tutorial » / « Resource »), r/france (souvent seulement le fil
  « Forum Libre »), r/BuyFromEU, r/privacy (règles strictes). Un sous-forum à la fois, quelques jours d'écart, dire
  « c'est mon projet », rester répondre aux commentaires.
- **Mastodon :** instances francophones (piaille.fr, mamot.fr, framapiaf.org), hashtags #degooglisation #vieprivée
  #logicielLibre.
- **Bluesky :** mêmes posts, plus courts.
- **Newsletters / médias :** blogs sur la souveraineté numérique, La Quadrature du Net (contact), Next.ink
  (rubrique « actus » lecteurs). Envoyer un mail court : ce que fait Gafout, pourquoi c'est différent (sourcé, neutre,
  aucune donnée), lien, « projet étudiant ».

## Ce qui est automatisé

- **Jeudi 18 h 47 :** une tâche Claude prépare 5 à 8 réponses à des discussions récentes et 3 posts Mastodon/Bluesky.
  Elle ne publie rien : c'est toi qui postes.
- **Lundi 14 h 23 :** tri des suggestions d'alternatives, puis pull request à valider.
- **Le 1er du mois :** vérification des sources, des prix et des contacts RGPD.

## Côté technique (déjà en place)

`/llms.txt` (sommaire pour les IA, avec toutes les pages de service), `/llms-full.txt` (toutes les alternatives en
texte), `robots.txt` (robots d'IA autorisés), sitemap, JSON-LD (WebSite, Organization, WebApplication, FAQPage,
HowTo sur les guides, BreadcrumbList, ItemList, Article), FAQ calculée « gratuite ? européenne ? » sur chaque page
d'alternatives, section « Comment citer Gafout » sur /a-propos.


## Outils pour les moteurs de recherche (à faire une fois, par le porteur)

1. **Bing Webmaster Tools** (https://www.bing.com/webmasters) : ajouter gafout.com, valider (le plus simple :
   importer depuis Google Search Console, ou enregistrement DNS chez Cloudflare), puis soumettre
   https://gafout.com/sitemap-index.xml. Bing alimente aussi Qwant, Ecosia et DuckDuckGo.
2. **Google Search Console** (si tu l'acceptes : c'est un service Google) : même démarche, propriété « Domaine »
   validée par un enregistrement DNS chez Cloudflare, puis soumettre le sitemap.
3. **IndexNow** : après chaque mise en ligne importante, lancer `npm run indexnow` sur ton ordinateur.
   La réponse HTTP 200 ou 202 signifie que c'est reçu.
4. **Dépôt GitHub public** : lien entrant depuis github.com et crédibilité « open source ».
