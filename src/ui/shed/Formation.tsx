import type { ReactNode } from 'react';
import { specAtHand, useStore } from '../../app/store';
import { canCouple, lengthsOf, partnersOf, trainType } from '../../data/trains';
import { Stepper } from '../CarsStepper';
import { shortName } from '../labels';
import { Swatches } from '../Swatches';

function Choice({ chosen, title, onPick, children }: { chosen: boolean; title?: string; onPick(): void; children: ReactNode }) {
  return (
    <button className="chip" aria-pressed={chosen} title={title} onClick={onPick}>
      {children}
    </button>
  );
}

/** How long the real trains were, and what they ran coupled to: another train behind, or a second engine in front. */
export function Formation() {
  const spec = useStore(specAtHand);
  const { setCars, couple, setBehind, setDouble } = useStore.getState();
  const { livery, cars, double, behind } = spec;
  const type = trainType(spec.type);
  const { runs } = lengthsOf(type, livery);
  const partners = partnersOf(type, livery);
  if (!runs.length && !partners.length && !type.pairs) return null;

  const other = behind && trainType(behind.type);
  const colours = other?.liveries.filter((l) => canCouple(type, livery, other, l.id)) ?? [];
  return (
    <section className="formation" aria-label="编组">
      <div className="formation-line">
        {runs.length > 0 && (
          <>
            <h3>真车编组</h3>
            {runs.map((run) => (
              <Choice key={run.cars} chosen={run.cars === cars} title={run.note} onPick={() => setCars(run.cars)}>
                {run.cars} 节
              </Choice>
            ))}
            <p>{runs.find((run) => run.cars === cars)?.note}</p>
          </>
        )}
        {partners.length > 0 && (
          <>
            <h3>重联</h3>
            <Choice chosen={!behind} onPick={() => couple(null)}>
              单开
            </Choice>
            {partners.map((one) => (
              <Choice key={one.id} chosen={one === other} title={`后面再挂一列${one === type ? '一样的' : ` ${one.name}`}，连在一起开`} onPick={() => one === other || couple(one.id)}>
                ＋{shortName(one)}
              </Choice>
            ))}
          </>
        )}
        {type.pairs && (
          <>
            <h3>牵引</h3>
            <Choice chosen={!double} onPick={() => setDouble(false)}>
              单机
            </Choice>
            <Choice chosen={!!double} title="前面再加一台机车，两台一起拉" onPick={() => setDouble(true)}>
              双机
            </Choice>
          </>
        )}
      </div>
      {behind && other && (
        <div className="formation-line">
          <h3>后面一列</h3>
          <p>{other.name}</p>
          {colours.length > 1 && <Swatches label="后面一列的涂装" liveries={colours} worn={behind.livery} onPick={(id) => setBehind({ livery: id })} />}
          <Stepper cars={behind.cars} {...lengthsOf(other, behind.livery, true)} onChange={(count) => setBehind({ cars: count })} />
        </div>
      )}
    </section>
  );
}
