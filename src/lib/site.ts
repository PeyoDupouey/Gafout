/**
 * Réglages du site.
 * PUBLIC_DONATION_URL (variable d'environnement, facultative) remplace le lien de don par défaut :
 * la page publique Liberapay du porteur du projet. Aucun script ni widget Liberapay n'est chargé.
 */
export const DONATION_URL: string = import.meta.env.PUBLIC_DONATION_URL || 'https://liberapay.com/Peyo/donate';
