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
  /** Usage courant, montré d'emblée dans l'inventaire (les autres sont repliés sous « Autres usages »). */
  primary: z.boolean().optional(),
  /** Mise en garde affichée en tête des alternatives de cet usage (ex. réseaux sociaux). */
  note: z.string().min(20).optional(),
});

/** Identifiant d'un logo de src/assets/logos (ex. `gmail`), ou null : pastille à initiales. */
const logoSlug = z.string().regex(/^[a-z0-9-]+$/).nullable();

/** Où envoyer une demande d'effacement RGPD, d'après la politique de confidentialité du service. */
export const gdprContactSchema = z
  .object({
    /**
     * `email` : adresse indiquée par la politique (délégué à la protection des données ou équipe vie privée) ;
     * `form` : formulaire de contact ; `policy` : section « contact » de la politique, qui liste plusieurs formulaires.
     */
    channel: z.enum(['email', 'form', 'policy']),
    /** Adresse e-mail, obligatoire pour le canal `email`. */
    email: z.string().email().optional(),
    /** Formulaire ou page à ouvrir (pour `email` : la politique qui donne l'adresse). */
    target: httpsUrl,
    /** Société responsable du traitement, telle que nommée dans la politique (ex. Google Ireland Limited). */
    controller: z.string().min(1).nullable(),
    /** Page de la politique de confidentialité qui indique ce contact. */
    source: httpsUrl,
    verifiedAt: isoDate,
  })
  .refine((c) => c.channel !== 'email' || !!c.email, { message: 'canal « email » sans adresse' });

export const companySchema = z.object({
  id: slug,
  label: z.string().min(1),
  /** `gafam` : Google, Apple, Meta, Amazon, Microsoft. `autre` : autre service problématique. */
  group: z.enum(['gafam', 'autre']),
});

export const serviceSchema = z.object({
  id: slug,
  name: z.string().min(1),
  /** Entreprise (src/data/companies.json) : GAFAM ou autre service problématique. */
  company: slug,
  category: slug,
  logo: logoSlug,
  gdpr: gdprContactSchema.optional(),
  /** Alternatives qui reprennent le même concept (ex. X → Bluesky), affichées en tête avec un badge. */
  closest: z.array(z.object({ id: slug, reason: z.string().min(10).max(140) })).min(1).max(2).optional(),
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
  /** Prix de départ des options ou de l'offre payante (ex. « 1 €/mois »), d'après le site officiel. */
  priceFrom: z.string().min(3).max(24).optional(),
  /** true, false, ou `partial` quand seule une partie du code est publiée. */
  openSource: z.union([z.boolean(), z.literal('partial')]).nullable(),
  /** Pays de l'éditeur, ou `community` pour un projet communautaire sans entreprise. */
  jurisdiction: z.union([countryCode, z.literal('community')]).nullable(),
  /**
   * Où sont tes données : un pays (`EU` accepté), plusieurs pays possibles, ou `device` (tout reste
   * sur ton appareil), `self-hosted` (ton propre serveur), `choice` (tu choisis ton serveur),
   * `worldwide` (serveurs répartis dans plusieurs pays).
   */
  hostingCountry: z
    .union([countryCode, z.array(countryCode).min(2), z.enum(['device', 'self-hosted', 'choice', 'worldwide'])])
    .nullable(),
  summary: z.string().min(1),
  /**
   * « Avec réserves » : alternative bien moins intrusive que les GAFAM, mais qui ne remplit pas tous
   * nos critères. Chaque problème est expliqué et sourcé (sources indépendantes acceptées ici).
   */
  caveats: z.array(z.object({ text: z.string().min(20), sources: z.array(httpsUrl).min(1) })).min(1).optional(),
  /**
   * « + / − » : ce qu'on gagne et ce qu'on perd par rapport au service GAFAM typique de l'usage,
   * d'après le site officiel (couvert par `verifiedAt`). Points courts, 4 au plus de chaque côté.
   */
  tradeoffs: z
    .object({
      gains: z.array(z.string().min(5).max(110)).min(1).max(4),
      losses: z.array(z.string().min(5).max(110)).max(4),
    })
    .optional(),
  /**
   * Lien de parrainage du porteur (ex. Proton : 20 $ de crédit pour le filleul et pour le porteur, si offre payante).
   * Affiché UNIQUEMENT dans le bilan, après que la personne a choisi cette alternative : jamais sur les fiches,
   * il n'influence ni l'ordre ni la présence d'une alternative (voir /nos-criteres#parrainage).
   */
  referral: z.object({ url: httpsUrl }).optional(),
  /** Badge « Engagement écologique » : engagement concret et sourcé (voir src/lib/alternatives/ecology.ts). */
  ecology: z
    .object({ level: z.enum(['certified', 'declared']), text: z.string().min(20), sources: z.array(httpsUrl).min(1) })
    .optional(),
  /** Pages officielles d'où viennent les informations ci-dessus : au moins une. */
  sources: z.array(httpsUrl).min(1),
  verifiedAt: isoDate,
});

/**
 * Service étudié puis écarté : il ne passe pas nos critères (`rejected`, preuve à l'appui)
 * ou on n'a trouvé aucune vérification indépendante (`unverified`). Liste publique, par transparence.
 */
export const excludedSchema = z.object({
  id: slug,
  name: z.string().min(1),
  category: slug,
  verdict: z.enum(['rejected', 'unverified']),
  reason: z.string().min(1),
  sources: z.array(httpsUrl).min(1),
  verifiedAt: isoDate,
});

export type Excluded = z.infer<typeof excludedSchema>;

/**
 * Dossier « Pourquoi le quitter ? » : faits prouvés et sourcés sur un service ou son entreprise.
 * collecte = ce que le service dit lui-même collecter (politique de confidentialité) ;
 * sanction = amende ou décision d'une autorité ; accord = argent versé pour clore des poursuites ;
 * fuite = données volées ou exposées ; pratique = usage documenté de tes données ;
 * enquete = enquête ou plainte en cours, pas encore jugée.
 */
export const factSchema = z.object({
  kind: z.enum(['collecte', 'pratique', 'sanction', 'accord', 'fuite', 'enquete']),
  date: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  /** L'essentiel en une ligne, seul visible avant de déplier ; le montant s'affiche à part. */
  title: z.string().min(10).max(62),
  text: z.string().min(40),
  sources: z.array(httpsUrl).min(1),
  /** Montant cité dans le texte (sanction ou accord), dans la devise de la source : jamais converti. */
  amount: z.object({ value: z.number().positive(), currency: z.enum(['EUR', 'USD']) }).optional(),
  /**
   * Suite donnée en justice, avec sa source. `overturned` : amende annulée (jamais comptée dans les totaux) ;
   * `appealed` : recours en cours (comptée, mais signalée).
   */
  outcome: z.object({ state: z.enum(['overturned', 'appealed']), source: httpsUrl }).optional(),
});
export const recordsSchema = z.object({
  companies: z.record(slug, z.array(factSchema).min(1)),
  services: z.record(slug, z.array(factSchema).min(1)),
});
export type Fact = z.infer<typeof factSchema>;

/** Guide de migration pas à pas : chaque étape renvoie à l'aide officielle qui la décrit. */
export const guideSchema = z.object({
  title: z.string().min(10),
  description: z.string().min(40).max(170),
  from: slug,
  to: slug,
  updated: isoDate,
  /** Temps demandé, sans chiffre inventé : « quick » = quelques minutes ; « long » = à prévoir sur une soirée ou plus. */
  effort: z.enum(['quick', 'long']),
  before: z.array(z.string().min(10)).min(1),
  steps: z.array(z.object({ title: z.string().min(5), text: z.string().min(20), sources: z.array(httpsUrl).min(1) })).min(2),
  after: z.array(z.string().min(10)).min(1),
});
export type Guide = z.infer<typeof guideSchema>;
export type Records = z.infer<typeof recordsSchema>;
export type Category = z.infer<typeof categorySchema>;
export type Company = z.infer<typeof companySchema>;
export type GdprContact = z.infer<typeof gdprContactSchema>;
export type Service = z.infer<typeof serviceSchema>;
export type Alternative = z.infer<typeof alternativeSchema>;
