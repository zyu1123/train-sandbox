import { box, rod } from '../../../../drawing/build';
import { type Car, loft, tapered } from '../../../kit';
import { DARK, type Point, SIDES, type Side, type Spot, drape, over, pipe, stick, turned } from '../../../china/engines';
import { COAT } from './j3a-look';
import { along } from './gs4-look';

/**
 * The front of the engine: the bullet nose with the fin that runs up over it from the lamp and on into the casing on top of the boiler, and below
 * it the apron, one skin bent round from side to side. Measured with cameras fitted at once to five photographs of 5445, 5450 and two more of
 * the ten, from both sides. d is a distance back from a plane 2.1 mm ahead of the apron's foremost point, and `a` one out of the middle.
 */

type Place = (d: number) => number;

/** The middle of the nose, which is nearly half a ball: how far back, how high, its radius, and how long it is. */
const NOSE = { d: 12.1, h: 19.6, r: 6.7, long: 6.8 };
const LAMP = 19.47;

export function nose(kit: Car, at: Place): void {
  const ball = Array.from({ length: 13 }, (_, i): Point => {
    const t = (Math.PI / 2) * (i / 12);
    return [NOSE.r * Math.sin(t), at(NOSE.d - NOSE.long * Math.cos(t))];
  });
  kit.add(COAT.light, turned([...ball, [NOSE.r, at(13.6)]], NOSE.h, 0, 56));
  for (const d of [NOSE.d, 13.55]) kit.add(COAT.seam, rod(NOSE.r + 0.03, 0.14, 'x', at(d), NOSE.h, 0, 56));
  // the lamp in its polished drum
  kit.add(COAT.bright, turned([[0.98, at(3.95)], [1.12, at(3.7)], [1.38, at(3.74)], [1.38, at(4.24)], [1.33, at(4.28)], [1.33, at(6)]], LAMP, 0, 32));
  kit.add(COAT.dark, rod(1.05, 0.3, 'x', at(4.2), LAMP, 0, 28));
  kit.lamp('head', 0.94, at(4), LAMP, 0);
  fin(kit, at);
  // the ends of the heater for the water lie across the boiler and look out at its shoulders
  kit.add(COAT.light, rod(1.3, 10.7, 'z', at(15.4), 24.4, 0, 28));
}

/** Its outer edge from the casing on top forwards and down to the lamp, and on below that until it runs out. */
const OVER: Point[] = [[14.4, 28.76], [13.8, 28.75], [12, 28.5], [10, 28], [8.4, 27.2], [7, 26.1], [6, 24.9], [5, 23.5], [4.4, 22.3], [4.1, 21.1], [4, 20.3]];
const UNDER: Point[] = [[3.68, 18.4], [4, 17.4], [4.5, 16.4], [5.2, 15.2], [6.1, 14.4], [7.2, 13.8], [8.3, 13.3], [9.6, 13.02]];

function fin(kit: Car, at: Place): void {
  /** Across it at a point of the edge, from its foot in the nose on the one side to that on the other. */
  const across = ([d, h]: Point, half: number, foot: number): Spot[] => {
    const [out, up] = [Math.min(d - NOSE.d, 0), h - NOSE.h];
    const far = Math.hypot(out, up);
    const spot = (r: number, a: number): Spot => [at(d < NOSE.d ? NOSE.d + (out / far) * r : d), NOSE.h + (up / far) * r, a];
    const right = [spot(NOSE.r - 0.1, foot), spot(Math.min(NOSE.r + 0.35, far - 0.1), half + 0.06), spot(far - 0.1, half), spot(far, half - 0.12)];
    return [...right, ...[...right].reverse().map(([x, y, z]): Spot => [x, y, -z])];
  };
  kit.add(COAT.fin, loft(OVER.map((point) => across(point, 0.42, 0.64)), 0.5));
  kit.add(COAT.fin, loft(UNDER.map((point) => across(point, 0.28, 0.4)), 0.5));
  // the joint between its two pieces
  kit.add(COAT.seam, box(0.12, 2.3, 0.9, at(12.1), 27.38, 0));
}

// ---------------------------------------------------------------------------
// The apron

/** Seen from above it is bent like a flattened ellipse, so deep, and wider and further back the higher it is. */
const DEPTH = 13.15;
const BOW = 2.12;
const foremost = (h: number): number => 2.12 - 0.01 * h + 0.0422 * h ** 2 - 0.0006 * h ** 3;
const halfWidth = (h: number): number => 8.26 + 0.123 * h;
/** A point of the skin, `turn` round from its middle. */
const round = (turn: number, h: number): Point => [foremost(h) + DEPTH * (1 - Math.cos(turn) ** (2 / BOW)), halfWidth(h) * Math.sign(turn) * Math.abs(Math.sin(turn)) ** (2 / BOW)];
/** How far back it is at a place `a` out of the middle. */
const behind = (a: number, h: number): number => foremost(h) + DEPTH * (1 - (1 - (Math.abs(a) / halfWidth(h)) ** BOW) ** (1 / BOW));

/** Its height at the top, and the angle at which it ends behind, which grows smaller towards the foot. */
const DEGREE = Math.PI / 180;
const TOP: Point[] = [[0, 13.5], [7.7, 14.2], [17.3, 14.75], [26.2, 15.4], [32, 15.68], [40.6, 15.7], [47.1, 15.65], [60, 15.65]];
const ENDS: Point[] = [[1.4, 36.8], [1.6, 39.3], [2, 42.7], [2.5, 45.2], [3.2, 47.1], [4.1, 48.8], [5.1, 49.9], [6.05, 50.9], [8.2, 50.9], [10.4, 51.8], [13.4, 50], [15.65, 47.1]];
const FOOT = 1.4;

function apron(kit: Car, at: Place): void {
  const columns = Array.from({ length: 19 }, (_, i) => i / 9 - 1);
  const row = (high: number, thick: number): Spot[] => {
    const end = along(ENDS, high);
    const outer = columns.map((s): Spot => {
      const top = along(TOP, Math.abs(s) * end);
      const h = FOOT + ((high - FOOT) * (top - FOOT)) / (15.65 - FOOT);
      const [d, a] = round(s * end * DEGREE, h);
      return [at(d), h, a];
    });
    // it is a sheet of metal: the row comes back behind itself
    const inner = [...outer].reverse().map(([x, y, z]): Spot => [x - thick, y, z * (1 - thick * 0.09)]);
    return [...outer, ...inner, outer[0]];
  };
  const heights = [FOOT, 1.6, 2, 2.5, 3.2, 4.1, 5.1, 6.6, 8.5, 10.4, 12, 13.4, 14.6, 15.65];
  kit.add(COAT.light, loft([row(FOOT, 0.02), ...heights.map((h) => row(h, 0.4)), row(15.65, 0.02)]));
  // the joint round it where its upper part begins
  const joint = (h: number): Spot[] => columns.map((s): Spot => { const [d, a] = round(s * 50.4 * DEGREE, h); return [at(d) + 0.04, h, a * 1.004]; });
  kit.add(COAT.seam, loft([joint(7.6), joint(7.72)]));
  for (const side of SIDES) {
    // three openings for steps on either side of the middle
    for (const [a0, a1, low, high] of [[3.45, 4.8, 7.88, 8.62], [3.75, 5.05, 5.05, 5.85], [4, 5.25, 2.55, 3.4]]) {
      const hole = [[a0, low], [a1, low], [a1, high - 0.24], [a1 - 0.24, high], [a0 + 0.24, high], [a0, high - 0.24]].map(([a, h]): Spot => [at(behind(a, h)) + 0.06, h, side * a]);
      kit.add(DARK, drape(side > 0 ? hole : hole.reverse()));
    }
  }
  kit.add(DARK, tapered([[at(8.6), 5.4], [at(8.6), -5.4], [at(15.4), -5.4], [at(15.4), 5.4]], [[at(11.4), 5.4], [at(11.4), -5.4], [at(15.4), -5.4], [at(15.4), 5.4]], 6.4, 13.4));
}

/** A plank from one place to another, so wide as seen from the side and so thick. */
function plank(side: Side, from: Spot, to: Spot, wide: number, thick: number) {
  const [dx, dy, dz] = [0, 1, 2].map((i) => to[i] - from[i]);
  const long = Math.hypot(dx, dy, dz);
  const middle = [0, 1, 2].map((i) => (from[i] + to[i]) / 2);
  return box(long, wide, thick).rotateY(-Math.atan2(dz, Math.hypot(dx, dy)) * side).rotateZ(Math.atan2(dy, dx)).translate(middle[0], middle[1], side * middle[2]);
}

/**
 * The step beside the apron on either side, and the ladder from there up to the running board. In front the step grows out of the apron without a
 * joint; its lower edge follows the skin there, and its upper one stands a little out from it.
 */
const STEP: { low: Point[]; high: Point[] } = {
  low: [[5.5, 5], [6.5, 6], [7.62, 6.8], [8.45, 7.9], [9.15, 8.85], [9.72, 9.5], [9.9, 9.5], [9.9, 5]],
  high: [[6.2, 5], [6.68, 6], [7.3, 7.1], [8.3, 8.4], [9.1, 9.1], [9.72, 9.5], [10.95, 9.5], [10.95, 5]],
};

function ladder(kit: Car, at: Place): void {
  for (const side of SIDES) {
    const [low, high] = [STEP.low, STEP.high].map((line) => line.map(([d, a]): Point => [at(d), side * a]));
    kit.add(COAT.light, tapered(low, high, 6.05, 7.82));
    // a wide plank hides the treads from the side; they end in it and in the narrow one beside the boiler
    kit.add(COAT.light, plank(side, [at(9.45), 7, 9.36], [at(17.25), 16.85, 8.45], 1.2, 0.2));
    kit.add(COAT.dark, plank(side, [at(10.9), 7.4, 7.3], [at(17.2), 16.8, 7], 0.6, 0.2));
    for (const h of [9.2, 10.9, 12.6, 14.2, 15.7]) {
      const [inner, outer] = [7.3 - (h - 7.4) * 0.032, 9.36 - (h - 7) * 0.0924];
      kit.add(COAT.dark, box(1.3, 0.2, outer - inner, at(10.2 + (h - 7.7) * 0.79), h, (side * (inner + outer)) / 2));
    }
  }
}

export function front(kit: Car, at: Place): void {
  nose(kit, at);
  apron(kit, at);
  ladder(kit, at);
  for (const side of SIDES) {
    // the hand rail, bright from the step to the cab
    const rail: Spot[] = [[at(8.7), 7.8, 7.15], [at(8.85), 12.9, 7.2], [at(14.6), 21.9, 7.65], [at(15.4), 22.4, 7.8], [at(84.2), 22.4, 7.9], [at(85.4), 22.2, 8.5], [at(92.3), 22.2, 8.5]];
    kit.add(COAT.rail, ...pipe(0.28, ...over(side, ...rail)));
    for (const d of [18, 27.5, 37.5, 47.5, 57.5, 67.5, 77.5]) kit.add(COAT.dark, stick([at(d), 22.4, side * 7.95], [at(d), 21.9, side * 6.1], 0.13, 6));
  }
}
