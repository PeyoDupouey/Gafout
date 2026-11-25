/**
 * Textes d'interface en français et en anglais (même forme, vérifiée par TypeScript et par un test).
 * Usage dans un composant Astro : `const { t, lang, href } = i18n(Astro.url.pathname);`
 * `href('/bilan')` donne le bon lien selon la langue de la page (« /en/check-up » en anglais).
 */
import { langOf, localizedPath, type Lang } from './routes';

const fr = {
  meta: {
    ogLocale: 'fr_FR',
    ogAlt: 'Gafout : quitte les GAFAM à ton rythme. Des logos Google, Meta et Microsoft remplacés par Proton Mail, Firefox, Signal…',
    skip: 'Aller au contenu',
  },
  nav: {
    main: 'Navigation principale',
    home: 'Gafout, accueil',
    alternatives: 'Alternatives',
    guides: 'Guides',
    why: 'Pourquoi les quitter',
    delete: 'Supprimer un compte',
    bilan: 'Faire mon bilan',
    menu: 'Menu',
    switchLang: 'English',
    switchLangLabel: 'Read this page in English',
  },
  donate: 'Offre-moi un café',
  footer: {
    tagline: 'projet étudiant, gratuit et open source',
    site: 'Le site',
    info: 'Informations',
    score: 'Calcul du score',
    suggest: 'Suggérer une alternative',
    source: 'Code source',
    privacy: 'Politique de confidentialité',
    criteria: 'Nos critères',
    about: 'À propos',
    legal: 'Mentions légales',
    contact: 'Contact',
  },
  breadcrumbs: { label: 'Fil d’Ariane', home: 'Accueil' },
  updated: 'Mis à jour le',
  faqTitle: 'Questions fréquentes',
  home: {
    title: 'Gafout : quitte les GAFAM à ton rythme',
    description:
      'Fais le bilan de ta dépendance à Google, Apple, Meta, Amazon et Microsoft, découvre des alternatives respectueuses de ta vie privée et migre pas à pas. Gratuit, sans compte.',
    h1: 'Coupe le cordon',
    h1Accent: 'avec les GAFAM.',
    intro:
      'Avec Gafout, fais le point sur ta dépendance à Google, Apple, Meta, Amazon et Microsoft, découvre des alternatives vérifiées et migre à ton rythme.',
    start: 'Commencer mon bilan',
    seeAlternatives: 'Voir les alternatives',
    note: 'Gratuit, sans compte, open source. Tout reste sur ton appareil.',
    wallTitle: (n: number) => `Google, Apple, Meta, Amazon, Microsoft et les autres : ${n} services que tu peux remplacer.`,
    wallSwipe: (n: number) => `Fais glisser pour voir les ${n} →`,
    pause: 'Mettre en pause le défilement des logos',
    wallLabel: (name: string) => `Alternatives à ${name}`,
    showcaseTitle: 'Tes services du quotidien,',
    showcaseAccent: 'sans',
    showcaseTitleEnd: 'les GAFAM.',
    showcaseIntro: 'Chaque service a des alternatives solides, présentées par ordre alphabétique, sans classement, et passées au crible de',
    showcaseCriteria: 'nos 4 critères',
    nAlternatives: (n: number) => `${n} alternative${n > 1 ? 's' : ''}`,
    discover: (n: number) => `Découvrir les ${n} alternatives`,
    whyTitle: 'Pourquoi se dégafamiser ?',
    whyIntro: 'Pas besoin de tout quitter d’un coup. Mais il y a de bonnes raisons de reprendre la main, un service après l’autre.',
    whyRail: 'Raisons de se dégafamiser (fais glisser pour voir la suite)',
    reasons: [
      {
        title: 'Tes données sont leur modèle économique',
        text: 'Beaucoup de services gratuits se financent par la publicité ciblée : plus ils en savent sur toi, plus ton attention se vend cher.',
      },
      {
        title: 'Moins de dépendance, moins de risques',
        text: 'Quand tout passe par un seul compte, une fuite de données, un piratage ou un compte bloqué peuvent toucher toute ta vie numérique d’un coup.',
      },
      {
        title: 'Des règles que tu connais',
        text: 'En choisissant des éditeurs européens, tes données sont gérées sous le droit européen et le RGPD, qui te donne des droits concrets : accès, portabilité, effacement.',
      },
      {
        title: 'Un choix qui compte',
        text: 'Chaque service que tu remplaces fait vivre des projets indépendants, open source ou européens, et un web moins concentré.',
      },
    ],
    whyFacts: 'Voir les faits, service par service',
    whyDelete: 'Demander la suppression d’un compte',
    usagesTitle: 'Par où commencer ?',
    usagesIntro: 'Choisis un usage : on te montre les alternatives, avec ce que disent leurs sites officiels.',
    allUsages: 'Voir tous les usages',
    allGuides: 'Les guides de migration pas à pas',
    ctaTitle: 'Prêt à reprendre la main ?',
    ctaText: 'Commence par ton bilan. Tu verras d’un coup d’œil ce qui dépend des GAFAM et par où commencer.',
    example: {
      label:
        'Exemple de tableau de bord Gafout : 62 % de dépendance aux GAFAM, Gmail migré vers Proton Mail, WhatsApp en cours vers Signal, Chrome à faire.',
      url: 'Ton bilan · Gafout',
      score: 'Ta dépendance aux GAFAM',
      scoreValue: '62 %',
      sample: 'Exemple de bilan',
      services: 'services',
      toReplace: 'à remplacer',
      freed: 'libérés',
      moves: 'Tes migrations',
      migrated: 'Migré',
      inProgress: 'En cours',
      todo: 'À faire',
      seeAlternatives: 'Voir les alternatives',
      factKicker: 'Pourquoi quitter Gmail ?',
      factBig: '325 M€',
      factText: 'd’amende CNIL pour des pubs entre tes mails, sans ton accord.',
    },
  },
};

export type Dict = typeof fr;

const en: Dict = {
  meta: {
    ogLocale: 'en_GB',
    ogAlt: 'Gafout: leave Big Tech at your own pace. Google, Meta and Microsoft logos replaced by Proton Mail, Firefox, Signal…',
    skip: 'Skip to content',
  },
  nav: {
    main: 'Main navigation',
    home: 'Gafout, home',
    alternatives: 'Alternatives',
    guides: 'Guides',
    why: 'Why leave them',
    delete: 'Delete an account',
    bilan: 'Start my check-up',
    menu: 'Menu',
    switchLang: 'Français',
    switchLangLabel: 'Lire cette page en français',
  },
  donate: 'Buy me a coffee',
  footer: {
    tagline: 'student project, free and open source',
    site: 'The site',
    info: 'Information',
    score: 'How the score works',
    suggest: 'Suggest an alternative',
    source: 'Source code',
    privacy: 'Privacy policy',
    criteria: 'Our criteria',
    about: 'About',
    legal: 'Legal notice',
    contact: 'Contact',
  },
  breadcrumbs: { label: 'Breadcrumb', home: 'Home' },
  updated: 'Updated on',
  faqTitle: 'Frequently asked questions',
  home: {
    title: 'Gafout: leave Big Tech at your own pace',
    description:
      'Check how much you depend on Google, Apple, Meta, Amazon and Microsoft, discover privacy-friendly alternatives and switch step by step. Free, no account.',
    h1: 'Cut the cord',
    h1Accent: 'with Big Tech.',
    intro:
      'With Gafout, see how much you depend on Google, Apple, Meta, Amazon and Microsoft, discover verified alternatives and switch at your own pace.',
    start: 'Start my check-up',
    seeAlternatives: 'See the alternatives',
    note: 'Free, no account, open source. Everything stays on your device.',
    wallTitle: (n: number) => `Google, Apple, Meta, Amazon, Microsoft and others: ${n} services you can replace.`,
    wallSwipe: (n: number) => `Swipe to see all ${n} →`,
    pause: 'Pause the scrolling logos',
    wallLabel: (name: string) => `Alternatives to ${name}`,
    showcaseTitle: 'Your everyday services,',
    showcaseAccent: 'without',
    showcaseTitleEnd: 'Big Tech.',
    showcaseIntro: 'Every service has solid alternatives, listed alphabetically, never ranked, and checked against',
    showcaseCriteria: 'our 4 criteria',
    nAlternatives: (n: number) => `${n} alternative${n > 1 ? 's' : ''}`,
    discover: (n: number) => `Discover all ${n} alternatives`,
    whyTitle: 'Why leave Big Tech?',
    whyIntro: 'No need to quit everything at once. But there are good reasons to take back control, one service at a time.',
    whyRail: 'Reasons to leave Big Tech (swipe to see more)',
    reasons: [
      {
        title: 'Your data is their business model',
        text: 'Many free services are paid for by targeted advertising: the more they know about you, the more your attention is worth.',
      },
      {
        title: 'Less dependence, less risk',
        text: 'When everything goes through one account, a data leak, a hack or a blocked account can hit your whole digital life at once.',
      },
      {
        title: 'Rules you know',
        text: 'With European providers, your data is handled under European law and the GDPR, which gives you real rights: access, portability, erasure.',
      },
      {
        title: 'A choice that matters',
        text: 'Every service you replace supports independent, open source or European projects, and a less concentrated web.',
      },
    ],
    whyFacts: 'See the facts, service by service',
    whyDelete: 'Request an account deletion',
    usagesTitle: 'Where to start?',
    usagesIntro: 'Pick a use: we show you the alternatives, with what their official websites say.',
    allUsages: 'See all uses',
    allGuides: 'Step-by-step switching guides',
    ctaTitle: 'Ready to take back control?',
    ctaText: 'Start with your check-up. You will see at a glance what depends on Big Tech and where to begin.',
    example: {
      label:
        'Example Gafout dashboard: 62% dependence on Big Tech, Gmail switched to Proton Mail, WhatsApp in progress to Signal, Chrome still to do.',
      url: 'Your check-up · Gafout',
      score: 'Your Big Tech dependence',
      scoreValue: '62%',
      sample: 'Example check-up',
      services: 'services',
      toReplace: 'to replace',
      freed: 'freed',
      moves: 'Your switches',
      migrated: 'Switched',
      inProgress: 'In progress',
      todo: 'To do',
      seeAlternatives: 'See the alternatives',
      factKicker: 'Why leave Gmail?',
      factBig: '€325M',
      factText: 'fine from the French regulator (CNIL) for ads between your emails, without your consent.',
    },
  },
};

const DICTS: Record<Lang, Dict> = { fr, en };

export function i18n(pathname: string) {
  const lang = langOf(pathname);
  return { lang, t: DICTS[lang], href: (frPath: string) => localizedPath(frPath, lang) };
}

export { fr as frDict, en as enDict };
