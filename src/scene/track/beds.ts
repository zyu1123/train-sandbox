import type * as THREE from 'three';
import { type PathDef, pathPoseAt } from '../../core/path';
import { BUFFER_DEPTH, type PieceDef, isSteel, spacingOf } from '../../core/pieces';
import { type Assembly, rod, box as solid } from '../drawing/build';
import { TRACK } from '../drawing/look';
import { CONCRETE, DARK_WOOD, DECK, GRANITE, GRAVEL, GREY_GRAVEL, GROOVE, LAWN, PALE, PAVING, SETTS, SOOT, WOOD } from './coats';
import type { Paint } from '../drawing/ink';
import { halfOf, isSquare, sleeperSolid, sleepersOf } from './sleepers';
import { type Profile, bank, between, box, moveTo, sweep } from './sweep';

/** What the rails lie on: ballast, slabs of concrete, the floor of a bridge, or the surface of a street. */

const { bedBottom, bedTop, bedHeight, sleeperPitch, sleeperTop, gauge, railWidth, railTop } = TRACK;

/** How far ballast reaches to either side of a track, at its foot and on top: that of K has broad shoulders, and a wide bed ends where that of the next track begins. */
type Reach = readonly [foot: number, crown: number];
const NARROW: Reach = [bedBottom / 2, bedTop / 2];
const BROAD: Reach = [12.5, 9.5];
const WIDE: Reach = [18.5, 17.4];
const reachOf = ({ system, bed }: PieceDef): Reach => (bed === 'wide' ? WIDE : system === 'k' ? BROAD : NARROW);
const ballast = ([foot, crown]: Reach): Profile => bank(foot, crown, 0, bedHeight);
/** On a bridge of steel the sleepers lie on girders, and stand clear of the floor below. */
const FLOOR_TOP = 1.9;
const floorOf = (def: PieceDef): Profile => box(halfOf(def) - 0.1, 0.4, FLOOR_TOP);
/** The sleepers of younger lines are of concrete. */
const isYounger = ({ bed }: PieceDef): boolean => bed === 'pc' || bed === 'wide';
/** What the stones of a piece are painted with, and its sleepers. */
const stonesOf = (def: PieceDef): Paint => (def.system === 'k' ? GRANITE : isYounger(def) ? GREY_GRAVEL : GRAVEL);
const timberOf = (def: PieceDef): Paint => (isYounger(def) ? PALE : def.system === 'k' ? DARK_WOOD : WOOD);

/** A path cut into so many stretches of the same length, about as long as `length`. */
function stretches({ len }: PathDef, length: number): [from: number, to: number][] {
  const count = Math.max(1, Math.round(len / length));
  return Array.from({ length: count }, (_, i) => [(i * len) / count, ((i + 1) * len) / count]);
}

/** The bed under each path of a piece, cut out where another one has it already. */
function strips(def: PieceDef, profile: Profile): THREE.BufferGeometry[] {
  return def.paths.flatMap((path, i) => {
    // in a shed it ends inside of the wall
    if (def.kind === 'stop') return [sweep(path, profile, 0, path.len + BUFFER_DEPTH - (def.shed ? 1 : 0))];
    if (!isSquare(def) || !i) return [sweep(path, profile)];
    const [mid, [, crown]] = [path.len / 2, reachOf(def)];
    return [sweep(path, profile, 0, mid - crown), sweep(path, profile, mid + crown)];
  });
}

/** Sleepers, on ballast or on the floor of a bridge. */
function sleepered(kit: Assembly, def: PieceDef): THREE.BufferGeometry[] {
  // a bridge between two plates may carry its ballast along
  const open = isSteel(def) && !isYounger(def);
  const bed = strips(def, open ? floorOf(def) : ballast(reachOf(def)));
  if (def.form === 'scissors' || def.form === 'crossover') {
    const [{ len }, apart, k] = [def.paths[0], spacingOf(def), def.system === 'k'];
    const [half, from] = k ? [apart / 2 - 9, 0] : [apart / 2 - 7, len * 0.16];
    bed.push(sweep(def.paths[0], bank(half, half, 0, bedHeight, -apart / 2), from, len - from));
  }
  const sleepers = sleepersOf(def).map((sleeper) => sleeperSolid(sleeper, open ? FLOOR_TOP : bedHeight));
  kit.add(open ? DECK : stonesOf(def), ...bed).add(timberOf(def), ...sleepers);
  return bed;
}

/** From the middle of the track to that of either rail. */
const CENTRE = gauge / 2 + railWidth / 2;
/** Slabs are about as long as this, with a stud of concrete between them to keep them from wandering. */
const SLAB = 35;
const [BASE_TOP, STUD] = [2, 1.5];

/** What holds a rail down on concrete, all along it. */
function fastenings(path: PathDef, every: number): THREE.BufferGeometry[] {
  return stretches(path, every).flatMap(([from, to]) => {
    const at = pathPoseAt(path, (from + to) / 2);
    return [1, -1].map((side) => moveTo(solid(1.3, 0.5, 2.7, 0, sleeperTop - 0.05, -side * CENTRE), at));
  });
}

/** Track without sleepers or ballast, as the fast lines have it: the rails are held by slabs on a bed of concrete. */
function slabs(kit: Assembly, path: PathDef): THREE.BufferGeometry[] {
  const base = sweep(path, bank(bedBottom / 2, bedBottom / 2 - 0.6, 0, BASE_TOP));
  const joints = stretches(path, SLAB);
  kit.add(CONCRETE, base, ...joints.slice(1).map(([s]) => moveTo(rod(STUD, sleeperTop - BASE_TOP, 'y', 0, (sleeperTop + BASE_TOP) / 2, 0, 14), pathPoseAt(path, s))));
  kit.add(PAVING, ...joints.map(([from, to]) => sweep(path, box(7.3, BASE_TOP, sleeperTop - 0.25), from + (from ? 0.4 : 0), to - (to < path.len ? 0.4 : 0))));
  kit.add(DECK, ...fastenings(path, sleeperPitch));
  return [base];
}

/**
 * Two tracks on one bed. Those of T are a deck with a way for cables along
 * either edge, as everything on a viaduct is. The walls of the deck are put
 * there by what carries it, and in a tunnel there are those of the bore
 * instead. Those of K have only the bed.
 */
function onDeck(kit: Assembly, def: PieceDef, half: number): THREE.BufferGeometry[] {
  const [near] = def.paths;
  const apart = spacingOf(def);
  const middle = -apart / 2;
  const inside = half - 1.3; // of the walls
  const reach = 11.6;
  if (inside > reach && def.frame !== 'tunnel') {
    const ledges = [1, -1].map((side) => {
      const [a, b] = [side * (apart / 2 + reach), side * (apart / 2 + inside)];
      return sweep(near, between(middle + Math.min(a, b), middle + Math.max(a, b), 0, 2.6));
    });
    kit.add(CONCRETE, ...ledges);
  }
  if (def.bed === 'slab') {
    const floor = sweep(near, box(apart / 2 + reach, 0, 0.9, middle));
    kit.add(CONCRETE, floor);
    return [floor, ...def.paths.flatMap((path) => slabs(kit, path))];
  }
  const stones = sweep(near, bank(apart / 2 + reach, apart / 2 + 9, 0, bedHeight, middle));
  kit.add(stonesOf(def), stones).add(timberOf(def), ...sleepersOf(def).map((sleeper) => sleeperSolid(sleeper)));
  return [stones];
}

/** How far the walls round a pit begin from the middle of the track, and how much of either end of it is closed. */
const [PIT, CLOSED] = [2.9, 8];

/** Rails over a pit: on the edges of two walls, for the fire of an engine to be raked out between them, or on short posts, to look at a train from below. */
function overPit(kit: Assembly, def: PieceDef): THREE.BufferGeometry[] {
  const [path] = def.paths;
  const [foot, crown] = reachOf(def);
  const { len } = path;
  if (def.pit === 'ash') {
    const top = sleeperTop - 0.25;
    const walls = [1, -1].map((side): Profile => (side > 0 ? [[PIT, 0], [foot, 0], [crown, top], [PIT, top]] : [[-foot, 0], [-PIT, 0], [-PIT, top], [-crown, top]]));
    const sides = walls.map((wall) => sweep(path, wall));
    // it is closed at either end, with a step down into it
    const ends = [[0, CLOSED, top], [CLOSED, CLOSED + 3, 2], [len - CLOSED - 3, len - CLOSED, 2], [len - CLOSED, len, top]].map(([from, to, high]) => sweep(path, box(PIT, 0, high), from, to));
    kit.add(CONCRETE, ...sides, ...ends).add(SOOT, sweep(path, box(PIT, 0, 0.5), CLOSED + 3, len - CLOSED - 3)).add(DECK, ...fastenings(path, 5.8));
    return sides;
  }
  const base = sweep(path, bank(foot, foot - 1, 0, 0.8));
  const girders = [1, -1].map((side) => sweep(path, box(1.1, 2.6, sleeperTop, side * CENTRE), 0.4, len - 0.4));
  const posts = stretches(path, 7.7).flatMap(([from, to]) => {
    const at = pathPoseAt(path, (from + to) / 2);
    return [1, -1].map((side) => moveTo(solid(2, 1.9, 1.5, 0, 1.7, -side * CENTRE), at));
  });
  const ends = [[0, 3.4], [len - 3.4, len]].map(([from, to]) => sweep(path, box(foot - 3, 0.8, sleeperTop - 0.6), from, to));
  kit.add(CONCRETE, base, ...posts, ...ends).add(DECK, ...girders);
  return [base, ...girders];
}

/** The top of a street is level with the rails, or as good as. */
const STREET_TOP = railTop - 0.35;
/** Between the rail and the paving there is room for the flange of a wheel. */
const GROOVED = gauge / 2 - 1.3;
const RAILED = gauge / 2 + railWidth;

const SURFACE = { paved: PAVING, setts: SETTS, lawn: LAWN };

/** Track in a street: plates to either side of the rails and between them, with grooves for the wheels. */
function street(kit: Assembly, def: PieceDef, bed: keyof typeof SURFACE, half: number): THREE.BufferGeometry[] {
  const [path, across] = def.paths;
  const under = sweep(path, box(half - 0.4, 0, STREET_TOP - 1.4), 0.1, path.len - 0.1);
  kit.add(GROOVE, under);
  const lanes: [number, number][] = [[-half, -RAILED], [-GROOVED, GROOVED], [RAILED, half]];
  if (across) {
    // two lines that cross: what is left between the rails of both
    const mid = path.len / 2;
    kit.add(SURFACE[bed], ...lanes.flatMap(([a, b]) => lanes.map(([from, to]) => sweep(path, between(a, b, 0, STREET_TOP), mid + from, mid + to))));
    return [under];
  }
  const plates = bed === 'paved' ? stretches(path, SLAB) : [[0, path.len]];
  const kerb = bed === 'lawn' ? 1.4 : 0;
  kit.add(
    SURFACE[bed],
    ...plates.flatMap(([from, to]) =>
      lanes.map(([a, b]) => sweep(path, between(a + (a === -half ? kerb : 0), b - (b === half ? kerb : 0), 0, STREET_TOP), from + (from ? 0.22 : 0), to - (to < path.len ? 0.22 : 0))),
    ),
  );
  if (kerb) kit.add(CONCRETE, ...[1, -1].map((side) => sweep(path, box(kerb / 2, 0, STREET_TOP + 0.3, side * (half - kerb / 2)))));
  return [under];
}

/** Puts under the rails of a piece whatever they lie on, and returns the solids that give it its outline. */
export function bed(kit: Assembly, def: PieceDef): THREE.BufferGeometry[] {
  const { bed: sort, half = 0, frame, kind } = def;
  if (sort === 'paved' || sort === 'setts' || sort === 'lawn') return street(kit, def, sort, half);
  if (frame === 'trough') return []; // its girders are the bed
  if (def.pit) return overPit(kit, def);
  if (kind === 'double' && !isSteel(def)) return onDeck(kit, def, half);
  if (sort === 'slab') return def.paths.flatMap((path) => slabs(kit, path));
  return sleepered(kit, def);
}
