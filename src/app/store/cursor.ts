import { type Closing, closing } from '../../core/easing';
import { type Layout, type PlacedPiece, type PortRef, type SceneryItem, type Topology, nearestFreePort, snapPose } from '../../core/layout';
import { whyNot } from '../../core/laying';
import { type Pose, pose } from '../../core/math';
import { NO_PORT } from '../../core/path';
import { type PieceDef, getDef, pathAt, sloped } from '../../core/pieces';
import { getSceneryDef, loosePose, placeFor, sceneryConflict } from '../../core/scenery';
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

function chainTarget(topo: Topology): Pose | null {
  if (!cursor.chain || !cursor.pointer) return null;
  const { at, port } = cursor.chain;
  const stillOpen = topo.freePorts.find((f) => f.ref.piece === port.piece && f.ref.port === port.port);
  if (!stillOpen || Math.hypot(cursor.pointer.x - at.x, cursor.pointer.y - at.y) > slack(cursor.pointer.grain)) {
    cursor.chain = null;
    return null;
  }
  return stillOpen.pose;
}

type Held = Pick<State, 'tool' | 'topo' | 'layout' | 'trains' | 'chosen' | 'boxed'>;

let last: { layout: Layout; piece: PlacedPiece; found: Closing | null } | null = null;

/** Does the piece in hand all but close a line where it is? The mouse may move a good deal while it stays joined to the same end, and this takes a while to find out. */
function closingOf(piece: PlacedPiece, { layout, topo }: Held): Closing | null {
  const same = last?.layout === layout && last.piece.def === piece.def && Object.entries(piece.pose).every(([key, value]) => last!.piece.pose[key as keyof Pose] === value);
  if (!last || !same) last = { layout, piece, found: closing(piece, layout, topo) };
  return last.found;
}

function ghostFor(s: Held): Ghost | null {
  if (s.tool.type !== 'place' || !cursor.pointer) return null;
  const { x, y, lean, grain } = cursor.pointer;
  const chained = chainTarget(s.topo);
  const near = chained ? null : nearestFreePort(s.topo.freePorts, x, y, reach(grain), lean);
  // joined to nothing, it lies on the table, or as high as its piers are, under where the mouse points at that height
  const level = getDef(s.tool.def).level ?? 0;
  const target = chained ?? near?.pose ?? pose(x + lean.x * level, y + lean.y * level, s.tool.rot, level);
  const def = sloped(getDef(s.tool.def), s.tool.port, s.tool.slope, target.z);
  const piece: PlacedPiece = { id: 'ghost', def: def.id, pose: snapPose(def, s.tool.port, target) };
  const snapped = !!(chained ?? near);
  const why = whyNot(piece, s.layout);
  // one that is a little too long lies on what it should meet, and there is room for it if that gives way
  const closes = snapped && (!why || why === 'overlap') ? closingOf(piece, s) : null;
  return { piece, snapped, chained: !!chained, blocked: closes?.pieces ? null : why, closing: closes };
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
  // a car keeps to the right in China even if it is the same kind there as in Japan
  const fitted = placeFor(inChina && car ? { ...def, drives: 'right' } : def, s.layout, x, y, lean, turn, floor);
  const item: SceneryItem = { id: 'ghost', kind, pose: fitted ?? loosePose(def, s.layout, x, y, rot, lean, floor, (other) => ground.standing(other)), variant };
  const standing = (one: SceneryItem): number => (one === item ? ground.wouldStand(one) : ground.standing(one));
  const blocked = sceneryConflict(item, pieces, scenery, board, standing) ?? (wouldBreakIn(item, s.layout) ? 'track' : null);
  return { item, snapped: !!fitted, blocked };
}

/** The ghosts for whatever is being held, as store fields. */
export const ghosts = (s: Held): Pick<State, 'ghost' | 'prop'> => ({ ghost: ghostFor(s), prop: propFor(s) });
