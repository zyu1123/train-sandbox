import { specAtHand, useStore } from '../app/store';
import { lengthsOf, trainType } from '../data/trains';
import { t } from '../lang';

/** A number of vehicles, with a button for fewer of them and one for more. */
export function Stepper({ cars, text = t('{n} 节|车厢', { n: cars }), min, max, step, onChange }: { cars: number; text?: string; min: number; max: number; step: number; onChange(cars: number): void }) {
  return (
    <div className="stepper">
      <button onClick={() => onChange(cars - step)} disabled={cars <= min} aria-label={t('减 {n} 节|车厢', { n: step })}>
        −
      </button>
      <span>{text}</span>
      <button onClick={() => onChange(cars + step)} disabled={cars >= max} aria-label={t('加 {n} 节|车厢', { n: step })}>
        +
      </button>
    </div>
  );
}

/** How many vehicles the train at hand has. One that is coupled to it has a number of its own, which is only told here. */
export function CarsStepper() {
  const { type: id, livery, cars, double, behind } = useStore(specAtHand);
  const { setCars } = useStore.getState();
  const type = trainType(id);
  const text = behind ? t('{front}＋{n} 节|前后两列各有几节车厢', { front: cars, n: behind.cars }) : t('{n} 节|车厢', { n: cars + (double && type.pairs ? type.pairs.engine : 0) });
  return <Stepper cars={cars} text={text} {...lengthsOf(type, livery, !!behind)} onChange={setCars} />;
}
