import { type Coat, painted } from './coat';
import { apart } from './gear';
import { type Spots, lampsOf } from './lamps';
import type { Lamps } from './model';
import { block } from './shapes';
import { Simpler } from './simpler';
import { type Axis, waysUp } from './upright';
import { AS_IT_IS, HOME, STUFF, type Soup, type Turn, boundsOf, facesIn, keeping, moved, pickedFrom, pieces, places, together, welded } from './soup';

/** What comes of a model that somebody has brought along: turned and measured as they have said, on trucks of its own, and with fewer faces for when it is seen from further off. */

/** One solid with all the ways in which it can be drawn. Their faces lie one after the other in its order, and each will do where a pixel takes in so many millimetres. */
export interface Solid extends Soup {
  levels: { speck: number; start: number; count: number }[];
}

/** A truck: how far its pivot is ahead of the middle of the vehicle, and how far its axles are ahead of that. */
export interface MadeTruck {
  at: number;
  axles: number[];
  wheel: number;
  frame: Solid | null;
  /** One pair of its wheels about the middle of their axle, if they turn. */
  pair: Solid | null;
}

/** A vehicle, or a thing that stands beside the track. */
export interface Made {
  /** From one end to the other, from side to side, and from the ground or the rails to the top. */
  size: [long: number, wide: number, high: number];
  body: Solid;
  trucks: MadeTruck[];
  lamps: Lamps;
}

/** What somebody has said about it. */
export interface Said {
  turn: Turn;
  /** How long it is along the track, or how wide as it stands there, in model millimetres. */
  long: number;
  /** How far its lowest part is above the rails or the ground. */
  lift: number;
  /** What it is painted in if it has no colours of its own. */
  coat?: Coat;
  /** Where its lamps are, if not where they are seen or where most trains have them, or that it has none. */
  lamps?: Spots | 'none';
}

/** How something is to be made: as a thing in one piece or as a vehicle, which may have trucks of its own, and only to have a look at it, or for good. */
export interface Way {
  as: 'thing' | 'vehicle';
  hasTrucks: boolean;
  isDraft: boolean;
  /** The ends of a vehicle at which others are coupled to it: 1 for its front, and -1 for its rear. */
  coupled?: readonly (1 | -1)[];
}

/** Corners no further from each other than this are at one place. */
const NEAR = 0.01;
/** What there are ways to draw it for, and how much nearer or further something may be then than it is, as a part of that. */
const [SPECKS, OFF] = [[0.5, 1, 2, 4], 0.32];
/** Another way of drawing it is worth having if there are no more faces to it than this part of those before. */
const WORTH = 0.75;

/** A solid with fewer faces for when it is seen from further off. For a `draft` there is only the one way to draw it. */
export function solid(soup: Soup, isDraft = false): Solid {
  if (isDraft) return { ...welded(soup), levels: [{ speck: 0, start: 0, count: soup.order.length }] };
  const simpler = new Simpler(soup, NEAR);
  const orders = [simpler.order];
  const levels = [{ speck: 0, start: 0, count: orders[0].length }];
  for (const speck of SPECKS) {
    for (const _ of simpler.shrink(OFF * speck));
    const last = levels[levels.length - 1];
    if (3 * simpler.size > WORTH * last.count) continue;
    const { order } = simpler;
    levels.push({ speck, start: last.start + last.count, count: order.length });
    orders.push(order);
  }
  const order = new Uint32Array(orders.reduce((sum, { length }) => sum + length, 0));
  orders.forEach((own, i) => order.set(own, levels[i].start));
  return { ...welded({ ...simpler.all, order }), levels };
}

/** The same with its colours from the sheet in its paint: what is as small as a truck needs no picture. `colour` says what there is on the sheet at some spot. */
export type Dip = (u: number, v: number) => readonly [r: number, g: number, b: number];

function dipped(soup: Soup, colour: Dip | null): Soup {
  if (!soup.uv) return soup;
  const take = keeping([...soup.order]);
  const [paint, uv] = [take(soup.paint, 4), take(soup.uv, 2)];
  for (let first = 0; first < soup.order.length; first += 3) {
    if (uv[2 * first] < 0 || !colour) continue;
    const at = colour((uv[2 * first] + uv[2 * first + 2] + uv[2 * first + 4]) / 3, (uv[2 * first + 1] + uv[2 * first + 3] + uv[2 * first + 5]) / 3);
    for (let i = 4 * first; i < 4 * first + 12; i++) if (i % 4 < 3) paint[i] = Math.round((paint[i] * at[i % 4]) / 255);
  }
  return { position: take(soup.position, 3), normal: take(soup.normal, 3), paint, uv: null, order: Uint32Array.from(soup.order.keys()) };
}

/** Turn it and measure it, and put its middle above nought. */
export function placed(soup: Soup, { turn, long, lift }: Pick<Said, 'turn' | 'long' | 'lift'>): Soup {
  const turned = moved(soup, turn);
  const { min, max } = boundsOf(turned);
  const size = long / (max[0] - min[0] || 1);
  return moved(turned, AS_IT_IS, size, [(-(min[0] + max[0]) / 2) * size, lift - min[1] * size, (-(min[2] + max[2]) / 2) * size]);
}

/** How a vehicle that is so long has to be turned to stand on the track: on its wheels, if anybody can see them, and else as is the likeliest. */
export function onTrack(soup: Soup, long: number, up: Axis, sure: boolean): Turn {
  const ways = waysUp(soup, up, sure);
  return ways.find((turn) => apart(placed(soup, { turn, long, lift: 0 })).trucks.length) ?? ways[0];
}

/** Every window of a house has a number from 0 to 3, which says who lives behind it: panes that hang together have the same. */
function lived(soup: Soup): Soup {
  const faces: number[] = [];
  for (let i = 0; i < soup.order.length; i += 3) if (soup.paint[4 * soup.order[i] + 3] === STUFF.glass) faces.push(i / 3);
  if (!faces.length) return soup;
  const paint = soup.paint.slice();
  const glass = { ...soup, order: Uint32Array.from(faces.flatMap((face) => [...soup.order.subarray(3 * face, 3 * face + 3)])) };
  pieces(glass, places(glass, 0.05)).forEach((piece, i) => {
    const home = Math.imul(i + 1, 0x9e3779b1) >>> 30;
    for (const face of piece) for (let k = 0; k < 3; k++) paint[4 * glass.order[3 * face + k] + 3] = STUFF.glass + HOME * home;
  });
  return { ...soup, paint };
}

/** From one side of a pair of our wheels to the other, half of it. Whatever the scale of a model is, its wheels have to stand on our rails. */
const ACROSS = 5.4;
function onGauge(pair: Soup): Soup {
  const { min, max } = boundsOf(pair);
  const half = (max[2] - min[2]) / 2;
  return half > 3 && half < 8 ? moved(pair, [1, 0, 0, 0, 1, 0, 0, 0, ACROSS / half]) : pair;
}

/** The gap between two vehicles. */
export const GAP = 1.6;
/** What holds them together is so high above the rails, half as thick and as wide as this, and goes so far into either of them. */
const [HIGH, THICK, INTO] = [5.3, [0.55, 0.8], 2.5];
const IRON = [58, 53, 48];
/** The coupler at one end of a vehicle, as far as half way to the next one. */
const coupler = (long: number, way: 1 | -1): Soup => {
  const [from, to] = [long / 2 - INTO, (long + GAP) / 2].map((x) => way * x).sort((a, b) => a - b);
  return block([from, HIGH - THICK[0], -THICK[1]], [to, HIGH + THICK[0], THICK[1]], IRON);
};

/** Make something of it. */
export function make(soup: Soup, said: Said, { as, hasTrucks, isDraft, coupled = [] }: Way, colour: Dip | null = null): Made {
  const stands = placed(soup, said);
  const all = said.coat ? painted(stands, said.coat, as === 'vehicle') : stands;
  const { min, max } = boundsOf(all);
  const size: Made['size'] = [max[0] - min[0], max[2] - min[2], max[1]];
  if (as === 'thing') return { size, body: solid(lived(all), isDraft), trucks: [], lamps: { front: [], rear: [] } };
  const lamps = said.lamps === 'none' ? { front: [], rear: [] } : lampsOf(all, said.lamps);
  const joined = (body: Soup): Soup => (coupled.length ? together([body, ...coupled.map((way) => coupler(size[0], way))]) : body);
  if (!hasTrucks) return { size, body: solid(joined(all), isDraft), trucks: [], lamps };
  const { trucks, body } = apart(all);
  const part = (faces: Uint32Array, x: number, y = 0): Soup => dipped(moved(pickedFrom(all, faces), AS_IT_IS, 1, [-x, -y, 0]), colour);
  return {
    size,
    lamps,
    body: solid(joined(facesIn(all) === body.length ? all : pickedFrom(all, body)), isDraft),
    trucks: trucks.map(({ at, axles, wheel, frame, pair }) => ({
      at,
      axles,
      wheel,
      frame: frame.length ? solid(part(frame, at), isDraft) : null,
      pair: pair && solid(onGauge(part(pair.faces, pair.at, wheel)), isDraft),
    })),
  };
}
