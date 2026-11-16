/**
 * Schémas des données du catalogue (src/data/*.json).
 *
 * Ils servent deux fois : au build, via les collections Astro (content.config.ts), qui
 * refusent de construire le site si une donnée est invalide ; et dans les tests.
 */
import { z } from 'astro/zod';

const slug = z.string().regex(/^[a-z0-9-]+$/, 'identifiant en minuscules avec tirets');
/** Date AAAA-MM-JJ. */
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date au format AAAA-MM-JJ');
const httpsUrl = z.url({ protocol: /^https$/ });

/** Usage (mail, calendrier…). Le poids du score de dépendance porte sur l'usage. */
export const categorySchema = z.object({
  id: slug,
  label: z.string().min(1),
  /** Forme utilisée dans les phrases : « Alternatives pour tes mails ». */
  possessive: z.string().min(1),
  /** Nom de l'icône d'usage (src/components/icons). */
  icon: z.string().min(1),
  weight: z.number().int().min(1).max(3),
  weightReason: z.string().min(1),
});

/** Identifiant d'un logo Simple Icons (ex. `gmail`), ou null : pastille à initiales. */
const logoSlug = z.string().regex(/^[a-z0-9]+$/).nullable();

/** Où envoyer une demande d'effacement RGPD, d'après la politique de confidentialité du service. */
export const gdprContactSchema = z.object({
  /** `form` : formulaire de contact ; `policy` : section « contact » de la politique, qui liste plusieurs formulaires. */
  channel: z.enum(['form', 'policy']),
  target: httpsUrl,
  /** Société responsable du traitement, telle que nommée dans la politique (ex. Google Ireland Limited). */
  controller: z.string().min(1).nullable(),
  /** Page de la politique de confidentialité qui indique ce contact. */
  source: httpsUrl,
  verifiedAt: isoDate,
});

export const serviceSchema = z.object({
  id: slug,
  name: z.string().min(1),
  company: z.enum(['google', 'apple', 'meta', 'amazon', 'microsoft']),
  category: slug,
  logo: logoSlug,
  gdpr: gdprContactSchema.optional(),
});

/** Code pays ISO 3166-1 alpha-2, ex. `CH`. */
const countryCode = z.string().regex(/^[A-Z]{2}$/, 'code pays ISO à deux lettres');

/**
 * Une alternative. Règle éditoriale : un champ factuel n'est rempli que si une page
 * officielle de l'alternative (listée dans `sources`) l'affirme. Sinon il vaut `null`
 * et le site affiche « Non vérifié ».
 */
export const alternativeSchema = z.object({
  id: slug,
  name: z.string().min(1),
  url: httpsUrl,
  /** Usages couverts (ex. `messagerie`). Aucune alternative n'est « recommandée » : ordre alphabétique. */
  categories: z.array(slug).min(1),
  logo: logoSlug,
  /** Gratuit, gratuit avec options payantes, ou payant. */
  pricing: z.enum(['free', 'freemium', 'paid']).nullable(),
  priceNote: z.string().min(1).optional(),
  openSource: z.boolean().nullable(),
  /** Pays de l'entreprise ou de l'organisation qui édite le service. */
  jurisdiction: countryCode.nullable(),
  /** Pays où sont stockées les données, si la source le précise. */
  hostingCountry: countryCode.nullable(),
  summary: z.string().min(1),
  /** Pages officielles d'où viennent les informations ci-dessus : au moins une. */
  sources: z.array(httpsUrl).min(1),
  verifiedAt: isoDate,
});

export type Category = z.infer<typeof categorySchema>;
export type GdprContact = z.infer<typeof gdprContactSchema>;
export type Service = z.infer<typeof serviceSchema>;
export type Alternative = z.infer<typeof alternativeSchema>;
