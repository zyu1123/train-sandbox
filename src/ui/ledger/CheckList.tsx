import { useEffect, useRef } from 'react';
import { reportOn } from '../../app/inspect';
import { type State, shownNow, useStore } from '../../app/store';
import type { Finding } from '../../core/check';
import { t } from '../../lang';
import { trainName } from '../labels';
import { say } from './wording';

/** What a train is called: by its type, and by its number if there are others. */
const calledIn = ({ trains }: Pick<State, 'trains'>) => (id: number): string => {
  const train = trains.find((t) => t.id === id);
  const name = train ? trainName(train.spec, true) : '';
  return trains.length > 1 ? t('{id} 号车（{name}）', { id, name }) : name;
};

/** These are about whole curves or lines, and the others about a single spot. */
const WIDE: ReadonlySet<Finding['kind']> = new Set(['tight', 'jam', 'turn', 'feeds']);

/** Point out on the table what has been found, and what would mend it. If nothing does, the very spot has a ring round it. */
export function pointAt(finding: Finding): void {
  const { key, kind, pieces, spot } = finding;
  const wanted = ('mend' in finding && finding.mend) || [];
  useStore.getState().point({ key, pieces, spots: WIDE.has(kind) || wanted.length ? [] : [spot], wanted, found: kind === 'turn' || kind === 'feeds' ? 'mind' : 'wrong' });
}

function Entry({ finding, number, real }: { finding: Finding; number: number; real?: boolean }) {
  const trains = useStore((s) => s.trains);
  const shown = useStore((s) => shownNow(s)?.key === finding.key);
  const { layAll, notify } = useStore.getState();
  const entry = useRef<HTMLElement>(null);
  const { title, text, cure } = say(finding, calledIn({ trains }));
  // it may have been picked by its number on the table
  useEffect(() => {
    if (shown) entry.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [shown]);
  return (
    <article ref={entry} className="finding" data-shown={shown || undefined}>
      <button className="finding-place" aria-pressed={shown} onClick={() => pointAt(finding)} title={t('在桌上指出来')}>
        <span className="finding-number" data-real={real}>
          {number}
        </span>
        <span>
          <span className="finding-title">{title}</span>
          <span className="finding-text">{text}</span>
        </span>
      </button>
      {cure && (
        <button className="btn small quiet" onClick={() => layAll(cure.wanted, cure.track) && notify(cure.done, true)}>
          {cure.does}
        </button>
      )}
    </article>
  );
}

/** What is wrong with the table, and what to see to when it is built with real track. */
export function CheckList() {
  const { faults, real } = useStore(reportOn);
  const bare = useStore((s) => !s.layout.pieces.length);
  const trains = useStore((s) => s.trains.length);
  if (bare) return <p className="nothing-kept">{t('桌面上还没有轨道，没有什么可查的。')}</p>;
  return (
    <>
      {faults.length ? (
        <p className="check-sum">{t('有 {n} 处要看看。点一条，桌上就指给你看。', { n: faults.length })}</p>
      ) : (
        <div className="check-passed">
          <span className="seal" aria-hidden>
            {t('合格')}
          </span>
          <p>{trains ? t('轨道都接好了，桌上的车哪里都过得去。') : t('轨道都接好了。')}</p>
        </div>
      )}
      {faults.map((finding, i) => (
        <Entry key={finding.key} finding={finding} number={i + 1} />
      ))}
      {real.length > 0 && <h3 className="group-title">{t('搭成实物时要留意')}</h3>}
      {real.map((finding, i) => (
        <Entry key={finding.key} finding={finding} number={faults.length + i + 1} real />
      ))}
    </>
  );
}
