import type * as THREE from 'three';
import type { Livery } from '../../../../data/trains';
import { type Point, bar, box, facePolygon, pipe, rod, shade } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { eased, hose } from '../../china/gear';
import { type Place, atEnd, onFace, onSide, papered, ring, wallOf } from '../../china/modern';
import { Car, FacePen, GASKET, M, type SidePen, bothSides, loft, tapered } from '../../kit';
import { type Level, Nose, patch } from '../kit/nose';
import { roofGear } from './br103-roof';
import { belly } from './br103-truck';

/**
 * Class 103, after 103 113 of the museum in Koblenz, one of those with the shorter cabs. Its shape is measured from
 * seven photographs taken there, whose cameras were worked out together. d is the distance back from the plane
 * of the buffers, a the distance to the right for whoever looks out of that cab; the two ends are alike.
 */

/** From the middle to the plane of the buffers, how far behind that the frame begins, and the length of the frame. */
export const BUFFERS = 60.94;
const BEAM = 3.05;
const L = 2 * (BUFFERS - BEAM);
/** Heights: the foot of the frame, its top, where cream begins, the crease in the side, the brow over the windscreen, the crown of the roof. */
const LOW = 5.55;
const SHELF = 7.6;
const SEAM = 11.07;
const CREASE = 17.5;
const BROW = 22.8;
const CROWN = 24.18;
/** Half the width of the frame, and where the cab joins the body behind it. */
const FRAME = 9.19;
const JOINT = 15.46;
/** The end of the frame seen from above, as (d, a): flat behind the buffers, and drawn in from the sides like the nose above it, if not as much. */
const CORNER: [number, number][] = [[10, FRAME], [7.6, 9.06], [5.7, 8.76], [4.3, 8.3], [3.45, 7.7], [BEAM, 7]];
/** The drawing of the front: half its width, and its foot. */
const FACE = 7.8;
const FOOT = 5;

const CREAM = '#e4d6b2';
const RED = '#7a1f2c';
const INK = '#33373a';
const BRIGHT = '#c3c7c6';
const LINE = '#e6dab8';

const SKIN = paint(CREAM);
const RUBY = paint(RED);
const CHROME = paint('#c9cdcc', 'bare');
const IRON = paint('#565c60');
const RUBBER = paint('#43484b');
const WIPER = paint('#3d4245', 'bare');
const GREY = paint('#8d938f');
const TREAD = paint('#b6b8b2');

const NOSE = new Nose([
  [7, 2.29, 9.19, 5.45, 3.77, 7.4],
  [8, 2.35, 9.19, 5.45, 3.77, 7.4],
  [9.5, 2.41, 9.19, 5.4, 4.42, 8.34],
  [10.9, 2.18, 9.23, 5.35, 5.02, 9.23],
  [11.1, 2.16, 9.24, 5.34, 5.11, 9.35],
  [12.2, 2.2, 9.3, 5.3, 5.59, 10.04],
  [13.4, 2.32, 9.33, 5.26, 6.11, 10.8],
  [14.6, 2.57, 9.33, 5.37, 5.97, 10.32],
  [15.8, 2.9, 9.32, 5.51, 5.71, 9.6],
  [17.5, 3.55, 9.3, 5.72, 5.33, 8.57],
  [19, 4.29, 9.16, 5.22, 5.79, 8.77],
  [20.4, 5.07, 8.93, 4.75, 6.22, 8.95],
  [21.5, 5.82, 8.72, 4.14, 6.28, 8.6],
  [22.3, 6.62, 8.57, 3.5, 6.07, 7.91],
  [BROW, 7.22, 8.36, 3.1, 5.94, 7.48],
  [23.25, 8.05, 8.01, 2.71, 5.67, 6.95],
  [23.6, 9.24, 7.58, 2.28, 4.49, 5.62],
  [23.85, 10.44, 6.97, 1.96, 3.64, 4.67],
  [24.05, 13.15, 5, 1.71, 2.97, 3.91],
  [CROWN, 14.54, 0.5, 1.65, 0.49, 3.72],
] satisfies Level[]);

/** The wall between the cabs up to the crease, and from there over the roof to its middle, as (half the width, y). */
const WALL: [number, number][] = [[FRAME, SHELF], [FRAME, 9.5], [9.24, 11.1], [9.33, 13.4], [9.33, CREASE]];
const ROOF: [number, number][] = [[9.33, CREASE], [9.16, 19], [8.93, 20.4], [8.72, 21.5], [8.57, 22.3], [8.36, BROW], [8.01, 23.25], [7.58, 23.6], [6.97, 23.85], [5, 24.05], [2.6, 24.14], [0, CROWN]];

/** How high the roof is, `a` from its middle. */
export function roofAt(a: number): number {
  const out = Math.abs(a);
  const i = ROOF.findIndex(([half]) => half <= out);
  const [[a0, y0], [a1, y1]] = [ROOF[i - 1], ROOF[i]];
  return y0 + ((y1 - y0) * (a0 - out)) / (a0 - a1);
}

export type Row = [number, number, number][];

/** Where a point of one end is in the frame of the engine. */
const placeAt = (end: 1 | -1): Place => (d, y, a) => [end * (BUFFERS - d), y, end * a];

// ---------------------------------------------------------------------------
// The drawings

/** The five pairs of grilles in each side, from one end to the other, and the heights of the lower and the upper row. */
const GRILLES = [[27.54, 39.9], [41.2, 53.5], [54.75, 67.12], [68.37, 80.67], [81.97, 94.33]];
const TIERS = [[13.2, 16.92], [17.73, 21.46]];

function grille(pen: SidePen, x0: number, x1: number, y0: number, y1: number): void {
  pen.seam(x0 - 0.42, x1 + 0.42, y0 - 0.36, y1 + 0.36, shade(CREAM, 0.84), 0.1);
  pen.fill(x0 - 0.12, x1 + 0.12, y0 - 0.12, y1 + 0.12, INK);
  pen.fill(x0, x1, y0, y1, BRIGHT);
  pen.fill(x0 + 0.3, x1 - 0.3, y0 + 0.28, y1 - 0.28, '#6a6f70');
  const step = (x1 - x0 - 0.6) / 40;
  for (let i = 0; i < 40; i++) pen.fill(x0 + 0.3 + (i + 0.28) * step, x0 + 0.3 + (i + 0.86) * step, y0 + 0.28, y1 - 0.28, '#a7abaa');
  pen.quiet(x0 + 0.42, x1 - 0.42, y0 + 0.4, y1 - 0.4);
}

/** A side, seen from the outside. Whatever is on it is on the other one as well, turned end for end. */
function side(pen: SidePen, number: string): void {
  pen.fill(0, L, LOW, CROWN, RED);
  pen.fill(0, L, SEAM, CROWN, CREAM);
  pen.fill(0, L, LOW, LOW + 0.16, shade(RED, 1.35));
  pen.fill(0, L, 7.2, 7.47, LINE);
  /** Something that there is once on each side, d back from the rear end on the left-hand side and from the front one on the right. */
  const once = (d: number): number => L / 2 + (pen.far ? 1 : -1) * (d - BUFFERS);
  for (const [d0, d1] of GRILLES) for (const [y0, y1] of TIERS) grille(pen, L / 2 + d0 - BUFFERS, L / 2 + d1 - BUFFERS, y0, y1);
  for (const end of [1, -1] as const) cabSide(pen, end);
  // covers of the oil pumps, and what is written along the frame
  for (const d of [28.9, 32.35]) for (const end of [1, -1]) pen.disc(L / 2 + end * (BUFFERS - d), 9.21, 0.66, shade(RED, 0.72));
  for (const d of [28.9, 32.35]) for (const end of [1, -1]) pen.disc(L / 2 + end * (BUFFERS - d), 9.21, 0.58, shade(RED, 1.05));
  pen.text(number, L / 2, 6.27, 1.14, LINE, 4.1, 'narrow');
  brakes(pen, once(24.8));
  for (const [d, wide] of [[34, 2.2], [38.6, 1.4], [43.9, 1.1], [45.4, 1.2]]) pen.stripe(once(d) - wide / 2, once(d) + wide / 2, 6.36, 6.5, shade(LINE, 0.86));
  pen.stripe(once(42.9) - 0.28, once(42.9) + 0.28, 6.18, 6.74, '#c9a23a');
  for (const y of [6.28, 6.62]) pen.stripe(once(27) - 0.9, once(27) + 0.9, y - 0.09, y + 0.09, shade(LINE, 0.95));
}

/** The table that tells what the brakes of the engine can do. */
function brakes(pen: SidePen, x: number): void {
  for (let i = 0; i < 7; i++) {
    const y = 9.95 - i * 0.34;
    pen.stripe(x - 0.62, x - 0.3, y - 0.07, y + 0.07, LINE);
    pen.stripe(x + 0.1, x + 0.52, y - 0.08, y + 0.08, i < 3 ? '#efe9d6' : LINE);
  }
}

/** One end of a side: the window of the cab, the joint behind it, the door, and the two joints of the roof. */
function cabSide(pen: SidePen, end: 1 | -1): void {
  const X = (d: number): number => L / 2 + end * (BUFFERS - d);
  const at = (points: readonly (readonly [number, number])[]): [number, number][] => points.map(([d, y]) => [X(d), y]);
  const span = (d0: number, d1: number): [number, number] => (end > 0 ? [X(d1), X(d0)] : [X(d0), X(d1)]);
  const seam = shade(CREAM, 0.68);

  // the stripe round the front ends here, and the cream one under it goes on into the body
  pen.poly(at([[0, 11.41], [15.06, 11.41], [14.47, 12.05], [0, 12.05]]), RED);
  pen.fill(...span(15.2, BUFFERS), 7.55, 7.62, shade(RED, 0.72));

  window(pen, at, span);
  for (const [d, wide] of [[15.2, 0.2], [15.72, 0.12], [40.3, 0.26], [40.8, 0.26]]) pen.fill(...span(d - wide / 2, d + wide / 2), SEAM, CROWN, INK);
  pen.fill(...span(15.3, 16), 10.86, SEAM, CREAM);

  // the door, which narrows towards the front above its middle, with a grip in a hollow on either side of it
  for (const [d0, d1] of [[17.36, 18.33], [22.21, 23.2]]) {
    pen.round(...span(d0, d1), 11.5, 17.35, 0.25, shade(CREAM, 0.72));
    pen.fill(...span(d0 + 0.14, d1 - 0.14), 11.62, 17.2, shade(CREAM, 0.6));
  }
  pen.line(at([[22.03, 11.66], [18.62, 11.67], [18.56, 20.53], [19, 21.3], [20.68, 21.38], [21.04, 21.13], [21.94, 17.49], [22.03, 11.66]]), 0.12, seam);
  pen.disc(X(18.98), 16.3, 0.82, shade(CREAM, 0.7));
  pen.fill(...span(18, 18.62), 15.3, 17.3, shade(CREAM, 0.6));
  pen.fill(...span(18.7, 19.5), 16.22, 16.4, BRIGHT);
  pen.round(...span(18.78, 18.98), 12.1, 13, 0.1, shade(CREAM, 0.62));
  // rain is kept off the door and the window by strips of rubber
  pen.line(at([[23.09, 21.25], [22.75, 21.73], [21.98, 21.86], [17.57, 21.79], [17.15, 21.66], [16.82, 21.29]]), 0.14, INK);
  pen.line(at([[15, 21.33], [14.6, 21.77], [14.1, 21.92], [9.9, 21.83], [9.5, 21.68], [9.05, 21.33]]), 0.15, INK);
  // where the engine may be lifted
  pen.line(at([[6.35, 6.74], [7.35, 6.4]]), 0.13, LINE);
  pen.poly(at([[6.15, 6.28], [6.55, 6.28], [6.38, 6.7]]), LINE);
  // steps let into the frame
  for (const [y0, y1] of [[8.77, 9.58], [6.04, 6.89]]) {
    pen.round(...span(18.5, 22.2), y0 - 0.12, y1 + 0.12, 0.3, shade(LINE, 0.8));
    pen.round(...span(18.63, 22.09), y0, y1, 0.22, '#25292b');
  }
  pen.text(end > 0 ? '2' : '1', X(16.65), 11.8, 1, shade(RED, 0.7), 0.6, 'narrow');
}

/** The window of the cab: two panes behind a frame of bright metal. */
function window(pen: SidePen, at: (points: readonly (readonly [number, number])[]) => [number, number][], span: (d0: number, d1: number) => [number, number]): void {
  const frame = [[8.36, 17.8], [14.28, 17.8], [14.3, 21.5], [10.1, 21.5], [9.55, 21.1]] as const;
  const rim = eased(at(frame), 0.55);
  pen.poly(rim, BRIGHT);
  pen.line([...rim, rim[0]], 0.08, shade(CREAM, 0.55));
  pen.glazed(eased(at([[8.7, 18], [11, 18], [11, 21.24], [10, 21.24]]), 0.25), GASKET, 0.12);
  pen.glazed(eased(at([[11.38, 18.02], [14.06, 18.02], [14.1, 21.24], [11.38, 21.24]]), 0.25), INK, 0.24);
  pen.fill(...span(10.98, 11.32), 17.9, 21.4, BRIGHT);
}

/** Both fronts, with the beam below them, seen from in front. */
function face(pen: FacePen): void {
  pen.fill(-FACE, FACE, FOOT, BROW, RED);
  pen.fill(-FACE, FACE, SEAM, BROW, CREAM);
  pen.fill(-FACE, FACE, 11.41, 12.05, RED);
  const rim = eased([[-6.53, 17.79], [6.53, 17.79], [5.95, 21.49], [-5.95, 21.49]], 0.5);
  pen.poly(rim, '#b4b9b9');
  pen.line([...rim, rim[0]], 0.08, shade(CREAM, 0.55));
  for (const s of [-1, 1]) {
    const half = [[0.15, 18.07], [6.2, 18.09], [5.62, 21.19], [0.15, 21.2]] as const;
    pen.glazed(eased(half.map(([x, y]): [number, number] => [s * x, y]), 0.3), INK, 0.12);
  }
  pen.fill(-0.15, 0.15, 17.9, 21.4, BRIGHT);
  // what holds the coupler is let into the nose
  pen.fill(-1.5, 1.5, 5.5, 7.8, '#3a3e40');
  pen.fill(-1.28, 1.28, 6.05, 7.55, '#4b4f51');
  for (const s of [-1, 1]) for (const y of [5.85, 6.35, 6.85, 7.4]) pen.disc(s * 1.36, y, 0.1, '#7a7d7c');
  pen.quiet(-1.5, 1.5, 5.5, 7.8);
}

// ---------------------------------------------------------------------------
// The body

/** Steps in the bow of the nose and round its corners, and all the columns that they make, with the piece of wall behind each corner. */
const STEPS = [4, 7] as const;
const ACROSS = 2 * (STEPS[0] + STEPS[1] + 1);
/** The columns before this one, and as many on the other side, belong to the drawings of the sides. */
const CUT = 6;
/** Where the nose is cut from one side to the other: over the cab from the joint to the brow, as parts of the way, then down to the frame. */
const BACKWARDS = [1, 0.66, 0.42, 0.22, 0.09];
const HEIGHTS = [BROW, 22.3, 21.5, 20.4, 19, CREASE, 15.8, 13.4, 11.1, 9.5, SHELF];

/** The whole nose with the roof of the cab. The column on either side that lies flat against the wall is empty over the brow. */
function nose(): THREE.BufferGeometry {
  const across = (half: [d: number, y: number, a: number][]): Row => [
    ...[...half].reverse().map(([d, y, a]): Row[number] => [BUFFERS - d, y, a]),
    ...half.slice(1).map(([d, y, a]): Row[number] => [BUFFERS - d, y, -a]),
  ];
  const brow = NOSE.line(BROW, ...STEPS);
  const over = BACKWARDS.map((t) =>
    across([...brow.map(([d0, a]): [number, number, number] => {
      const d = d0 + (JOINT - d0) * t;
      return [d, t === 1 ? roofAt(a) : Math.min(NOSE.top(d, a, BROW), roofAt(a)), a];
    }), [JOINT, BROW, NOSE.at(BROW)[2]]]));
  const down = HEIGHTS.map((y) => across([...NOSE.line(y, ...STEPS).map(([d, a]): [number, number, number] => [d, y, a]), [JOINT, y, NOSE.at(y)[2]]]));
  return loft([...over, ...down]);
}

/** The lower end of the nose, which dips behind the beam: at each height how far back it lies, and how far out it meets the beam. */
const CHIN = [[SHELF, 2.33, 3.36], [7.15, 2.43, 3.1], [6.58, 2.64, 2.52], [6.05, 3.02, 0.7]];

function shell(kit: Car, number: string): void {
  const sides = bothSides(L, LOW, CROWN, 16, (pen) => side(pen, number));
  const front = new FacePen(FACE, FOOT, BROW, 26);
  face(front);
  const whole = nose();
  const [over, all] = [BACKWARDS.length, BACKWARDS.length + HEIGHTS.length - 1];
  const sheet = (s: number, solid: THREE.BufferGeometry) => kit.paste(sides[s > 0 ? 0 : 1], papered(solid, onSide(L, LOW, CROWN, s > 0 ? 1 : -1)));
  const facing = (end: 1 | -1, solid: THREE.BufferGeometry) => kit.paste(front.canvas, papered(atEnd(end, solid), onFace(FACE, FOOT, BROW, end)));

  const chin = CHIN.map(([y, back, half]): Row => [1, 0.75, 0.5, 0.25, 0, -0.25, -0.5, -0.75, -1].map((k) => [BUFFERS - (back + (BEAM - back) * k * k), y, half * k]));
  const beam: [number, number][] = [[-7, LOW], [-4.7, LOW], [-4.35, 5.06], [4.35, 5.06], [4.7, LOW], [7, LOW], [7, SHELF], [-7, SHELF]];
  const corner = [[JOINT, FRAME] as const, ...CORNER];
  for (const end of [1, -1] as const) {
    for (const s of [1, -1] as const) {
      const [from, to] = s > 0 ? [0, CUT] : [ACROSS - CUT, ACROSS];
      sheet(s * end, atEnd(end, patch(whole, ACROSS, [over, all], [from, to])));
      sheet(s * end, atEnd(end, patch(whole, ACROSS, [0, over], s > 0 ? [1, ACROSS / 2] : [ACROSS / 2, ACROSS - 1])));
      const foot = [SHELF, LOW].map((y): Row => {
        const row = corner.map(([d, a]): Row[number] => [BUFFERS - d, y, s * a]);
        return s > 0 ? row : row.reverse();
      });
      sheet(s * end, atEnd(end, loft(foot)));
    }
    facing(end, patch(whole, ACROSS, [over, all], [CUT, ACROSS - CUT]));
    facing(end, loft(chin));
    facing(end, facePolygon(beam, BUFFERS - BEAM));
    // the top of the frame, as far as it can be seen round the corners of the nose
    const rim = [...CORNER, ...[...CORNER].reverse().map(([d, a]) => [d, -a] as const)];
    kit.add(RUBY, atEnd(end, loft([rim.map(([, a]): Row[number] => [BUFFERS - JOINT, SHELF, a]), rim.map(([d, a]): Row[number] => [BUFFERS - d, SHELF, a])])));
  }
  const x = BUFFERS - JOINT;
  for (const s of [1, -1] as const) {
    // from the middle of the roof down to the crease, and the wall below that
    for (const line of [ROOF, WALL]) {
      const rows = [-x, x].map((at): Row => {
        const row = line.map(([half, y]): Row[number] => [at, y, s * half]);
        return s > 0 ? row : row.reverse();
      });
      sheet(s, loft(rows));
    }
    sheet(s, wallOf([[-x, LOW], [x, LOW], [x, SHELF], [-x, SHELF]], FRAME, s));
  }
  kit.add(M.dark, box(L - 16, 0.3, 2 * FRAME - 0.3, 0, LOW + 0.2, 0), ...[-1, 1].map((e) => box(8.2, 0.3, 13.8, e * (L / 2 - 4.2), LOW + 0.2, 0)));
}

// ---------------------------------------------------------------------------
// What stands out from the front, and what hangs under its beam

function front(kit: Car, end: 1 | -1, number: string): void {
  const at = placeAt(end);
  /** A place on the nose, `off` in front of it. */
  const on = (a: number, y: number, off = 0): Point => at(NOSE.back(y, a) - off, y, a);
  lamps(kit, at, end);
  plate(kit, end, number);
  wipers(kit, on);

  const bent = (from: Point, to: Point, out: (p: Point) => Point, thick: number): THREE.BufferGeometry[] => pipe([from, out(from), out(to), to], thick);
  const forwards = (p: Point): Point => [p[0] + end * 0.6, p[1], p[2]];
  kit.add(SKIN, ...bent(on(3.79, 16.07), on(4.76, 14.86), forwards, 0.24));
  kit.add(RUBY, ...bent(on(6.3, 10.93), on(7.6, 10.93), (p) => [p[0] + end * 0.35, p[1], p[2] + end * 0.45], 0.24));
  kit.add(GREY, box(0.6, 0.85, 0.66, ...on(1.7, 16.55, 0.16)));
  beamGear(kit, at);
}

/** Three lamps in rings of bright metal. The lower two stand in tubes that turn outwards and vanish in the corners of the nose. They show red as well. */
function lamps(kit: Car, at: Place, end: 1 | -1): void {
  const [head, tail] = end > 0 ? (['head', 'tail'] as const) : (['rear-head', 'rear-tail'] as const);
  for (const [d, y, a, tube] of [[2.7, 16.53, 0, 1.4], [3.27, 9.97, -5.44, 1.2], [3.27, 9.97, 5.44, 1.2]]) {
    kit.add(y > SEAM ? SKIN : RUBY, rod(0.78, tube, 'x', ...at(d + 0.25 + tube / 2, y, a), 20));
    if (a) kit.add(RUBY, rod(0.82, 3.4, 'x', 0, 0, 0, 20).rotateY(Math.sign(a) * 0.35).translate(...at(5.15, y, a * 1.1)));
    kit.add(CHROME, ring(0.54, 0.75, 0.34, 0, 0, 0).rotateY(Math.PI / 2).translate(...at(d + 0.13, y, a)));
    kit.lamp(head, 0.57, ...at(d + 0.2, y, a));
    if (a) kit.lens(tail, rod(0.53, 0.1, 'x', ...at(d - 0.02, y, a), 20), true);
  }
}

/** The number is on a plate that is bent like the nose. */
function plate(kit: Car, end: 1 | -1, number: string): void {
  const [y0, y1] = [9.36, 10.69];
  const outline = (y: number): [number, number][] => {
    const line = (steps: number[], off: number) => steps.map((a): [number, number] => [BUFFERS - NOSE.back(y, a) + off, a]);
    return [...line([2.2, 1.1, 0, -1.1, -2.2], 0.15), ...line([-2.2, 0, 2.2], -0.2)];
  };
  const pen = new FacePen(2.2, y0, y1, 26);
  pen.fill(-2.2, 2.2, y0, y1, shade(RED, 0.92));
  pen.seam(-2.1, 2.1, y0 + 0.1, y1 - 0.1, shade(RED, 0.55), 0.09);
  pen.text(number, 0, 9.86, 1.16, '#ece6d6', 3.9, 'narrow');
  kit.paste(pen.canvas, papered(atEnd(end, tapered(outline(y0), outline(y1), y0, y1)), onFace(2.2, y0, y1, end)));
}

function wipers(kit: Car, on: (a: number, y: number, off?: number) => Point): void {
  for (const [pivot, elbow, top, foot] of [
    [[3, 17], [1.1, 19.45], [0.98, 20.74], [0.61, 18.07]],
    [[-2.75, 17], [-3.86, 19.4], [-4.64, 20.29], [-2.96, 18.42]],
  ] as const) {
    kit.add(WIPER, rod(0.24, 0.5, 'x', ...on(pivot[0], pivot[1], 0.1), 10), bar(on(pivot[0], pivot[1], 0.3), on(elbow[0], elbow[1], 0.26), 0.2));
    const middle = [(top[0] + foot[0]) / 2, (top[1] + foot[1]) / 2] as const;
    kit.add(WIPER, ...pipe([on(top[0], top[1], 0.12), on(middle[0], middle[1], 0.13), on(foot[0], foot[1], 0.12)], 0.17));
  }
}

/** The buffers, the screw coupling, the hoses and sockets, and the step at the corner on the right. */
function beamGear(kit: Car, at: Place): void {
  for (const s of [-1, 1]) {
    const a = s * 5.44;
    kit.add(IRON, rod(1.4, 0.3, 'x', ...at(0.15, 6.55, a), 24), rod(0.72, 1.5, 'x', ...at(1, 6.55, a), 16), rod(0.9, 1.5, 'x', ...at(2.2, 6.55, a), 16));
    kit.add(IRON, box(0.2, 1.7, 3.2, ...at(2.95, 6.6, s * 5.5)));
    kit.add(RUBY, box(2.1, 0.14, 3.3, ...at(2.02, 7.78, s * 5.5)));
    for (const [out, y] of [[4.1, 5.2], [3, 5.25]]) {
      kit.add(M.black, rod(0.26, 0.8, 'x', ...at(2.7, y, s * out), 8), rod(0.3, 0.5, 'y', ...at(2.4, y, s * out), 8));
      kit.add(RUBBER, ...hose(at(2.35, y, s * out), at(0.6, 3.6, s * (out + 0.1)), at(2.7, 2.3, s * (out + 0.35)), 0.36));
    }
    // sockets for the cables of a train, on brackets
    kit.add(GREY, box(0.7, 0.9, 0.95, ...at(2.5, 4.45, s * 5.62)), ...pipe([at(2.4, 4.05, s * 5.2), at(2.2, 3.15, s * 5.2)], 0.14), ...pipe([at(2.4, 4.05, s * 6.04), at(2.2, 3.15, s * 6.04)], 0.14));
    kit.add(RUBY, box(0.16, 0.18, 1, ...at(2.2, 3.12, s * 5.62)));
    kit.add(IRON, box(0.5, 0.75, 0.5, ...at(2.7, 5.15, s * 5.62)));
    // a guard that clears the rail
    kit.add(IRON, tapered(corners(at, 8.55, s, 0.5), corners(at, 8.95, s, 0.8), 0.8, 5.5));
  }
  coupling(kit, at);
  for (const d of [1.35, 3.45]) kit.add(IRON, box(0.16, 2.6, 0.9, ...at(d, 4.4, 7.65)));
  kit.add(IRON, box(2.4, 0.2, 1.1, ...at(2.4, 5.5, 7.65)));
  for (const y of [4.95, 3.17]) kit.add(TREAD, box(1.94, 0.16, 1, ...at(2.4, y, 7.7)));
  // the middle of the beam goes on downwards as a black plate, and another hangs in front of the track
  kit.add(paint('#4c5154'), box(1.4, 2.2, 6.6, ...at(4.1, 4.05, 0)), box(0.4, 1.2, 4.4, ...at(3.9, 2.7, 0)));
}

/** Seen from above, a thick plate over a rail, as (x, z). */
const corners = (at: Place, d: number, s: number, half: number): [number, number][] =>
  ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([p, q]): [number, number] => {
    const [x, , z] = at(d + p * half, 0, s * 4.7 + q * 0.2);
    return [x, z];
  });

function coupling(kit: Car, at: Place): void {
  // the hook, with the links hanging from it: their screw, and the bow that lies over the hook of the next vehicle
  kit.add(IRON, box(1.6, 0.7, 0.5, ...at(2, 6.3, 0)), box(0.45, 1.15, 0.5, ...at(1.1, 6.6, 0)), box(0.4, 0.8, 1.6, ...at(2.7, 6.3, 0)));
  for (const a of [-0.42, 0.42]) kit.add(M.steel, bar(at(1.5, 6.2, a), at(1.7, 4.55, a), 0.2), bar(at(1.75, 4.5, a), at(2.1, 3.5, a), 0.24));
  kit.add(IRON, rod(0.24, 1.8, 'z', ...at(1.72, 4.52, 0), 10), rod(0.2, 1.05, 'z', ...at(2.1, 3.45, 0), 8), rod(0.17, 1.2, 'z', ...at(1.5, 6.25, 0), 8));
}

/** The grips beside the doors, and the rails below them. */
function rails(kit: Car): void {
  for (const end of [1, -1] as const) {
    const at = placeAt(end);
    for (const s of [-1, 1]) {
      for (const d of [17.85, 22.7]) kit.add(CHROME, box(0.26, 5.3, 0.3, ...at(d, 14.4, s * 9.3)));
      for (const d of [18.17, 22.7]) kit.add(CHROME, ...pipe([at(d, 7.72, s * 9.15), at(d, 7.95, s * 9.52), at(d, 10.65, s * 9.55), at(d, 10.88, s * 9.18)], 0.24));
    }
  }
}

/** A number as a computer wants it: its last figure is worked out from the others. */
export function checked(number: string): string {
  const sum = [...number.replace(/\D/g, '')].reverse().reduce((all, digit, i) => all + (i % 2 ? +digit : Math.floor(+digit / 5) + ((2 * +digit) % 10)), 0);
  return `${number}-${(10 - (sum % 10)) % 10}`;
}

export function br103(livery: Livery): Car {
  const kit = new Car();
  const number = checked(`103 ${livery.number}`);
  shell(kit, number);
  rails(kit);
  for (const end of [1, -1] as const) front(kit, end, number);
  roofGear(kit, placeAt);
  belly(kit, placeAt);
  return kit;
}
