/**
 * État de l'îlot du bilan : l'inventaire, chargé depuis le navigateur et sauvegardé à
 * chaque changement. Toute la logique vient de lib/ (déjà testée) ; ce hook ne fait que
 * la brancher sur Preact.
 */
import { useCallback, useEffect, useState } from 'preact/hooks';
import { EMPTY_INVENTORY, type EntryStatus, type Inventory, type ServiceId } from '../../lib/core/types';
import { setChoice, setStatus, type InventoryChoice } from '../../lib/sources/manual';
import { clearInventory, loadInventory, saveInventory } from '../../lib/storage/local';

export function useInventory() {
  // Rendu serveur : inventaire vide. Le vrai contenu est lu dans le navigateur au montage.
  const [inventory, setInventory] = useState<Inventory>(EMPTY_INVENTORY);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setInventory(loadInventory());
    setLoaded(true);
  }, []);

  const update = useCallback((next: Inventory) => {
    setInventory(next);
    saveInventory(next);
  }, []);

  return {
    inventory,
    loaded,
    choose: (id: ServiceId, choice: InventoryChoice) => update(setChoice(inventory, id, choice, new Date())),
    changeStatus: (id: ServiceId, status: EntryStatus) => update(setStatus(inventory, id, status, new Date())),
    clear: () => {
      clearInventory();
      setInventory(EMPTY_INVENTORY);
    },
  };
}
