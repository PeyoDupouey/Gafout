/** Drapeaux et statut « européen » d'une alternative, d'après le pays de son éditeur. */
import type { Alternative } from '../core/schema';

/** « FR » → 🇫🇷 : deux « lettres régionales » Unicode forment le drapeau. */
export function flagEmoji(code: string): string {
  return [...code.toUpperCase()].map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65)).join('');
}

/** Les 27 pays de l'UE + Islande, Liechtenstein et Norvège (Espace économique européen) : le RGPD s'y applique. */
const EEA = new Set([
  'AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'HU', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT',
  'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK', 'IS', 'LI', 'NO',
]);

/** Pays européens hors EEE dont la protection des données est reconnue « adéquate » par la Commission européenne. */
const ADEQUATE = new Set(['CH', 'GB']);

export type EuropeStatus = 'eu' | 'adequate' | null;

export function europeStatus(jurisdiction: Alternative['jurisdiction']): EuropeStatus {
  if (!jurisdiction || jurisdiction === 'community') return null;
  if (EEA.has(jurisdiction)) return 'eu';
  if (ADEQUATE.has(jurisdiction)) return 'adequate';
  return null;
}

/** Sources de la mention « Alternative européenne ». */
export const EUROPE_SOURCES = {
  gdprScope: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32016R0679',
  adequacy: 'https://commission.europa.eu/law/law-topic/data-protection/international-dimension-data-protection/adequacy-decisions_en',
  cloudAct: 'https://www.justice.gov/criminal/media/999601/dl?inline=',
};
