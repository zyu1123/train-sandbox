import { useState } from 'react';
import { clamp } from '../../core/math';
import { t } from '../../lang';

/** Which number comes after one, or before it if `way` is -1, for whoever goes by steps. */
type Next = (value: number, way: 1 | -1) => number;

/** From one multiple of a number to the next. */
export const stepsOf = (step: number): Next => (value, way) => (way > 0 ? Math.floor(value / step) + 1 : Math.ceil(value / step) - 1) * step;

interface FigureProps {
  name: string;
  /** Its name stands beside it already. */
  bare?: boolean;
  unit: string;
  /** What there is to say about it when the mouse is over it. */
  note?: string;
  value: number;
  /** How many digits there may be to a part of one. */
  digits?: number;
  limits: readonly [least: number, most: number];
  next: Next;
  disabled?: boolean;
  onChange(value: number): void;
}

/** A number that can be written, or changed by a step at a time. */
export function Figure({ name, bare = false, unit, note, value, digits = 1, limits, next, disabled = false, onChange }: FigureProps) {
  /** What is being written, until it is done. */
  const [written, write] = useState<string | null>(null);
  const set = (to: number): void => onChange(+clamp(to, ...limits).toFixed(digits));
  const done = (): void => {
    const number = written === null ? NaN : Number.parseFloat(written.replace(/[,，。]/, '.'));
    if (Number.isFinite(number)) set(number);
    write(null);
  };
  return (
    <div className={bare ? 'figure bare' : 'figure'} title={note}>
      {!bare && <span>{name}</span>}
      <button onClick={() => set(next(value, -1))} disabled={disabled || value <= limits[0]} aria-label={t('减少{name}', { name })}>
        −
      </button>
      <input
        type="text"
        inputMode="decimal"
        aria-label={name}
        value={written ?? String(value)}
        disabled={disabled}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => write(e.target.value)}
        onBlur={done}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === 'Escape') && e.currentTarget.blur()}
      />
      <button onClick={() => set(next(value, 1))} disabled={disabled || value >= limits[1]} aria-label={t('增加{name}', { name })}>
        +
      </button>
      <span className="figure-unit">{unit}</span>
    </div>
  );
}
