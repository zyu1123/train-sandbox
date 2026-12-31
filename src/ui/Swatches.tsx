import type { Livery } from '../data/trains';
import { t } from '../lang';

/** The colours that a train can have, a dot for each. */
export function Swatches({ label, liveries, worn, onPick }: { label: string; liveries: readonly Livery[]; worn: string; onPick(id: string): void }) {
  return (
    <div className="swatches" role="group" aria-label={label}>
      {liveries.map(({ id, name, body }) => (
        <button key={id} className="swatch-btn" aria-pressed={id === worn} aria-label={t(name)} title={t(name)} onClick={() => onPick(id)}>
          <i style={{ background: body }} />
        </button>
      ))}
    </div>
  );
}
