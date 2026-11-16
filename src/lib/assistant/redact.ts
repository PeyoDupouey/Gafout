/**
 * Masque les données personnelles qu'on aurait tapées par erreur dans une question à
 * l'assistant : adresses mail et numéros de téléphone. Utilisé dans le navigateur (avant
 * l'envoi, pour prévenir) ET sur le serveur (garantie, même si le navigateur est contourné).
 */
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
/** Suite de chiffres avec espaces, points, tirets ou indicatif ; retenue seulement si 9 chiffres ou plus. */
const PHONE_CANDIDATE = /\+?\d[\d\s.-]{7,}\d/g;

export function redactPersonalData(input: string): { text: string; redacted: boolean } {
  let redacted = false;
  const text = input
    .replace(EMAIL, () => {
      redacted = true;
      return '[adresse masquée]';
    })
    .replace(PHONE_CANDIDATE, (match) => {
      if (match.replace(/\D/g, '').length < 9) return match;
      redacted = true;
      return '[numéro masqué]';
    });
  return { text, redacted };
}
