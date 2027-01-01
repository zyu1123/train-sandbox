import { type Pose, clamp, compose, normAngle } from './math';
import { type PathDef, pathPoseAt } from './path';
import { getDef } from './pieces';
import { type Topology, type TrackPoint, portKey } from './layout';
import { pathOn } from './turntable';

/** Which way each turnout is set, by piece id, and where the bridge of each turntable is. A missing entry means state 0. */
export type Switches = Readonly<Record<string, number>>;

/** One path of one piece, travelled in a given direction (+1 runs from port a to port b). */
export interface Seg {
  piece: string;
  path: number;
  dir: 1 | -1;
}

export interface TurnoutThrow {
  piece: string;
  state: number;
}

/**
 * Where a train is. The route lists the track under it from its rear to its
 * front, so the train's position never depends on how the turnouts behind the
 * front are set now.
 */
export interface TrainState {
  route: Seg[];
  /** Distance from the start of route[0] to the front of the train. */
  front: number;
  length: number;
}

function segPath(topo: Topology, seg: Seg): PathDef {
  const piece = topo.pieces.get(seg.piece);
  if (!piece) throw new Error(`route uses a piece that is gone: ${seg.piece}`);
  return getDef(piece.def).paths[seg.path];
}

export function segLength(topo: Topology, seg: Seg): number {
  return segPath(topo, seg).len;
}

/** The radii of two curves: the tightest that a train gets round at all, and the tightest that it need not slow down for. And how much room it takes up to either side of a straight line. */
export interface Turning {
  least: number;
  easy: number;
  elbow?: number;
}

const views = new WeakMap<Topology, Map<string, Topology>>();

/** The track as it is for a certain train: a curve too tight for it is like the end of the line to it, and a sharp one has to be taken slowly. */
export function trackFor(topo: Topology, { least, easy, elbow }: Turning): Topology {
  let known = views.get(topo);
  if (!known) views.set(topo, (known = new Map()));
  const key = `${least}:${easy}:${elbow}`;
  let view = known.get(key);
  if (!view) known.set(key, (view = { ...topo, least, easy, elbow }));
  return view;
}

/** Does a path bend more than a circle of this radius? With a little to spare, for rounding. */
const bendsMore = ({ bends }: PathDef, radius: number): boolean => bends.some(({ k }) => Math.abs(k) * (radius - 0.5) > 1);

/** Is a path too tight for whoever looks at the track this way? */
export const tooTight = ({ least = 0 }: Topology, path: PathDef): boolean => bendsMore(path, least);
/** Is it so tight that they have to slow down? */
export const isSharp = ({ easy = 0 }: Topology, path: PathDef): boolean => bendsMore(path, easy);

/** Has a train to creep here: round a sharp curve, or over the bridge of a turntable? */
export function mustCreep(topo: Topology, { piece, path }: Pick<Seg, 'piece' | 'path'>): boolean {
  const { paths, places } = getDef(topo.pieces.get(piece)!.def);
  return !!places || isSharp(topo, paths[path]);
}

/** Does any of a train stand where it has to creep? */
export const creepsNow = (topo: Topology, { route }: TrainState): boolean => route.some((seg) => mustCreep(topo, seg));

/**
 * The track reached by running off one end of `seg`: 'front' continues in the
 * direction of travel, 'rear' is the track behind. At a set of points it goes
 * the way they lie. Entering them by a leg that they do not lie for pushes
 * them over, which is reported as `throw`. Nothing pushes the bridge of a
 * turntable: where it does not lie, the line ends.
 */
export function neighbour(
  topo: Topology,
  switches: Switches,
  seg: Seg,
  end: 'front' | 'rear',
): { seg: Seg; throw?: TurnoutThrow } | null {
  const path = segPath(topo, seg);
  const ahead = end === 'front';
  const exit = seg.dir > 0 === ahead ? path.b : path.a;
  const joined = topo.joints.get(portKey(seg.piece, exit));
  const piece = joined && topo.pieces.get(joined.piece);
  if (!joined || !piece) return null;

  const def = getDef(piece.def);
  const { paths, states } = def;
  const leads = (index: number): boolean => paths[index].a === joined.port || paths[index].b === joined.port;
  let index = states?.[switches[piece.id] ?? 0]?.find(leads) ?? -1;
  let thrown: TurnoutThrow | undefined;
  if (def.places) {
    const open = pathOn(def, switches[piece.id]);
    if (open === null || !leads(open)) return null;
    index = open;
  } else if (index < 0) {
    index = paths.findIndex((_, i) => leads(i));
    thrown = thrownFor(states, index, piece.id);
  }
  if (index < 0 || tooTight(topo, paths[index])) return null;

  // Ahead of us we enter at the joint and travel away from it. Behind us the
  // neighbour's direction of travel points at the joint instead.
  const entersAtA = paths[index].a === joined.port;
  return { seg: { piece: piece.id, path: index, dir: entersAtA === ahead ? 1 : -1 }, throw: thrown };
}

/** How the points of a piece have to be thrown to open one of its paths. */
function thrownFor(states: number[][] | undefined, path: number, piece: string): TurnoutThrow | undefined {
  const state = states?.findIndex((open) => open.includes(path)) ?? -1;
  return state < 0 ? undefined : { piece, state };
}

export interface AdvanceResult {
  train: TrainState;
  /** The train ran out of track and stopped at the end of it. */
  blocked: boolean;
  throws: TurnoutThrow[];
}

/** Move a train `d` millimetres along the track; negative moves it backwards. */
export function advance(topo: Topology, switches: Switches, train: TrainState, d: number): AdvanceResult {
  let route = train.route;
  let front = train.front + d;
  let blocked = false;
  const throws: TurnoutThrow[] = [];
  const lens = route.map((seg) => segLength(topo, seg));
  let total = lens.reduce((sum, len) => sum + len, 0);

  if (d >= 0) {
    while (front > total) {
      const next = neighbour(topo, switches, route[route.length - 1], 'front');
      if (!next) {
        front = total;
        blocked = true;
        break;
      }
      if (next.throw) throws.push(next.throw);
      const len = segLength(topo, next.seg);
      route = [...route, next.seg];
      lens.push(len);
      total += len;
    }
    // forget the track the rear has left
    let drop = 0;
    while (drop < route.length - 1 && front - train.length >= lens[drop]) {
      front -= lens[drop];
      drop++;
    }
    if (drop) route = route.slice(drop);
  } else {
    while (front - train.length < 0) {
      const prev = neighbour(topo, switches, route[0], 'rear');
      if (!prev) {
        front = train.length;
        blocked = true;
        break;
      }
      if (prev.throw) throws.push(prev.throw);
      const len = segLength(topo, prev.seg);
      route = [prev.seg, ...route];
      lens.unshift(len);
      total += len;
      front += len;
    }
    // forget the track the front has left
    let keep = route.length;
    while (keep > 1 && front <= total - lens[keep - 1]) {
      total -= lens[keep - 1];
      keep--;
    }
    if (keep < route.length) route = route.slice(0, keep);
  }

  return { train: { route, front, length: train.length }, blocked, throws };
}

/** What a route leads over, up to where there is a gap in it. */
interface Laid {
  pieces: Topology['pieces'];
  row: { at: Pose; path: PathDef; dir: 1 | -1 }[];
}

/** Every wheel of a train asks for this in every picture, and the route is the same until the train comes onto another piece. */
const laid = new WeakMap<Seg[], Laid>();

function rowOf({ pieces }: Topology, route: Seg[]): Laid['row'] {
  const known = laid.get(route);
  if (known?.pieces === pieces) return known.row;
  const row: Laid['row'] = [];
  for (const { piece: id, path, dir } of route) {
    const piece = pieces.get(id);
    if (!piece) break;
    row.push({ at: piece.pose, path: getDef(piece.def).paths[path], dir });
  }
  laid.set(route, { pieces, row });
  return row;
}

/** A spot at a distance measured from the start of the route, facing the front of the train, and how steeply the track climbs there, in radians. */
function spotOnRoute(topo: Topology, route: Seg[], coord: number): { at: Pose; slope: number } {
  const row = rowOf(topo, route);
  let c = Math.max(coord, 0);
  for (let i = 0; i < row.length; i++) {
    const { at, path, dir } = row[i];
    if (c <= path.len || i === route.length - 1) {
      const along = clamp(c, 0, path.len);
      const w = compose(at, pathPoseAt(path, dir > 0 ? along : path.len - along));
      if (dir < 0) w.h = normAngle(w.h + Math.PI);
      return { at: w, slope: Math.atan(path.grade * dir) };
    }
    c -= path.len;
  }
  throw new Error('cannot place a point on an empty or broken route');
}

export const poseOnRoute = (topo: Topology, route: Seg[], coord: number): Pose => spotOnRoute(topo, route, coord).at;

export interface CarSpec {
  length: number;
  /** Distance from the end that leads to the bogie pivot there, and from the other end to the other pivot. */
  insets: readonly [lead: number, trail: number];
  /** Other wheels that follow the track by themselves, as distances from the front end. */
  trucks?: number[];
  /** Gap to the car behind it, where that is not the usual one. */
  gap?: number;
}

export interface CarPose {
  body: Pose;
  /** How much the car points upwards in front, in radians, because the track climbs. */
  climb: number;
  /** The front bogie, the rear bogie, then the other trucks in order. */
  bogies: Pose[];
  /** How steeply the track climbs under each of them, in radians. */
  slopes: number[];
}

export function consistLength(cars: readonly CarSpec[], gap: number): number {
  return cars.reduce((sum, car, i) => sum + car.length + (i ? (cars[i - 1].gap ?? gap) : 0), 0);
}

/**
 * Where every car is, front car first. Each bogie sits on the track and the
 * body spans the two, which is what makes the car ends swing out on curves.
 * `closed` is how much nearer than usual each car is to the one ahead of it.
 */
export function carPoses(topo: Topology, train: TrainState, cars: CarSpec[], gap: number, closed: readonly number[] = []): CarPose[] {
  let head = train.front;
  return cars.map((car, i) => {
    head += closed[i] ?? 0;
    const wheels = [car.insets[0], car.length - car.insets[1], ...(car.trucks ?? [])].map((back) => spotOnRoute(topo, train.route, head - back));
    const [{ at: lead }, { at: trail }] = wheels;
    head -= car.length + (car.gap ?? gap);
    // how much of the way from the one pivot to the other the middle of the car is
    const part = (car.length / 2 - car.insets[0]) / (car.length - car.insets[0] - car.insets[1]);
    return {
      body: {
        x: lead.x + (trail.x - lead.x) * part,
        y: lead.y + (trail.y - lead.y) * part,
        z: lead.z + (trail.z - lead.z) * part,
        h: Math.atan2(lead.y - trail.y, lead.x - trail.x),
      },
      climb: Math.atan2(lead.z - trail.z, Math.hypot(lead.x - trail.x, lead.y - trail.y)),
      bogies: wheels.map(({ at }) => at),
      slopes: wheels.map(({ slope }) => slope),
    };
  });
}

/**
 * Put a train on the track with its front at `at`, facing along the path
 * (or against it when `dir` is -1). If there is not enough track behind, the
 * train slides forward until its rear is on: `slid` is how far that is. Null if
 * it cannot fit at all.
 */
export function placeTrain(
  topo: Topology,
  switches: Switches,
  at: TrackPoint & { dir?: 1 | -1 },
  length: number,
): { train: TrainState; throws: TurnoutThrow[]; slid: number } | null {
  const piece = topo.pieces.get(at.piece);
  const def = piece && getDef(piece.def);
  const path = def?.paths[at.path];
  if (!def || !path || tooTight(topo, path) || (def.places && pathOn(def, switches[at.piece]) !== at.path)) return null;

  const first: Seg = { piece: at.piece, path: at.path, dir: at.dir ?? 1 };
  const firstLen = segLength(topo, first);
  let route: Seg[] = [first];
  let front = first.dir > 0 ? at.s : firstLen - at.s;
  const throws: TurnoutThrow[] = [];
  const { states } = def;
  const thrown = states?.[switches[at.piece] ?? 0]?.includes(at.path) ? undefined : thrownFor(states, at.path, at.piece);
  if (thrown) throws.push(thrown);

  // A train longer than a loop of track would wrap onto itself; this bounds the walk.
  for (let guard = 0; front < length && guard < 10000; guard++) {
    const prev = neighbour(topo, switches, route[0], 'rear');
    if (!prev) break;
    if (prev.throw) throws.push(prev.throw);
    route = [prev.seg, ...route];
    front += segLength(topo, prev.seg);
  }
  if (front >= length) return { train: { route, front, length }, throws, slid: 0 };

  const slid = length - front;
  const moved = advance(topo, switches, { route, front, length }, slid);
  return moved.blocked ? null : { train: moved.train, throws: [...throws, ...moved.throws], slid };
}

/** Is every piece under the train still there and still joined the same way? */
export function trainFits(topo: Topology, train: TrainState): boolean {
  let total = 0;
  for (let i = 0; i < train.route.length; i++) {
    const seg = train.route[i];
    const piece = topo.pieces.get(seg.piece);
    const path = piece && getDef(piece.def).paths[seg.path];
    if (!path) return false;
    total += path.len;
    const next = train.route[i + 1];
    if (!next) continue;
    const nextPiece = topo.pieces.get(next.piece);
    const nextPath = nextPiece && getDef(nextPiece.def).paths[next.path];
    if (!nextPath) return false;
    const joined = topo.joints.get(portKey(seg.piece, seg.dir > 0 ? path.b : path.a));
    const entry = next.dir > 0 ? nextPath.a : nextPath.b;
    if (!joined || joined.piece !== next.piece || joined.port !== entry) return false;
  }
  const slack = 1e-6;
  return train.route.length > 0 && train.front <= total + slack && train.front - train.length >= -slack;
}

/** The spot under the front of the train, in the form `placeTrain` takes. */
export function frontPoint(topo: Topology, train: TrainState): TrackPoint & { dir: 1 | -1 } {
  const last = train.route[train.route.length - 1];
  let along = train.front;
  for (let i = 0; i < train.route.length - 1; i++) along -= segLength(topo, train.route[i]);
  const len = segLength(topo, last);
  along = clamp(along, 0, len);
  return { piece: last.piece, path: last.path, s: last.dir > 0 ? along : len - along, dir: last.dir };
}

/** The same train on the same track, facing the other way. */
export function turnedRound(topo: Topology, { route, front, length }: TrainState): TrainState {
  const total = route.reduce((sum, seg) => sum + segLength(topo, seg), 0);
  return {
    route: route.map((seg): Seg => ({ ...seg, dir: seg.dir > 0 ? -1 : 1 })).reverse(),
    front: total - (front - length),
    length,
  };
}

/** What a train can do: its hardest pull and its hardest braking, and the seconds either takes to build up. */
export interface Temper {
  pull: number;
  brake: number;
  ease: number;
}

/** A train eases off the power when it would take this part of its hardest braking to stop in time, and brakes from the second on. */
const EASE_OFF = 0.35;
const BRAKE_AT = 0.5;
/** How long the end of a stop takes, when the brakes are let go of again, as a part of the time for a force to build up. */
const LAST = 0.5;

/** How far a train that pulls with a certain force comes until it has let go of that, and how fast it is by then. */
function lettingGo(speed: number, force: number, { pull, ease }: Temper): { way: number; pace: number } {
  if (force <= 0) return { way: 0, pace: speed };
  const time = (force * ease) / pull;
  return { way: speed * time + (force * time ** 2) / 3, pace: speed + (force * time) / 2 };
}

/**
 * How much track ahead a train needs so that it need not brake, or need not
 * even ease off: one that goes at a certain speed and pulls with a certain
 * force.
 */
export function trackNeeded(speed: number, force: number, temper: Temper, freely = false): number {
  const { way, pace } = lettingGo(speed, force, temper);
  return way + pace ** 2 / (2 * temper.brake * (freely ? EASE_OFF : BRAKE_AT)) + pace * temper.ease * LAST;
}

/**
 * The most force forwards that leaves a train able to stop within `room`, if
 * it goes at `speed` and pulls with `force` now. It lets go of the power in good
 * time, then brakes as hard as it takes, the last of it softly.
 */
function forceBefore(room: number, speed: number, force: number, temper: Temper): number {
  const { pull, brake, ease } = temper;
  if (room === Infinity) return pull;
  const last = ease * LAST;
  const { way, pace } = lettingGo(speed, force, temper);
  const left = room - way - pace * last;
  if (left <= 0) return -2 * brake;
  const steady = pace ** 2 / (2 * left);
  const strain = steady / brake;
  if (strain < EASE_OFF) return pull;
  if (strain < BRAKE_AT) return (pull * (BRAKE_AT - strain)) / (BRAKE_AT - EASE_OFF);
  return -Math.min(pace / (pace / steady + last), 2 * brake) * Math.min((strain - BRAKE_AT) / 0.1, 1);
}

/** So little room that a train there counts as having come to the end of it. */
export const ARRIVED = 0.4;

/**
 * One step of a train being driven towards the speed `target` with `room` left
 * ahead of it; `a` is how fast its speed is changing. The force builds up and
 * dies away over a moment instead of all at once, so that it neither jumps off
 * nor stops dead. Reversing brakes to a stand first.
 */
export function drive(v: number, a: number, target: number, dt: number, temper: Temper, room = Infinity): { v: number; a: number } {
  if (room < ARRIVED && Math.abs(v) < 3) return { v: 0, a: 0 };
  if (!dt) return { v, a };
  const { pull, brake, ease } = temper;
  const going = Math.sign(v || target);
  const aim = v * target < 0 ? 0 : target;
  const short = aim - v;
  const limit = Math.abs(aim) > Math.abs(v) ? pull : brake;
  // no more than can still be let go of by the time the speed is right
  let wanted = Math.sign(short) * Math.min(limit, Math.sqrt((2 * limit * Math.abs(short)) / ease));
  const most = forceBefore(room, Math.abs(v), a * going, temper);
  const held = wanted * going > most;
  if (held) wanted = most * going;
  const change = ((wanted * going < 0 ? brake : pull) / ease) * dt;
  const force = a + clamp(wanted - a, -change, change);
  const next = v + force * dt;
  if (held) return next * going > 0 ? { v: next, a: force } : { v: 0, a: 0 };
  const there = (aim - next) * short <= 0 || Math.abs(short) <= change * dt;
  // the brakes of one that stands have nothing more to do, or it would roll back when it sets off again
  return there ? { v: aim, a: aim && short / dt } : { v: next, a: force };
}
