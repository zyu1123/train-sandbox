import { type ReactNode, useMemo, useState } from 'react';
import { useStore } from '../../app/store';
import { clamp } from '../../core/math';
import { LIMITS, MADE_BEDS, type MadeBed, type Size, type System, boxForm, getDef, isPieceId, madeId, sizeIn } from '../../core/pieces';
import { t } from '../../lang';
import { LYING } from './shelves';

/** Track made to measure: what it is to be, how large, and on what it is to lie. */

/** The sizes that are asked for most: those of the curves that people have, the angles that go into a circle, and lengths that fill up a line. */
const RADII: Readonly<Record<System, readonly number[]>> = { t: [103, 140, 177, 243, 280, 317, 354, 391, 428, 465, 541, 605], k: [117, 150, 183, 216, 249, 282, 315, 348, 381, 414, 481, 718] };
const ANGLES = [5, 7.5, 10, 15, 22.5, 30, 45, 60, 90];
const LENGTHS = [10, 20, 35, 50, 80, 100, 150, 200, 300, 500];

/** What was asked for last: that is what the shelf opens with again. */
const last: { curved: boolean; length: number; radius: number; angle: number; bed: MadeBed } = { curved: true, length: 100, radius: 280, angle: 30, bed: 'wood' };

/** A number that can be written, or changed by a step at a time. */
function Figure({ name, unit, value, limits, step, onChange }: { name: string; unit: string; value: number; limits: readonly [number, number]; step: number; onChange(value: number): void }) {
  /** What is being written, until it is done. */
  const [written, write] = useState<string | null>(null);
  const set = (next: number): void => onChange(+clamp(next, ...limits).toFixed(1));
  const done = (): void => {
    const next = written === null ? NaN : Number.parseFloat(written.replace(/[,，。]/, '.'));
    if (Number.isFinite(next)) set(next);
    write(null);
  };
  return (
    <div className="figure">
      <span>{name}</span>
      <button onClick={() => set((Math.ceil(value / step) - 1) * step)} disabled={value <= limits[0]} aria-label={t('减少{name}', { name })}>
        −
      </button>
      <input
        type="text"
        inputMode="decimal"
        aria-label={name}
        value={written ?? String(value)}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => write(e.target.value)}
        onBlur={done}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === 'Escape') && e.currentTarget.blur()}
      />
      <button onClick={() => set((Math.floor(value / step) + 1) * step)} disabled={value >= limits[1]} aria-label={t('增加{name}', { name })}>
        +
      </button>
      <span className="figure-unit">{unit}</span>
    </div>
  );
}

function Quick({ values, value, onPick }: { values: readonly number[]; value: number; onPick(value: number): void }) {
  return (
    <div className="quick">
      {values.map((v) => (
        <button key={v} aria-pressed={v === value} onClick={() => onPick(v)}>
          {v}
        </button>
      ))}
    </div>
  );
}

/** The shelf for it. `card` shows a part and lets one take it. */
export function OwnTrack({ system, card }: { system: System; card(id: string): ReactNode }) {
  const [asked, setAsked] = useState({ ...last });
  const pieces = useStore((s) => s.layout.pieces);
  const beds = MADE_BEDS[system];
  const bed = beds.includes(asked.bed) ? asked.bed : 'pc';
  const idOf = (of: typeof asked, on = bed): string => {
    const size: Size = of.curved ? { radius: of.radius, angle: of.angle } : { length: of.length };
    return madeId(system, size, on);
  };
  const id = idOf(asked);
  const ask = (changes: Partial<typeof asked>): void => {
    const next = { ...asked, ...changes };
    Object.assign(last, next);
    setAsked(next);
    // whoever has it in hand has the new one in hand
    const { tool, pickPart } = useStore.getState();
    const now = idOf(next, changes.bed ?? bed);
    if (tool.type === 'place' && tool.def === id && now !== id && isPieceId(now)) pickPart(now);
  };
  /** Those that lie on the table already, to go on with. */
  const there = useMemo(() => [...new Set(pieces.map(({ def }) => boxForm(getDef(def)).id))].filter((one) => sizeIn(one)?.system === system), [pieces, system]);
  return (
    <div className="own-track">
      <div className="segmented wide" role="group" aria-label={t('直的还是弯的')}>
        {[false, true].map((curved) => (
          <button key={String(curved)} aria-pressed={asked.curved === curved} onClick={() => ask({ curved })}>
            {curved ? t('曲线') : t('直线')}
          </button>
        ))}
      </div>
      <div className="segmented wide" role="group" aria-label={t('铺在什么上面')}>
        {beds.map((on) => (
          <button key={on} aria-pressed={on === bed} onClick={() => ask({ bed: on })}>
            {LYING[on]}
          </button>
        ))}
      </div>
      {asked.curved ? (
        <>
          <Figure name={t('半径')} unit={t('mm')} value={asked.radius} limits={LIMITS.radius} step={10} onChange={(radius) => ask({ radius })} />
          <Quick values={RADII[system]} value={asked.radius} onPick={(radius) => ask({ radius })} />
          <Figure name={t('角度')} unit={t('度')} value={asked.angle} limits={LIMITS.angle} step={5} onChange={(angle) => ask({ angle })} />
          <Quick values={ANGLES} value={asked.angle} onPick={(angle) => ask({ angle })} />
        </>
      ) : (
        <>
          <Figure name={t('长度')} unit={t('mm')} value={asked.length} limits={LIMITS.length} step={5} onChange={(length) => ask({ length })} />
          <Quick values={LENGTHS} value={asked.length} onPick={(length) => ask({ length })} />
        </>
      )}
      {isPieceId(id) ? card(id) : <p className="sub">{t('这么短的弯做不出来，角度再大一点。')}</p>}
      {there.some((one) => one !== id) && (
        <>
          <h3 className="group-title">{t('桌上有的')}</h3>
          {there.filter((one) => one !== id).map(card)}
        </>
      )}
    </div>
  );
}
