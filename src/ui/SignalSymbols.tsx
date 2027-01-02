import { isFixed, tableSeen, useStore } from '../app/store';
import { symbols } from '../scene/signals/symbols';

/**
 * Beside each signal the sign that stands for it in the plan of a railway: a
 * post that lies along the line and a lamp at the far end of it, or two for a
 * signal that has four. It is of one size however far off the signal is.
 */
export function SignalSymbols() {
  const signals = useStore((s) => tableSeen(s).topo.signals);
  const aspects = useStore((s) => s.aspects);
  const held = useStore((s) => s.held);
  const inCab = useStore((s) => isFixed(s.seat));
  if (!signals.length || inCab) return null;
  return (
    <div className="symbols" aria-hidden>
      {signals.map(({ id, kind }) => (
        <svg
          key={id}
          ref={(symbol) => {
            if (symbol) symbols.set(id, symbol);
            return () => void symbols.delete(id);
          }}
          className="symbol"
          data-aspect={aspects[id] ?? 'dark'}
          data-held={held.includes(id) || undefined}
        >
          {held.includes(id) && <circle className="symbol-held" r="8.5" />}
          <path d={kind === 'signal-home' ? 'M-20 -4.5v9M-20 0h20' : 'M-11 -4.5v9M-11 0h11'} />
          {kind === 'signal-home' && <circle className="symbol-second" cx="-9.4" r="4.4" />}
          <circle className="symbol-lamp" r="5" />
        </svg>
      ))}
    </div>
  );
}
