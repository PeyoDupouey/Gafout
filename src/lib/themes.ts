/** Six thèmes pour ranger les usages sur /alternatives (chaque usage dans un seul thème, vérifié par un test). */
export const THEMES: { id: string; label: { fr: string; en: string }; usages: string[] }[] = [
  { id: 'communiquer', label: { fr: 'Communiquer', en: 'Communicate' }, usages: ['messagerie', 'messageries-instantanees', 'visio', 'reseaux-sociaux', 'contacts', 'agenda'] },
  { id: 'fichiers', label: { fr: 'Mes fichiers', en: 'My files' }, usages: ['stockage', 'photos', 'documents', 'notes', 'formulaires'] },
  { id: 'web', label: { fr: 'Sur le web', en: 'On the web' }, usages: ['navigateur', 'recherche', 'ia', 'traduction', 'cartes', 'achats', 'paiements'] },
  { id: 'proteger', label: { fr: 'Me protéger', en: 'Stay safe' }, usages: ['mots-de-passe', 'double-authentification', 'vpn', 'dns', 'domaines'] },
  { id: 'medias', label: { fr: 'Regarder, écouter', en: 'Watch and listen' }, usages: ['video', 'musique', 'podcasts', 'medias'] },
  { id: 'appareils', label: { fr: 'Mes appareils', en: 'My devices' }, usages: ['telephone', 'ordinateur', 'clavier', 'assistants-vocaux'] },
];
