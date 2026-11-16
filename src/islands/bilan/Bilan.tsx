/**
 * Îlot du bilan : seule partie de la page qui exécute du JavaScript.
 * Deux vues : l'inventaire (cocher ses services) et le tableau de bord.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { BilanCategory } from '../../lib/bilan/catalog';
import { toCsv } from '../../lib/export/csv';
import { Dashboard } from './Dashboard';
import { InventoryStep } from './InventoryStep';
import { useInventory } from './useInventory';

interface Props {
  catalog: BilanCategory[];
  siteUrl: string;
}

type View = 'inventory' | 'dashboard';

export default function Bilan({ catalog, siteUrl }: Props) {
  const { inventory, loaded, toggleService, toggleAlternative, changeStatus, clear } = useInventory();
  const [view, setView] = useState<View>('inventory');
  const [message, setMessage] = useState('');
  const root = useRef<HTMLDivElement>(null);

  // Au premier chargement, un bilan déjà commencé ouvre directement le tableau de bord.
  useEffect(() => {
    if (loaded && Object.keys(inventory.entries).length + Object.keys(inventory.alternatives).length > 0) setView('dashboard');
  }, [loaded]);

  // À chaque changement de vue, le focus va au titre (utile aux lecteurs d'écran).
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    root.current?.querySelector<HTMLElement>('h1')?.focus();
    window.scrollTo({ top: 0 });
  }, [view]);

  function notify(text: string) {
    setMessage('');
    // Vider puis remplir force la relecture du message par les lecteurs d'écran.
    requestAnimationFrame(() => setMessage(text));
  }

  function exportCsv() {
    const blob = new Blob([toCsv(inventory, catalog, siteUrl)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'declic-bilan.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Bilan exporté');
  }

  return (
    <div ref={root} class="bilan">
      {view === 'inventory' ? (
        <InventoryStep
          catalog={catalog}
          inventory={inventory}
          onService={toggleService}
          onAlternative={toggleAlternative}
          onDone={() => setView('dashboard')}
        />
      ) : (
        <Dashboard
          catalog={catalog}
          inventory={inventory}
          message={message}
          onStatus={(id, status) => {
            changeStatus(id, status);
            notify('Statut mis à jour');
          }}
          onEdit={() => setView('inventory')}
          onExport={exportCsv}
          onClear={() => {
            clear();
            setMessage('');
            setView('inventory');
          }}
        />
      )}
    </div>
  );
}
