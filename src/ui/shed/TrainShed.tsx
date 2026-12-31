import { useState } from 'react';
import { specAtHand, useStore } from '../../app/store';
import { COUNTRIES, RAILWAYS, TRAINS, countryOf, liveryOf, trainType } from '../../data/trains';
import { t } from '../../lang';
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
    <Drawer name="shed" title={t('车库')} about={adding ? t('点一种车，它就停到空着的轨道上') : t('点一种车，它就换到轨道上')}>
      {own !== null && (
        <div className="segmented wide" role="group" aria-label={t('点一种车之后')}>
          <button aria-pressed={!adding} onClick={() => adding && toggleDrawer('shed', false)}>
            {many ? t('换掉 {id} 号车', { id: own }) : t('换掉桌上这列')}
          </button>
          <button aria-pressed={adding} onClick={() => adding || toggleDrawer('shed', true)}>
            {t('再加一列')}
          </button>
        </div>
      )}
      {!adding && (
        <>
          <Portrait type={type.id} livery={livery.id} view="side" load={spec.load} double={spec.double} />
          <div className="shed-title">
            <span className="train-name">{t(type.name)}</span>
            <span className="card-line">
              {t(type.family)} · {t('{year} 年起', { year: type.since })} · {t('最高 {speed} km/h', { speed: type.maxSpeedKmh })} · 1:{type.scale}
            </span>
            <CarsStepper />
          </div>
          <p className="shed-about">{t(type.about)}</p>
          <Formation />
          <div className="chips" role="group" aria-label={t('涂装')}>
            {type.liveries.map((l) => (
              <button key={l.id} className="chip" aria-pressed={l.id === livery.id} onClick={() => setLivery(l.id)}>
                <i className="swatch" style={{ background: l.body }} />
                {t(l.name)}
              </button>
            ))}
          </div>
          {type.goods && spec.load && <MakeUp key={`${own}:${type.id}`} type={type} goods={type.goods} livery={livery.id} load={spec.load} double={spec.double} />}
        </>
      )}

      <div className="shelves">
        <div className="segmented" role="group" aria-label={t('哪国的车')}>
          {COUNTRIES.map((c) => (
            <button key={c} aria-pressed={c === country} onClick={() => c === country || setFamily(RAILWAYS[c][0])}>
              {t(c)}
            </button>
          ))}
        </div>
        <div className="segmented wide" role="tablist" aria-label={t('种类')}>
          {RAILWAYS[country].map((f) => (
            <button key={f} role="tab" aria-selected={f === family} onClick={() => setFamily(f)}>
              {t(f)}
            </button>
          ))}
        </div>
      </div>
      <div className="cards">
        {TRAINS.filter((one) => one.family === family).map((one) => {
          const current = !adding && one.id === type.id;
          return (
            <button key={one.id} className="card" aria-pressed={current} onClick={() => (adding ? addTrain(one.id) : setTrainType(one.id))}>
              <Portrait type={one.id} livery={current ? livery.id : one.liveries[0].id} view="front" />
              <span className="card-name">{t(one.name)}</span>
              <span className="card-line">
                {t('{year} 年', { year: one.since })} · {t('{speed} km/h', { speed: one.maxSpeedKmh })}
              </span>
            </button>
          );
        })}
      </div>
    </Drawer>
  );
}
