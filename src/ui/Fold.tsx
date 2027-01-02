import { type Foldable, useTaste } from '../app/taste';

/** An arrow, downwards to fold something away and upwards to have it back. */
export const Arrow = ({ up = false }: { up?: boolean }) => (
  <svg className="arrow" viewBox="0 0 12 8" aria-hidden>
    <path d={up ? 'M1.5 6.3 6 1.7l4.5 4.6' : 'M1.5 1.7 6 6.3l4.5-4.6'} />
  </svg>
);

/** The small tab on the edge of a panel that folds it away, for good unless there is something else to `away` with it. */
export function Fold({ what, title, away }: { what: Foldable; title: string; away?: () => void }) {
  const fold = useTaste((s) => s.fold);
  return (
    <button className="fold" aria-expanded title={title} aria-label={title} onClick={() => (away ? away() : fold(what, true))}>
      <Arrow />
    </button>
  );
}
