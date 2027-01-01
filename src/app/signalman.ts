import { type Aspect, type Presence, aspectsOf, barredBy, comesTowards, presenceOf, wayRound } from '../core/interlocking';
import type { Topology } from '../core/layout';
import { STAND_OFF, signalsOn, wayOver } from '../core/signals';
import { trackBeyond, trackUnder } from '../core/traffic';
import { advance } from '../core/train';
import { type Minding, type WayAhead, wayAhead } from '../core/way';
import { type Moving, type Permit, type Train, holdFor, powerOf, sim, trackOf } from './fleet';
import type { State } from './store/state';

/**
 * What a signalman would do: know where all the trains are and where they mean
 * to go, tell each of them how far it may, see to it that the signals show the
 * same, and find a way out where all the trains wait for each other.
 */

type Rails = Pick<State, 'topo' | 'switches' | 'held'>;

/** The way that a train is set to go, or goes. */
const facingOf = ({ direction }: Train, { v }: Moving): 1 | -1 => (v ? (v > 0 ? 1 : -1) : direction);

/** What was found out last about each train, and what it follows from. */
const known = new WeakMap<Moving, { from: readonly unknown[]; presence: Presence }>();

/** A train as the signals and the other trains know of it. The same as before if it has not moved on, and nothing else has changed. */
export function presenceFor(train: Train, moving: Moving, { topo, switches }: Rails): Presence {
  const { at, claim, v } = moving;
  const track = trackOf(topo, train.spec);
  const [facing, going] = [facingOf(train, moving), !!v || train.throttle > 0];
  const from = [train.id, track, switches, at, claim, facing, going];
  const last = known.get(moving);
  if (last && from.every((one, i) => one === last.from[i])) return last.presence;
  const presence = presenceOf(track, switches, holdFor(topo, switches, train, moving), at, facing, going);
  known.set(moving, { from, presence });
  return presence;
}

/** So far a train goes before it stands if it brakes with all its might now. One that stands can stop before anything. */
function farthest({ spec }: Train, { v }: Moving): number {
  return v ? v ** 2 / (2 * powerOf(spec).brake) : -STAND_OFF;
}

const nobody = (): null => null;

/** How far a train may go one way or the other, for `enough` millimetres or a little more. `first` tells who is to go before it. */
export function lookAhead(
  train: Train,
  moving: Moving,
  going: 1 | -1,
  enough: number,
  others: readonly Presence[],
  { topo, switches, held }: Rails,
  first: Minding['first'] = nobody,
): WayAhead {
  const track = trackOf(topo, train.spec);
  const holds = others.map(({ hold }) => hold);
  if (!topo.signals.length) return wayAhead(track, switches, moving.at, going, enough, holds);
  const minding = { present: others, held, late: farthest(train, moving), permit: moving.permit?.signal ?? null, first };
  return wayAhead(track, switches, moving.at, going, enough, holds, minding);
}

/** A train that stands at a signal has it within this distance. */
const RIGHT_AHEAD = 60;

/**
 * Who stands and waits goes first. A train that runs all the time would take
 * the line away from one that waits for it again and again; so it stops at the
 * signal before that and lets the other go, if it is not in its way there. Once
 * it stands as well it goes on doing so only for that one, or each of them
 * would wait for the other to go.
 */
export function whoGoesFirst(train: Train, moving: Moving, going: 1 | -1, others: readonly Presence[], s: State): Minding['first'] {
  const { topo, switches, held } = s;
  const waiting = s.trains.filter(({ id, throttle }) => {
    const stands = id !== train.id && throttle > 0 && !sim.get(id)?.v && s.waiting[id];
    return stands && (moving.v || moving.after === id);
  });
  moving.after = null;
  if (!waiting.length) return nobody;
  const own = trackOf(topo, train.spec);
  return ({ at, block }) => {
    if (moving.cleared.includes(block.id)) return null;
    const there = advance(own, switches, moving.at, going * (at - 2 * STAND_OFF)).train;
    const { elbow } = own;
    const stopped = presenceOf(own, switches, { id: train.id, track: trackUnder(topo, there), elbow }, there, going, true);
    const taken = { id: train.id, track: block.track, elbow };
    const gone = { id: train.id, hold: taken, taken, runs: new Map(block.track.map((here) => [here.key, wayOver(here)])) };
    for (const other of waiting) {
      const [present, standing] = [others.filter(({ id }) => id !== other.id), sim.get(other.id)!];
      const barred = presenceFor(train, moving, s);
      const { red } = lookAhead(other, standing, other.direction, RIGHT_AHEAD, [...present, barred], s);
      if (!red) continue;
      const track = trackOf(topo, other.spec);
      const lets = (me: Presence): boolean =>
        barredBy(track, switches, red, [...present, me], held) === null || (red.home && wayRound(track, switches, red.id, standing.at.length, [...present, me], held) !== null);
      if (!lets(stopped) || lets(gone)) continue;
      moving.after = other.id;
      return other.id;
    }
    return null;
  };
}

/** The number of a train that comes to a signal too fast to stop before it, if there is one. */
export const tooLateToStop = ({ trains, topo, switches }: State, signal: string): number | undefined =>
  trains.find((train) => {
    const moving = sim.get(train.id);
    if (!moving?.v) return false;
    const before = trackBeyond(trackOf(topo, train.spec), switches, moving.at, facingOf(train, moving), farthest(train, moving) + STAND_OFF);
    return [...before].some((here) => signalsOn(topo, here).some(({ id }) => id === signal));
  })?.id;

/** With less room than this beyond a red signal it is not worth a train's while to go past it. */
const WORTH_PASSING = 40;

/**
 * These trains wait for each other in a circle. If they all go the same way,
 * that is only because there are too few signals, and one of them gets leave to
 * go past a red one, up to the train ahead. Rather not into a station, where it
 * would come to stand on the points. Returns its number, or null if there is no
 * room for that anywhere, or something comes towards it.
 */
export function letOnePast(circle: readonly number[], s: State): number | null {
  const present = s.trains.map((train) => presenceFor(train, sim.get(train.id)!, s));
  let best: { id: number; worth: number; permit: Permit } | null = null;
  for (const train of s.trains.filter(({ id }) => circle.includes(id))) {
    const moving = sim.get(train.id)!;
    const others = present.filter(({ id }) => id !== train.id);
    const { red, room } = lookAhead(train, moving, train.direction, RIGHT_AHEAD, others, s);
    if (!red || comesTowards(others, red)) continue;
    const permit = { signal: red.id, left: room + STAND_OFF + red.length };
    const beyond = lookAhead(train, { ...moving, permit }, train.direction, RIGHT_AHEAD, others, s).room;
    const worth = red.home ? beyond / 1e6 : beyond;
    if (beyond >= WORTH_PASSING && worth > (best?.worth ?? 0)) best = { id: train.id, worth, permit };
  }
  if (!best) return null;
  sim.get(best.id)!.permit = best.permit;
  return best.id;
}

/** What the signals show now. The same object as before if nothing has changed. */
export function shownBy(present: readonly Presence[], { topo, switches, held, aspects }: Rails & Pick<State, 'aspects'>): State['aspects'] {
  const known = present.map((presence) => ({ ...presence, cleared: sim.get(presence.id)?.cleared ?? [] }));
  const now: Record<string, Aspect> = topo.signals.length ? aspectsOf(topo, switches, known, held) : {};
  const ids = Object.keys(now);
  return ids.length === Object.keys(aspects).length && ids.every((id) => now[id] === aspects[id]) ? aspects : now;
}

/** The track for which the driver of a train has been told already that there are too few signals. */
let told: Topology['signals'] | null = null;

/** Is this the first time that somebody has to be told so about this track? */
export function isNews({ topo }: Pick<State, 'topo'>): boolean {
  if (told === topo.signals) return false;
  told = topo.signals;
  return true;
}
