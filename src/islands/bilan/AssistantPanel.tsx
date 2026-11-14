/**
 * Panneau de l'assistant IA. Il reste éteint tant que l'assistant n'est pas branché
 * (phase 7) : l'interrupteur est désactivé et rien n'est jamais envoyé.
 */
export function AssistantPanel() {
  return (
    <aside class="assistant card" aria-labelledby="assistant-titre">
      <div class="assistant__head">
        <h2 id="assistant-titre">Assistant IA</h2>
        <button type="button" class="switch" role="switch" aria-checked={false} aria-label="Activer l'assistant IA" disabled />
      </div>
      <div class="assistant__box">
        <p class="assistant__box-title">Ce qu'il reçoit si tu l'actives</p>
        <ul class="assistant__list">
          <li class="assistant__yes">la liste des services cochés</li>
          <li class="assistant__yes">les questions que tu poses</li>
          <li class="assistant__no">jamais ton adresse mail ni tes identifiants</li>
        </ul>
      </div>
      <button type="button" class="btn btn--secondary btn--compact" disabled>
        Activer l'assistant
      </button>
      <p class="label assistant__note">Bientôt disponible. Tout le reste de Déclic fonctionne sans lui.</p>
    </aside>
  );
}
