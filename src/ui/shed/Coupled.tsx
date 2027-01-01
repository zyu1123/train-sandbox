import type { TrainSpec } from '../../app/fleet';
import { useStore } from '../../app/store';
import { trainType } from '../../data/trains';
import { type Row, countIn } from '../../data/trains/row';
import { t } from '../../lang';
import { useBlockPortrait } from '../../scene/portraits/trains';
import { MAKE_UP } from './MakeUp';
import { MakeUps } from './MakeUps';

/** One block of it from the side. All of them in a row are the train. */
function InTheRow({ block }: { block: string }) {
  const { picture, width, height } = useBlockPortrait(block);
  return <span style={{ width, height }}>{picture && <img src={picture} alt="" draggable={false} />}</span>;
}

/** A train that somebody has coupled together on the table, block by block as it stands there. Its engine can have an ordinary train again. */
export function Coupled({ spec, row }: { spec: TrainSpec; row: Row }) {
  const { setLoad } = useStore.getState();
  const { goods, cars } = trainType(spec.type);
  return (
    <section id={MAKE_UP} className="make-up" aria-label={t('编组')}>
      <div className="rake">
        {row.map((block, i) => (
          <InTheRow key={i} block={block} />
        ))}
      </div>
      <div className="make-up-line">
        <p>
          {goods
            ? t('这列是在桌上挂起来的，一共 {n} 节。要摘要挂，到桌上按 X；点下面一种，就重新编组。', { n: countIn(row) })
            : t('这列是在桌上挂起来的，一共 {n} 节。要摘要挂，到桌上按 X。', { n: countIn(row) })}
        </p>
      </div>
      {goods && <MakeUps goods={goods} onPick={(one) => setLoad(one.load(cars.usual - goods.engine.length))} />}
    </section>
  );
}
