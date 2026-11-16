/**
 * Réglages du site, lus au build depuis les variables d'environnement publiques.
 * PUBLIC_DONATION_URL : lien de don (Buy Me a Coffee, Liberapay…). Vide = bouton masqué.
 */
export const DONATION_URL: string = import.meta.env.PUBLIC_DONATION_URL ?? '';
