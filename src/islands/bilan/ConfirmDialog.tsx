import { useEffect, useRef } from 'preact/hooks';
import { useStrings } from './strings';

interface Props {
  open: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Fenêtre de confirmation basée sur <dialog> : le navigateur gère le piège du focus,
 * la touche Échap et le fond inerte. Le focus revient ensuite sur le bouton d'origine.
 */
export function ConfirmDialog({ open, title, text, confirmLabel, onCancel, onConfirm }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const { s: strings } = useStrings();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Fermeture immédiate au clic, sans attendre le prochain rendu de Preact.
  function close(then: () => void) {
    ref.current?.close();
    then();
  }

  return (
    <dialog ref={ref} class="dialog" aria-labelledby="dialog-titre" onCancel={onCancel}>
      <h2 id="dialog-titre">{title}</h2>
      <p>{text}</p>
      <div class="cluster dialog__actions">
        <button type="button" class="btn btn--secondary btn--compact" onClick={() => close(onCancel)} autofocus>
          {strings.cancel}
        </button>
        <button type="button" class="btn btn--danger btn--compact" onClick={() => close(onConfirm)}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
