import { type Topology, type TrackPoint, endsOf, portKey } from './layout';
import { type PieceDef, getDef } from './pieces';
import type { Seg, TrainState } from './train';

/**
 * A turntable, as far as its bridge can lie in many ways. It has its state
 * among those of the points: the number of the place that the head of its bridge
 * is at. While it turns, that is ~place, for the one that it is on its way to,
 * and nothing leads over it until it has got there.
 */

export const isTurning = (state = 0): boolean => state < 0;
export const placeOf = (state = 0): number => (state < 0 ? ~state : state);

/** The path of a turntable that is open: the one that its bridge lies on. Null while it turns, and for any other piece. */
export const pathOn = ({ places }: PieceDef, state = 0): number | null => (places && state >= 0 ? state % (places / 2) : null);

/** Which way it leads from the tail of the bridge to its head, as seen from the piece. */
export const headingOf = ({ places = 0 }: PieceDef, state?: number): number => Math.PI + (placeOf(state) * 2 * Math.PI) / places;

/** By how many places the bridge has to turn for one of its ends to be at this one, anticlockwise if they are more than none: it takes the end that is nearer. */
export function stepsTo(places: number, state: number, place: number): number {
  const half = places / 2;
  const on = (((place - placeOf(state)) % half) + half) % half;
  return on > half / 2 ? on - half : on;
}

/** The place that its head is at once it has turned by so many of them. */
export const placeAfter = (places: number, state: number, steps: number): number => (((placeOf(state) + steps) % places) + places) % places;

/** The place nearest to a spot, which is seen from the piece. */
export function nearestPlace({ places = 0, paths }: PieceDef, x: number, y: number): number {
  const radius = paths[0].len / 2;
  return ((Math.round((Math.atan2(-y, radius - x) * places) / (2 * Math.PI)) % places) + places) % places;
}

/** Does a spot lie on the bridge, or on what is beside its rails? */
export function isOnBridge(def: PieceDef, state: number, x: number, y: number): boolean {
  const { places = 0, bridge = 0, paths } = def;
  const angle = (placeOf(state) * 2 * Math.PI) / places;
  const [dx, dy] = [x - paths[0].len / 2, y];
  const [along, aside] = [dx * Math.cos(angle) + dy * Math.sin(angle), dy * Math.cos(angle) - dx * Math.sin(angle)];
  return Math.abs(along) < bridge / 2 - 6 && Math.abs(aside) < 17;
}

/** Does all of a train stand on the bridge, so that it can be turned with it? */
export function standsOnBridge({ bridge, paths }: PieceDef, piece: string, { route, front, length }: TrainState): boolean {
  if (!bridge) return false;
  const over = (paths[0].len - bridge) / 2;
  return route.length === 1 && route[0].piece === piece && front <= over + bridge && front - length >= over;
}

/** The same train after the bridge under it has turned, with its head, from one place to another. */
export function carried(train: TrainState, places: number, from: number, to: number): TrainState {
  const half = places / 2;
  // a path begins at the one of its places that has the lower number, and the head of the bridge may have been at the other end of it
  const over = from < half !== to < half;
  const [seg] = train.route;
  const dir = (over ? -seg.dir : seg.dir) as Seg['dir'];
  return { ...train, route: [{ ...seg, path: to % half, dir }] };
}

/** A spot on a turntable is one on its bridge: there is no other track. */
export const ontoBridge = (at: TrackPoint, def: PieceDef, state?: number): TrackPoint => ({ ...at, path: pathOn(def, state) ?? at.path });

/** The turntable that a click on a piece is about, and where on it: the piece itself, or the one that a track leads to, at the place where it does. */
export function tableAt({ pieces, joints }: Topology, id: string, x: number, y: number): { id: string; x: number; y: number } | null {
  const piece = pieces.get(id);
  if (!piece) return null;
  if (getDef(piece.def).places) return { id, x, y };
  const ways = endsOf(piece).flatMap(({ ref, pose }) => {
    const joined = joints.get(portKey(id, ref.port));
    return joined && getDef(pieces.get(joined.piece)!.def).places ? [{ id: joined.piece, x: pose.x, y: pose.y, h: pose.h }] : [];
  });
  // of the tracks side by side in a shed it is the one in whose line the spot is
  const far = (way: { x: number; y: number; h: number }): number => Math.abs((x - way.x) * Math.sin(way.h) - (y - way.y) * Math.cos(way.h));
  return ways.length ? ways.reduce((a, b) => (far(b) < far(a) ? b : a)) : null;
}
