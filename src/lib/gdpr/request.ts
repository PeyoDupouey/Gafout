/**
 * Lettre de demande d'effacement (article 17 du RGPD).
 * Le délai et le recours reprennent la formulation de la CNIL :
 * https://www.cnil.fr/fr/le-droit-leffacement-supprimer-vos-donnees-en-ligne
 * Rien n'est envoyé ni enregistré : la lettre est seulement générée pour être copiée.
 */
import { formatDateFr } from '../alternatives/format';

export interface ErasureRequestInput {
  serviceName: string;
  /** Responsable du traitement, si connu (ex. « Google Ireland Limited »). */
  controller: string | null;
  fullName: string;
  accountEmail: string;
  date: Date;
}

export interface ErasureRequest {
  subject: string;
  body: string;
}

const orPlaceholder = (value: string, placeholder: string) => value.trim() || `[${placeholder}]`;

export function buildErasureRequest({ serviceName, controller, fullName, accountEmail, date }: ErasureRequestInput): ErasureRequest {
  const email = orPlaceholder(accountEmail, 'adresse e-mail de ton compte');
  const name = orPlaceholder(fullName, 'ton nom et prénom');
  const lines = [
    ...(controller ? [`À l’attention de ${controller}`, ''] : []),
    'Madame, Monsieur,',
    '',
    `Conformément à l’article 17 du Règlement général sur la protection des données (RGPD), je vous demande d’effacer l’ensemble des données personnelles me concernant liées au compte ${serviceName} associé à l’adresse ${email}, puis de supprimer ce compte.`,
    '',
    'Je vous remercie de procéder à cet effacement dans les meilleurs délais et au plus tard dans un délai d’un mois à compter de la réception de cette demande, et de m’en confirmer la réalisation. Si vous estimez ne pas pouvoir y donner suite, merci de m’en indiquer les motifs. À défaut de réponse satisfaisante dans ce délai, je me réserve le droit de saisir la CNIL.',
    '',
    'Je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.',
    '',
    name,
    `Le ${formatDateFr(date.toISOString().slice(0, 10))}`,
  ];
  return {
    subject: `Demande d’effacement de mes données personnelles (article 17 du RGPD) – ${serviceName}`,
    body: lines.join('\n'),
  };
}

/**
 * Lien mailto: qui ouvre la messagerie avec le destinataire, l'objet et la lettre déjà remplis.
 * Les retours à la ligne sont encodés en CRLF, comme le demande la norme des liens mailto (RFC 6068).
 */
export function mailtoLink(to: string, { subject, body }: ErasureRequest): string {
  const enc = (text: string) => encodeURIComponent(text.replace(/\r?\n/g, '\r\n'));
  return `mailto:${to}?subject=${enc(subject)}&body=${enc(body)}`;
}
