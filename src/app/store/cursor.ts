import { fitted } from '../../core/check/fitting';
import { goIn } from '../../core/check/mend';
import { closing } from '../../core/easing';
import { gradeOf } from '../../core/gradient';
import { type Reach, bedOf, reachOf } from '../../core/grading/onto';
import { type FreePort, type Layout, type PlacedPiece, type PortRef, type SceneryItem, type Topology, nearestFreePort, snapPose } from '../../core/layout';
import { whyNot } from '../../core/laying';
import { DEG, type Pose, compose, normAngle, pose, seenFrom } from '../../core/math';
import { NO_PORT } from '../../core/path';
import { type PieceDef, type System, canSlope, drawnOut, getDef, levelForm, pathAt, sloped, steepnessOf } from '../../core/pieces';
import { fittedAt, getSceneryDef, loosePose, sceneryConflict } from '../../core/scenery';
import { wouldUpset } from '../../core/terrain/changes';
import { groundOf } from '../../core/terrain/ground';
import { roadInHand } from './roads';
import { type Ghost, type Pointer, type PropGhost, type State, regionHere } from './state';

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
  pointer: Pointer | null;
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
export function reaching(def: PieceDef, via: number, from: Pose, free: readonly FreePort[]): PieceDef {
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

/** All that it takes to tell what would become of something that is in hand. */
export type Held = Pick<State, 'tool' | 'gradient' | 'follows' | 'topo' | 'layout' | 'trains' | 'chosen' | 'boxed'>;

let last: { layout: Layout; piece: PlacedPiece; via: number; found: Ghost['closing'] } | null = null;

/** Does the piece in hand all but close a line where it is, joined to that end? The mouse may move a good deal while it stays there, and this takes a while to find out. */
export function closingOf(piece: PlacedPiece, via: number, end: FreePort, { layout, topo }: Pick<Held, 'layout' | 'topo'>): Ghost['closing'] {
  const same = last?.layout === layout && last.via === via && last.piece.def === piece.def && Object.entries(piece.pose).every(([key, value]) => last!.piece.pose[key as keyof Pose] === value);
  if (last && same) return last.found;
  const found = closing(piece, layout, topo);
  // what is cut to measure has one track, so it leads to where that one goes that the piece is held by
  const across = found?.pieces ? undefined : found?.missed?.find(({ port }) => getDef(piece.def).paths.some(({ a, b }) => (a === via && b === port) || (b === via && a === port)));
  const cut = across ? fitted(topo, end, across.end, steepnessOf(getDef(piece.def))) : null;
  last = { layout, piece, via, found: found && { ...found, cut: cut && goIn(cut, layout) ? cut : null } };
  return last.found;
}

/** Where the near end of a piece lies that is joined to nothing: on the table, or as high as its piers are, under where the mouse points at that height. If the track goes along with the ground, it lies on that. */
function looseEnd({ layout, follows }: Held, { level = 0, places, paths }: PieceDef, rot: number, { x, y, lean }: Pointer): Pose {
  const { z: floor } = follows ? groundOf(layout).seenAt(x, y, lean) : { z: 0 };
  const high = level + Math.max(floor, 0);
  // a turntable is held in its middle, and everything else by one end
  const before = places ? paths[0].len / 2 : 0;
  const at = pose(x + lean.x * high - before * Math.cos(rot), y + lean.y * high - before * Math.sin(rot), rot);
  return { ...at, z: level + bedOf(layout, follows)(at.x, at.y) };
}

/** A piece of track on a slope, which goes on with a line from there. Where the track goes along with the ground, that is where the slope ends, and it may be the last piece of it. */
function onSlope({ layout, follows, gradient }: Held, flat: PieceDef, via: number, slope: number, from: Pose): { def: PieceDef; ends: boolean } {
  const far = continuationPort(flat, via);
  const reach: Reach | undefined = follows ? reachOf(from, compose(snapPose(flat, via, from), flat.ports[far].pose), layout) : undefined;
  const def = sloped(flat, via, slope, from.z, gradeOf(gradient), reach);
  const gain = Math.abs(def.ports[far].pose.z - def.ports[via].pose.z);
  return { def, ends: slope > 0 && !!reach?.ends && from.z + gain > reach.most - 0.01 };
}

/** The piece of track in hand, where a click would put it. */
export function ghostFor(s: Held): Ghost | null {
  if (s.tool.type !== 'place' || !cursor.pointer) return null;
  const { x, y, lean, grain } = cursor.pointer;
  const { layout, topo: { freePorts } } = s;
  const held = getDef(s.tool.def);
  const { port, slope, rot } = s.tool;
  const nearest = (free: FreePort[]): FreePort | null => nearestFreePort(free, x, y, reach(grain), lean);
  const chained = chainTarget(s.topo);
  // to one that it does not fit it goes as well if there is no other, and is refused there: that says more than if it kept away
  const end = chained ?? nearest(freePorts.filter(({ joint }) => endFor(held, port, joint) !== null)) ?? nearest(freePorts);
  const via = (end && endFor(held, port, end.joint)) ?? port;
  const target = end?.pose ?? looseEnd(s, held, rot, cursor.pointer);
  const flat = end ? reaching(held, via, target, freePorts) : held;
  const { def, ends } = slope && canSlope(flat) ? onSlope(s, flat, via, slope, target) : { def: levelForm(flat), ends: false };
  const piece: PlacedPiece = { id: 'ghost', def: def.id, pose: snapPose(def, via, target) };
  const why = whyNot(piece, layout);
  // one that is a little too long lies on what it should meet, and there is room for it if that gives way
  const closes = end && (!why || why === 'overlap') ? closingOf(piece, via, end, s) : null;
  return { piece, via, snapped: !!end, chained: !!chained, blocked: closes?.pieces ? null : why, closing: closes, ends };
}

/** The same for a piece of scenery. */
export function propFor(s: Held): PropGhost | null {
  if (s.tool.type !== 'scenery' || !cursor.pointer) return null;
  if (getSceneryDef(s.tool.kind).drawn) return roadInHand(s.layout, s.tool, cursor.pointer);
  const { rot, turn, abroad } = s.tool;
  const { x, y, lean } = cursor.pointer;
  const { pieces, scenery, board } = s.layout;
  const ground = groundOf(s.layout);
  const [groundAt, bedAt] = [(px: number, py: number): number => ground.at(px, py), bedOf(s.layout, s.follows)];
  const { z: floor } = ground.seenAt(x, y, lean);
  const car = !!getSceneryDef(s.tool.kind).drives;
  const region = regionHere(s, x, y, car);
  const { kind, variant } = abroad?.[region] ?? s.tool;
  const def = getSceneryDef(kind);
  // a car keeps to the right everywhere but in Japan, even if it is the same kind there
  const fitted = fittedAt(kind, s.layout, x, y, { lean, floor, turn, right: car && region !== 'japan', groundAt, bedAt });
  const item: SceneryItem = { id: 'ghost', variant, ...(fitted ?? { kind, pose: loosePose(def, s.layout, x, y, rot, lean, floor, (other) => ground.standing(other), bedAt) }) };
  const standing = (one: SceneryItem): number => (one === item ? ground.wouldStand(one) : ground.standing(one));
  const blocked = sceneryConflict(item, pieces, scenery, board, standing, groundAt) ?? wouldUpset(item, s.layout);
  return { item, snapped: !!fitted, blocked };
}
