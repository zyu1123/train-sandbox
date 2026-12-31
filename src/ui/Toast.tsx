import { useEffect } from 'react';
import { useStore } from '../app/store';

/** Milliseconds that a message stays, and as many for every letter of a long one: whoever is to do something about it has to have read it. */
const LEAST = 2800;
/** A Chinese character says as much as two or three letters. */
const perLetter = (text: string): number => (/[\u3040-\u9fff]/.test(text) ? 150 : 60);

/** A short message that goes away by itself. */
export function Toast() {
  const toast = useStore((s) => s.toast);
  const dismissToast = useStore((s) => s.dismissToast);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => dismissToast(toast.id), Math.max(LEAST, perLetter(toast.text) * toast.text.length));
    return () => window.clearTimeout(timer);
  }, [toast, dismissToast]);

  if (!toast) return null;
  return (
    <div key={toast.id} className="toast" role="status">
      {toast.text}
    </div>
  );
}
