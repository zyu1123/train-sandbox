import { specAtHand, useStore } from '../app/store';
import { lengthsOf, trainType } from '../data/trains';

/** A number of vehicles, with a button for fewer of them and one for more. */
export function Stepper({ cars, text = `${cars} 节`, min, max, step, onChange }: { cars: number; text?: string; min: number; max: number; step: number; onChange(cars: number): void }) {
  const some = step === 1 ? '一' : step === 2 ? '两' : step;
  return (
    <div className="stepper">
      <button onClick={() => onChange(cars - step)} disabled={cars <= min} aria-label={`减${some}节`}>
        −
      </button>
      <span>{text}</span>
      <button onClick={() => onChange(cars + step)} disabled={cars >= max} aria-label={`加${some}节`}>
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
  const text = behind ? `${cars}＋${behind.cars} 节` : `${cars + (double && type.pairs ? type.pairs.engine : 0)} 节`;
  return <Stepper cars={cars} text={text} {...lengthsOf(type, livery, !!behind)} onChange={setCars} />;
}
