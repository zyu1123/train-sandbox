import { useState } from 'react';
import { specAtHand, useStore } from '../../app/store';
import { COUNTRIES, RAILWAYS, TRAINS, countryOf, liveryOf, trainType } from '../../data/trains';
import { type Pose, usePortrait } from '../../scene/portraits/trains';
import { CarsStepper } from '../CarsStepper';
import { Drawer } from '../Drawer';
import { Formation } from './Formation';
import { MakeUp } from './MakeUp';

function Portrait({ type, livery, view, load, double }: { type: string; livery: string; view: Pose; load?: readonly string[]; double?: boolean }) {
  const picture = usePortrait(type, livery, view, load, double);
  return <span className={`portrait ${view}`}>{picture && <img src={picture} alt="" draggable={false} />}</span>;
}

/** All the trains there are. Picking one puts it on the track in place of the chosen one, or beside those that are there. */
export function TrainShed() {
  const spec = useStore(specAtHand);
  const own = useStore((s) => s.chosen);
  const many = useStore((s) => s.trains.length > 1);
  // with nothing on the table there is nothing to change for another
  const adding = useStore((s) => s.adding || s.chosen === null);
  const { setTrainType, addTrain, setLivery, toggleDrawer } = useStore.getState();
  const type = trainType(spec.type);
  const livery = liveryOf(type, spec.livery);
  const [family, setFamily] = useState(type.family);
  const country = countryOf(family);

  return (
    <Drawer name="shed" title="车库" about={adding ? '点一种车，它就停到空着的轨道上' : '点一种车，它就换到轨道上'}>
      {own !== null && (
        <div className="segmented wide" role="group" aria-label="点一种车之后">
          <button aria-pressed={!adding} onClick={() => adding && toggleDrawer('shed', false)}>
            换掉{many ? ` ${own} 号车` : '桌上这列'}
          </button>
          <button aria-pressed={adding} onClick={() => adding || toggleDrawer('shed', true)}>
            再加一列
          </button>
        </div>
      )}
      {!adding && (
        <>
          <Portrait type={type.id} livery={livery.id} view="side" load={spec.load} double={spec.double} />
          <div className="shed-title">
            <span className="train-name">{type.name}</span>
            <span className="card-line">
              {type.family} · {type.since} 年起 · 最高 {type.maxSpeedKmh} km/h · 1:{type.scale}
            </span>
            <CarsStepper />
          </div>
          <p className="shed-about">{type.about}</p>
          <Formation />
          <div className="chips" role="group" aria-label="涂装">
            {type.liveries.map((l) => (
              <button key={l.id} className="chip" aria-pressed={l.id === livery.id} onClick={() => setLivery(l.id)}>
                <i className="swatch" style={{ background: l.body }} />
                {l.name}
              </button>
            ))}
          </div>
          {type.goods && spec.load && <MakeUp key={`${own}:${type.id}`} type={type} goods={type.goods} livery={livery.id} load={spec.load} double={spec.double} />}
        </>
      )}

      <div className="shelves">
        <div className="segmented" role="group" aria-label="哪国的车">
          {COUNTRIES.map((c) => (
            <button key={c} aria-pressed={c === country} onClick={() => c === country || setFamily(RAILWAYS[c][0])}>
              {c}
            </button>
          ))}
        </div>
        <div className="segmented wide" role="tablist" aria-label="种类">
          {RAILWAYS[country].map((f) => (
            <button key={f} role="tab" aria-selected={f === family} onClick={() => setFamily(f)}>
              {f}
            </button>
          ))}
        </div>
      </div>
      <div className="cards">
        {TRAINS.filter((t) => t.family === family).map((t) => {
          const current = !adding && t.id === type.id;
          return (
            <button key={t.id} className="card" aria-pressed={current} onClick={() => (adding ? addTrain(t.id) : setTrainType(t.id))}>
              <Portrait type={t.id} livery={current ? livery.id : t.liveries[0].id} view="front" />
              <span className="card-name">{t.name}</span>
              <span className="card-line">
                {t.since} 年 · {t.maxSpeedKmh} km/h
              </span>
            </button>
          );
        })}
      </div>
    </Drawer>
  );
}
