/**
 * Îlot du bilan : seule partie de la page qui exécute du JavaScript.
 * Deux vues : l'inventaire (cocher ses services) et le tableau de bord.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { BilanCategory } from '../../lib/bilan/catalog';
import type { GuideIndex } from '../../lib/guides';
import { toCsv } from '../../lib/export/csv';
import type { Inventory } from '../../lib/core/types';
import { fromBackup, toBackup } from '../../lib/storage/local';
import { ConfirmDialog } from './ConfirmDialog';
import type { Toast } from './Toast';
import { Dashboard } from './Dashboard';
import { InventoryStep } from './InventoryStep';
import { useInventory } from './useInventory';

interface Props {
  catalog: BilanCategory[];
  siteUrl: string;
  guides: GuideIndex;
}

type View = 'inventory' | 'dashboard';

export default function Bilan({ catalog, siteUrl, guides }: Props) {
  const { inventory, loaded, toggleService, toggleAlternative, changeStatus, chooseTarget, replace, clear } = useInventory();
  const [pending, setPending] = useState<Inventory | null>(null);
  const [view, setView] = useState<View>('inventory');
  const [message, setMessage] = useState<Toast | null>(null);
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

  function notify(text: string, error = false) {
    setMessage(null);
    // Vider puis remplir force la relecture du message par les lecteurs d'écran.
    requestAnimationFrame(() => setMessage({ text, error }));
  }

  function download(content: string, type: string, name: string) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCsv() {
    download(toCsv(inventory, catalog, siteUrl), 'text/csv;charset=utf-8', 'declic-bilan.csv');
    notify('Bilan exporté');
  }

  function backup() {
    download(toBackup(inventory, new Date()), 'application/json', 'declic-sauvegarde.json');
    notify('Sauvegarde téléchargée');
  }

  /** Le fichier est lu dans le navigateur : il n'est envoyé nulle part. */
  async function restore(file: File) {
    const next = file.size < 1_000_000 ? fromBackup(await file.text()) : null;
    if (!next) {
      notify('Ce fichier n’est pas une sauvegarde Déclic', true);
      return;
    }
    const current = Object.keys(inventory.entries).length + Object.keys(inventory.alternatives).length;
    if (current > 0) setPending(next);
    else apply(next);
  }

  function apply(next: Inventory) {
    replace(next);
    setPending(null);
    setView('dashboard');
    notify('Bilan repris depuis ta sauvegarde');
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
          onRestore={restore}
          message={message}
        />
      ) : (
        <Dashboard
          catalog={catalog}
          guides={guides}
          inventory={inventory}
          message={message}
          onStatus={(id, status) => {
            changeStatus(id, status);
            notify('Statut mis à jour');
          }}
          onTarget={(id, target) => {
            chooseTarget(id, target);
            notify(target ? 'Alternative choisie' : 'Choix retiré');
          }}
          onEdit={() => {
            setMessage(null);
            setView('inventory');
          }}
          onExport={exportCsv}
          onBackup={backup}
          onRestore={restore}
          onClear={() => {
            clear();
            setMessage(null);
            setView('inventory');
          }}
        />
      )}
      <ConfirmDialog
        open={pending !== null}
        title="Remplacer ton bilan actuel ?"
        text="Ton bilan actuel sera remplacé par celui de ta sauvegarde."
        confirmLabel="Oui, remplacer"
        onCancel={() => setPending(null)}
        onConfirm={() => pending && apply(pending)}
      />
    </div>
  );
}
