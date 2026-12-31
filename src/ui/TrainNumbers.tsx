import type { Train } from '../app/fleet';
import { useStore } from '../app/store';
import { liveryOf, trainType } from '../data/trains';
import { t } from '../lang';
import { tags } from '../scene/fleet/tags';

/** The number of a train in a ring of its colour, like the letter of a line on the signs of a Japanese station. */
export const NumberRing = ({ train: { id, spec } }: { train: Train }) => (
  <span className="train-number" style={{ borderColor: liveryOf(trainType(spec.type), spec.livery).body }}>
    {id}
  </span>
);

/** Numbers beside the trains with a line to each, as the parts are numbered in the drawing of a machine. A click takes the controls. */
export function TrainNumbers() {
  const trains = useStore((s) => s.trains);
  const chosen = useStore((s) => s.chosen);
  const seat = useStore((s) => s.seat);
  // the track behind them has to be clicked now, or something put down there
  const aside = useStore((s) => s.placingTrain || s.tool.type !== 'select');
  if (trains.length < 2 || seat === 'cab') return null;
  return (
    <div className="numbers" data-aside={aside || undefined}>
      {trains.map((train) => {
        const { id } = train;
        // nobody needs to be told which train they are riding along with
        if (seat === 'beside' && id === chosen) return null;
        return (
          <button
            key={id}
            ref={(tag) => {
              if (tag) tags.set(id, tag);
              return () => void tags.delete(id);
            }}
            className="number"
            aria-pressed={id === chosen}
            aria-label={t('{id} 号车', { id })}
            onClick={() => useStore.getState().chooseTrain(id)}
          >
            <svg aria-hidden>
              <line />
              <circle r="1.8" />
            </svg>
            <NumberRing train={train} />
          </button>
        );
      })}
    </div>
  );
}
