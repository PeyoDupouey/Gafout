/**
 * Questions fréquentes calculées depuis les données (prix, pays) des alternatives d'un service :
 * réponses toujours exactes et sourcées, puisqu'elles reprennent les fiches. Ordre alphabétique, aucune recommandation.
 */
import type { Alternative } from '../core/schema';
import { europeStatus } from './europe';

type Alt = Pick<Alternative, 'name' | 'pricing' | 'jurisdiction'>;

const list = (names: string[], and = 'et') => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} ${and} ${names.at(-1)}`);
const sorted = (alts: Alt[]) => alts.map((a) => a.name).sort((a, b) => a.localeCompare(b, 'fr'));
const NONE = 'Pas parmi les alternatives vérifiées pour l’instant : les informations manquantes sont indiquées « Non vérifié » sur les fiches.';

export function dataFaq(target: string, alts: Alt[], lang: 'fr' | 'en' = 'fr'): { question: string; answer: string }[] {
  const free = sorted(alts.filter((a) => a.pricing === 'free' || a.pricing === 'freemium'));
  const eu = sorted(alts.filter((a) => europeStatus(a.jurisdiction) === 'eu'));
  if (lang === 'en') {
    const none = 'Not among the verified alternatives for now: missing information is marked “Not verified” on the cards.';
    return [
      {
        question: `Is there a free alternative to ${target}?`,
        answer: free.length ? `Yes: ${list(free, 'and')} ${free.length > 1 ? 'offer' : 'offers'} a free plan (sometimes with paid options). Prices are detailed on each card.` : none,
      },
      {
        question: `Is there a European alternative to ${target}?`,
        answer: eu.length ? `Yes: ${list(eu, 'and')} ${eu.length > 1 ? 'are' : 'is'} published in the European Union, so subject to the GDPR.` : none,
      },
    ];
  }
  return [
    {
      question: `Existe-t-il une alternative gratuite à ${target} ?`,
      answer: free.length
        ? `Oui : ${list(free)} ${free.length > 1 ? 'proposent' : 'propose'} une offre gratuite (parfois avec des options payantes). Le détail des prix est sur chaque fiche.`
        : NONE,
    },
    {
      question: `Existe-t-il une alternative européenne à ${target} ?`,
      answer: eu.length
        ? `Oui : ${list(eu)} ${eu.length > 1 ? 'sont éditées' : 'est éditée'} dans l’Union européenne, donc soumise${eu.length > 1 ? 's' : ''} au RGPD.`
        : NONE,
    },
  ];
}
