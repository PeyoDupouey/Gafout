/** Confirmation immédiate après chaque action (role="status" : annoncée par les lecteurs d'écran). */
export interface Toast {
  text: string;
  error: boolean;
}

export function ToastRegion({ message }: { message: Toast | null }) {
  return (
    <div class="toast-region" role="status">
      {message && <span class={`toast${message.error ? ' toast--error' : ''}`}>{message.text}</span>}
    </div>
  );
}
