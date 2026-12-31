import { type Berth, findBerth, standsClear } from '../../../core/berth';
import { type Topology, portKey } from '../../../core/layout';
import { clamp, compose, pose, seenFrom } from '../../../core/math';
import { getDef } from '../../../core/pieces';
import { hasTrack } from '../../../core/signals';
import { inTheWay, isOverItself, trackBeyond } from '../../../core/traffic';
import { type Seg, frontPoint, neighbour, placeTrain, turnedRound } from '../../../core/train';
import { carried, isOnBridge, isTurning, nearestPlace, ontoBridge, placeAfter, standsOnBridge, stepsTo } from '../../../core/turntable';
import { wayAhead } from '../../../core/way';
import { canCouple, lengthsOf, trainType } from '../../../data/trains';
import { t } from '../../../lang';
import {
  MOST_TRAINS, type Moving, type Train, type TrainSpec, coupledTo, freeNumber, normalSpec, othersThan, resized, shorter, sim, standing, trackOf, trainLength, turningOf, withLoad,
} from '../../fleet';
import { dropCursor } from '../cursor';
import { isNews, letOnePast, tooLateToStop } from '../../signalman';
import { turning } from '../../turner';
import { type Slice, chosenTrain, specAtHand } from '../state';
import { EMPTY_HANDS, byName, called, takeOff, toast, tooLateFor, trainsOver, withThrows } from '../table';

/** What is done with the trains and the points. */

/** Does the line lead from there to a turntable, whose bridge must be somewhere else then? */
function atRim({ pieces, joints }: Topology, { piece, path, dir }: Seg, forwards: boolean): boolean {
  const { a, b } = getDef(pieces.get(piece)!.def).paths[path];
  const next = joints.get(portKey(piece, dir > 0 === forwards ? b : a));
  return !!next && !!getDef(pieces.get(next.piece)!.def).places;
}

/** Why a type of train cannot be where there is nothing but curves too tight for it. */
const tooTightFor = (spec: TrainSpec): string =>
  spec.behind
    ? t('这里的弯太急，重联以后再慢也要半径 {mm} mm 以上的弯才过得去', { mm: turningOf(spec).least })
    : t('这里的弯太急，{train}再慢也要半径 {mm} mm 以上的弯才过得去', { train: t(trainType(spec.type).name), mm: turningOf(spec).least });
/** Does the one need wider curves than the other? */
const needsWider = (spec: TrainSpec, than: TrainSpec): boolean => turningOf(spec).least > turningOf(than).least;

export const driving: Slice<
  | 'toggleSwitch' | 'turnTable' | 'applyThrows' | 'toggleSignal' | 'chooseTrain' | 'setThrottle' | 'setDirection' | 'setCars' | 'setLoad' | 'setLivery' | 'setTrainType'
  | 'couple' | 'setBehind' | 'setDouble'
  | 'beginPlacingTrain' | 'putTrain' | 'turnTrain' | 'removeTrain' | 'addTrain' | 'stopAll' | 'reachedEnd' | 'reachedBridge' | 'setWaiting'
> = (set, get) => {
  /** Change something about the chosen train. */
  const adjust = (changes: Partial<Train>): void =>
    set((s) => ({ trains: s.trains.map((t) => (t.id === s.chosen ? { ...t, ...changes } : t)) }));

  /** Put a train down, a new one or one that was somewhere else, and take its controls. It stands still there. */
  const putDown = (train: Train, { train: at, throws }: Pick<Berth, 'train' | 'throws'>): void => {
    sim.set(train.id, standing(at));
    set((s) => ({
      trains: [...s.trains.filter(({ id }) => id !== train.id), { ...train, throttle: 0 }].sort((a, b) => a.id - b.id),
      chosen: train.id,
      switches: withThrows(s.switches, throws),
      placingTrain: false,
    }));
  };

  /** Where the chosen train would be with other vehicles: its front stays where it is, and its rear grows or shrinks. Or why it cannot have them. */
  const refitted = (own: Train, moving: Moving, spec: TrainSpec): Pick<Berth, 'train' | 'throws'> | string => {
    const s = get();
    const track = trackOf(s.topo, spec);
    const [front, length] = [frontPoint(s.topo, moving.at), trainLength(spec)];
    const joins = spec.behind && !own.spec.behind;
    const m = Math.ceil(length / 100) / 10;
    const short = joins ? t('轨道不够长：重联以后整列至少 {m} 米，把线路接长再挂', { m }) : t('轨道不够长，挂不上更多车厢：这样整列有 {m} 米', { m });
    const placed = placeTrain(track, s.switches, front, length);
    if (!placed) return needsWider(spec, own.spec) && placeTrain(s.topo, s.switches, front, length) ? tooTightFor(spec) : short;
    const others = othersThan(own.id, s).map((o) => o.hold);
    const by = inTheWay(s.topo, placed.train, others);
    // running backwards it has the new car ahead of it, and must still be able to stop
    const needed = moving.claim < 0 ? -moving.claim : 0;
    const way = needed ? wayAhead(track, s.switches, placed.train, -1, needed, others) : null;
    if (by !== null || (way && way.room < needed)) {
      const near = by ?? way?.by;
      if (near) return joins ? t('{id} 号车离得太近，重联不下', { id: near }) : t('{id} 号车离得太近，挂不上更多车厢', { id: near });
      return short;
    }
    // one that lies across itself already may at least become shorter
    if (length > moving.at.length && isOverItself(s.topo, placed.train)) return t('这一圈太短，再挂就碰到自己的车头了');
    return placed;
  };

  /** Give the train at hand other vehicles: the first of these that there is room for. */
  const reform = (...specs: TrainSpec[]): void => {
    const own = chosenTrain(get());
    const moving = own && sim.get(own.id);
    if (!own || !moving) {
      set({ boxed: specs[0] });
      return;
    }
    let why = '';
    for (const spec of specs) {
      const placed = refitted(own, moving, spec);
      if (typeof placed === 'string') {
        why = placed;
        continue;
      }
      moving.at = placed.train;
      adjust({ spec });
      if (placed.throws.length) get().applyThrows(placed.throws);
      return;
    }
    get().notify(why);
  };

  /** Let the train at hand wear something else. In some colours there were only shorter ones. */
  const repaint = (wanted: TrainSpec): void => {
    const spec = normalSpec(wanted);
    if (trainLength(spec) !== trainLength(specAtHand(get()))) reform(spec);
    else if (chosenTrain(get())) adjust({ spec });
    else set({ boxed: spec });
  };

  return {
    toggleSwitch: (id) => {
      const s = get();
      const piece = s.topo.pieces.get(id);
      const states = piece && getDef(piece.def).states;
      if (!states) return;
      const [over] = trainsOver(id);
      if (over) {
        s.notify(t('{train}正压在这组道岔上，等它过去再扳', { train: called(over, s) }));
        return;
      }
      const switches = { ...s.switches, [id]: ((s.switches[id] ?? 0) + 1) % states.length };
      const late = tooLateFor({ ...s, switches });
      if (late) {
        s.notify(t('{train}正往这里开，来不及停，等它过去再扳', { train: called(late, s) }));
        return;
      }
      set({ switches });
    },

    turnTable: (id, x, y) => {
      const s = get();
      const piece = s.topo.pieces.get(id);
      if (!piece) return;
      const def = getDef(piece.def);
      const { places, bridge } = def;
      if (!places) return;
      const state = s.switches[id] ?? 0;
      if (isTurning(state)) {
        s.notify(t('转车台正在转，等它停下'));
        return;
      }
      const at = seenFrom(piece.pose, x, y);
      const near = nearestPlace(def, at.x, at.y);
      // somebody who points between two places means the one that has a line
      const wanted = [0, 1, -1, 2, -2].map((beside) => (near + beside + places) % places).find((place) => s.topo.joints.has(portKey(id, place))) ?? near;
      const steps = isOnBridge(def, state, at.x, at.y) ? places / 2 : stepsTo(places, state, wanted);
      if (!steps) {
        s.notify(t('桥已经对着这条股道了。点桥本身，就原地掉头'));
        return;
      }
      const over = trainsOver(id);
      const runs = over.find((one) => sim.get(one)!.v);
      if (runs) {
        s.notify(t('{train}还在转车台上开着，等它停稳再转', { train: called(runs, s) }));
        return;
      }
      const hangs = over.find((one) => !standsOnBridge(def, id, sim.get(one)!.at));
      if (hangs) {
        s.notify(t('{train}没有整列停在桥上，转不动：桥长 {mm} mm，一次只载得下一台机车或一节车', { train: called(hangs, s), mm: bridge! }));
        return;
      }
      const late = s.trains.find((train) => {
        const { at: there, claim } = sim.get(train.id)!;
        return !!claim && [...trackBeyond(s.topo, s.switches, there, claim > 0 ? 1 : -1, Math.abs(claim))].some((here) => here.piece.id === id);
      });
      if (late) {
        s.notify(t('{train}正往转车台上开，来不及停，等它停稳再转', { train: called(late.id, s) }));
        return;
      }
      const to = placeAfter(places, state, steps);
      for (const one of over) {
        const moving = sim.get(one)!;
        moving.at = carried(moving.at, places, state, to);
      }
      // it is there already, and only seen to be on its way
      turning.set(id, { off: (-steps * 2 * Math.PI) / places, speed: 0 });
      set({ switches: { ...s.switches, [id]: ~to } });
    },

    applyThrows: (throws) => set((s) => ({ switches: withThrows(s.switches, throws) })),

    toggleSignal: (id) => {
      const s = get();
      if (!hasTrack(s.topo, id)) {
        s.notify(t('这架信号机旁边没有轨道了，不起作用'));
        return;
      }
      const released = s.held.includes(id);
      set({ held: released ? s.held.filter((other) => other !== id) : [...s.held, id] });
      const late = released ? undefined : tooLateToStop(s, id);
      if (late) s.notify(t('{train}已经来不及停了，放它过去，后面来的车再停', { train: called(late, s) }));
    },

    chooseTrain: (id) => {
      const s = get();
      if (id !== s.chosen && s.trains.some((t) => t.id === id)) set({ chosen: id, placingTrain: false });
    },

    setThrottle: (value) => {
      const throttle = clamp(Math.round(value * 100) / 100, 0, 1);
      const own = chosenTrain(get());
      if (own && own.throttle !== throttle) adjust({ throttle });
    },

    setDirection: (direction) => {
      if (chosenTrain(get())?.direction !== direction) adjust({ direction });
    },

    setCars: (count) => {
      const spec = specAtHand(get());
      const type = trainType(spec.type);
      const { min, max, step } = lengthsOf(type, spec.livery);
      const cars = clamp(min + Math.round((count - min) / step) * step, min, max);
      if (cars === spec.cars) return;
      // the longest ones of some types always ran by themselves
      const { behind, ...alone } = spec;
      reform(resized(behind && cars <= lengthsOf(type, spec.livery, true).max ? spec : alone, cars));
    },

    couple: (id) => {
      const spec = specAtHand(get());
      const { behind, ...alone } = spec;
      if (!id) {
        if (behind) reform(alone);
        return;
      }
      const [type, other] = [trainType(spec.type), trainType(id)];
      const goes = type.couples?.with.find((one) => one.type === id);
      const livery = other === type ? spec.livery : other.liveries.find((l) => canCouple(type, spec.livery, other, l.id))?.id;
      if (!goes || !livery) return;
      // behind one of its real length it has its own, and is as short as usual behind any other
      const { usual, runs } = lengthsOf(other, livery, true);
      const real = lengthsOf(type, spec.livery).runs.some(({ cars }) => cars === spec.cars) && runs.length;
      reform(...coupledTo(alone, { type: id, livery, cars: real ? goes.cars : usual }));
    },

    setBehind: ({ cars, livery }) => {
      const spec = specAtHand(get());
      const { behind } = spec;
      if (!behind) return;
      if (livery !== undefined) repaint({ ...spec, behind: { ...behind, livery } });
      if (cars === undefined) return;
      const { min, max, step } = lengthsOf(trainType(behind.type), behind.livery, true);
      const count = clamp(min + Math.round((cars - min) / step) * step, min, max);
      if (count !== behind.cars) reform({ ...spec, behind: { ...behind, cars: count } });
    },

    setDouble: (on) => {
      const { double, ...single } = specAtHand(get());
      if (on !== !!double && (!on || trainType(single.type).pairs)) reform(on ? { ...single, double: true } : single);
    },

    setLoad: (load) => {
      const s = get();
      const spec = specAtHand(s);
      const { goods, cars } = trainType(spec.type);
      if (!goods || load.join() === spec.load?.join()) return;
      const next = withLoad(spec, load);
      if (next.cars > cars.max) s.notify(t('一列最多 {n} 节，挂不下了', { n: cars.max }));
      else reform(next);
    },

    setLivery: (id) => {
      const spec = specAtHand(get());
      const { type, livery, behind } = spec;
      // one of its own like that is coupled to it goes on looking the same
      const same = behind?.type === type && behind.livery === livery;
      repaint({ ...spec, livery: id, ...(same && { behind: { ...behind, livery: id } }) });
    },

    setTrainType: (id) => {
      const s = get();
      if (id === specAtHand(s).type) return;
      const usual = normalSpec({ type: id, livery: '', cars: 0 });
      const own = chosenTrain(s);
      const moving = own && sim.get(own.id);
      if (!own || !moving) {
        set({ boxed: usual });
        return;
      }
      // it takes the place of the chosen one, shortened if there is not room for all of it
      const at = frontPoint(s.topo, moving.at);
      const others = othersThan(own.id, s).map((o) => o.hold);
      const fitting = shorter(usual).flatMap((spec) => {
        const placed = placeTrain(trackOf(s.topo, spec), s.switches, at, trainLength(spec));
        return placed && inTheWay(s.topo, placed.train, others) === null && !isOverItself(s.topo, placed.train) ? [{ spec, placed }] : [];
      });
      // it does not stick out of a siding either if the other did not
      const clear = standsClear(s.topo, s.switches, moving.at)
        ? fitting.find(({ placed }) => standsClear(s.topo, s.switches, placed.train))
        : undefined;
      const best = clear ?? fitting[0];
      if (best) putDown({ ...own, spec: best.spec }, best.placed);
      else if (needsWider(usual, own.spec) && placeTrain(s.topo, s.switches, at, trainLength(usual))) s.notify(tooTightFor(usual));
      else s.notify(t('这里的地方不够，换不成这种车'));
    },

    beginPlacingTrain: () => {
      dropCursor();
      if (!get().layout.pieces.length) {
        get().notify(t('桌面上还没有轨道，先铺一段再放车'));
        return;
      }
      // the drawer would be in the way of the track that has to be clicked, and so would the view from the train
      set({ mode: 'run', seat: 'table', drawer: null, ...EMPTY_HANDS, placingTrain: true });
    },

    putTrain: (at) => {
      const s = get();
      const own = chosenTrain(s) ?? { id: 1, spec: s.boxed, throttle: 0, direction: 1 };
      const near = ontoBridge(at, getDef(s.topo.pieces.get(at.piece)!.def), s.switches[at.piece]);
      const berth = findBerth(trackOf(s.topo, own.spec), s.switches, trainLength(own.spec), othersThan(own.id, s), { near });
      if (berth === 'tight') s.notify(tooTightFor(own.spec));
      else if (berth === 'short') s.notify(t('这里的轨道不够长，放不下整列车'));
      else if (berth === 'taken') s.notify(t('这里有别的车，放不下'));
      else putDown(own, berth);
    },

    turnTrain: () => {
      const s = get();
      const own = chosenTrain(s);
      const moving = own && sim.get(own.id);
      if (!own || !moving) return;
      const [{ piece: under }] = moving.at.route;
      const on = s.topo.pieces.get(under)!;
      const def = getDef(on.def);
      if (standsOnBridge(def, under, moving.at)) {
        // that is what a turntable is for
        const middle = compose(on.pose, pose(def.paths[0].len / 2, 0));
        s.turnTable(under, middle.x, middle.y);
      } else putDown(own, { train: turnedRound(s.topo, moving.at), throws: [] });
    },

    removeTrain: (id) => {
      const s = get();
      const gone = id ?? s.chosen;
      if (gone !== null) set({ ...takeOff([gone], s), placingTrain: false });
    },

    addTrain: (typeId) => {
      const s = get();
      const id = freeNumber(s.trains);
      if (id === null) {
        s.notify(t('桌上最多放 {n} 列车，先收回一列再加', { n: MOST_TRAINS }));
        return;
      }
      if (!s.layout.pieces.length) {
        s.notify(t('桌面上还没有轨道，先铺一段再放车'));
        return;
      }
      // another one of a type that is there already comes in other colours, if it has any
      const { id: type, liveries } = trainType(typeId);
      const worn = s.trains.filter(({ spec }) => spec.type === type).map(({ spec }) => spec.livery);
      const livery = (liveries.find((l) => !worn.includes(l.id)) ?? liveries[0]).id;
      const others = othersThan(undefined, s);
      let second: { spec: TrainSpec; berth: Berth } | null = null;
      let tight = false;
      for (const spec of shorter(normalSpec({ type, livery, cars: 0 }))) {
        const berth = findBerth(trackOf(s.topo, spec), s.switches, trainLength(spec), others, { scenery: s.layout.scenery });
        tight = berth === 'tight';
        if (typeof berth === 'string') continue;
        second ??= { spec, berth };
        if (!berth.clear) continue;
        second = { spec, berth };
        break;
      }
      if (!second) {
        s.notify(tight ? tooTightFor(normalSpec({ type, livery, cars: 0 })) : s.trains.length ? t('轨道上腾不出地方了，先收回一列再加') : t('轨道太短，放不下这种车'));
        return;
      }
      putDown({ id, spec: second.spec, throttle: 0, direction: 1 }, second.berth);
      set({ adding: false });
    },

    stopAll: () => set((s) => ({ trains: s.trains.map((t) => (t.throttle ? { ...t, throttle: 0 } : t)) })),

    reachedEnd: (id, self) =>
      set((s) => {
        const at = sim.get(id)?.at;
        const forwards = s.trains.find((t) => t.id === id)?.direction !== -1;
        const last = at && (forwards ? at.route[at.route.length - 1] : at.route[0]);
        // if the track does go on there, it is a curve that the train cannot take
        const more = last && neighbour(s.topo, s.switches, last, forwards ? 'front' : 'rear');
        const why = self ? t('再往前就碰到自己的车尾了：减几节车厢，或者把这一圈接长') : more ? t('前面的弯太急，过不去，已自动停车') : last && atRim(s.topo, last, forwards) ? t('停在转车台边上了：点一下这条股道，桥就转过来接') : t('前面没有轨道了，已自动停车');
        return { trains: s.trains.map((t) => (t.id === id ? { ...t, throttle: 0 } : t)), toast: toast(byName(id, why, s)) };
      }),

    reachedBridge: (id) =>
      set((s) => ({
        trains: s.trains.map((t) => (t.id === id ? { ...t, throttle: 0 } : t)),
        toast: toast(byName(id, t('停在转车台上了：点一条股道，桥就带它转过去；点桥，原地掉头'), s), true),
      })),

    setWaiting: (id, by) => {
      const { [id]: _, ...rest } = get().waiting;
      const waiting: Record<number, number> = by === null ? rest : { ...rest, [id]: by };
      set({ waiting });
      if (!by) return;
      // does the one it waits for wait for this one in turn, or for others that do?
      const circle = [id];
      for (let next = by; next && !circle.includes(next); next = waiting[next]) circle.push(next);
      if (waiting[circle.at(-1)!] !== id || circle.some((n) => sim.get(n)?.v || sim.get(n)?.after)) return;
      const s = get();
      const past = letOnePast(circle, s);
      if (past === null) {
        if (circle.length > 2) s.notify(t('这几列车互相挡住了，让其中一列后退'));
        else s.notify(t('{one} 号车和 {other} 号车互相挡住了，让其中一列后退', { one: Math.min(id, by), other: Math.max(id, by) }));
      } else if (isNews(s)) {
        s.notify(t('信号机太少，几列车都在等红灯：让 {id} 号车慢慢越过去。再加几架就不用等了', { id: past }), true);
      }
    },
  };
};
