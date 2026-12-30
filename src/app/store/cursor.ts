import { fitted } from '../../core/check/fitting';
import { goIn } from '../../core/check/mend';
import { closing } from '../../core/easing';
import { type FreePort, type Layout, type PlacedPiece, type PortRef, type SceneryItem, type Topology, nearestFreePort, snapPose } from '../../core/layout';
import { whyNot } from '../../core/laying';
import { DEG, type Pose, normAngle, pose, seenFrom } from '../../core/math';
import { NO_PORT } from '../../core/path';
import { type PieceDef, type System, drawnOut, getDef, pathAt, sloped } from '../../core/pieces';
import { type Fitted, getSceneryDef, loosePose, placeFor, platformBeside, sceneryConflict } from '../../core/scenery';
import { wouldBreakIn } from '../../core/terrain/changes';
import { groundOf } from '../../core/terrain/ground';
import { type Ghost, type Lean, type PropGhost, type State, isChinaHere } from './state';

/** Where the mouse is over the table, and what a click there would put down. */

/** How close the cursor must be to an open end for a piece to jump onto it, in millimetres, or in pixels where those are more: seen from far off the ends are small. */
const reach = (grain: number): number => Math.max(42, 26 * grain);
/** After a click the next piece is offered at the new open end until the cursor moves this far, and so it is with a hand that is not quite steady. */
export const slack = (grain: number): number => Math.max(14, 12 * grain);

/**
 * Where the mouse is and what it has just done. It changes on every mouse
 * move and nothing renders from it directly, so it is not part of the store.
 */
export const cursor: {
  /** Where its line of sight meets the table, how that line leans, and how many millimetres a pixel covers there. */
  pointer: { x: number; y: number; lean: Lean; grain: number } | null;
  /** Set after laying a piece: offer the next one at this open end. */
  chain: { at: { x: number; y: number }; port: PortRef } | null;
  /** Set after putting something down that leaves nothing to carry on from: show no ghost until the cursor moves. */
  holdAt: { x: number; y: number } | null;
} = { pointer: null, chain: null, holdAt: null };

/** Forget where the last thing was put down, and what there was to carry on from. */
export const dropCursor = (): void => {
  cursor.chain = cursor.holdAt = null;
};

/** The end to carry on from once a piece has been joined by `via`: straight on through a turnout or a crossing. */
export function continuationPort(def: PieceDef, via: number): number {
  const path = pathAt(def, via);
  if (!path) return NO_PORT;
  return path.a === via ? path.b : path.a;
}

function chainTarget(topo: Topology): FreePort | null {
  if (!cursor.chain || !cursor.pointer) return null;
  const { at, port } = cursor.chain;
  const stillOpen = topo.freePorts.find((f) => f.ref.piece === port.piece && f.ref.port === port.port);
  if (!stillOpen || Math.hypot(cursor.pointer.x - at.x, cursor.pointer.y - at.y) > slack(cursor.pointer.grain)) {
    cursor.chain = null;
    return null;
  }
  return stillOpen;
}

/** The first end of a piece that goes into such a joint, beginning with the one it is held by. Null if it has none. */
function endFor({ ports }: PieceDef, held: number, joint: System): number | null {
  for (let i = 0; i < ports.length; i++) {
    const port = (held + i) % ports.length;
    if (ports[port].joint === joint) return port;
  }
  return null;
}

/** An end that a piece drawn out to the right length is to meet may lie so far beside its line, and at such an angle to it. */
const [ASIDE, ASKEW] = [5, 4 * DEG];

/** A piece whose length can be changed, as long as it has to be to reach from one open end to the next. Any other one is as long as it is. */
function reaching(def: PieceDef, via: number, from: Pose, free: readonly FreePort[]): PieceDef {
  if (!def.stretch) return def;
  const joint = def.ports[1 - via].joint;
  let nearest: PieceDef | null = null;
  for (const end of free) {
    const { x, y } = seenFrom(from, end.pose.x, end.pose.y);
    if (end.joint !== joint || Math.abs(y) > ASIDE || Math.abs(normAngle(end.pose.h - from.h + Math.PI)) > ASKEW) continue;
    const drawn = drawnOut(def, x);
    if (drawn && drawn.length! < (nearest?.length ?? Infinity)) nearest = drawn;
  }
  return nearest ?? def;
}

type Held = Pick<State, 'tool' | 'topo' | 'layout' | 'trains' | 'chosen' | 'boxed'>;

let last: { layout: Layout; piece: PlacedPiece; via: number; found: Ghost['closing'] } | null = null;

/** Does the piece in hand all but close a line where it is, joined to that end? The mouse may move a good deal while it stays there, and this takes a while to find out. */
function closingOf(piece: PlacedPiece, via: number, end: FreePort, { layout, topo }: Held): Ghost['closing'] {
  const same = last?.layout === layout && last.via === via && last.piece.def === piece.def && Object.entries(piece.pose).every(([key, value]) => last!.piece.pose[key as keyof Pose] === value);
  if (last && same) return last.found;
  const found = closing(piece, layout, topo);
  // what is cut to measure has one track, so it leads to where that one goes that the piece is held by
  const across = found?.pieces ? undefined : found?.missed?.find(({ port }) => getDef(piece.def).paths.some(({ a, b }) => (a === via && b === port) || (b === via && a === port)));
  const cut = across ? fitted(topo, end, across.end) : null;
  last = { layout, piece, via, found: found && { ...found, cut: cut && goIn(cut, layout) ? cut : null } };
  return last.found;
}

function ghostFor(s: Held): Ghost | null {
  if (s.tool.type !== 'place' || !cursor.pointer) return null;
  const { x, y, lean, grain } = cursor.pointer;
  const { freePorts } = s.topo;
  const held = getDef(s.tool.def);
  const { port, slope, rot } = s.tool;
  const nearest = (free: FreePort[]): FreePort | null => nearestFreePort(free, x, y, reach(grain), lean);
  const chained = chainTarget(s.topo);
  // to one that it does not fit it goes as well if there is no other, and is refused there: that says more than if it kept away
  const end = chained ?? nearest(freePorts.filter(({ joint }) => endFor(held, port, joint) !== null)) ?? nearest(freePorts);
  const via = (end && endFor(held, port, end.joint)) ?? port;
  // joined to nothing, it lies on the table, or as high as its piers are, under where the mouse points at that height
  const level = held.level ?? 0;
  // a turntable is held in its middle, and everything else by one end
  const before = held.places ? held.paths[0].len / 2 : 0;
  const target = end?.pose ?? pose(x + lean.x * level - before * Math.cos(rot), y + lean.y * level - before * Math.sin(rot), rot, level);
  const def = sloped(end ? reaching(held, via, target, freePorts) : held, via, slope, target.z);
  const piece: PlacedPiece = { id: 'ghost', def: def.id, pose: snapPose(def, via, target) };
  const why = whyNot(piece, s.layout);
  // one that is a little too long lies on what it should meet, and there is room for it if that gives way
  const closes = end && (!why || why === 'overlap') ? closingOf(piece, via, end, s) : null;
  return { piece, via, snapped: !!end, chained: !!chained, blocked: closes?.pieces ? null : why, closing: closes };
}

function propFor(s: Held): PropGhost | null {
  if (s.tool.type !== 'scenery' || !cursor.pointer) return null;
  const { rot, turn, china } = s.tool;
  const { x, y, lean } = cursor.pointer;
  const { pieces, scenery, board } = s.layout;
  const ground = groundOf(s.layout);
  const { z: floor } = ground.seenAt(x, y, lean);
  const car = !!getSceneryDef(s.tool.kind).drives;
  const inChina = isChinaHere(s, x, y, car);
  const { kind, variant } = (inChina && china) || s.tool;
  const def = getSceneryDef(kind);
  /** Where it belongs, if there is such a place near, and what becomes of it there. */
  const place = (): Fitted | null => {
    if (def.sort === 'platform') return platformBeside(kind, s.layout, x, y, { lean, floor, turned: turn % 2 === 1 });
    // a car keeps to the right in China even if it is the same kind there as in Japan
    const at = placeFor(inChina && car ? { ...def, drives: 'right' } : def, s.layout, x, y, lean, turn, floor);
    return at && { kind, pose: at };
  };
  const fitted = place();
  const item: SceneryItem = { id: 'ghost', variant, ...(fitted ?? { kind, pose: loosePose(def, s.layout, x, y, rot, lean, floor, (other) => ground.standing(other)) }) };
  const standing = (one: SceneryItem): number => (one === item ? ground.wouldStand(one) : ground.standing(one));
  const blocked = sceneryConflict(item, pieces, scenery, board, standing) ?? (wouldBreakIn(item, s.layout) ? 'track' : null);
  return { item, snapped: !!fitted, blocked };
}

/** The ghosts for whatever is being held, as store fields. */
export const ghosts = (s: Held): Pick<State, 'ghost' | 'prop'> => ({ ghost: ghostFor(s), prop: propFor(s) });
