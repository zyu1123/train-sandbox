import { type Presence, wayRound } from '../core/interlocking';
import { clamp } from '../core/math';
import { getDef } from '../core/pieces';
import { STAND_OFF } from '../core/signals';
import { PASSING } from '../core/traffic';
import { ARRIVED, advance, creepsNow, drive, trackNeeded } from '../core/train';
import { standsOnBridge } from '../core/turntable';
import { toHold } from '../core/way';
import { kmhToModelSpeed, trainType } from '../data/trains';
import { type Train, powerOf, sim, trackOf } from './fleet';
import { closedNow } from './gatekeeper';
import { lookAhead, presenceFor, shownBy, whoGoesFirst } from './signalman';
import { partnerOf } from './shunting';
import { type State, useStore } from './store';
import { turnOn, turning } from './turner';

/** How far from the end of the track a train comes to a stand by itself, or from where it would be in the way of another. */
const CLEAR = 4;
/** A train that waits for another sets off again once it can go this far, and not for every bit that the other one moves on. */
const WORTH_IT = 24;
/** How much further than it needs to a train looks ahead. */
const FURTHER = 200;
/** With leave to pass a red signal no train goes faster than this many kilometres an hour. */
const CAUTIOUS = 45;
/** And round a curve that is sharp to it, or over the bridge of a turntable, no faster than this. */
const CREEPING = 30;
/** In a yard a train goes no faster than that either once what it is to be coupled to is so near, */
const APPROACH = 150;
/** and comes up to it at this many kilometres an hour. */
const BUMP = 8;
/** The signals, the level crossings and whatever shows how fast the trains go follow them only so often: every so many seconds. */
const BLINK = 0.1;
/** Nobody drives any further than this without looking up, in seconds. */
const LONGEST_STEP = 0.05;

/** How long it is since they were last seen to. */
let since = 0;
/** Those who show what the trains do. */
const readers = new Set<() => void>();

/** Be told whenever there may be something new to read, until what this returns is called. */
export function follow(read: () => void): () => void {
  readers.add(read);
  return () => void readers.delete(read);
}

/** Let all the trains run for so many seconds, in as many steps as that takes: they are as fast as ever, however long a picture is in coming. Returns whether any is on the move, or about to be. */
export function runSim(seconds: number): boolean {
  const steps = Math.ceil(seconds / LONGEST_STEP);
  let alive = false;
  for (let i = 0; i < steps; i++) alive = stepSim(seconds / steps);
  return alive;
}

/** Advance all the trains by `dt` seconds. Returns whether any is on the move, or about to be. */
export function stepSim(dt: number): boolean {
  const { trains, topo, switches, shaping } = useStore.getState();
  const lying = turnOn(dt, switches);
  if (lying !== switches) useStore.setState({ switches: lying as State['switches'] });
  const present = new Map<number, Presence>();
  const note = (train: Train): void => {
    const moving = sim.get(train.id);
    // one that is alone is in nobody's way
    if (moving && (trains.length > 1 || topo.signals.length)) present.set(train.id, presenceFor(train, moving, useStore.getState()));
  };
  trains.forEach(note);

  let alive = turning.size > 0;
  for (const train of trains) {
    if (!step(train, [...present.values()].filter(({ id }) => id !== train.id), dt)) continue;
    alive = true;
    const now = useStore.getState().trains;
    if (now.length < trains.length) {
      // it has been coupled to another one, and neither of them is what it was
      present.clear();
      now.forEach(note);
      break;
    }
    // those after it have to reckon with where it is now
    note(train);
  }

  since += dt;
  // track that goes up and down with the ground is another one in every picture, and its signals show the same all the time
  if ((!alive && !shaping) || since >= BLINK) {
    since = 0;
    const s = useStore.getState();
    const [aspects, closed] = [shownBy([...present.values()], s), closedNow(s)];
    if (aspects !== s.aspects || closed !== s.closed) useStore.setState({ aspects, closed });
    for (const read of readers) read();
  }
  return alive;
}

/** Advance one train, keeping it out of what the others hold. Returns whether it is on the move, or about to be. */
function step(train: Train, others: Presence[], dt: number): boolean {
  const { id, spec, throttle, direction } = train;
  const moving = sim.get(id);
  if (!moving) return false;
  const s = useStore.getState();
  const heldBy = (by: number | null): void => {
    if ((s.waiting[id] ?? null) !== by) s.setWaiting(id, by);
  };
  const { scale } = trainType(spec.type);
  const { top, ...temper } = powerOf(spec);
  const wish = direction * throttle * top;
  const going = Math.sign(moving.v || wish) as 1 | 0 | -1;
  const [{ piece: under }] = moving.at.route;
  // nor does anything move on a bridge that turns
  if (!going || turning.has(under)) {
    if (standsOnBridge(getDef(s.topo.pieces.get(under)!.def), under, moving.at)) moving.stood = under;
    heldBy(null);
    return false;
  }
  if (moving.at.route.every(({ piece }) => piece !== moving.stood)) moving.stood = null;
  // leave to pass a signal is for the way that it was given for
  if (wish * going < 0) moving.permit = null;

  const track = trackOf(s.topo, spec);
  const meet = s.shunting && id === s.chosen && wish * going > 0 ? partnerOf(train, going, s) : null;
  // what it is to be coupled to is not in its way
  const away = meet ? others.filter((other) => other.id !== meet.id) : others;
  const pace = Math.abs(moving.v);
  const freely = trackNeeded(pace, moving.a * going, temper, true);
  const look = () => {
    const now = useStore.getState();
    return lookAhead(train, moving, going, freely + FURTHER, away, now, whoGoesFirst(train, moving, going, away, now));
  };
  let way = look();
  let round = 0;
  if (way.red?.home && way.by) {
    const { id: signal } = way.red;
    const throws = wayRound(track, s.switches, signal, moving.at.length, away, s.held);
    if (throws) {
      s.applyThrows(throws);
      way = look();
      round = way.blocks.find(({ block }) => block.id === signal)?.at ?? 0;
    }
  }
  const { room, by } = way;
  const bridge = way.bridge && way.bridge.table !== moving.stood ? way.bridge.at : Infinity;
  // nobody else comes into what it holds already
  const held = Math.max(moving.claim * going, 0);
  const left = Math.min(Math.max(room - CLEAR, Math.min(held, room)), bridge);
  if (!pace && by !== null && left < WORTH_IT) {
    heldBy(by);
    return false;
  }

  // it creeps round a sharp curve from its first wheel to its last, and has slowed down by the time that it gets there
  const creep = kmhToModelSpeed(CREEPING, scale);
  moving.creeps = creepsNow(track, moving.at);
  const rest = meet ? Math.max(meet.rest, 0) : Infinity;
  const creeps = moving.creeps || rest < APPROACH;
  const slow = Math.min(moving.permit ? kmhToModelSpeed(CAUTIOUS, scale) : Infinity, creeps ? creep : Infinity);
  const target = clamp(wish, -slow, slow);
  const curve = creeps ? Infinity : Math.min(way.slow, rest - APPROACH) + trackNeeded(creep, 0, temper);
  const touch = rest + trackNeeded(kmhToModelSpeed(BUMP, scale), 0, temper);
  Object.assign(moving, drive(moving.v, moving.a, target, dt, temper, Math.min(left, curve, touch)));
  if (meet && Math.abs(moving.v * dt) >= rest) {
    const there = advance(track, s.switches, moving.at, going * rest);
    if (there.throws.length) s.applyThrows(there.throws);
    Object.assign(moving, { at: there.train, come: moving.come + going * rest });
    s.coupleUp(id, going, meet.id, meet.end);
    return true;
  }
  // It has always been able to stop before it got here, unless something changed all of a sudden.
  if ((by !== null || way.self) && Math.abs(moving.v * dt) >= room) moving.v = moving.a = 0;
  if (!moving.v) {
    moving.claim = 0;
    moving.cleared = [];
    if (left < ARRIVED && throttle > 0) {
      if (left === bridge) s.reachedBridge(id);
      else if (by === null) s.reachedEnd(id, way.self);
      else s.setWaiting(id, by); // even if that is known: now that it stands, nothing may be moving any more
    }
    return throttle > 0;
  }

  const moved = advance(track, useStore.getState().switches, moving.at, moving.v * dt);
  moving.at = moved.train;
  moving.come += moving.v * dt;
  if (moved.throws.length) s.applyThrows(moved.throws);
  if (moved.blocked) {
    // the track was cut short under its nose
    Object.assign(moving, { v: 0, a: 0, claim: 0, cleared: [] });
    s.reachedEnd(id);
    return true;
  }
  const now = Math.abs(moving.v);
  const gone = now * dt;
  const needed = trackNeeded(now, moving.a * going, temper);
  // what it holds it keeps while it means to go on, or another one would slip in before it now and then
  const wanted = Math.max(gone + needed, WORTH_IT, wish * going >= now ? held : 0, round);
  // nor does it hold any of the track that the other one stands on
  const reach = Math.min(toHold(way, wanted), left, meet ? Math.max(meet.at - PASSING, 0) : Infinity);
  moving.claim = going * Math.max(reach - gone, 0);
  const { permit, cleared } = moving;
  if (permit) moving.permit = permit.left > gone ? { ...permit, left: permit.left - gone } : null;

  // the signals before the blocks that it holds have let it past, and see to it that the points in there lie the right way
  const past = way.blocks.filter(({ at }) => at > gone && at - STAND_OFF < reach).map(({ block }) => block);
  moving.cleared = past.map((block) => block.id);
  const throws = past.flatMap((block) => (cleared.includes(block.id) ? [] : block.throws));
  if (throws.length) s.applyThrows(throws);

  // It counts as held up from when it has to brake for the other one until nothing holds it back any more.
  const slowed = by !== null && wish * going > now && (left < needed || (left < freely && s.waiting[id] === by));
  heldBy(slowed ? by : null);
  return true;
}
