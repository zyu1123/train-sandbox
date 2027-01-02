import { useState } from 'react';
import { isLoose, nameOfType } from '../../app/fleet';
import { specAtHand, useStore } from '../../app/store';
import { Flag } from './Flag';
import { COUNTRIES, type Country, GROUPS, TRAINS, type TrainType, countryOf, liveryOf, trainType } from '../../data/trains';
import { t, together } from '../../lang';
import { CarsStepper } from '../CarsStepper';
import { Drawer } from '../Drawer';
import { OwnTrains } from '../own/OwnTrains';
import { useBench } from '../own/atWork';
import { Coupled } from './Coupled';
import { Formation } from './Formation';
import { MakeUp } from './MakeUp';
import { Portrait } from './Portrait';

/** With so many trains on the table whoever adds another one is told what they cost. */
const MANY = 24;

/** Where a type stands in the shed: with those of its country, or with what somebody has brought along. */
const OWN = 'own';
const placeOf = (type: TrainType): Country | typeof OWN => (type.like === undefined ? countryOf(type) : OWN);

/** All the trains there are. Picking one puts it on the track in place of the chosen one, or beside those that are there. */
export function TrainShed() {
  const spec = useStore(specAtHand);
  const own = useStore((s) => s.chosen);
  const count = useStore((s) => s.trains.filter(({ id }) => !isLoose(id)).length);
  // with nothing on the table there is nothing to change for another, nor is there for wagons that only stand there
  const isNew = own === null || isLoose(own);
  const adding = useStore((s) => s.adding) || isNew;
  const { setTrainType, addTrain, setLivery, toggleDrawer } = useStore.getState();
  const type = trainType(spec.type);
  const livery = liveryOf(type, spec.livery);
  // whoever has just brought one along wants to see that
  const [place, setPlace] = useState(() => (useBench.getState().fresh ? OWN : placeOf(type)));
  const [family, setFamily] = useState(type.family);
  const groups = place === OWN ? undefined : GROUPS[place];
  const pick = adding ? addTrain : setTrainType;

  return (
    <Drawer name="shed" title={t('车库')} about={adding ? t('点一种车，它就停到空着的轨道上') : t('点一种车，它就换到轨道上')}>
      {!isNew && (
        <div className="segmented wide" role="group" aria-label={t('点一种车之后')}>
          <button aria-pressed={!adding} onClick={() => adding && toggleDrawer('shed', false)}>
            {count > 1 ? t('换掉 {id} 号车', { id: own }) : t('换掉桌上这列')}
          </button>
          <button aria-pressed={adding} onClick={() => adding || toggleDrawer('shed', true)}>
            {t('再加一列')}
          </button>
        </div>
      )}
      {adding && count >= MANY && <p className="shed-note">{together(t('桌上已经有 {n} 列车了。', { n: count }), t('车越多电脑越忙，觉得卡就先收回几列。'))}</p>}
      {/* first what the chosen one is */}
      {!adding && (
        <>
          <Portrait type={type.id} livery={livery.id} view="side" load={spec.load} double={spec.double} row={spec.row} />
          <div className="shed-title">
            <span className="train-name">{nameOfType(type)}</span>
            <span className="card-line">
              {type.like === undefined ? `${t(type.family)} · ${t('{year} 年起', { year: type.since })}` : t('跑起来像 {train}', { train: t(trainType(type.like).name) })} ·{' '}
              {t('最高 {speed} km/h', { speed: type.maxSpeedKmh })} · 1:{type.scale}
            </span>
            <CarsStepper />
          </div>
          <p className="shed-about">{type.like === undefined ? t(type.about) : type.about || t('自己带来的模型')}</p>
          <Formation />
          {type.like === undefined && (
            <div className="chips" role="group" aria-label={t('涂装')}>
              {type.liveries.map((l) => (
                <button key={l.id} className="chip" aria-pressed={l.id === livery.id} onClick={() => setLivery(l.id)}>
                  <i className="swatch" style={{ background: l.body }} />
                  {t(l.name)}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {/* the engines that it can be changed for, and at the bottom the cars that go behind it */}
      <div className="shelves">
        <div className="segmented wide" role="group" aria-label={t('哪国的车')}>
          {COUNTRIES.map((c) => (
            <button
              key={c}
              aria-pressed={c === place}
              onClick={() => {
                if (c === place) return;
                setPlace(c);
                const [first] = GROUPS[c] ?? [];
                if (first) setFamily(first);
              }}
            >
              <Flag of={c} />
              {t(c)}
            </button>
          ))}
          <button aria-pressed={place === OWN} onClick={() => setPlace(OWN)} title={t('自己带来的模型')}>
            {t('我的')}
          </button>
        </div>
        {groups && (
          <div className="segmented wide" role="tablist" aria-label={t('种类')}>
            {groups.map((f) => (
              <button key={f} role="tab" aria-selected={f === family} onClick={() => setFamily(f)}>
                {t(f)}
              </button>
            ))}
          </div>
        )}
      </div>
      {place === OWN && <OwnTrains current={adding ? null : type.id} onPick={pick} />}
      <div className="cards">
        {TRAINS.filter((one) => countryOf(one) === place && (!groups || one.family === family)).map((one) => {
          const current = !adding && one.id === type.id;
          return (
            <button key={one.id} className="card" aria-pressed={current} onClick={() => pick(one.id)}>
              <Portrait type={one.id} livery={current ? livery.id : one.liveries[0].id} view="front" />
              <span className="card-name">{t(one.name)}</span>
              <span className="card-line">
                {t('{year} 年', { year: one.since })} · {t('{speed} km/h', { speed: one.maxSpeedKmh })}
              </span>
            </button>
          );
        })}
      </div>
      {!adding && spec.row && <Coupled spec={spec} row={spec.row} />}
      {!adding && type.goods && spec.load && <MakeUp key={`${own}:${type.id}`} type={type} goods={type.goods} livery={livery.id} load={spec.load} double={spec.double} />}
    </Drawer>
  );
}
