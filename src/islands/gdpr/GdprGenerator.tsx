/**
 * Générateur de demande d'effacement RGPD. Tout se passe dans la page : ce que tu tapes
 * n'est ni enregistré (pas de localStorage) ni envoyé. On copie la lettre, c'est tout.
 */
import { useEffect, useState } from 'preact/hooks';
import { buildErasureRequest, mailtoLink } from '../../lib/gdpr/request';
import type { Lang } from '../../i18n/routes';

const TEXT = {
  fr: {
    copiedAddress: 'Adresse copiée',
    copyAddressFailed: 'La copie automatique a échoué : sélectionne l’adresse et copie-la.',
    subject: 'Objet :',
    copied: 'Demande RGPD copiée',
    copyFailed: 'La copie automatique a échoué : sélectionne le texte de la lettre et copie-le.',
    service: 'Service à quitter',
    name: 'Ton nom et prénom',
    email: 'Adresse e-mail de ton compte',
    emailError: 'Cette adresse ne semble pas complète, vérifie-la.',
    privacy: 'Rien de ce que tu tapes n’est enregistré ni envoyé : la lettre est préparée dans ton navigateur.',
    where: 'Où l’envoyer',
    policyEmail: (n: string, c: string) => `La politique de confidentialité de ${n} indique cette adresse pour exercer tes droits${c ? ` (${c})` : ''} :`,
    openMail: 'Ouvrir dans ma messagerie',
    copyAddress: 'Copier l’adresse',
    sendFrom: (n: string) => `Envoie-la depuis l’adresse de ton compte ${n}, pour qu’ils puissent te reconnaître.`,
    source: 'Voir la source',
    form: (n: string) => `La politique de confidentialité de ${n} indique ce formulaire de contact. Colle ta demande dans le message.`,
    policy: (n: string) => `La politique de confidentialité de ${n} liste plusieurs formulaires dans sa section « Nous contacter » : choisis celui qui concerne la confidentialité et colle ta demande.`,
    openForm: (n: string) => `Ouvrir le formulaire de contact de ${n}`,
    openPolicy: (n: string) => `Ouvrir la politique de confidentialité de ${n}`,
    unknown: (n: string) => `Nous n’avons pas encore pu vérifier le contact officiel pour ${n}. Cherche « confidentialité » ou « protection des données » dans l’aide du service : la politique de confidentialité doit indiquer comment exercer tes droits.`,
    ready: 'Ta demande, prête à copier',
    copy: 'Copier la demande',
  },
  en: {
    copiedAddress: 'Address copied',
    copyAddressFailed: 'Automatic copy failed: select the address and copy it.',
    subject: 'Subject:',
    copied: 'GDPR request copied',
    copyFailed: 'Automatic copy failed: select the text of the letter and copy it.',
    service: 'Service to leave',
    name: 'Your full name',
    email: 'Your account email address',
    emailError: 'This address does not look complete, please check it.',
    privacy: 'Nothing you type is saved or sent: the letter is prepared in your browser.',
    where: 'Where to send it',
    policyEmail: (n: string, c: string) => `The privacy policy of ${n} gives this address to exercise your rights${c ? ` (${c})` : ''}:`,
    openMail: 'Open in my email app',
    copyAddress: 'Copy the address',
    sendFrom: (n: string) => `Send it from your ${n} account address, so they can identify you.`,
    source: 'See the source',
    form: (n: string) => `The privacy policy of ${n} points to this contact form. Paste your request into the message.`,
    policy: (n: string) => `The privacy policy of ${n} lists several forms in its “Contact us” section: choose the one about privacy and paste your request.`,
    openForm: (n: string) => `Open the contact form of ${n}`,
    openPolicy: (n: string) => `Open the privacy policy of ${n}`,
    unknown: (n: string) => `We have not yet been able to verify the official contact for ${n}. Look for “privacy” or “data protection” in the service’s help: its privacy policy must explain how to exercise your rights.`,
    ready: 'Your request, ready to copy',
    copy: 'Copy the request',
  },
};

export interface GdprService {
  id: string;
  name: string;
  contact: { channel: 'email' | 'form' | 'policy'; email: string | null; target: string; controller: string | null; source: string } | null;
}

interface Props {
  services: GdprService[];
  lang?: Lang;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function GdprGenerator({ services, lang = 'fr' }: Props) {
  const t = TEXT[lang];
  const [serviceId, setServiceId] = useState(services[0]!.id);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [message, setMessage] = useState('');

  // Présélection depuis le lien (?service=gmail), lue dans le navigateur : la page est statique.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('service');
    if (wanted && services.some((s) => s.id === wanted)) setServiceId(wanted);
  }, []);

  const service = services.find((s) => s.id === serviceId)!;
  const letter = buildErasureRequest({
    serviceName: service.name,
    controller: service.contact?.controller ?? null,
    fullName,
    accountEmail: email,
    date: new Date(),
  }, lang);
  const emailInvalid = emailTouched && email.trim() !== '' && !EMAIL.test(email.trim());

  async function copyAddress(address: string) {
    setMessage('');
    try {
      await navigator.clipboard.writeText(address);
      requestAnimationFrame(() => setMessage(t.copiedAddress));
    } catch {
      requestAnimationFrame(() => setMessage(t.copyAddressFailed));
    }
  }

  async function copy() {
    const text = `${t.subject} ${letter.subject}\n\n${letter.body}`;
    setMessage('');
    try {
      await navigator.clipboard.writeText(text);
      requestAnimationFrame(() => setMessage(t.copied));
    } catch {
      requestAnimationFrame(() => setMessage(t.copyFailed));
    }
  }

  return (
    <div class="gdpr">
      <form class="gdpr__form card" onSubmit={(e) => e.preventDefault()}>
        <div class="field">
          <label class="field__label" for="rgpd-service">{t.service}</label>
          <select id="rgpd-service" class="field__input" value={serviceId} onChange={(e) => setServiceId(e.currentTarget.value)}>
            {services.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div class="field">
          <label class="field__label" for="rgpd-nom">{t.name}</label>
          <input id="rgpd-nom" class="field__input" type="text" autocomplete="name" value={fullName} onInput={(e) => setFullName(e.currentTarget.value)} />
        </div>
        <div class="field">
          <label class="field__label" for="rgpd-email">{t.email}</label>
          <input
            id="rgpd-email"
            class="field__input"
            type="email"
            autocomplete="email"
            value={email}
            aria-invalid={emailInvalid ? 'true' : undefined}
            aria-describedby={emailInvalid ? 'rgpd-email-erreur' : undefined}
            onInput={(e) => setEmail(e.currentTarget.value)}
            onBlur={() => setEmailTouched(true)}
          />
          {emailInvalid && (
            <p class="field__error" id="rgpd-email-erreur">{t.emailError}</p>
          )}
        </div>
        <p class="label gdpr__privacy">{t.privacy}</p>
      </form>

      <div class="gdpr__result">
        <h2><span class="gdpr__step">1</span> {t.where}</h2>
        {service.contact?.channel === 'email' && service.contact.email ? (
          <div class="card card--sm gdpr__where">
            <p>
              {t.policyEmail(service.name, service.contact.controller ?? '')}
            </p>
            <p class="gdpr__email">
              <strong>{service.contact.email}</strong>
            </p>
            <div class="cluster">
              <a class="btn btn--secondary btn--compact" href={mailtoLink(service.contact.email, letter)}>
                {t.openMail}
              </a>
              <button type="button" class="btn btn--secondary btn--compact" onClick={() => copyAddress(service.contact!.email!)}>
                {t.copyAddress}
              </button>
            </div>
            <p class="label">
              {t.sendFrom(service.name)}{' '}
              <a class="link" href={service.contact.source} target="_blank" rel="noopener noreferrer external">
                {t.source}
              </a>
            </p>
          </div>
        ) : service.contact ? (
          <div class="card card--sm gdpr__where">
            <p>
              {service.contact.channel === 'form'
                ? t.form(service.name)
                : t.policy(service.name)}
            </p>
            <a class="link" href={service.contact.target} target="_blank" rel="noopener noreferrer external">
              {service.contact.channel === 'form' ? t.openForm(service.name) : t.openPolicy(service.name)}
            </a>
          </div>
        ) : (
          <div class="card card--sm gdpr__where">
            <p>
              {t.unknown(service.name)}
            </p>
          </div>
        )}
        <h2><span class="gdpr__step">2</span> {t.ready}</h2>
        <div class="letter card" aria-live="polite">
          <p class="letter__subject"><strong>{t.subject}</strong> {letter.subject}</p>
          <pre class="letter__body">{letter.body}</pre>
        </div>
        <div class="cluster">
          <button type="button" class="btn btn--primary" onClick={copy}>{t.copy}</button>
          <p class="toast-region" role="status">{message && <span class="toast">{message}</span>}</p>
        </div>

      </div>
    </div>
  );
}
