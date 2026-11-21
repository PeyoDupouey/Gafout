/**
 * Rubrique Banques : en plus du site officiel de chaque banque, seules ces sources indépendantes sont admises.
 * Exodus Privacy (pisteurs des applis), Reclaim Finance et Banking on Climate Chaos (énergies fossiles),
 * EPI / Wero (banques compatibles), B Lab et Finansol (labels).
 */
export const BANK_SOURCE_WHITELIST = [
  'exodus-privacy.eu.org',
  'reclaimfinance.org',
  'bankingonclimatechaos.org',
  'epicompany.eu',
  'wero-wallet.eu',
  'bcorporation.net',
  'finansol.org',
];

export const BANK_KIND_LABEL = {
  cooperative: 'Banque coopérative',
  neobank: 'Néobanque',
  payment: 'Compte de paiement (pas une banque)',
  traditional: 'Banque traditionnelle',
} as const;

/** Énergies fossiles : ce que dit la source, résumé en une pastille. */
export const FOSSIL_LABEL = {
  excludes: { label: 'Exclut les énergies fossiles', tone: 'migrated' },
  exiting: { label: 'Sortie du pétrole et du gaz annoncée', tone: 'in-progress' },
  finances: { label: 'Finance encore les énergies fossiles', tone: 'alert' },
} as const;
