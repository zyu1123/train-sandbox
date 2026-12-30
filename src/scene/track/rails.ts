import type * as THREE from 'three';
import { type Frog, frogsOf } from '../../core/frogs';
import { type PathDef, pathPoseAt } from '../../core/path';
import { BUFFER_DEPTH, type PieceDef } from '../../core/pieces';
import { type Assembly, bar, box as solid } from '../drawing/build';
import { TRACK } from '../drawing/look';
import { CONCRETE, DARK_WOOD, DECK, GRANITE, GREY_GRAVEL, GROOVE, PALE, RAIL, RED, WOOD } from './coats';
import { type Sleeper, isSquare, sleepersOf } from './sleepers';
import { type Profile, bank, box, moveTo, sweep } from './sweep';

/** The rails of a piece, and what belongs to them: the gear of its points, and the buffers at the end of a line. */

const { gauge, railWidth, railTop, sleeperTop } = TRACK;
/** From the middle of the track to that of either rail. */
const CENTRE = gauge / 2 + railWidth / 2;
/** Only the top of a rail is bright. Its sides are as brown as the sleepers. */
const HEAD = railTop - 0.3;

const SIDES = [1, -1] as const;
const strip = (side: 1 | -1, bottom: number, top: number): Profile => box(railWidth / 2, bottom, top, side * CENTRE);

/** The stretches of a path that have rails on them. */
function railedOn(def: PieceDef, i: number): [from: number, to: number][] {
  const { len } = def.paths[i];
  if (def.kind === 'stop') return [[0, len + 4]];
  if (!isSquare(def) || !i) return [[0, len]];
  // the second track is cut where it meets the rails of the first, to let the wheels through
  const [mid, gap] = [len / 2, 1.3];
  return [[0, mid - CENTRE - gap], [mid - CENTRE + gap, mid + CENTRE - gap], [mid + CENTRE + gap, len]];
}

/** The rails of all paths from one height to another. */
const railsOf = (def: PieceDef, bottom: number, top: number): THREE.BufferGeometry[] =>
  def.paths.flatMap((path, i) => railedOn(def, i).flatMap(([from, to]) => SIDES.map((side) => sweep(path, strip(side, bottom, top), from, to))));

/** Rails that run straight along x, from one spot to another, on something that is so high. */
export function straightRails(kit: Assembly, from: number, to: number, foot: number = sleeperTop): void {
  const lie = (bottom: number, top: number): THREE.BufferGeometry[] => SIDES.map((side) => solid(to - from, top - bottom, railWidth, (from + to) / 2, (bottom + top) / 2, side * CENTRE));
  kit.add(WOOD, ...lie(foot, HEAD)).add(RAIL, ...lie(HEAD, railTop));
}

/** The rail beside the one across from a frog, which keeps the wheels from taking the wrong way there. */
function checkRail(path: PathDef, { s, side }: Frog): THREE.BufferGeometry {
  return sweep(path, box(0.35, sleeperTop, HEAD + 0.1, -side * (gauge / 2 - 1.35)), Math.max(s - 8, 0), Math.min(s + 7, path.len));
}

/** The frogs of points, where two ways part. Those of a crossing need no check rails. */
const partings = ({ paths }: PieceDef, i: number, frogs: Frog[]): Frog[] => {
  const ends = ({ a, b }: PathDef): number[] => [a, b];
  return frogs.filter(({ other }) => ends(paths[other]).some((port) => ends(paths[i]).includes(port)));
};

/** Where along a piece its point machines stand, and on which side of it. Those of K are inside of its bed. */
function machinesOf({ kind, system, form, hand, paths: [{ len }] }: PieceDef): [s: number, side: 1 | -1][] {
  if (kind !== 'turnout' || system === 'k') return [];
  const side = hand === 'L' ? 1 : -1;
  if (form === 'scissors') return [[12, 1], [12, -1], [len - 12, 1], [len - 12, -1]];
  if (form === 'slip') return [[len / 2 - 22, side], [len / 2 + 22, side]];
  return form === 'three-way' ? [[12, side], [30, side]] : [[12, side]];
}

/** The machine that throws a set of points: a box at the ends of two sleepers, and the rod from it to the rails. */
function machine(sleepers: Sleeper[], [s, side]: [s: number, side: 1 | -1]): { body: THREE.BufferGeometry; rod: THREE.BufferGeometry } {
  const near = sleepers.reduce((best, one) => {
    const off = Math.abs(one.at.x - s);
    const nearest = Math.abs(best.at.x - s);
    // two tracks that lie side by side have sleepers of their own at the same spot
    return off < nearest - 0.01 || (off < nearest + 0.01 && side * (side > 0 ? one.hi - best.hi : one.lo - best.lo) > 0) ? one : best;
  });
  const end = side > 0 ? near.hi : near.lo;
  const body = solid(5.6, 2.3, 3.4, 0, sleeperTop + 0.6, -(end + side * 1.2));
  const rod = solid(0.6, 0.5, 8, 0, sleeperTop + 0.35, -(end - side * 3.4));
  return { body: moveTo(body, near.at), rod: moveTo(rod, near.at) };
}

/** All that is to be seen of them there: a little lever for throwing the points by hand, on the shoulder of the bed that lies away from the branch. */
function lever({ hand, form, paths: [path], ports }: PieceDef): THREE.BufferGeometry {
  // where there are two tracks, it is beside the second one
  const two = form === 'crossover' || form === 'scissors';
  const side = two || hand === 'L' ? -1 : 1;
  const beside = two ? ports[2].pose.y : 0;
  return moveTo(solid(5, 1.3, 1, 0, 3.7, -(beside + side * 8.8)), pathPoseAt(path, two ? path.len / 2 : 26));
}

/** Two old rails bent up from the track, and the beam they hold, faced with a red board. */
function buffers(kit: Assembly, path: PathDef): void {
  const { len: face } = path;
  const frame = [solid(1.8, 2.6, 13, face + 1.4, railTop + 5.6, 0)];
  for (const z of [-gauge / 2 - 0.4, gauge / 2 + 0.4]) {
    frame.push(bar([face - 12, railTop, z], [face + 1.2, railTop + 5.8, z], 0.95), bar([face + 7.6, sleeperTop, z], [face + 1.6, railTop + 5.8, z], 0.95));
  }
  const start = pathPoseAt(path, 0);
  kit.add(WOOD, ...frame.map((part) => moveTo(part, start))).add(RED, moveTo(solid(0.5, 2.1, 12, face + 0.3, railTop + 5.6, 0), start));
}

/** On a younger line, a block of concrete in a heap of gravel. */
function block(kit: Assembly, path: PathDef): void {
  const { len: face } = path;
  kit.add(GREY_GRAVEL, sweep(path, bank(8.4, 5.6, 2, 6.6), face + 0.6, face + 9));
  kit.add(CONCRETE, solid(6, 10, 12.4, face + 4, 7.4, 0)).add(PALE, solid(0.8, 2.6, 13.4, face + 0.7, railTop + 5.4, 0));
  kit.add(RED, solid(0.4, 1, 13.3, face + 0.3, railTop + 5.4, 0));
}

/** A plain block with a hole in it, and a bank behind. */
function plainBlock(kit: Assembly, path: PathDef): void {
  const { len: face } = path;
  kit.add(CONCRETE, solid(5.4, 8.4, 12.4, face + 2.7, 7, 0)).add(GROOVE, solid(0.4, 3, 3.4, face, 7.4, 0));
  kit.add(GRANITE, sweep(path, bank(7.2, 4.4, 2, 7.6), face + 5.4, face + BUFFER_DEPTH));
}

/** A heap of ballast between boards. */
function heap(kit: Assembly, path: PathDef): void {
  const { len: face } = path;
  const boards = [solid(1, 6.6, 13.6, face + 0.5, 6.4, 0), ...[6.3, -6.3].map((z) => solid(BUFFER_DEPTH - 1.2, 5.2, 1, face + 1 + (BUFFER_DEPTH - 1.2) / 2, 5.7, z))];
  kit.add(DARK_WOOD, ...boards).add(GROOVE, solid(0.4, 2.2, 3, face, 7.2, 0));
  kit.add(GRANITE, sweep(path, bank(5.8, 4.2, 2, 8.6), face + 1, face + BUFFER_DEPTH - 0.4));
}

/** A frame of steel that leans against the rails, with a beam across it. */
function steelFrame(kit: Assembly, { len: face }: PathDef): void {
  const legs = [-gauge / 2 - 0.4, gauge / 2 + 0.4].flatMap((z) => [
    bar([face - 9, railTop, z], [face + 1.4, railTop + 5, z * 0.72], 1.1), bar([face + 7, sleeperTop, z], [face + 1.4, railTop + 5, z * 0.72], 1.1),
  ]);
  kit.add(DECK, ...legs).add(CONCRETE, solid(2.4, 2.8, 11.6, face + 1.2, railTop + 5.6, 0));
}

/** Puts the rails of a piece on it, and returns them once more for the outline of the piece. */
export function rails(kit: Assembly, def: PieceDef): THREE.BufferGeometry[] {
  const heads = railsOf(def, HEAD, railTop);
  kit.add(WOOD, ...railsOf(def, sleeperTop, HEAD)).add(RAIL, ...heads);
  if (def.kind === 'turnout') {
    const frogs = frogsOf(def);
    kit.add(WOOD, ...def.paths.flatMap((path, i) => partings(def, i, frogs[i]).map((frog) => checkRail(path, frog))));
    const sleepers = sleepersOf(def);
    const machines = machinesOf(def).map((where) => machine(sleepers, where));
    if (machines.length) kit.add(DECK, ...machines.map(({ body }) => body), ...machines.map(({ rod }) => rod));
    else kit.add(GROOVE, lever(def));
  }
  if (def.kind === 'stop') {
    const ends = { block: def.system === 'k' ? plainBlock : block, heap, frame: steelFrame };
    for (const path of def.paths) (def.buffers ? ends[def.buffers] : buffers)(kit, path);
  }
  return heads;
}
