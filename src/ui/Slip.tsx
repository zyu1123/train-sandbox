import { type ReactNode, useEffect, useRef, useState } from 'react';

/** A button in the top bar, and the slip of paper that hangs below it once it has been pressed. What is on it may put it away itself. Where the mark says it all, the name may be left out. */
export function Slip({ name, title, mark, bare, children }: { name: string; title: string; mark?: ReactNode; bare?: boolean; children: ReactNode | ((close: () => void) => ReactNode) }) {
  const [open, setOpen] = useState(false);
  const holder = useRef<HTMLDivElement>(null);

  // it goes away like anything else that has been opened: by a click beside it, or Esc
  useEffect(() => {
    if (!open) return;
    const elsewhere = (e: PointerEvent): void => {
      if (!holder.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      e.stopPropagation();
    };
    window.addEventListener('pointerdown', elsewhere, true);
    window.addEventListener('keydown', escape, true);
    return () => {
      window.removeEventListener('pointerdown', elsewhere, true);
      window.removeEventListener('keydown', escape, true);
    };
  }, [open]);

  return (
    <div className="slip-holder" ref={holder}>
      <button className="btn" aria-expanded={open} aria-label={bare ? name : undefined} onClick={() => setOpen(!open)} title={title}>
        {mark}
        {!bare && <span> {name}</span>}
      </button>
      {open && (
        <section className="panel slip" aria-label={name}>
          {typeof children === 'function' ? children(() => setOpen(false)) : children}
        </section>
      )}
    </div>
  );
}
