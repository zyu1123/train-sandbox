import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { MOST_TRAINS, type Train, type TrainSpec, isLoose, nameOfTrain, sim, tagOf, topSpeedOf, unitsOf } from '../app/fleet';
import { canShunt } from '../app/shunting';
import { follow } from '../app/sim';
import { type Seat, carNow, chosenTrain, seatsIn, specAtHand, useStore } from '../app/store';
import { DEG, clamp } from '../core/math';
import { type Extra, type Goods, LONGEST_WORD, ON_ENGINE, ON_TRAIN, type Word, cabinLight, extrasOf, liveryOf, modelSpeedToKmh, partnersOf, trainType, wordsOf } from '../data/trains';
import { enginesOf } from '../data/trains/row';
import { t } from '../lang';
import { CarsStepper } from './CarsStepper';
import { useTaste } from '../app/taste';
import { Arrow, Fold } from './Fold';
import { honk, isConducted, whistleOff } from './horn';
import { describeLoad, shortName, trainName } from './labels';
import { MAKE_UP } from './shed/MakeUp';
import { Swatches } from './Swatches';
import { NumberRing } from './TrainNumbers';
import { TRAIN_KEYS } from './useKeyboard';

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
  const card = useRef<HTMLButtonElement>(null);
  // in a long list it may be out of sight when somebody takes its controls on the table
  useEffect(() => void (chosen && card.current?.scrollIntoView({ block: 'nearest' })), [chosen]);
  const type = trainType(train.spec.type);
  const speed = useSpeed(id, type.scale);
  const waitsFor = useStore((s) => s.waiting[id]);
  const waits = waitsFor !== undefined;
  // nobody has the number 0: that is a signal which somebody keeps at red
  const before = waitsFor ? (isLoose(waitsFor) ? t('{letter} 组挡路', { letter: tagOf(waitsFor) }) : speed ? t('让 {id} 号', { id: waitsFor }) : t('等 {id} 号', { id: waitsFor })) : speed ? t('见红灯') : t('等红灯');
  const doing = waits ? before : speed ? t('{speed} km/h', { speed }) : t('停着');
  const key = TRAIN_KEYS[id - 1];
  return (
    <button
      ref={card}
      className="train-card"
      aria-pressed={chosen}
      data-held={waits || undefined}
      title={key ? t('开 {id} 号车：{name}（按 {key}）', { id, name: trainName(train.spec), key }) : t('开 {id} 号车：{name}', { id, name: trainName(train.spec) })}
      onClick={() => useStore.getState().chooseTrain(id)}
    >
      <span className="train-card-name">{[train.spec.words?.service, trainName(train.spec, true)].filter(Boolean).join(' ')}</span>
      <span className="train-card-doing">
        <NumberRing train={train} />
        <span>{doing}</span>
      </span>
    </button>
  );
}

/** The wagons that stand on the table without an engine, by their letters. A click takes them in hand, as far as there is anything to be done with them. */
function Standing({ trains, own }: { trains: readonly Train[]; own: Train | undefined }) {
  return (
    <div className="standing" role="group" aria-label={t('停着的车厢')}>
      <span>{t('停着的车厢')}</span>
      {trains.map((train) => (
        <button
          key={train.id}
          aria-pressed={train === own}
          aria-label={nameOfTrain(train.id)}
          title={t('{letter} 组：{name} {n} 节', { letter: tagOf(train.id), name: trainName(train.spec), n: train.spec.cars })}
          onClick={() => useStore.getState().chooseTrain(train.id)}
        >
          <NumberRing train={train} />
        </button>
      ))}
    </div>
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

/** How fast the chosen train goes, and how fast it could. Without an engine it goes nowhere. */
function Speedometer({ id, spec }: { id: number | undefined; spec: TrainSpec }) {
  const speed = useSpeed(id, trainType(spec.type).scale);
  const creeps = useSyncExternalStore(follow, () => id !== undefined && !!sim.get(id)?.creeps);
  return (
    <div className="speed" title={t('换算成实车的速度')}>
      <span className="speed-value">{id === undefined ? '–' : speed}</span>
      <span className="speed-unit">{t('km/h')}</span>
      {id !== undefined && isLoose(id) ? (
        <span className="speed-most">{t('没有机车')}</span>
      ) : creeps && speed ? (
        <span className="speed-most slow" title={t('弯急的地方和转车台上，车会自己慢下来')}>
          {t('慢行通过')}
        </span>
      ) : (
        <span className="speed-most">{t('最高 {speed}', { speed: topSpeedOf(spec) })}</span>
      )}
    </div>
  );
}

/** With more trains than this the list of them is no longer all in sight, and the button for another one stands below it. */
const LONG_LIST = 12;

const EXTRA: Record<Extra, { name: string; short: string; about: string }> = {
  lamps: { name: t('车灯'), short: t('车灯'), about: t('两端的头灯和尾灯。关掉就是停用：司机下车，仪表也不亮') },
  fire: { name: t('炉火'), short: t('炉火'), about: t('火箱里的火光：红光和黄光各自随机闪烁') },
  cab: { name: t('司机室灯'), short: t('司机室'), about: t('司机室顶上的灯') },
  hall: { name: t('机械间灯'), short: t('机械间'), about: t('柴油机旁边走廊里的灯，从侧面的小窗看得见') },
  gear: { name: t('检修灯'), short: t('检修'), about: t('车架下面照亮车轮和转向架的小灯') },
  saloon: { name: t('车厢灯'), short: t('车厢'), about: t('客车车厢里的灯。“金色莱茵”号每张桌上都有一盏台灯') },
  folk: { name: t('人物'), short: t('人物'), about: t('坐在车厢里的旅客和他们的行李，有的车上还有侍者、司机和司炉') },
};

/** A switch for everything that can be lit in a train, and for the people in it. If there are more than three, there is only room for short names, and from five on they need two rows. */
function Extras({ train: { dark = [] }, extras }: { train: Train; extras: readonly Extra[] }) {
  return (
    <div className={extras.length > 4 ? 'stops many' : 'stops'} role="group" aria-label={t('车上的灯和人')}>
      {extras.map((one) => (
        <button key={one} className="btn quiet" data-switch aria-pressed={!dark.includes(one)} title={`${EXTRA[one].name}：${EXTRA[one].about}`} onClick={() => useStore.getState().toggleExtra(one)}>
          {extras.length > 3 ? EXTRA[one].short : EXTRA[one].name}
        </button>
      ))}
    </div>
  );
}

/** Which of its vehicles one goes along with, and the places that only some trains have: a seat in a coach, and the engine cut open. */
function Aboard({ spec }: { spec: TrainSpec }) {
  const car = useStore(carNow);
  const seat = useStore((s) => s.seat);
  const seats = useStore((s) => seatsIn(s).join());
  const { setCar, setSeat, standUp } = useStore.getState();
  const units = unitsOf(spec);
  const { model, of } = units[car];
  const name = (of ? trainType(of.type) : trainType(spec.type)).names?.[model];
  const go = (id: Seat): void => (seat === id ? standUp() : setSeat(id));
  return (
    <div className="stops aboard">
      <div className="which" role="group" aria-label={t('跟着哪一节')}>
        <button className="btn quiet" onClick={() => setCar(car - 1)} title={t('前一节：镜头跟着它走')}>
          ‹
        </button>
        <button className="btn quiet" aria-pressed={seat === 'beside' || seat === 'orbit' || seat === 'along'} onClick={() => setCar(car)} title={t('镜头跟着这一节走。跟车时也可以直接点列车上的任何一节')}>
          {name ? `${car + 1} ${t(name)}` : t('第 {n}/{count} 节', { n: car + 1, count: units.length })}
        </button>
        <button className="btn quiet" onClick={() => setCar(car + 1)} title={t('后一节：镜头跟着它走')}>
          ›
        </button>
      </div>
      {seats.includes('saloon') && (
        <button className="btn quiet" aria-pressed={seat === 'saloon'} onClick={() => go('saloon')} title={t('坐在客车的沙发椅上，拖动四处看，W、S 在过道里走（V）')}>
          {t('坐进去')}
        </button>
      )}
      {seats.includes('works') && (
        <button className="btn quiet" aria-pressed={seat === 'works'} onClick={() => go('works')} title={t('把机车从中间剖开，看车架里面的两个气缸、连杆和曲轴（V）')}>
          {t('内缸')}
        </button>
      )}
    </div>
  );
}

const WORD: Record<Word, { name: string; about: string }> = {
  service: { name: t('车次'), about: t('写在车厢水牌的路徽下面，也显示在列车的名字旁边，比如 Z1、T109') },
  from: { name: t('始发站'), about: t('写在车厢的水牌上') },
  to: { name: t('终到站'), about: t('写在车厢的水牌上') },
  number: { name: t('机车号'), about: t('四位数字，写在机车的正面和侧面') },
  depot: { name: t('机务段'), about: t('机车配属的机务段，写在机车侧面，比如 武局南段') },
  home: { name: t('车辆段'), about: t('车厢配属的车辆段，和机车的机务段是两回事，写在车厢的端墙上') },
};

/** What is written on a train, each in a field of its own. An empty one shows what is there without it. */
function Lettering({ spec, onClose }: { spec: TrainSpec; onClose: () => void }) {
  const type = trainType(spec.type);
  const livery = liveryOf(type, spec.livery);
  const { setWord } = useStore.getState();
  const left = useRef(false);
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    // Enter also ends the writing of a Chinese word
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter') e.currentTarget.blur();
    else if (e.key === 'Escape') {
      left.current = true;
      onClose();
    }
  };
  return (
    <div className="panel lettering" role="group" aria-label={t('车上写的字')}>
      {[ON_ENGINE, ON_TRAIN].map((part: readonly Word[]) => (
      <fieldset key={part[0]}>
      <legend>{part === ON_ENGINE ? t('机车') : t('列车')}</legend>
      {wordsOf(type).filter((word) => part.includes(word)).map((word) => {
        const { [word]: written = '' } = spec.words ?? {};
        const usual = word === 'number' ? String(livery.number).padStart(LONGEST_WORD.number, '0') : livery[word];
        return (
          <label key={word} title={WORD[word].about}>
            <span>{WORD[word].name}</span>
            <input
              key={written}
              type="text"
              inputMode={word === 'number' ? 'numeric' : undefined}
              defaultValue={written}
              placeholder={usual ?? t('没有')}
              maxLength={LONGEST_WORD[word] + 2}
              onBlur={(e) => {
                if (left.current) return;
                setWord(word, e.currentTarget.value);
                e.currentTarget.value = specAtHand(useStore.getState()).words?.[word] ?? '';
              }}
              onKeyDown={onKeyDown}
            />
          </label>
        );
      })}
      </fieldset>
      ))}
    </div>
  );
}

/** The desk that all the trains are driven from, or what is left of it at the edge of the window when it is folded away: the chosen train, and how fast it goes. */
export function Controller() {
  const isFolded = useTaste((s) => s.folded.includes('controller'));
  const own = useStore(chosenTrain);
  const spec = useStore(specAtHand);
  const speed = useSpeed(own?.id, trainType(spec.type).scale);
  if (!isFolded) return <Desk />;
  return (
    <button className="panel controller-tab" aria-expanded={false} title={t('展开控制器')} onClick={() => useTaste.getState().fold('controller', false)}>
      {own && <NumberRing train={own} />}
      <span>{own ? trainName(own.spec, true) : t('控制器')}</span>
      {own && <span className="controller-tab-speed">{t('{speed} km/h', { speed })}</span>}
      <Arrow up />
    </button>
  );
}

/** All of it: which trains there are, the chosen one, and its dial. */
function Desk() {
  const trains = useStore((s) => s.trains);
  const own = useStore(chosenTrain);
  const spec = useStore(specAtHand);
  const placing = useStore((s) => s.placingTrain);
  const shed = useStore((s) => (s.drawer !== 'shed' ? null : s.adding ? 'adding' : 'changing'));
  const shunting = useStore((s) => s.shunting);
  const { setThrottle, setDirection, setLivery, couple, setDouble, stopAll, beginPlacingTrain, turnTrain, removeTrain, cancel, toggleDrawer, shunt } = useStore.getState();
  const type = trainType(spec.type);
  const livery = liveryOf(type, spec.livery);
  // wagons without an engine wear no colours that could be changed, and nobody drives them
  const loose = !!own && isLoose(own.id);
  const choice = type.liveries.length > 1 && !loose;
  const isOne = !spec.row || enginesOf(spec.row).length === 1;
  // an engine without its coaches has no light for passengers
  const hasCoach = unitsOf(spec).some(({ model, of }) => cabinLight(of ? trainType(of.type) : type, model));
  const extras = extrasOf(type).filter((one) => (one === 'saloon' ? hasCoach : one === 'folk' || !loose));
  const [partner] = partnersOf(type, livery.id);
  const [isWriting, setWriting] = useState(false);
  const canWrite = !loose && wordsOf(type).length > 0;
  const title = choice && isOne && (spec.behind?.type ?? type.id) === type.id ? `${trainName(spec)} · ${t(livery.name)}` : trainName(spec);
  const throttle = own?.throttle ?? 0;
  const direction = own?.direction ?? 1;
  const [driven, standing] = [trains.filter(({ id }) => !isLoose(id)), trains.filter(({ id }) => isLoose(id))];
  const isRoom = driven.length < MOST_TRAINS;
  const isLong = driven.length > LONG_LIST;
  const more = isRoom && (
    <button className="train-card add" aria-expanded={shed === 'adding'} onClick={() => toggleDrawer('shed', true)}>
      {t('＋ 加一列')}
    </button>
  );

  return (
    <section className="panel controller" aria-label={t('控制器')}>
      <Fold what="controller" title={t('收起控制器')} />
      <div className="on-table">
        <div className="train-cards" data-many={driven.length + Number(isRoom) > 6 || undefined} data-long={isLong || undefined} role="group" aria-label={t('桌上的列车')}>
          {driven.map((t) => (
            <TrainCard key={t.id} train={t} chosen={t === own} />
          ))}
          {!isLong && more}
        </div>
        {isLong && more}
        {standing.length > 0 && <Standing trains={standing} own={own} />}
      </div>

      <div className="at-hand">
        <div className="train-name">
          {own ? <NumberRing train={own} /> : <i className="swatch" style={{ background: livery.body }} />}
          <span className="train-name-text" title={title}>{title}</span>
          {canWrite && (
            <button className="btn quiet small written" aria-expanded={isWriting} onClick={() => setWriting(!isWriting)} title={t('改机车的车号和机务段，或者列车的车次和车站')}>
              {spec.words?.service ?? t('车次 ✎')}
            </button>
          )}
        </div>
        {canWrite && isWriting && <Lettering key={`${own?.id}:${spec.type}:${spec.livery}`} spec={spec} onClose={() => setWriting(false)} />}
        <div className="handling">
          {!loose && (
            <button className="btn quiet small" aria-expanded={shed === 'changing'} onClick={() => toggleDrawer('shed', false)}>
              {t('换车')}
            </button>
          )}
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
          {type.pairs && !spec.row && (
            <button className="btn quiet small" aria-pressed={!!spec.double} onClick={() => setDouble(!spec.double)} title={spec.double ? t('只留一台机车') : t('前面再加一台机车，两台一起拉')}>
              {t('双机')}
            </button>
          )}
          {(shunting || (own && canShunt(own))) && (
            <button className="btn quiet small" aria-pressed={shunting} onClick={() => shunt(!shunting)} title={shunting ? t('不摘也不挂了（X）') : t('把车厢摘开，或者挂到一起（X）')}>
              {t('摘挂')}
            </button>
          )}
        </div>
        <div className="train-setup">
          {choice && <Swatches label={t('涂装')} liveries={type.liveries} worn={livery.id} onPick={setLivery} />}
          {type.goods && spec.load ? (
            <LoadButton goods={type.goods} load={spec.load} open={shed === 'changing'} />
          ) : (
            !choice && !loose && type.like === undefined && <span className="only-livery">{t(livery.name)}</span>
          )}
          <CarsStepper />
        </div>
        {own && <Aboard spec={own.spec} />}
      </div>

      <div className="drive" data-idle={!own || loose || undefined}>
        <Dial value={throttle} onChange={setThrottle} disabled={!own || loose} />
        <div>
          <Speedometer id={own?.id} spec={spec} />
          <div className="segmented wide" role="group" aria-label={t('行驶方向')}>
            <button aria-pressed={direction < 0} onClick={() => setDirection(-1)} disabled={!own || loose}>
              {t('◀ 后退')}
            </button>
            <button aria-pressed={direction > 0} onClick={() => setDirection(1)} disabled={!own || loose}>
              {t('前进 ▶')}
            </button>
          </div>
          <div className="stops">
            <button className="btn stop" onClick={() => setThrottle(0)} disabled={throttle === 0}>
              {t('停车')}
            </button>
            {driven.length > 1 && (
              <button className="btn stop" onClick={stopAll} disabled={!trains.some((t) => t.throttle)} title={t('桌上的车全部停下（Shift+空格）')}>
                {t('全停')}
              </button>
            )}
            <HornButton disabled={!own || loose} />
            {own && !loose && isConducted(type.id) && (
              <button className="btn quiet" data-sounds onClick={whistleOff} title={t('列车员吹哨发车（C）')}>
                {t('吹哨')}
              </button>
            )}
          </div>
          {own && extras.length > 0 && <Extras train={own} extras={extras} />}
        </div>
      </div>
    </section>
  );
}
