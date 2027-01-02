import { type Train, isLoose, nameOfTrain, tagOf } from '../app/fleet';
import { isFixed, useStore } from '../app/store';
import { tags } from '../scene/fleet/tags';
import { colourOf } from './labels';

/** The number of a train in a ring of its colour, like the letter of a line on the signs of a Japanese station. */
export const NumberRing = ({ train: { id, spec } }: { train: Train }) => (
  <span className="train-number" data-long={tagOf(id).length > 1 || undefined} style={{ borderColor: colourOf(spec) }}>
    {tagOf(id)}
  </span>
);

/** Numbers beside the trains with a line to each, as the parts are numbered in the drawing of a machine. A click takes the controls. */
export function TrainNumbers() {
  const trains = useStore((s) => s.trains);
  const chosen = useStore((s) => s.chosen);
  const seat = useStore((s) => s.seat);
  const shunting = useStore((s) => s.shunting);
  // the track behind them has to be clicked now, or something put down there
  const aside = useStore((s) => s.placingTrain || s.tool.type !== 'select');
  if (trains.length < 2 || isFixed(seat)) return null;
  return (
    <div className="numbers" data-aside={aside || undefined}>
      {trains.map((train) => {
        const { id } = train;
        // nobody needs to be told which train they are riding along with, nor about wagons as long as they are only part of the scenery
        if (id === chosen ? seat !== 'table' : isLoose(id) && !shunting) return null;
        return (
          <button
            key={id}
            ref={(tag) => {
              if (tag) tags.set(id, tag);
              return () => void tags.delete(id);
            }}
            className="number"
            aria-pressed={id === chosen}
            aria-label={nameOfTrain(id)}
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
