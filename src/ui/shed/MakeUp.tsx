import { useLayoutEffect, useRef, useState } from 'react';
import { useStore } from '../../app/store';
import { consistLength } from '../../core/train';
import { type Goods, SIDINGS, type Siding, type TrainType, type Wagon, exchanged, makeUpOf, wagonOf, withWagon } from '../../data/trains';
import { t } from '../../lang';
import { RAKE, useWagonPortrait } from '../../scene/portraits/trains';
import { MakeUps } from './MakeUps';

/** The id of the part of the page that all this is on. */
export const MAKE_UP = 'make-up';

/** A vehicle of the train at hand, seen from the side. All of them in a row are the train. */
function InTheRake({ type, livery, model, length }: { type: string; livery: string; model: string; length: number }) {
  const picture = useWagonPortrait(type, livery, model, 'rake');
  return <span style={{ width: (length * RAKE.scale) / 2 + 5, height: RAKE.high / 2 }}>{picture && <img src={picture} alt="" draggable={false} />}</span>;
}

function OnTheShelf({ type, livery, wagon }: { type: string; livery: string; wagon: Wagon }) {
  const picture = useWagonPortrait(type, livery, wagon.models[0], 'shelf');
  return <span className="portrait wagon">{picture && <img src={picture} alt="" draggable={false} />}</span>;
}

/** What there is behind an engine: whole trains to choose from, the wagons or coaches of its own one by one, and all those that can be coupled on. */
export function MakeUp({ type, goods, livery, load, double }: { type: TrainType; goods: Goods; livery: string; load: readonly string[]; double?: boolean }) {
  const { setLoad } = useStore.getState();
  // until another one is chosen, the shelf shows the siding that the train itself is from
  const [chosen, setSiding] = useState<Siding | null>(null);
  const siding = chosen ?? wagonOf(goods, load[0])?.siding ?? goods.wagons[0].siding;
  const [picked, setPicked] = useState<number | null>(null);
  // the train may have become shorter in the meantime
  const at = picked !== null && picked < load.length ? picked : null;
  const engine = consistLength(goods.engine, type.gap);
  // what has just been coupled on is at the end, which a long train has out of sight
  const rake = useRef<HTMLDivElement>(null);
  const before = useRef(load.length);
  useLayoutEffect(() => {
    if (load.length > before.current) rake.current?.scrollTo({ top: rake.current.scrollHeight });
    before.current = load.length;
  }, [load.length]);

  const take = (wagon: Wagon): void => setLoad(at === null ? withWagon(goods, load, wagon) : exchanged(load, at, wagon));
  const takeOff = (): void => {
    setLoad(load.filter((_, i) => i !== at));
    setPicked(null);
  };
  /** Let the picked wagon change places with its neighbour. */
  const shift = (by: 1 | -1): void => {
    if (at === null) return;
    const next = [...load];
    [next[at], next[at + by]] = [next[at + by], next[at]];
    setLoad(next);
    setPicked(at + by);
  };

  return (
    <section id={MAKE_UP} className="make-up" aria-label={t('编组')}>
      <MakeUps
        goods={goods}
        chosen={makeUpOf(goods, load)}
        onPick={(one) => {
          setPicked(null);
          setSiding(null);
          setLoad(one.load(load.length || type.cars.usual - goods.engine.length));
        }}
      />

      <div ref={rake} className="rake" role="group" aria-label={t('这列车的车厢')}>
        {(double ? [1, 2] : [1]).map((n) => (
          <span key={n} className="rake-engine">
            <InTheRake type={type.id} livery={livery} model="engine" length={engine} />
          </span>
        ))}
        {load.map((model, i) => {
          const wagon = wagonOf(goods, model);
          if (!wagon) return null;
          return (
            <button key={i} aria-pressed={i === at} title={t('第 {i} 节：{name}', { i: i + 1, name: t(wagon.name) })} onClick={() => setPicked(i === at ? null : i)}>
              <InTheRake type={type.id} livery={livery} model={model} length={wagon.shape.length} />
            </button>
          );
        })}
      </div>

      <div className="make-up-line">
        {at === null ? (
          <p>{t('点下面的车厢，挂到车尾；点挂好的一节，可以换掉或拿掉它。')}</p>
        ) : (
          <>
            <p>{t('第 {i} 节：{name}。点下面的车厢，换掉它', { i: at + 1, name: t(wagonOf(goods, load[at])?.name ?? '') })}</p>
            <button className="btn quiet small" disabled={at === 0} onClick={() => shift(-1)}>
              {t('往前')}
            </button>
            <button className="btn quiet small" disabled={at === load.length - 1} onClick={() => shift(1)}>
              {t('往后')}
            </button>
            <button className="btn quiet small" onClick={takeOff}>
              {t('拿掉')}
            </button>
          </>
        )}
        <div className="segmented" role="group" aria-label={t('哪些车厢')}>
          {SIDINGS.filter((s) => goods.wagons.some((wagon) => wagon.siding === s)).map((s) => (
            <button key={s} aria-pressed={s === siding} onClick={() => setSiding(s)}>
              {t(s)}
            </button>
          ))}
        </div>
      </div>

      <div className="cards wagons">
        {goods.wagons
          .filter((wagon) => wagon.siding === siding)
          .map((wagon) => (
            <button key={wagon.models[0]} className="card" onClick={() => take(wagon)}>
              <OnTheShelf type={type.id} livery={livery} wagon={wagon} />
              <span className="card-name">{t(wagon.name)}</span>
              <span className="card-line">{t(wagon.detail)}</span>
            </button>
          ))}
      </div>
    </section>
  );
}
