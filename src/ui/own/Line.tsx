import type { ReactNode } from 'react';

/** One thing that can be said about a model: what it is about, and what there is to choose from. */
export function Line({ name, note, children }: { name: string; note?: string; children: ReactNode }) {
  return (
    <div className="own-line">
      <span className="own-name">{name}</span>
      <div className="own-choice">
        {children}
        {note && <span className="own-note">{note}</span>}
      </div>
    </div>
  );
}
