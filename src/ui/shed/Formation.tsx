import type { ReactNode } from 'react';
import { specAtHand, useStore } from '../../app/store';
import { canCouple, lengthsOf, partnersOf, trainType } from '../../data/trains';
import { t } from '../../lang';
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
  // one that somebody has coupled together in their own way has nothing to do with any of that
  if (spec.row || (!runs.length && !partners.length && !type.pairs)) return null;

  const other = behind && trainType(behind.type);
  const colours = other?.liveries.filter((l) => canCouple(type, livery, other, l.id)) ?? [];
  return (
    <section className="formation" aria-label={t('编组')}>
      <div className="formation-line">
        {runs.length > 0 && (
          <>
            <h3>{t('真车编组')}</h3>
            {runs.map((run) => (
              <Choice key={run.cars} chosen={run.cars === cars} title={run.note && t(run.note)} onPick={() => setCars(run.cars)}>
                {t('{n} 节|车厢', { n: run.cars })}
              </Choice>
            ))}
            <p>{t(runs.find((run) => run.cars === cars)?.note ?? '')}</p>
          </>
        )}
        {partners.length > 0 && (
          <>
            <h3>{t('重联')}</h3>
            <Choice chosen={!behind} onPick={() => couple(null)}>
              {t('单开')}
            </Choice>
            {partners.map((one) => (
              <Choice key={one.id} chosen={one === other} title={one === type ? t('后面再挂一列一样的，连在一起开') : t('后面再挂一列 {name}，连在一起开', { name: t(one.name) })} onPick={() => one === other || couple(one.id)}>
                ＋{shortName(one)}
              </Choice>
            ))}
          </>
        )}
        {type.pairs && (
          <>
            <h3>{t('牵引')}</h3>
            <Choice chosen={!double} onPick={() => setDouble(false)}>
              {t('单机')}
            </Choice>
            <Choice chosen={!!double} title={t('前面再加一台机车，两台一起拉')} onPick={() => setDouble(true)}>
              {t('双机')}
            </Choice>
          </>
        )}
      </div>
      {behind && other && (
        <div className="formation-line">
          <h3>{t('后面一列')}</h3>
          <p>{t(other.name)}</p>
          {colours.length > 1 && <Swatches label={t('后面一列的涂装')} liveries={colours} worn={behind.livery} onPick={(id) => setBehind({ livery: id })} />}
          <Stepper cars={behind.cars} {...lengthsOf(other, behind.livery, true)} onChange={(count) => setBehind({ cars: count })} />
        </div>
      )}
    </section>
  );
}
