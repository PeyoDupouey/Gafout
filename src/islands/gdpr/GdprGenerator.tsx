/**
 * Générateur de demande d'effacement RGPD. Tout se passe dans la page : ce que tu tapes
 * n'est ni enregistré (pas de localStorage) ni envoyé. On copie la lettre, c'est tout.
 */
import { useEffect, useState } from 'preact/hooks';
import { buildErasureRequest, mailtoLink } from '../../lib/gdpr/request';

export interface GdprService {
  id: string;
  name: string;
  contact: { channel: 'email' | 'form' | 'policy'; email: string | null; target: string; controller: string | null; source: string } | null;
}

interface Props {
  services: GdprService[];
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function GdprGenerator({ services }: Props) {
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
  });
  const emailInvalid = emailTouched && email.trim() !== '' && !EMAIL.test(email.trim());

  async function copyAddress(address: string) {
    setMessage('');
    try {
      await navigator.clipboard.writeText(address);
      requestAnimationFrame(() => setMessage('Adresse copiée'));
    } catch {
      requestAnimationFrame(() => setMessage('La copie automatique a échoué : sélectionne l’adresse et copie-la.'));
    }
  }

  async function copy() {
    const text = `Objet : ${letter.subject}\n\n${letter.body}`;
    setMessage('');
    try {
      await navigator.clipboard.writeText(text);
      requestAnimationFrame(() => setMessage('Demande RGPD copiée'));
    } catch {
      requestAnimationFrame(() => setMessage('La copie automatique a échoué : sélectionne le texte de la lettre et copie-le.'));
    }
  }

  return (
    <div class="gdpr">
      <form class="gdpr__form card" onSubmit={(e) => e.preventDefault()}>
        <div class="field">
          <label class="field__label" for="rgpd-service">Service à quitter</label>
          <select id="rgpd-service" class="field__input" value={serviceId} onChange={(e) => setServiceId(e.currentTarget.value)}>
            {services.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div class="field">
          <label class="field__label" for="rgpd-nom">Ton nom et prénom</label>
          <input id="rgpd-nom" class="field__input" type="text" autocomplete="name" value={fullName} onInput={(e) => setFullName(e.currentTarget.value)} />
        </div>
        <div class="field">
          <label class="field__label" for="rgpd-email">Adresse e-mail de ton compte</label>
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
            <p class="field__error" id="rgpd-email-erreur">Cette adresse ne semble pas complète, vérifie-la.</p>
          )}
        </div>
        <p class="label gdpr__privacy">Rien de ce que tu tapes n’est enregistré ni envoyé : la lettre est préparée dans ton navigateur.</p>
      </form>

      <div class="gdpr__result">
        <h2><span class="gdpr__step">1</span> Où l’envoyer</h2>
        {service.contact?.channel === 'email' && service.contact.email ? (
          <div class="card card--sm gdpr__where">
            <p>
              La politique de confidentialité de {service.name} indique cette adresse pour exercer tes droits
              {service.contact.controller ? ` (${service.contact.controller})` : ''} :
            </p>
            <p class="gdpr__email">
              <strong>{service.contact.email}</strong>
            </p>
            <div class="cluster">
              <a class="btn btn--secondary btn--compact" href={mailtoLink(service.contact.email, letter)}>
                Ouvrir dans ma messagerie
              </a>
              <button type="button" class="btn btn--secondary btn--compact" onClick={() => copyAddress(service.contact!.email!)}>
                Copier l’adresse
              </button>
            </div>
            <p class="label">
              Envoie-la depuis l’adresse de ton compte {service.name}, pour qu’ils puissent te reconnaître.{' '}
              <a class="link" href={service.contact.source} target="_blank" rel="noopener noreferrer external">
                Voir la source
              </a>
            </p>
          </div>
        ) : service.contact ? (
          <div class="card card--sm gdpr__where">
            <p>
              {service.contact.channel === 'form'
                ? `La politique de confidentialité de ${service.name} indique ce formulaire de contact. Colle ta demande dans le message.`
                : `La politique de confidentialité de ${service.name} liste plusieurs formulaires dans sa section « Nous contacter » : choisis celui qui concerne la confidentialité et colle ta demande.`}
            </p>
            <a class="link" href={service.contact.target} target="_blank" rel="noopener noreferrer external">
              {service.contact.channel === 'form' ? 'Ouvrir le formulaire de contact' : 'Ouvrir la politique de confidentialité'} de {service.name}
            </a>
          </div>
        ) : (
          <div class="card card--sm gdpr__where">
            <p>
              Nous n’avons pas encore pu vérifier le contact officiel pour {service.name}. Cherche « confidentialité » ou
              « protection des données » dans l’aide du service : la politique de confidentialité doit indiquer comment exercer tes droits.
            </p>
          </div>
        )}
        <h2><span class="gdpr__step">2</span> Ta demande, prête à copier</h2>
        <div class="letter card" aria-live="polite">
          <p class="letter__subject"><strong>Objet :</strong> {letter.subject}</p>
          <pre class="letter__body">{letter.body}</pre>
        </div>
        <div class="cluster">
          <button type="button" class="btn btn--primary" onClick={copy}>Copier la demande</button>
          <p class="toast-region" role="status">{message && <span class="toast">{message}</span>}</p>
        </div>

      </div>
    </div>
  );
}
