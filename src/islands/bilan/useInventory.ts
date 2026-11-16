/**
 * État de l'îlot du bilan : l'inventaire, lu dans le navigateur au montage et sauvegardé
 * à chaque changement. Toute la logique vient de lib/ (testée) ; ce hook la branche sur Preact.
 */
import { useCallback, useEffect, useState } from 'preact/hooks';
import { EMPTY_INVENTORY, type EntryStatus, type Inventory } from '../../lib/core/types';
import { chooseAlternative, setStatus, toggleAlternative, toggleService } from '../../lib/sources/manual';
import { clearInventory, loadInventory, saveInventory } from '../../lib/storage/local';

export function useInventory() {
  const [inventory, setInventory] = useState<Inventory>(EMPTY_INVENTORY);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setInventory(loadInventory());
    setLoaded(true);
  }, []);

  // Mise à jour fonctionnelle : deux clics rapides ne s'écrasent jamais.
  const update = useCallback((change: (inv: Inventory) => Inventory) => {
    setInventory((current) => {
      const next = change(current);
      saveInventory(next);
      return next;
    });
  }, []);

  return {
    inventory,
    loaded,
    toggleService: (id: string, on: boolean) => update((inv) => toggleService(inv, id, on, new Date())),
    toggleAlternative: (id: string, on: boolean) => update((inv) => toggleAlternative(inv, id, on, new Date())),
    changeStatus: (id: string, status: EntryStatus) => update((inv) => setStatus(inv, id, status, new Date())),
    chooseTarget: (id: string, target: string | null) => update((inv) => chooseAlternative(inv, id, target, new Date())),
    /** Remplace tout le bilan (reprise d'un fichier de sauvegarde déjà validé). */
    replace: (next: Inventory) => update(() => next),
    clear: () => {
      clearInventory();
      setInventory(EMPTY_INVENTORY);
    },
  };
}
