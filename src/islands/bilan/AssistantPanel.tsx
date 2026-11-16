/**
 * Panneau de l'assistant IA. Éteint par défaut ; tout Déclic fonctionne sans lui.
 * Une fois activé, il n'envoie QUE la liste des services cochés et la question, après avoir
 * masqué adresses mail et numéros de téléphone (le serveur les masque aussi).
 * Rien n'est enregistré, à part le choix « activé » dans ce navigateur.
 */
import { useEffect, useState } from 'preact/hooks';
import { redactPersonalData } from '../../lib/assistant/redact';

const STORAGE_KEY = 'declic:assistant';
const MAX = 500;

interface Props {
  /** Services GAFAM cochés : identifiants envoyés, noms affichés. */
  services: { id: string; name: string }[];
}

function readEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
}

function writeEnabled(on: boolean) {
  try {
    if (on) localStorage.setItem(STORAGE_KEY, 'on');
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* navigation privée : le choix ne sera simplement pas retenu */
  }
}

export function AssistantPanel({ services }: Props) {
  const [enabled, setEnabled] = useState(false);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');

  useEffect(() => setEnabled(readEnabled()), []);

  function toggle(on: boolean) {
    setEnabled(on);
    writeEnabled(on);
    if (!on) {
      setAnswer('');
      setError('');
    }
  }

  const preview = redactPersonalData(question);

  async function ask(event: Event) {
    event.preventDefault();
    if (!question.trim() || loading) return;
    setLoading(true);
    setAnswer('');
    setError('');
    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        // Uniquement ces deux champs, la question déjà masquée.
        body: JSON.stringify({ services: services.map((s) => s.id), question: preview.text }),
      });
      if (res.status === 404) {
        setError('L’assistant n’est pas disponible sur ce serveur. En local, lance « npm run dev:full » avec ta clé Mistral.');
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { answer?: string; error?: string };
      if (!res.ok || !data.answer) setError(data.error ?? 'L’assistant n’a pas pu répondre. Réessaie dans un instant.');
      else setAnswer(data.answer);
    } catch {
      setError('Impossible de joindre l’assistant. Vérifie ta connexion.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <aside class="assistant card" aria-labelledby="assistant-titre">
      <div class="assistant__head">
        <h2 id="assistant-titre">Assistant IA</h2>
        <button
          type="button"
          class="switch"
          role="switch"
          aria-checked={enabled}
          aria-label="Activer l'assistant IA"
          onClick={() => toggle(!enabled)}
        />
      </div>
      <div class="assistant__box">
        <p class="assistant__box-title">Ce qu'il reçoit si tu l'actives</p>
        <ul class="assistant__list">
          <li class="assistant__yes">la liste des services cochés</li>
          <li class="assistant__yes">les questions que tu poses</li>
          <li class="assistant__no">jamais ton adresse mail ni tes identifiants</li>
        </ul>
      </div>

      {!enabled ? (
        <>
          <button type="button" class="btn btn--secondary btn--compact" onClick={() => toggle(true)}>
            Activer l'assistant
          </button>
          <p class="label assistant__note">Tout le reste de Déclic fonctionne sans lui. Les questions sont traitées par Mistral AI (Paris), rien n’est conservé par Déclic.</p>
        </>
      ) : (
        <form class="assistant__form" onSubmit={ask}>
          <div class="field">
            <label class="field__label" for="assistant-question">Ta question</label>
            <textarea
              id="assistant-question"
              class="field__input"
              maxLength={MAX}
              rows={4}
              value={question}
              aria-describedby="assistant-aide"
              onInput={(e) => setQuestion(e.currentTarget.value)}
              placeholder="Ex. : par quoi commencer pour quitter Gmail ?"
            />
            <p id="assistant-aide" class="label assistant__note">
              {question.length}/{MAX} caractères. Envoyé : {services.length} service{services.length > 1 ? 's' : ''} coché{services.length > 1 ? 's' : ''} et ta question.
            </p>
            {preview.redacted && (
              <p class="assistant__warning" role="status">Ton adresse ou ton numéro sera masqué avant l’envoi.</p>
            )}
          </div>
          <button type="submit" class="btn btn--secondary btn--compact" aria-busy={loading} disabled={loading || !question.trim()}>
            {loading && <span class="spinner" aria-hidden="true" />}
            {loading ? 'Réflexion en cours…' : 'Poser la question'}
          </button>
          <div class="assistant__answer" aria-live="polite">
            {answer && <p class="assistant__answer-text">{answer}</p>}
            {error && <p class="field__error">{error}</p>}
          </div>
        </form>
      )}
    </aside>
  );
}
