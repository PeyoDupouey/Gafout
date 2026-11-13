import { useState } from 'preact/hooks';
import { Switch } from './Switch';

/** Démonstration de l'interrupteur pour la page interne /styleguide. */
export default function SwitchDemo() {
  const [on, setOn] = useState(false);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
      <Switch id="switch-demo" label="Activer l'exemple" checked={on} onChange={setOn} />
      <span class="label">{on ? 'Activé' : 'Désactivé'}</span>
    </div>
  );
}
