import type * as THREE from 'three';
import type { Livery } from '../../../../data/trains';
import { bar, box, facePolygon, pipe, rod, shade } from '../../../drawing/build';
import { type Point, SIDES, type Side, lathed, pierced } from '../../china/engines';
import { onFace, papered, wallOf } from '../../china/modern';
import { Car, FacePen, type SidePen, bothSides, loft, slab } from '../../kit';
import { type Coat, GOLD, coatOf } from './croc-coat';
import { front } from './croc-front';
import { GEARED, at, outlined } from './croc-rods';

/**
 * One end of the Crocodile: a frame with three driven axles and a guiding one, and on it the hood over its two motors.
 * Sizes are from six photographs whose cameras were worked out together, four of them of 14253: s is the distance back
 * from the buffers, y the height above the rails, a the distance to the right for whoever looks out ahead.
 */

/** The hood: its flat front, half its width, where it stands on the boards, and how far its edges are rounded. */
const FACE = 6.2;
const HALF = 5.55;
const FOOT = 9.5;
const ROUND = 1.5;
/** Where the round front has gone over into the roof, where that has a kink, and the end of it, a little way into the cab. */
const BENT = FACE + ROUND;
const KINK = 21.2;
const REAR = 42.2;
/** The opening in either side, in which the bearings of the two motors are. */
const HOLE = { from: 23.45, to: 38.9, top: 11.4 };
const BEARINGS = [26.2, 34.9];
/** The boards to walk on, on either side of the hood and in front of it. */
const BOARDS = { front: 3.3, rear: 40.1, half: 8.9, low: 9.02, cut: 0.7 };

type Row = [number, number, number][];
type Pen = SidePen | FacePen;

/** How high the roof of the hood is, and where its shoulders begin. */
const roofAt = (s: number): number => (s < KINK ? 15.7 + ((s - BENT) * 1.92) / (KINK - BENT) : 17.62 + ((s - KINK) * 0.25) / (REAR - KINK));
const shoulderAt = (s: number): number => roofAt(s) - ROUND;

/** A quarter turn in four steps. */
const QUARTER = [0, 1, 2, 3, 4].map((i) => (i * Math.PI) / 8);

/** A line over the roof from one shoulder to the other. `turn` is a quarter where both sides are as far apart as ever, and 0 along the upper edge of the front. */
function over(s: number, turn = Math.PI / 2): Row {
  const [ahead, out] = [ROUND * Math.cos(turn), ROUND * Math.sin(turn)];
  const line = (side: Side): Row => QUARTER.map((up) => at(s - ahead, shoulderAt(s) + out * Math.sin(up), side * (HALF - ROUND + out * Math.cos(up))));
  return [...line(1), ...line(-1).reverse()];
}

/** The round corner between the front and one side, below the roof. */
const corner = (side: Side): THREE.BufferGeometry =>
  loft([shoulderAt(BENT), FOOT].map((y): Row => {
    const row = QUARTER.map((turn) => at(BENT - ROUND * Math.cos(turn), y, side * (HALF - ROUND + ROUND * Math.sin(turn))));
    return side > 0 ? row.reverse() : row;
  }));

// ---------------------------------------------------------------------------
// The drawings

/** Slats in an opening with round corners. */
function slats(pen: Pen, x0: number, x1: number, y0: number, y1: number, count: number, color: string): void {
  const r = 0.42;
  pen.round(x0 - 0.1, x1 + 0.1, y0 - 0.1, y1 + 0.1, r, shade(color, 0.62));
  pen.round(x0, x1, y0, y1, r, shade(color, 0.22));
  const step = (y1 - y0) / count;
  for (let i = 0; i < count; i++) {
    const y = y0 + (i + 0.3) * step;
    const near = Math.min(y - y0, y1 - y - step * 0.46);
    const cut = 0.05 + (near < r ? r - Math.sqrt(r * r - (r - near) ** 2) : 0);
    pen.fill(x0 + cut, x1 - cut, y, y + step * 0.46, shade(color, 1.14));
  }
  pen.quiet(x0 + 0.05, x1 - 0.05, y0 + 0.05, y1 - 0.05);
}

/** A pair of doors with slats in them, their hinges, and the lock between them. */
function doors(pen: Pen, x0: number, x1: number, y0: number, y1: number, color: string): void {
  pen.fill(x0, x1, y0, y1, shade(color, 1.03));
  pen.seam(x0, x1, y0, y1, shade(color, 0.6), 0.12);
  const [x, y] = [(x0 + x1) / 2, (y0 + y1) / 2];
  slats(pen, x0 + 0.46, x - 0.2, y0 + 0.5, y1 - 0.3, 10, color);
  slats(pen, x + 0.2, x1 - 0.46, y0 + 0.5, y1 - 0.3, 10, color);
  for (const [edge, way] of [[x0, 1], [x1, -1]]) for (const h of [y0 + 0.6, y1 - 0.6]) pen.fill(edge - way * 0.06, edge + way * 0.24, h - 0.2, h + 0.2, shade(color, 0.72));
  pen.fill(x - 0.09, x + 0.09, y0 + 0.12, y1 - 0.12, shade(color, 0.8));
  pen.disc(x, y, 0.3, shade(color, 0.7));
  pen.disc(x, y, 0.19, shade(color, 1.1));
  pen.line([[x, y], [x + 0.22, y - 0.78]], 0.15, shade(color, 0.66));
}

/** One side of the hood, from its rear end to where the front begins to turn. */
function flank(pen: SidePen, { body }: Coat): void {
  const X = (s: number): number => REAR - s;
  pen.fill(0, pen.width, pen.low, pen.high, body);
  // an angle iron holds it down on the boards, and a strap covers the joint at the kink
  pen.fill(0, pen.width, FOOT, FOOT + 0.36, shade(body, 0.9));
  pen.fill(X(KINK + 0.24), X(KINK - 0.24), FOOT, pen.high, shade(body, 0.92));
  doors(pen, X(20.25), X(13), 10.5, 14.44, body);
  doors(pen, X(29.4), X(22.3), 12, 15.9, body);
  doors(pen, X(40), X(32.8), 12.05, 15.9, body);
  // the hatch in front of them, with two grips
  pen.round(X(12), X(8.6), 12.3, 14.55, 0.42, shade(body, 0.66));
  pen.round(X(11.9), X(8.7), 12.4, 14.45, 0.36, body);
  for (const s of [9.4, 11.1]) pen.stripe(X(s + 0.36), X(s - 0.36), 12.56, 12.68, shade(body, 0.55));
  for (const s of [21.95, 39.3]) {
    pen.disc(X(s), 11.05, 0.17, shade(body, 0.7));
    pen.poly([[X(s + 0.12), 11], [X(s - 0.12), 11], [X(s - 0.02), 9.75], [X(s + 0.1), 9.75]], GOLD);
  }
  pen.text('S', X(14), 10.02, 0.62, GOLD, 0.5, 'narrow');
}

/** The front with its double doors. Those of 14270 are plain. */
function face(pen: FacePen, { body, plate }: Coat): void {
  const [half, seam] = [pen.width / 2, shade(body, 0.62)];
  pen.fill(-half, half, pen.low, pen.high, body);
  pen.fill(-half, half, FOOT, FOOT + 0.3, shade(body, 0.9));
  pen.fill(-3.61, 3.61, 9.88, 13.83, shade(body, 1.03));
  pen.seam(-3.61, 3.61, 9.88, 13.83, seam, 0.12);
  if (plate) for (const [x0, x1] of [[-3.12, -0.3], [0.3, 3.12]]) slats(pen, x0, x1, 10.3, 13.4, 11, body);
  else pen.fill(-0.05, 0.05, 9.9, 13.8, seam);
  for (const s of [-1, 1]) for (const y of [10.5, 13.1]) pen.fill(s * 3.7, s * 3.38, y - 0.24, y + 0.24, shade(body, 0.72));
  pen.round(-0.24, 0.24, 11.5, 12.3, 0.1, shade(body, 0.74));
  pen.line([[0, 11.95], [0.3, 11.2]], 0.16, shade(body, 0.6));
}

// ---------------------------------------------------------------------------
// The hood

function hood(kit: Car, coat: Coat): void {
  const high = shoulderAt(REAR);
  const sheets = bothSides(REAR - BENT, FOOT, high, 20, (pen) => flank(pen, coat));
  const hem = holeEdge(0).map(([s, y]) => [s, y] as const);
  const wall = outlined([[REAR, FOOT], ...hem, [BENT, FOOT], [BENT, shoulderAt(BENT)], [KINK, shoulderAt(KINK)], [REAR, high]]);
  const [rear, ahead] = [at(REAR, 0, 0)[0], at(BENT, 0, 0)[0]];
  for (const side of SIDES) {
    const u = (x: number): number => (x - rear) / (ahead - rear);
    kit.paste(sheets[side > 0 ? 0 : 1], papered(wallOf(wall, HALF, side), (x, y) => [side > 0 ? u(x) : 1 - u(x), (y - FOOT) / (high - FOOT)]));
    kit.add(coat.skin, corner(side));
    bearings(kit, coat, side);
  }
  kit.add(coat.skin, loft([over(REAR), over(KINK)]), loft([over(KINK), ...[...QUARTER].reverse().map((turn) => over(BENT, turn))]));

  const [half, brow] = [HALF - ROUND, shoulderAt(BENT)];
  const pen = new FacePen(half, FOOT, brow, 22);
  face(pen, coat);
  kit.paste(pen.canvas, papered(facePolygon([[-half, FOOT], [half, FOOT], [half, brow], [-half, brow]], at(FACE, 0, 0)[0]), onFace(half, FOOT, brow, 1)));
}

/** The edge of the opening from its rear foot over to its front one, or a line `more` outside it. */
function holeEdge(more: number): Point[] {
  const [rear, ahead, top] = [HOLE.to + more, HOLE.from - more, HOLE.top + more];
  const [cut, bow] = [0.9 + more * 0.4, 0.26 + more * 0.12];
  return [[rear, FOOT], [rear, top - cut], [rear - bow, top - bow], [rear - cut, top], [ahead + cut, top], [ahead + bow, top - bow], [ahead, top - cut], [ahead, FOOT]];
}

/** What is in the opening on one side: the round lids of the bearings, which reach down through the boards, and between them the housing of the motors. */
function bearings(kit: Car, { skin, iron, deep }: Coat, side: Side): void {
  kit.add(skin, pierced(outlined([...holeEdge(0.4), ...holeEdge(-0.03).reverse()]), [], 0.3, side * 5.36));
  const [middle] = at((HOLE.from + HOLE.to) / 2, 0, 0);
  kit.add(deep, box(HOLE.to - HOLE.from + 0.7, 2.5, 0.8, middle, 10.4, side * 4.7));
  kit.add(iron, box(6.2, 0.3, 0.34, middle, 9.95, side * 5.2), box(6.2, 0.16, 0.2, middle, 10.9, side * 5.15));
  for (const s of BEARINGS) {
    const lid = lathed([[1.86, 4.7], [1.86, 5.72], [1.62, 5.78], [1.5, 6.12], [1.05, 6.42], [0, 6.55]], 0, 0, 22).rotateX((side * Math.PI) / 2);
    kit.add(iron, lid.translate(...at(s, FOOT, 0)), box(1.5, 0.5, 0.16, ...at(s, FOOT + 1.05, side * 6.4)));
  }
}

/** What there is on the roof of the hood: the cover over the motors with its hooks, and a rail along each of its edges. */
function top(kit: Car, { skin }: Coat): void {
  const cover = (s: number, up: number): Row => ([[4.15, -0.08], [4, up], [-4, up], [-4.15, -0.08]] as const).map(([a, y]) => at(s, roofAt(s) + y, a));
  kit.add(skin, loft([cover(21.6, -0.08), cover(21.5, 0.34), cover(8.6, 0.34), cover(8, -0.08)], 0.3));
  kit.add(skin, ...pipe([at(9.1, roofAt(9.1) + 0.3, 2.3), at(9, roofAt(9) + 0.66, 2.1), at(9, roofAt(9) + 0.66, 1), at(9.1, roofAt(9.1) + 0.3, 0.8)], 0.17));
  const railAt = (s: number): number => (s < KINK ? 14.75 + ((s - 8.2) * 1.65) / 12.5 : 16.48);
  for (const side of SIDES) {
    for (const s of [10.4, 14.4, 18.4]) {
      const hook = (up: number, a: number) => at(s, roofAt(s) + up, side * a);
      kit.add(skin, ...pipe([hook(-0.05, 4.75), hook(0.52, 4.3), hook(0.52, 3.6), hook(0.3, 3.5)], 0.15));
    }
    // the rail goes on round the corner, as far as the lamp
    kit.add(skin, ...pipe([at(20.7, railAt(20.7), side * 5.92), at(8.2, railAt(8.2), side * 5.92), at(6.75, 14.78, side * 5.55), at(6.05, 14.95, side * 4.7), at(5.95, 15.02, side * 1.9), at(6.5, 15.02, side * 1.8)], 0.24));
    kit.add(skin, bar(at(22, railAt(22), side * 5.92), at(39.7, railAt(39.7), side * 5.92), 0.24));
    for (const s of [9.5, 14.8, 20.4, 22.3, 28, 33.8, 39.4]) kit.add(skin, box(0.34, 0.34, 0.6, ...at(s, railAt(s), side * 5.7)));
    kit.add(skin, box(0.5, 0.3, 0.3, ...at(6.2, 15, side * 3.6)));
  }
}

// ---------------------------------------------------------------------------
// What it stands on

function frame(kit: Car, { iron, deep }: Coat): void {
  const { front: ahead, rear, half, low, cut } = BOARDS;
  const right: Point[] = [[rear, half], [ahead + cut, half], [ahead + cut * 0.27, half - cut * 0.27], [ahead, half - cut]];
  kit.add(iron, slab([...right, ...right.map(([s, a]): Point => [s, -a]).reverse()].map(([s, a]) => [at(s, 0, 0)[0], a]), low, FOOT));
  kit.add(deep, box(52, 4.9, 7.5, ...at(30.6, 6.5, 0)));
  // the case of the gears between the first two of the driven axles, flat at its foot, and its lid
  const [x, y] = at(...GEARED, 0);
  const round = (way: 1 | -1): Point[] => [0, 1, 2, 3, 4, 5, 6].map((i): Point => {
    const angle = ((39 - i * 14.8) * Math.PI) / 180;
    return [x + way * 4.75 * Math.cos(angle), y + 4.75 * Math.sin(angle)];
  });
  const outline: Point[] = [[x - 3.25, 1.3], [x + 3.25, 1.3], ...round(1).reverse(), ...round(-1)];
  for (const side of SIDES) {
    kit.add(iron, pierced(outline, [], 0.7, side * 4.5), rod(3.35, 0.24, 'z', x, y, side * 5.3, 28), rod(2.6, 0.14, 'z', x, y, side * 5.46, 28));
  }
}

/** What hangs under the boards: a box above the guiding wheel on the left, two vessels on the right, and parts of the brakes on either side. */
function below(kit: Car, { iron, deep }: Coat): void {
  kit.add(iron, box(5.6, 3.05, 2.4, ...at(9.4, 7.5, -6.8)), box(4.6, 2.5, 0.12, ...at(9.4, 7.45, -8.03)));
  kit.add(deep, ...[7.9, 10.9].map((s) => box(0.34, 0.3, 0.14, ...at(s, 8.45, -8.12))), box(0.7, 0.14, 0.14, ...at(9.4, 8.1, -8.12)));
  for (const s of [7.25, 10.15]) {
    kit.add(iron, lathed([[0, 5.75], [0.45, 5.85], [0.62, 6.2], [0.62, 9.1]], at(s, 0, 0)[0], 7.6, 14), rod(0.12, 0.7, 'y', ...at(s, 5.5, 7.6), 6));
    kit.add(iron, ...pipe([at(s + 0.5, 7.2, 7.6), at(s + 1.1, 7.4, 7.6), at(s + 1.1, 9.1, 7.6)], 0.26));
  }
  kit.add(iron, bar(at(8.6, 8.55, 8.45), at(17.6, 8.55, 8.45), 0.3), ...[9.5, 13, 16.8].map((s) => box(0.3, 0.6, 0.3, ...at(s, 8.8, 8.45))));
  for (const side of SIDES) {
    // the shoes, and a pipe that brings sand in front of the first driven wheel
    for (const [s, way] of [[16.85, 1], [55.9, -1]]) kit.add(iron, box(0.8, 3.2, 0.6, ...at(s, 4.4, side * 4.95)), bar(at(s - way * 0.3, 5.8, side * 4.6), at(s - way * 0.9, 8.6, side * 3.6), 0.42));
    kit.add(iron, ...pipe([at(13.4, 9.1, side * 4.9), at(13.6, 2.6, side * 4.9), at(16.6, 0.85, side * 4.95)], 0.26));
  }
}

export function snout(livery: Livery): Car {
  const kit = new Car();
  const coat = coatOf(livery.id);
  hood(kit, coat);
  top(kit, coat);
  frame(kit, coat);
  below(kit, coat);
  front(kit, coat);
  return kit;
}
