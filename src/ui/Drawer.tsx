import type { ReactNode } from 'react';
import { useStore } from '../app/store';
import { t } from '../lang';

/** Closes whatever is open over the table, as Esc does, or something else that has another key. */
export function CloseButton({ keyName = 'Esc', onClose = useStore.getState().cancel }: { keyName?: string; onClose?: () => void }) {
  return (
    <button className="btn close" onClick={onClose} aria-label={t('关上')} title={t('关上（{keys}）', { keys: keyName })}>
      <svg viewBox="0 0 16 16" aria-hidden>
        <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
      </svg>
    </button>
  );
}

/** A panel laid over the table to choose something from. */
export function Drawer({ name, title, about, children }: { name: string; title: string; about: string; children: ReactNode }) {
  return (
    <section className={`panel drawer ${name}`} aria-label={title}>
      <header className="drawer-head">
        <h2>{title}</h2>
        <p className="sub">{about}</p>
        <CloseButton />
      </header>
      <div className="drawer-body">{children}</div>
    </section>
  );
}
