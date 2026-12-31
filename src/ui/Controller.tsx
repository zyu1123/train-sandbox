import { type PointerEvent, useRef, useSyncExternalStore } from 'react';
import { MOST_TRAINS, type Train, type TrainSpec, sim, topSpeedOf } from '../app/fleet';
import { follow } from '../app/sim';
import { chosenTrain, specAtHand, useStore } from '../app/store';
import { DEG, clamp } from '../core/math';
import { type Goods, liveryOf, modelSpeedToKmh, partnersOf, trainType } from '../data/trains';
import { t } from '../lang';
import { CarsStepper } from './CarsStepper';
import { honk } from './horn';
import { describeLoad, shortName, trainName } from './labels';
import { MAKE_UP } from './shed/MakeUp';
import { Swatches } from './Swatches';
import { NumberRing } from './TrainNumbers';

/** The dial turns through 270°, from seven o'clock round to five. Angles are clockwise from straight up. */
const START = -135;
const SWEEP = 270;
const CENTRE = 74;

const at = (deg: number, r: number): [number, number] => [
  CENTRE + r * Math.sin(deg * DEG),
  CENTRE - r * Math.cos(deg * DEG),
];

/** The scale is a band round the dial: the outline of the part of it between two angles. */
const INNER = 57;
const OUTER = 67;

function band(from: number, to: number): string {
  const far = to - from > 180 ? 1 : 0;
  return (
    `M${at(from, OUTER)}A${OUTER} ${OUTER} 0 ${far} 1 ${at(to, OUTER)}` +
    `L${at(to, INNER)}A${INNER} ${INNER} 0 ${far} 0 ${at(from, INNER)}Z`
  );
}

function Dial({ value, onChange, disabled }: { value: number; onChange(value: number): void; disabled: boolean }) {
  const last = useRef(START);

  const angleOf = (e: PointerEvent<SVGSVGElement>): number => {
    const box = e.currentTarget.getBoundingClientRect();
    return Math.atan2(e.clientX - (box.left + box.width / 2), box.top + box.height / 2 - e.clientY) / DEG;
  };
  const turnTo = (deg: number): void => {
    last.current = clamp(deg, START, START + SWEEP);
    onChange((last.current - START) / SWEEP);
  };

  const angle = START + value * SWEEP;
  const [nx0, ny0] = at(angle, 27);
  const [nx1, ny1] = at(angle, 39);
  return (
    <svg
      className="dial"
      viewBox="0 0 148 148"
      role="slider"
      aria-label={t('速度')}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      aria-disabled={disabled}
      onPointerDown={(e) => {
        if (disabled) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        turnTo(angleOf(e));
      }}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const deg = angleOf(e);
        // dragging across the gap at the bottom must not jump from full speed to stop
        if (Math.abs(deg - last.current) < 150) turnTo(deg);
      }}
    >
      <path className="dial-track" d={band(START, START + SWEEP)} />
      {value > 0 && <path className="dial-value" d={band(START, angle)} />}
      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
        const [x0, y0] = at(START + t * SWEEP, 69.5);
        const [x1, y1] = at(START + t * SWEEP, 72.5);
        return <line key={t} className="dial-tick" x1={x0} y1={y0} x2={x1} y2={y1} />;
      })}
      <circle className="dial-face" cx={CENTRE} cy={CENTRE} r={46} />
      <line className="dial-notch" x1={nx0} y1={ny0} x2={nx1} y2={ny1} />
      <text className="dial-text" x={CENTRE} y={CENTRE + 7}>
        {Math.round(value * 100)}
      </text>
    </svg>
  );
}

/** A train's speed as a real train's, in km/h, as long as the simulation runs. */
const useSpeed = (id: number | undefined, scale: number): number =>
  useSyncExternalStore(follow, () => Math.round(modelSpeedToKmh(Math.abs((id !== undefined && sim.get(id)?.v) || 0), scale)));

/** One of the trains on the table: which it is and what it is doing. A click takes its controls. */
function TrainCard({ train, chosen }: { train: Train; chosen: boolean }) {
  const { id } = train;
  const type = trainType(train.spec.type);
  const speed = useSpeed(id, type.scale);
  const waitsFor = useStore((s) => s.waiting[id]);
  const waits = waitsFor !== undefined;
  // nobody has the number 0: that is a signal which somebody keeps at red
  const doing = waitsFor ? (speed ? t('让 {id} 号', { id: waitsFor }) : t('等 {id} 号', { id: waitsFor })) : waits ? (speed ? t('见红灯') : t('等红灯')) : speed ? t('{speed} km/h', { speed }) : t('停着');
  return (
    <button
      className="train-card"
      aria-pressed={chosen}
      data-held={waits || undefined}
      title={t('开 {id} 号车：{name}（按 {id}）', { id, name: trainName(train.spec) })}
      onClick={() => useStore.getState().chooseTrain(id)}
    >
      <span className="train-card-name">{trainName(train.spec, true)}</span>
      <span className="train-card-doing">
        <NumberRing train={train} />
        <span>{doing}</span>
      </span>
    </button>
  );
}

/** The button for the horn, which sounds for as long as it is held. */
function HornButton({ disabled }: { disabled: boolean }) {
  const letGo = (): void => honk(false);
  return (
    <button
      className="btn quiet"
      data-sounds
      disabled={disabled}
      title={t('按住鸣笛（H）')}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        honk(true);
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && !e.repeat && honk(true)}
      onKeyUp={letGo}
      onBlur={letGo}
    >
      {t('鸣笛')}
    </button>
  );
}

/** What kind of goods train it is. A click leads to its wagons in the shed. */
function LoadButton({ goods, load, open }: { goods: Goods; load: readonly string[]; open: boolean }) {
  return (
    <button
      className="btn quiet small"
      title={t('选车厢')}
      onClick={() => {
        if (!open) useStore.getState().toggleDrawer('shed', false);
        requestAnimationFrame(() => document.getElementById(MAKE_UP)?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
      }}
    >
      {describeLoad(goods, load)}
    </button>
  );
}

/** How fast the chosen train goes, and how fast it could. */
function Speedometer({ id, spec }: { id: number | undefined; spec: TrainSpec }) {
  const speed = useSpeed(id, trainType(spec.type).scale);
  const creeps = useSyncExternalStore(follow, () => id !== undefined && !!sim.get(id)?.creeps);
  return (
    <div className="speed" title={t('换算成实车的速度')}>
      <span className="speed-value">{id === undefined ? '–' : speed}</span>
      <span className="speed-unit">{t('km/h')}</span>
      {creeps && speed ? (
        <span className="speed-most slow" title={t('弯急的地方和转车台上，车会自己慢下来')}>
          {t('慢行通过')}
        </span>
      ) : (
        <span className="speed-most">{t('最高 {speed}', { speed: topSpeedOf(spec) })}</span>
      )}
    </div>
  );
}

/** The desk that all the trains are driven from: which there are, the chosen one, and its dial. */
export function Controller() {
  const trains = useStore((s) => s.trains);
  const own = useStore(chosenTrain);
  const spec = useStore(specAtHand);
  const placing = useStore((s) => s.placingTrain);
  const shed = useStore((s) => (s.drawer !== 'shed' ? null : s.adding ? 'adding' : 'changing'));
  const { setThrottle, setDirection, setLivery, couple, setDouble, stopAll, beginPlacingTrain, turnTrain, removeTrain, cancel, toggleDrawer } = useStore.getState();
  const type = trainType(spec.type);
  const livery = liveryOf(type, spec.livery);
  const choice = type.liveries.length > 1;
  const [partner] = partnersOf(type, livery.id);
  const throttle = own?.throttle ?? 0;
  const direction = own?.direction ?? 1;

  return (
    <section className="panel controller" aria-label={t('控制器')}>
      <div className="train-cards" role="group" aria-label={t('桌上的列车')}>
        {trains.map((t) => (
          <TrainCard key={t.id} train={t} chosen={t === own} />
        ))}
        {trains.length < MOST_TRAINS && (
          <button className="train-card add" aria-expanded={shed === 'adding'} onClick={() => toggleDrawer('shed', true)}>
            {t('＋ 加一列')}
          </button>
        )}
      </div>

      <div className="at-hand">
        <div className="train-name">
          {own ? <NumberRing train={own} /> : <i className="swatch" style={{ background: livery.body }} />}
          {choice && (spec.behind?.type ?? type.id) === type.id ? `${trainName(spec)} · ${t(livery.name)}` : trainName(spec)}
        </div>
        <div className="handling">
          <button className="btn quiet small" aria-expanded={shed === 'changing'} onClick={() => toggleDrawer('shed', false)}>
            {t('换车')}
          </button>
          {placing ? (
            <button className="btn quiet small" onClick={cancel}>
              {t('取消')}
            </button>
          ) : own ? (
            <button className="btn quiet small" onClick={beginPlacingTrain} title={t('把它放到轨道的别处')}>
              {t('挪车')}
            </button>
          ) : (
            <button className="btn primary small" onClick={beginPlacingTrain}>
              {t('放上轨道')}
            </button>
          )}
          {own && (
            <>
              <button className="btn quiet small" onClick={turnTrain} title={t('车头朝另一边')}>
                {t('调头')}
              </button>
              <button className="btn quiet small" onClick={() => removeTrain()} title={t('从桌上收回盒子')}>
                {t('收回')}
              </button>
            </>
          )}
          {partner && (
            <button
              className="btn quiet small"
              aria-pressed={!!spec.behind}
              onClick={() => couple(spec.behind ? null : partner.id)}
              title={spec.behind ? t('解开后面的一列') : t('后面再挂一列 {name}，连在一起开', { name: shortName(partner) })}
            >
              {t('重联')}
            </button>
          )}
          {type.pairs && (
            <button className="btn quiet small" aria-pressed={!!spec.double} onClick={() => setDouble(!spec.double)} title={spec.double ? t('只留一台机车') : t('前面再加一台机车，两台一起拉')}>
              {t('双机')}
            </button>
          )}
        </div>
        <div className="train-setup">
          {choice && <Swatches label={t('涂装')} liveries={type.liveries} worn={livery.id} onPick={setLivery} />}
          {type.goods && spec.load ? (
            <LoadButton goods={type.goods} load={spec.load} open={shed === 'changing'} />
          ) : (
            !choice && <span className="only-livery">{t(livery.name)}</span>
          )}
          <CarsStepper />
        </div>
      </div>

      <div className="drive" data-idle={!own || undefined}>
        <Dial value={throttle} onChange={setThrottle} disabled={!own} />
        <div>
          <Speedometer id={own?.id} spec={spec} />
          <div className="segmented wide" role="group" aria-label={t('行驶方向')}>
            <button aria-pressed={direction < 0} onClick={() => setDirection(-1)} disabled={!own}>
              {t('◀ 后退')}
            </button>
            <button aria-pressed={direction > 0} onClick={() => setDirection(1)} disabled={!own}>
              {t('前进 ▶')}
            </button>
          </div>
          <div className="stops">
            <button className="btn stop" onClick={() => setThrottle(0)} disabled={throttle === 0}>
              {t('停车')}
            </button>
            {trains.length > 1 && (
              <button className="btn stop" onClick={stopAll} disabled={!trains.some((t) => t.throttle)} title={t('桌上的车全部停下（Shift+空格）')}>
                {t('全停')}
              </button>
            )}
            <HornButton disabled={!own} />
          </div>
        </div>
      </div>
    </section>
  );
}
