import { type PointerEvent, type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';
import { carsIn } from '../app/fleet';
import { specAtHand, useStore } from '../app/store';
import { lengthsOf, trainType } from '../data/trains';
import { lengthsIn } from '../data/trains/row';
import { t } from '../lang';

/** Milliseconds until a button that is held down goes on by itself, and from each time to the next one. */
const [HELD, NEXT] = [420, 90];
/** After so many of them it goes on by so many vehicles at a time. */
const [PATIENT, MANY] = [10, 5];

/** A button that takes the number one step further, and goes on with that while it is held down, for as long as the number changes. */
function Step({ cars, by, isLast, label, title, onChange, children }: { cars: number; by: number; isLast: boolean; label: string; title: string; onChange(cars: number): void; children: ReactNode }) {
  const now = useRef(cars);
  useLayoutEffect(() => void (now.current = cars), [cars]);
  const timer = useRef(0);
  const wentOn = useRef(false);
  const stop = (): void => window.clearTimeout(timer.current);
  useEffect(() => stop, []);

  const hold = (e: PointerEvent<HTMLButtonElement>): void => {
    if (e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    wentOn.current = false;
    const goOn = (times: number): void => {
      wentOn.current = true;
      const before = now.current;
      onChange(before + by * (times < PATIENT ? 1 : MANY));
      timer.current = window.setTimeout(() => now.current !== before && goOn(times + 1), NEXT);
    };
    timer.current = window.setTimeout(goOn, HELD, 0);
  };

  return (
    <button
      disabled={isLast}
      aria-label={label}
      title={title}
      onPointerDown={hold}
      onPointerUp={stop}
      onLostPointerCapture={stop}
      // the click at the end of a long press has nothing more to do, and one by a key never comes after such a press
      onClick={(e) => (e.detail && wentOn.current) || onChange(cars + by)}
    >
      {children}
    </button>
  );
}

/** A number of vehicles, with a button for fewer of them and one for more. */
export function Stepper({ cars, text = t('{n} 节|车厢', { n: cars }), min, max, step, onChange }: { cars: number; text?: string; min: number; max: number; step: number; onChange(cars: number): void }) {
  return (
    <div className="stepper">
      <Step cars={cars} by={-step} isLast={cars <= min} label={t('减 {n} 节|车厢', { n: step })} title={t('按住就一直减')} onChange={onChange}>
        −
      </Step>
      <span>{text}</span>
      <Step cars={cars} by={step} isLast={cars >= max} label={t('加 {n} 节|车厢', { n: step })} title={t('按住就一直加')} onChange={onChange}>
        +
      </Step>
    </div>
  );
}

/** How many vehicles the train at hand has. One that is coupled to it has a number of its own, which is only told here. */
export function CarsStepper() {
  const spec = useStore(specAtHand);
  const { setCars } = useStore.getState();
  const { type, livery, cars, behind, row } = spec;
  const text = behind ? t('{front}＋{n} 节|前后两列各有几节车厢', { front: cars, n: behind.cars }) : t('{n} 节|车厢', { n: carsIn(spec) - (row ? 0 : (trainType(type).cars.engine ?? 0)) });
  return <Stepper cars={cars} text={text} {...(row ? lengthsIn(row) : lengthsOf(trainType(type), livery, !!behind))} onChange={setCars} />;
}
