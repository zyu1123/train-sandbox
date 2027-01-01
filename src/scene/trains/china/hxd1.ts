import type * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { type Assembly, bar, box, rod, shade } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { type BogieStyle, Car, FacePen, GASKET, M, type SidePen, bothSides, loft, slab, slabUp } from '../kit';
import { emblem, hexie, numbered } from './hexie';
import { type Arm, type Edge, type Place, faceOf, hose, knuckle, onFace, onSide, papered, pipe, ribbed, singleArm, stretched, wallOf } from './modern';
import { type Spot, coil, damper } from './shaoshan';

/**
 * One half of an HXD1 of the first batch, after 0016 of the Hudong depot, which works the Datong–Qinhuangdao line.
 * Its shape is measured from photographs of 0016, 0026, 0151, 0218 and 0290, whose cameras were worked out together.
 * d is the distance back from the knee of the face, a the one to the engine's right.
 */
const L = 108.95;
/** Where the walls end, and the frame begins that the two halves lean against each other with. */
const END = 108.2;
const HALF = 9.71;
/** Heights: the lower edge of the sill (under the cab it hangs a little lower), its upper edge, the top of the walls, the roof. */
const LOW = 6.47;
const FOOT = 6.82;
const SILL = 8.94;
const WALL = 22.44;
const TOP = 25.6;
const FLAT = 7.63;
/** The knee of the face, half the width of the drawing of it, and where it stops above the buffer beam. */
const KNEE = 13.44;
const FACE = 7.7;
const CHIN = 9.45;
/** The fold beside the door of the cab: behind it the walls and the slopes above them are straight, before it they are drawn in a little. */
const FOLD = 10.9;

/** The seam along the slope, as parts of its height. */
const SEAM = [0.53, 0.55];

const BLUE = '#33609c';
const PALE = '#ccd1d3';
const GREY = '#5f6970';
const SLATE = '#484d58';
const CHALK = '#c0c5c1';
const RED = '#c33a4b';
const WHITE = '#eeebe0';
const BLACK = '#262b30';

const ROOF = paint('#929b9e');
const RIM = paint('#6d767b');
const RUST = paint('#ae625b');
const CREAM = paint('#c6c1b1');
const GEAR = paint('#51575c');
const CAGE = paint('#3f454a');
const GLAZE = paint('#7a3f38', 'bare');
const FRAME = paint('#a5463f');
const BEAM = paint('#838276');
const DUST = paint('#7f817c');
const DARK = paint('#5f5f5c');
const LEDGE = paint('#a3a296');
const RAIL = paint('#454a50', 'bare');
const GRIP = paint(shade(BLUE, 1.25), 'bare');
const TUBE = paint('#747a80', 'bare');

const CASTING = paint('#8a867f');
const LID = paint('#a09c94');
const BOX = paint('#80868a');
const DIM = paint('#6c6964');
const HOSE = paint('#74787a');
const CABLE = paint('#bfb8a2', 'bare');
const SOOT = paint('#565b5e');
const SLEEVE = paint('#a3bcc6');
const SHAFT = paint('#5f7f90');

/** The radius of the wheels, and how far their axles are from the pivot. */
const WHEEL = 3.906;
const AXLE = 8.75;
const TRUCK = { base: 2 * AXLE, wheel: WHEEL, frame: 'none', wheels: ['#c4bfb3', '#5d6267', '#4a4e52'] } as const;

/** The bogie under the cab, and the other one of each half: they differ in what stands beside their outer axles. */
export const BOGIE_HXD1: BogieStyle = { ...TRUCK, own: (kit) => truck(kit, true) };
export const REAR_HXD1: BogieStyle = { ...TRUCK, own: (kit) => truck(kit, false) };

const EDGES: Edge[] = [
  [LOW, 1.1, 7.1, 4.55, 9.35],
  [7, 1.06, 7.1, 4.38, 9.35],
  [8, 0.89, 7.04, 4.05, 9.33],
  [9, 0.67, 7, 3.8, 9.3],
  [CHIN, 0.57, 6.98, 3.7, 9.3],
  [10, 0.46, 6.97, 3.59, 9.29],
  [11, 0.32, 6.96, 3.4, 9.28],
  [12, 0.19, 6.95, 3.25, 9.26],
  [12.9, 0.1, 6.93, 3.14, 9.23],
  [13.6, 0.08, 6.92, 3.09, 9.22],
  [14.07, 0.09, 6.92, 3.11, 9.23],
  [14.8, 0.17, 6.93, 3.27, 9.25],
  [16.2, 0.5, 6.96, 3.76, 9.3],
  [17.9, 1.13, 7.05, 4.42, 9.37],
  [19, 1.57, 7.1, 4.94, 9.42],
  [20.2, 2.13, 7.17, 5.56, 9.49],
  [21.3, 2.68, 7.23, 6.2, 9.57],
  [WALL, 3.33, 7.3, 6.9, 9.66],
  [23, 3.6, 7.35, 6.84],
  [23.6, 3.95, 7.41, 6.89],
  [24, 4.3, 7.48, 6.92],
  [24.4, 4.65, 7.5, 6.96],
  [24.8, 5.1, 7.53, 6.99],
  [25.03, 5.4, 7.55, 7],
  [25.25, 5.9, 7.57, 7.02],
  [25.4, 6.4, 7.59, 7.03],
  [TOP, 7.02, 7.61, 7.05],
];

/** How far out the body reaches at a height: straight up to the crease, then leaning in towards the roof. */
const wideAt = (y: number): number => HALF - (Math.max(y - WALL, 0) * (HALF - FLAT)) / (TOP - WALL);

const at: Place = (d, y, a) => [L / 2 - d, y, a];

function side(pen: SidePen, number: string, half: 'A' | 'B'): void {
  const span = (d0: number, d1: number): [number, number] => [L - d1, L - d0];
  /** Where something begins for its reader: the two sides have their fronts at different hands. */
  const from = (left: number, right: number): number => (pen.far ? left : L - right);
  pen.fill(0, L, LOW, TOP, BLUE);
  pen.poly([[32.8, SILL], [38.75, WALL], [92.5, WALL], [98.5, SILL]].map(([d, y]): [number, number] => [L - d, y]), PALE);
  pen.modelling(0.08);
  pen.fill(0, L, LOW, SILL, GREY);
  pen.fill(0, L - 5, SILL - 0.05, SILL + 0.09, shade(GREY, 0.4));
  const [seam, top] = SEAM.map((part) => WALL + part * (TOP - WALL));
  pen.fill(...span(6, FOLD), seam, top, shade(BLUE, 0.7));
  // the corner of the cab is cut off at too blunt an angle for the pen to find its edge by itself
  pen.line(EDGES.map(([y, , , edge]): [number, number] => [L - edge, y]), 0.14, '#2d3644');
  const sign = from(48.9, 81.65);
  hexie(pen, '和', sign, sign + 7.35, 12.5, 17.6, RED);
  hexie(pen, '谐', sign + 9.2, sign + 17.1, 12.5, 17.6, RED);
  numbered(pen, { digits: `1${number}`, letters: [sign + 17.55, sign + 20.2, 1.65], d: [sign + 20.6, sign + 21.2, 0.85], number: [sign + 21.9, sign + 32.6, 2.55] }, 12.5, '#94525a');
  pen.quiet(...(pen.far ? [L - sign - 32.4, L - sign] : [sign, sign + 32.4]) as [number, number], 12.4, 17.7);
  cabSide(pen, number, half, span, from(5.29, 10.05));
  sill(pen, span);
}

type Span = (d0: number, d1: number) => [number, number];

/** The driver's window, the door behind it, and what is written there. */
function cabSide(pen: SidePen, number: string, half: 'A' | 'B', span: Span, sign: number): void {
  pen.round(...span(6.68, 10.68), 17.5, 21.38, 0.65, '#36342f');
  pen.pane(...span(7.02, 10.36), 17.85, 21.1, 0.45, GASKET, 0);
  pen.line([[11.55, 10.6], [11.55, 21.4], [11.8, 21.6], [15.3, 21.6], [15.65, 21.2], [15.65, 10.6], [11.55, 10.6]].map(([d, y]): [number, number] => [L - d, y]), 0.12, shade(BLUE, 0.45));
  // the two locks, each with its handle above it
  for (const y of [13.05, 16.6]) {
    pen.fill(...span(12, 12.32), y - 1.1, y + 0.15, '#aeb2b0');
    pen.fill(...span(12.27, 12.5), y - 0.1, y + 1.1, '#c3c7c8');
  }
  numbered(pen, { digits: `1${number}`, letters: [sign, sign + 1.16, 0.72], d: [sign + 1.18, sign + 1.48, 0.42], number: [sign + 1.72, sign + 4.32, 0.8] }, 16.05, RED);
  const last = sign + 4.6;
  pen.text(half, pen.far ? L - last : last, 16.27, 0.68, RED, 0.34, 'song');
  pen.text('太局湖段', L - 7.88, 14.2, 1.08, RED, 4.18, 'song');
}

/** The grey sill: holes to lift it by, a step let into it, its power and small notices. */
function sill(pen: SidePen, span: Span): void {
  const hollow = '#2c3135';
  for (const d of [9.67, 22.4, 85.2, 97.7]) {
    pen.disc(L - d, 7.98, 0.62, shade(GREY, 1.22));
    pen.disc(L - d, 8.02, 0.47, hollow);
  }
  pen.round(...span(12.05, 15.3), 7.3, 8.65, 0.6, shade(GREY, 1.2));
  pen.round(...span(12.2, 15.15), 7.5, 8.55, 0.5, hollow);
  pen.fill(...span(12.6, 14.8), 7.5, 7.75, '#8f938f');
  pen.text('9600kw', L - 19, 7.95, 0.95, WHITE, 3.6, 'hei');
  for (const [d, wide, y, tall] of [[8.3, 0.55, 7.2, 0.45], [21.05, 0.4, 7.05, 0.75], [23.85, 0.16, 7.05, 1], [83.7, 0.16, 7.05, 1], [86.5, 0.4, 7.05, 0.75], [96.7, 0.5, 7.2, 0.45]]) {
    pen.stripe(...span(d - wide / 2, d + wide / 2), y, y + tall, '#d9d7cc');
  }
}

function face(pen: FacePen, number: string): void {
  pen.fill(-FACE, FACE, CHIN, KNEE, CHALK);
  pen.fill(-FACE, FACE, KNEE, TOP, SLATE);
  for (const s of [-1, 1]) {
    const span: Span = (x0, x1) => (s < 0 ? [-x1, -x0] : [x0, x1]);
    pen.round(...span(0.45, 6.78), 16.67, 22.11, 0.25, BLACK);
    pen.pane(...span(0.74, 6.5), 16.95, 21.78, 0.12, GASKET, 0);
    // a marker and a tail lamp behind one glass, screwed on in a frame
    pen.round(...span(3.41, 6.63), 10.39, 12.1, 0.32, shade(CHALK, 0.5));
    pen.round(...span(3.5, 6.54), 10.48, 12.01, 0.26, shade(CHALK, 1.08));
    pen.fill(...span(3.63, 6.42), 10.62, 11.87, '#77736d');
    pen.fill(...span(3.7, 4.98), 10.69, 11.8, '#b4544f');
    pen.fill(...span(5.06, 6.35), 10.69, 11.8, '#dcd8ca');
  }
  pen.round(-1.7, 1.7, 22.61, 24.45, 0.15, BLACK);
  pen.fill(-1.43, 1.43, 22.8, 24.18, '#c9c6b9');
  emblem(pen, 14.56, 0.86, '#dcdcd4');
  hexie(pen, '和', -1.69, -0.28, 11.94, 12.92, RED);
  hexie(pen, '谐', 0.28, 1.75, 11.94, 12.92, RED);
  numbered(pen, { digits: `1${number}`, letters: [-2.16, -1.21, 0.65], d: [-1.02, -0.69, 0.45], number: [-0.55, 2.36, 0.65] }, 10.97, '#a8434c');
  pen.quiet(-2.2, 2.3, 10.9, 13);
  pen.fill(-2.68, 2.66, 9.48, 10.02, '#8c8d86');
  pen.fill(-2.55, 2.9, 9.98, 10.2, '#5d5d55');
  for (const [x0, x1] of [[-2.62, -1.24], [-1.14, 1.05], [1.15, 2.6]]) pen.fill(x0, x1, 9.52, 9.97, '#b4b5ac');
}

/** What is let into the slope above the walls: a pair of screens, a row of open slats, or a cover painted like the slope. */
type Panel = readonly [d0: number, d1: number, kind: 'screen' | 'slats' | 'cover'];
const LEFT: Panel[] = [[19, 31.6, 'screen'], [75.9, 88.4, 'screen']];
const RIGHT: Panel[] = [[18.3, 31, 'screen'], [31.2, 38, 'cover'], [60.8, 72.7, 'slats'], [75.7, 88, 'screen'], [90.8, 97.7, 'cover']];

/** The slope from the crease up to the roof, `high` along it; X tells where on the drawing a distance d is. */
function slope(pen: FacePen, X: (d: number) => number, panels: Panel[]): void {
  const high = pen.high;
  const span = (d0: number, d1: number): [number, number] => (X(d0) < X(d1) ? [X(d0), X(d1)] : [X(d1), X(d0)]);
  pen.fill(...span(FOLD, END), 0, high, BLUE);
  pen.fill(...span(FOLD, END), high * SEAM[0], high * SEAM[1], shade(BLUE, 0.7));
  for (const [d0, d1, kind] of panels) {
    const y0 = high * 0.07;
    const y1 = high * 0.8;
    const middle = (d0 + d1) / 2;
    pen.fill(...span(d0, d1), y0, y1, kind === 'cover' ? shade(BLUE, 1.1) : shade(BLUE, 1.28));
    pen.fill(...span(d0, d1), y0 - 0.02, y0 + 0.13, BLACK);
    pen.fill(...span(d0, d1), y1 - 0.02, y1 + 0.09, BLACK);
    if (kind === 'cover') continue;
    for (const [e0, e1] of [[d0 + 0.3, middle - 0.18], [middle + 0.18, d1 - 0.3]]) {
      if (kind === 'slats') pen.louvre(...span(e0, e1), y0 + 0.3, y1 - 0.2, 7, BLACK, '#7f868b');
      else pen.fill(...span(e0, e1), y0 + 0.3, y1 - 0.2, '#50565f');
    }
  }
}

/** The body: walls, corners, face, slopes and roof, and the frame at the end where the other half begins. */
function shell(kit: Car, number: string, half: 'A' | 'B'): void {
  const outline = [[END, WALL], [END, FOOT], [12.2, FOOT], [12.2, LOW], [FOLD, LOW], [FOLD, WALL]].map(([d, y]): [number, number] => [L / 2 - d, y]);
  const middle = (FOLD + END) / 2;
  const high = Math.hypot(TOP - WALL, HALF - FLAT);
  const sides = bothSides(L, LOW, TOP, 14, (pen) => side(pen, number, half));
  ([1, -1] as const).forEach((s, i) => {
    const on = onSide(L, LOW, TOP, s);
    /** A row of points from the outside inwards, put in the order that a loft wants. */
    const row = (points: [number, number, number][]): [number, number, number][] => (s > 0 ? points : points.reverse());
    const corner = [...EDGES].reverse().map(([y, back, half, edge, wide = wideAt(y)]) =>
      row([at(FOLD, y, s * wideAt(y)), at(edge, y, s * wide), at(back, y, s * half)]));
    for (const surface of [wallOf(outline, HALF, s), loft(corner, 0.45)]) kit.paste(sides[i], papered(surface, on));
    const pen = new FacePen((END - FOLD) / 2, 0, high, 14);
    slope(pen, (d) => s * (middle - d), s > 0 ? RIGHT : LEFT);
    const rows = [END, FOLD].map((d) => row([at(d, WALL, s * HALF), at(d, TOP, s * FLAT)]));
    kit.paste(pen.canvas, papered(loft(rows), (x, y) => [0.5 + (s * (x - L / 2 + middle)) / (END - FOLD), (y - WALL) / (TOP - WALL)]));
  });
  const pen = new FacePen(FACE, CHIN, TOP, 28);
  face(pen, number);
  kit.paste(pen.canvas, papered(faceOf(EDGES.filter(([y]) => y >= CHIN), L), onFace(FACE, CHIN, TOP, 1)));
  const plate = (coat: Paint, d0: number, d1: number, y = TOP): void => {
    kit.add(coat, loft([d1, d0].map((d) => [at(d, y, FLAT), at(d, y, -FLAT)])));
  };
  plate(ROOF, 7.02, 76.4);
  plate(RUST, 76.4, 102.8);
  plate(ROOF, 102.8, END);
  for (const d of [17.3, 32.7, 54.2]) kit.add(RIM, box(0.14, 0.06, 15, ...at(d, TOP + 0.02, 0)));
  for (const s of [-1, 1]) {
    kit.add(RIM, box(END - 9, 0.16, 0.2, ...at((END + 9) / 2, TOP + 0.05, s * 7.45)));
    // eyes to lift the hatches by
    for (const d of [21.5, 31.1, 37.1, 44.3, 61.8, 74]) if (s > 0 || d < 57) kit.add(DUST, rod(0.32, 0.18, 'z', ...at(d, TOP + 0.3, s * 6.4), 10));
  }
  const section = [[FLAT, TOP], [HALF, WALL], [HALF, FOOT]].map(([z, y]) => [z - 0.03, y - (y === FOOT ? 0 : 0.03)] as const);
  kit.add(CREAM, stretched([...section, ...[...section].reverse().map(([z, y]) => [-z, y] as const)], -L / 2, L / 2 - END));
  // the gangway reaches into the other half, so that no gap opens on curves
  kit.add(M.bellows, box(2.6, 15.8, 12.4, -L / 2 - 0.9, 15.6, 0));
}

/** The lamps, wipers and rails on the face, and the camera beside the badge. */
function front(kit: Car): void {
  const tilt = 0.62;
  for (const s of [-1, 1]) {
    kit.lens('head', rod(0.48, 0.3, 'x', 0, 0, 0, 20).rotateZ(tilt).translate(...at(3.92, 23.5, s * 0.7)));
    kit.lamp('head', 0.5, ...at(0.22, 11.25, s * 5.7)).lamp('tail', 0.5, ...at(0.22, 11.25, s * 4.34));
    kit.add(M.grille, rod(0.32, 0.5, 'x', ...at(0.15, 15.5, s * 3.62), 12));
    kit.add(RAIL, bar(at(0.05, 15.5, s * 3.62), at(1.4, 19.24, s * 0.6), 0.24), bar(at(0.5, 17, s * 0.56), at(2.45, 21.4, s * 0.52), 0.17));
    kit.add(RAIL, ...pipe([at(0, 15.5, s * 3.62), at(-0.15, 15.45, s * 4.4), at(-0.15, 15.06, s * 5.13)], 0.2));
    kit.add(GRIP, ...pipe([at(2.35, 16.85, s * 8.15), at(1.95, 16.65, s * 8.35), at(1.34, 14.1, s * 8.37), at(1.75, 10.6, s * 8.4), at(2.05, 10.15, s * 8.1)], 0.2));
  }
  for (const [a0, a1] of [[6.6, 4.8], [2.4, -2.4], [-4.8, -6.6]]) {
    kit.add(TUBE, ...pipe([at(0.45, 15.85, a0), at(-0.05, 15.85, a0 - 0.2), at(-0.05, 15.85, a1 + 0.2), at(0.45, 15.85, a1)], 0.22));
  }
  kit.add(M.grille, box(0.4, 0.4, 0.4, ...at(-0.05, 14.1, 3.85)), rod(0.38, 0.45, 'y', ...at(-0.2, 13.75, 3.8), 10, 0.22));
  kit.add(paint('#dddcd1'), box(1, 0.28, 5.47, ...at(-0.05, 10.29, -0.18)));
}

/** Below the face: the buffer beam set back under it, the shunter's steps, the coupler with its hoses, and the plough. */
function under(kit: Car): void {
  kit.add(BEAM, box(3, 2.78, 14.1, ...at(2.75, 8.07, 0)));
  kit.add(BEAM, box(0.5, 2.3, 4.8, ...at(1, 6.1, 0.2)), box(3, 1.5, 1.5, ...at(0.4, 5.6, 0)), box(0.7, 0.8, 3.4, ...at(0.55, 6.85, 0.2)));
  knuckle(kit, L / 2 + 3, 1, 5.6);
  for (const s of [-1, 1]) {
    kit.add(DUST, box(1.3, 0.5, 3.2, ...at(0.7, 8.12, s * 4.9)));
    for (const a of [3.6, 5.8]) kit.add(DUST, box(0.9, 1.2, 0.22, ...at(0.75, 8.9, s * a)));
    kit.add(BEAM, box(0.2, 1.5, 0.45, ...at(0.9, 6.4, s * 4.5)), slabUp([[-0.9, 5.4], [-0.9, 5.9], [-0.7, 5.9], [-0.7, 5.4]].map(([d, y]): [number, number] => [L / 2 + d, y]), 1.1, s * 3.8));
    corner(kit, s);
  }
  kit.add(M.grille, box(0.3, 5, 14.6, ...at(4.6, 4.2, 0)));
  // the hoses, each on its pipe out of the beam
  for (const [y, a, drop, cock] of [[5.6, 4.5, 3.3, '#d8a92f'], [5.5, 2.95, 3.1, WHITE], [5.5, -2.85, 3.1, '#b03a34'], [5.6, -4.3, 3.3, '#d8a92f']] as const) {
    hose(kit, at, -0.5, y, a, drop, paint(cock));
    kit.add(M.black, rod(0.2, 1.6, 'x', ...at(0, y, a), 8));
  }
  plough(kit);
}

/** The steps at a corner, set aslant like it: under each of two ledges, of which the lower one stands out, is a hole for the boot. */
function corner(kit: Car, s: number): void {
  const step = (coat: Paint, out: number, y0: number, y1: number): void => {
    const [d, a] = [-0.64 * out, 0.77 * out];
    kit.add(coat, slab([[d, 7.5 + a], [1.65 + d, 8.85 + a], [2.1, 8.4], [0.4, 7]].map(([back, wide]) => [L / 2 - back, s * wide] as const), y0, y1));
  };
  const upright = (coat: Paint, thick: number, a: number, points: [number, number][]): void => {
    kit.add(coat, slabUp(points.map(([d, y]): [number, number] => [L / 2 - d, y]), thick / 2, s * a));
  };
  kit.add(BEAM, slab([[0, 6.3], [0, 7.5], [1.65, 8.85], [4, 8.85], [4, 6.3]].map(([d, a]) => [L / 2 - d, s * a] as const), 2.25, 6.42));
  step(LEDGE, 0.16, 5.68, 5.95);
  step(M.grille, 0.03, 4.95, 5.68);
  step(LEDGE, 1.1, 3.1, 3.38);
  step(M.grille, 0.03, 2.25, 3.1);
  step(DARK, 0.2, 1.25, 2.25);
  upright(DUST, 0.3, 8.75, [[1.7, 1.1], [2.7, 1.4], [4, 2.25], [4.7, 3.6], [4.7, 4.1], [4.1, 6.5], [3.6, 6.5], [1.7, 5.8]]);
  upright(LEDGE, 0.12, 8.75, [[3.95, 1.9], [5.2, 2.2], [7.5, 4.5], [7.5, 5.5], [8, 6.35], [4.4, 6.35], [4.9, 3.7]]);
  kit.add(M.grille, box(0.95, 0.6, 0.02, ...at(6.2, 5.15, s * 8.82)));
}

/** A blade bent back a little on both sides of the middle, black with yellow bars, and the plate above it that leans back. */
function plough(kit: Car): void {
  const [low, high] = [0.68, 1.97];
  const half = 7;
  const pen = new FacePen(half, low, high, 24);
  pen.fill(-half, half, low, high, '#33383c');
  for (const s of [-1, 1]) {
    for (const [foot, top] of [[4.55, 5.3], [1.57, 2.36]]) pen.poly([[s * foot, low], [s * (foot + 1.49), low], [s * (top + 1.5), high], [s * top, high]], '#d9ab30');
    pen.poly([[s * 0.04, low], [s * 0.1, low], [s * 0.85, high], [s * 0.04, high]], '#d9ab30');
  }
  const across = (y: number, a: number, middle: number, end: number, rise = 0): [number, number, number][] => [at(end, y + rise, a), at(middle, y, 0), at(end, y + rise, -a)];
  const rows = [across(high, half, 1.5, 2.7), across(low, half, 1.1, 2.2)];
  for (const seen of [rows, [rows[1], rows[0]]]) {
    kit.paste(pen.canvas, papered(loft(seen), (_x, y, z) => [0.5 - z / (2 * half), (y - low) / (high - low)]));
  }
  kit.add(DUST, loft([across(2.95, 5.6, 2.3, 4.4, 0.45), across(high, 6.6, 1.5, 2.6)]));
}

/** A stub aerial on its post, with a disc round it. */
function aerial(kit: Car, d: number, a: number, top: number, disc = 1.15): void {
  kit.add(GEAR, rod(0.2, top - TOP, 'y', ...at(d, (top + TOP) / 2, a), 8), rod(disc, 0.1, 'y', ...at(d, top - 0.78, a), 16));
}

/** The cooler of the cab: a plain box with a fan on it, and behind it one with louvres that leans outwards. */
function cooler(kit: Car): void {
  const crate = (d0: number, d1: number, foot: number, y0: number, lean: number, y1: number): THREE.BufferGeometry =>
    stretched([[-2.8, y0], [-2.8, y1], [-lean, y1], [-foot, y0]], L / 2 - d1, L / 2 - d0);
  kit.add(CAGE, crate(58.5, 65.4, 7.1, TOP, 7.25, 27.7), crate(65.7, 75.4, 6.8, 25.85, 7.35, 28.85));
  kit.add(GEAR, box(5.6, 0.3, 4, ...at(61.7, 28.2, -5)), ...[59.3, 64.1].map((d) => box(0.3, 0.6, 3.6, ...at(d, 27.9, -5))));
  kit.add(M.grille, box(8.8, 0.06, 3.7, ...at(70.55, 28.87, -5.05)));
  kit.add(GEAR, ...[67.6, 70.55, 73.5].map((d) => box(0.25, 0.12, 4.1, ...at(d, 28.92, -5.05))));
  const pen = new FacePen(4.85, 0, 3, 16);
  pen.fill(-4.85, 4.85, 0, 3, '#474d52');
  for (let i = 0; i < 4; i++) pen.louvre(-4.55 + i * 2.3, -2.35 + i * 2.3, 0.35, 2.75, 6, '#262a2e', '#4d5358');
  kit.paste(pen.canvas, papered(loft([75.4, 65.7].map((d) => [at(d, 28.85, -7.39), at(d, 25.85, -6.84)])), (x, y) => [(L / 2 - x - 65.7) / 9.7, (y - 25.85) / 3]));
}

const FOLDED: Arm = { shaft: [79.9, 28.55], knee: [71, 28.95], head: [85.6, 29.7], half: 6.1 };
const RAISED: Arm = { shaft: [79.9, 28.55], knee: [72.2, 33.3], head: [86.2, 35.4], half: 6.1 };

/** The pantograph on its red frame with three insulators, and the bellows that lifts it. */
function pantograph(kit: Car, raised: boolean): void {
  const feet: [number, number][] = [[78.3, 0], [88.4, 4.8], [88.8, -4.2]];
  for (const [d, a] of [...feet, [93.4, 2.4]]) kit.add(GLAZE, ...ribbed(L / 2 - d, TOP, 27.4, a, 0.85, 5));
  feet.forEach(([d, a], i) => {
    const [e, b] = feet[(i + 1) % 3];
    kit.add(FRAME, bar(at(d, 27.65, a), at(e, 27.65, b), 0.5));
  });
  kit.add(FRAME, bar(at(88.4, 27.65, 2.4), at(94.8, 27.55, 2.4), 0.4), box(3.4, 0.7, 2.6, ...at(80.3, 28, 0)));
  kit.add(CAGE, rod(0.95, 4.2, 'x', ...at(92.7, 28.6, 2.4), 16));
  kit.add(GEAR, rod(0.6, 4.7, 'x', ...at(92.7, 28.6, 2.4), 12), bar(at(90.4, 28.5, 2.4), at(80.6, 28.2, 0.8), 0.22));
  singleArm(kit, at, raised ? RAISED : FOLDED);
}

/** What carries the current behind the pantograph: the arrester, the breaker that lies across, and the bars between them and to the other half. */
function current(kit: Car): void {
  kit.add(GLAZE, ...ribbed(L / 2 - 91.3, TOP, 29, -4.45, 0.62, 9), ...ribbed(L / 2 - 101.9, TOP, 28.4, -4.85, 0.7, 7), ...ribbed(L / 2 - 103.4, TOP, 28.6, -6.2, 0.6, 8));
  kit.add(GEAR, rod(0.4, 0.4, 'y', ...at(91.3, 29.1, -4.45), 10), box(1.7, 1.5, 1.3, ...at(103.5, 27.5, -0.4)), rod(0.55, 3.2, 'z', ...at(103.4, 27.6, -2.6), 12));
  kit.add(DUST, box(2.4, 0.9, 5.6, ...at(103.5, 26.05, -2.4)));
  const cable = paint('#454a4f', 'bare');
  kit.add(cable, ...pipe([at(88.8, 27.8, -4.2), at(90, 28, -3.7), at(94, 28.6, -3.7), at(98.6, 28.75, -4.3), at(101.9, 28.55, -4.85), at(103.4, 28.7, -6.2)], 0.26));
  kit.add(cable, ...pipe([at(89.6, 27.95, -3.8), at(90.8, 28.6, -4.2), at(91.3, 29.3, -4.45), at(92, 28.9, -4.2), at(92.8, 28.4, -3.7)], 0.16));
  // these two meet those of the other half over the gangway, and lie side by side with them there so that they still meet on a curve
  for (const [d, y, a] of [[103.4, 26.75, -6.2], [94.8, 27.4, 2.6]]) kit.add(cable, ...pipe([at(d, y, a), at(L - 0.8, 26.75, Math.sign(a) * 5.1), at(L + 1.2, 26.75, Math.sign(a) * 5.1)], 0.26));
}

/** The horns and the rails over the cab, and the small things on the way back to the pantograph. */
function roofGear(kit: Car): void {
  // a rail for whoever climbs up, and two ladders to hold on to
  const rail = [at(9, 26.05, 3.45), at(6.1, 26.05, 3.45), at(6.1, 29.1, 3.45), at(17.5, 29.1, 3.45), at(17.5, TOP, 3.45)];
  kit.add(RAIL, ...pipe(rail, 0.24), ...[8.86, 14.8].map((d) => bar(at(d, TOP, 3.45), at(d, 29.1, 3.45), 0.22)));
  for (const d of [8.95, 14.66]) {
    kit.add(RAIL, ...[2.65, 4.2].map((a) => bar(at(d, TOP - 0.1, a), at(d, 28.15, a), 0.24)), ...[26.75, 27.97].map((y) => bar(at(d, y, 2.65), at(d, y, 4.2), 0.22)));
  }
  const horn = paint('#7f9a9b');
  for (const [d, a, r, long] of [[11.2, 1.5, 0.42, 3.4], [10.4, -1.3, 0.52, 4.2]]) {
    kit.add(paint('#a8622c'), rod(r * 0.45, 0.9, 'x', ...at(d + 0.45, 26.5, a), 16, r));
    kit.add(horn, rod(0.26, long - 1.7, 'x', ...at(d + 0.4 + long / 2, 26.5, a), 10), rod(0.42, 0.9, 'x', ...at(d + long, 26.5, a), 12));
    kit.add(M.grille, rod(r * 0.6, 0.05, 'x', ...at(d - 0.02, 26.5, a), 12), box(0.5, 0.9, 0.4, ...at(d + long - 0.8, 26, a)));
  }
  kit.add(CAGE, box(1.9, 0.85, 2.2, ...at(13.6, 26, 3)));
  kit.add(M.light, box(1.2, 0.08, 1.7, ...at(13.8, 26.45, 3)));
  aerial(kit, 9.4, -6.2, 27.8, 0.35);
  kit.add(GEAR, box(0.3, 0.1, 4.2, ...at(9.4, 26.9, -6)));
  aerial(kit, 55.1, -5, 29.05);
  aerial(kit, 55.8, 4.9, 29.05);
  aerial(kit, 25.5, 5.2, 27.9, 0.6);
  kit.add(GEAR, rod(0.62, 0.35, 'y', ...at(30.9, TOP + 0.18, 4.9), 14), rod(0.55, 1.1, 'y', ...at(30.9, TOP + 0.85, 4.9), 14, 0.26));
  kit.add(GEAR, box(1.6, 0.3, 1.2, ...at(45, TOP + 0.15, -4.6)), rod(0.36, 1.5, 'y', ...at(44.8, TOP + 0.95, -4.6), 12), box(0.45, 0.8, 0.6, ...at(17.9, TOP + 0.4, -6.4)));
}

/** Rails to hold on to beside the doors and near the end of the pale part. */
function rails(kit: Car): void {
  for (const s of [-1, 1]) {
    for (const [d, low, high] of [[11.15, 7.94, 18.7], [16.3, 7.94, 18.7], [94.6, 7.7, 13.8]]) {
      const out = s * (HALF + 0.42);
      kit.add(M.bright, ...pipe([at(d, low, s * HALF), at(d, low + 0.1, out), at(d, high - 0.1, out), at(d, high, s * HALF)], 0.2));
    }
  }
}

/** The casting that holds an axle, as (x, y), with x counted from the axle and away from the pivot; the lid on its end; and the shadow under that. */
const HOLDER = [[-2.7, 4.1], [-2, 3.6], [-1.35, 3], [-0.75, 2.35], [-0.5, 2.15], [1.1, 2.15], [1.6, 2.6], [2.05, 3.2], [2.35, 3.8], [2.4, 4.6], [-0.9, 4.6]] as const;
const COVER = [[-0.95, 4.6], [-1, 3.9], [-0.85, 3.45], [-0.5, 3.1], [0, 2.92], [0.5, 3.1], [0.85, 3.45], [1, 3.9], [0.95, 4.6]] as const;
const HOLLOW = [[-1.2, 3.2], [-0.45, 2.48], [0.85, 2.48], [1.45, 3.15], [0.8, 2.95], [-0.5, 2.95]] as const;
/** The plate with which the frame hangs down between the wheels. */
const APRON = [[-5, 5.35], [-3.4, 3.6], [-2.4, 2.85], [-1.6, 2.67], [1.6, 2.67], [2.4, 2.85], [3.4, 3.6], [5, 5.35]] as const;

/** The bogie of two axles. Its frame is high above the axle boxes and low between them, where a rod from each of the boxes is held. */
function truck(kit: Assembly, leads: boolean): void {
  for (const s of [-1, 1]) {
    const at = (x: number, y: number, z: number): Spot => [x, y, s * z];
    const across = (line: readonly (readonly [number, number])[]): [number, number][] => line.map(([z, y]) => [s * z, y]);
    kit.add(DIM, slabUp([[-13.3, 6.68], [-13.3, 5.65], [-6.2, 5.65], [-4.6, 4.6], [4.6, 4.6], [6.2, 5.65], [13.3, 5.65], [13.3, 6.68], [5.8, 6.68], [4.5, 5.8], [-4.5, 5.8], [-5.8, 6.68]], 0.5, s * 6.5));
    kit.add(CASTING, slabUp(APRON.map(([x, y]): [number, number] => [x, y]), 0.3, s * 7.05), box(3.6, 0.14, 1.2, ...at(0, 2.68, 7.5)));
    middle(kit, s);
    for (const e of [1, -1]) {
      guided(kit, s, e, !leads ? 'plain' : e < 0 ? 'probe' : s < 0 ? 'blue' : 'plain');
      // sand boxes at both ends, with a hose to the nozzle before the wheel
      const x = e * (!leads && e < 0 ? 15.9 : 14.85);
      kit.add(BOX, stretched(across([[9.65, 3.03], [9.65, 5.08], [8.95, 5.45], [8, 5.45], [6.3, 4.4], [6.3, 3.03]]), x - 1.7, x + 1.7), box(3.4, 0.5, 0.8, x - e * 1.6, 4.9, s * 6.6));
      kit.add(LID, rod(0.48, 0.16, 'y', x, 5.52, s * 8.6, 16), rod(0.4, 0.1, 'y', x, 5.65, s * 8.6, 14));
      kit.add(HOSE, ...pipe([at(x + e * 1.2, 3.05, 8.4), at(x + e * 1.1, 2.1, 8), at(x + e * 0.4, 1.65, 7.1), at(e * 13.6, 1.7, 5.2)], 0.17));
      kit.add(CASTING, slabUp([[e * 12.7, 1.2], [e * 13.9, 1.2], [e * 13.8, 2.1], [e * 13.2, 2.1]], 0.35, s * 5));
    }
    // the cable that brings the current back through an axle hangs from an arm of the body
    const [end, from] = leads ? [1, 5.6] : [-s, 5.4];
    kit.add(CABLE, ...pipe([[from, 4.75, 8.9], [from + 0.1, 4, 8.8], [from + 0.45, 3.2, 8.65], [6.5, 2.55, 8.5], [7, 2.32, 8.4], [7.6, 2.4, 8.3], [8.2, 2.95, 8.2]].map(([x, y, z]) => at(end * x, y, z)), 0.16));
    if (leads) {
      // beside the first axle stands the grease for the flanges, behind a plate
      kit.add(CASTING, slabUp([[10.5, 5.2], [11.65, 4.23], [12.2, 4.23], [12.2, 3.6], [13.15, 3.6], [13.15, 2.86], [10.5, 2.86]], 0.08, s * 9.5), box(3.2, 0.3, 0.6, ...at(11.9, 5.33, 9.3)));
      kit.add(CREAM, rod(0.38, 1.4, 'y', ...at(9.55, 3.85, 8.95), 12)).add(CASTING, box(1, 0.16, 0.9, ...at(9.8, 3.1, 8.9)), rod(0.2, 0.4, 'y', ...at(9.55, 4.7, 8.95), 8));
      // and before the last sand box the end of a hopper
      kit.add(paint('#8f867b'), stretched(across([[6.7, 4], [6.5, 3.4], [6.65, 2.8], [7.1, 2.45], [7.6, 2.45], [8.05, 2.8], [8.2, 3.4], [8, 4]]), -13.2, -12.85), box(0.6, 0.55, 0.7, ...at(-13.6, 2.6, 7.4)));
    } else {
      // an air cleaner with two bent pipes
      kit.add(paint('#c0ac92'), rod(0.54, 1.25, 'y', ...at(-12.6, 4.83, 8.85), 16)).add(CASTING, rod(0.56, 0.14, 'y', ...at(-12.6, 5.5, 8.85), 16), box(1.6, 0.9, 0.2, ...at(-12.6, 5.6, 7.9)), box(0.6, 0.5, 1.2, ...at(-12.6, 6, 7.4)));
      kit.add(CABLE, ...pipe([at(-12.6, 5.5, 8.85), at(-12.5, 6.2, 8.7), at(-12.1, 6.45, 8.6), at(-11.5, 6, 8.5), at(-11.3, 5.2, 8.4), at(-11.6, 3.2, 8.2), at(-12.1, 2.3, 7.8)], 0.17));
    }
  }
  // the receiver of the signals in the rail hangs behind the first wheel, on one side only
  if (!leads) kit.add(DIM, box(1.5, 0.9, 0.9, 2.9, 2, -6.3), box(0.3, 2, 0.4, 2.6, 3.2, -6.7), rod(0.32, 1, 'x', 3.9, 2.5, -6.4, 10)).add(CREAM, rod(0.55, 0.4, 'y', 2.6, 1.35, -6.4, 14));
  kit.add(M.dark, ...[5.4, -5.4].map((x) => rod(2.05, 8.5, 'z', x, 4.1, 0, 20)));
  kit.add(M.grille, box(25, 2.06, 8.6, 0, 5.6, 0));
  // the backs of the wheels are dark within their rims
  kit.add(SOOT, ...[AXLE, -AXLE].flatMap((x) => [-1, 1].map((s) => rod(2.87, 0.1, 'z', x, WHEEL, s * 4.42, 28))));
  for (const [x, long] of [[12.9, 1.2], [0, 1.2], leads ? [-12.9, 1.2] : [-13.4, 2]]) kit.add(DIM, box(long, 1.35, 12, x, 6, 0));
}

/** An axle box with its spring, its damper and the rod that leads it. `e` is the end of the bogie that it is at. One has a sensor in its lid, one a blue damper. */
function guided(kit: Assembly, s: number, e: number, kind: 'plain' | 'probe' | 'blue'): void {
  const X = (line: readonly (readonly [number, number])[]): [number, number][] => line.map(([x, y]) => [e * (AXLE + x), y]);
  const at = (x: number, y: number, z: number): Spot => [e * (AXLE + x), y, s * z];
  coil(kit, e * AXLE, s * 6.6, 4.6, 5.65, 0.82);
  kit.add(CASTING, slabUp(X(HOLDER), 0.4, s * 6.9), box(1.7, 0.45, 0.8, ...at(1.55, 4.36, 7.4)), rod(0.95, 1, 'z', ...at(0, 3.85, 7.4), 20));
  kit.add(M.grille, slabUp(X(HOLLOW), 0.03, s * 7.31));
  if (kind === 'probe') {
    // a sensor in place of the lid, with its cable
    kit.add(SOOT, rod(0.45, 0.6, 'z', ...at(0.1, 3.85, 8.15), 14)).add(HOSE, ...pipe([at(0.1, 3.7, 8.5), at(-0.5, 2.9, 8.4), at(-1.2, 2.55, 8.1), at(-1.6, 3.3, 7.9), at(-1.55, 5.5, 7.8)], 0.18));
  } else kit.add(LID, slabUp(X(COVER), 0.15, s * 8.02)).add(M.grille, ...[[-0.7, 4.25], [0.7, 4.25], [-0.7, 3.6], [0.7, 3.6], [0, 3.15]].map(([x, y]) => rod(0.08, 0.06, 'z', ...at(x, y, 8.18), 6)));
  // the rod between two rubber joints, and a pipe above it
  kit.add(CASTING, slabUp(X([[-5.1, 4.5], [-2.3, 4.5], [-2.3, 4.08], [-5.1, 4.12]]), 0.28, s * 7.4), box(2.8, 0.17, 0.5, ...at(-3.5, 4.7, 7.4)), box(1.9, 0.3, 0.5, ...at(-4.4, 3.68, 7.4)), rod(0.36, 0.7, 'z', ...at(-5.1, 4.2, 7.4), 12));
  kit.add(LID, rod(0.14, 1.8, 'x', ...at(-2.85, 5.12, 7.6), 8));
  // the damper stands on the box; its upper half is in the dark
  const [sleeve, shaft] = kind === 'blue' ? [SLEEVE, SHAFT] : [LID, SOOT];
  kit.add(sleeve, rod(0.37, 0.75, 'y', ...at(0.2, 5.5, 8), 12)).add(shaft, rod(0.28, 0.8, 'y', ...at(0.2, 6.2, 8), 10));
  kit.add(LID, box(0.95, 0.42, 0.75, ...at(0.2, 4.86, 7.9)), rod(0.26, 0.65, 'y', ...at(-0.55, 5.2, 7.7), 10));
}

/** What is at the middle of a bogie: a damper on a console, held by an arm of the body, and a brake unit with its hoses. */
function middle(kit: Assembly, s: number): void {
  const at = (x: number, y: number, z: number): Spot => [x, y, s * z];
  const cheek = [[7.3, 5.3], [8.35, 5.6], [8.95, 2.9], [7.3, 2.8]].map(([z, y]): [number, number] => [s * z, y]);
  kit.add(CASTING, ...[0.2, -0.9].map((x) => stretched(cheek, x - 0.09, x + 0.09)), box(1.4, 0.16, 2.2, ...at(-0.35, 2.9, 8.4)));
  damper(kit, -0.35, s * 9.3, 3, 6.2, 0.36);
  kit.add(LID, box(2.8, 0.14, 1.5, ...at(-0.35, 6.58, 9.05)), ...[0.9, 0.05, -0.75, -1.6].map((x) => box(0.16, 0.7, 1.4, ...at(x, 6.2, 9.05))));
  for (const [x, foot] of [[0.5, 0.75], [-1.2, -2.1]]) {
    kit.add(LID, rod(0.2, 0.7, 'y', ...at(x, 5.6, 9.1), 8), rod(0.2, 0.6, 'y', ...at(foot, 2.45, 7.6), 8));
    kit.add(HOSE, ...pipe([at(x, 5.4, 9.1), at(x, 4.4, 9.15), at(x + (foot - x) * 0.3, 3.4, 8.9), at(foot, 2.6, 7.7)], 0.24));
  }
  kit.add(DIM, rod(0.46, 2.4, 'x', ...at(-0.8, 1.9, 7.3), 12), box(1, 0.95, 0.9, ...at(-2.1, 1.95, 7.1)), bar(at(0.4, 1.9, 7.3), at(1.5, 1.75, 7.2), 0.42)).add(LID, rod(0.46, 0.3, 'z', ...at(-1, 1.68, 7.75), 14)).add(M.grille, rod(0.16, 0.06, 'z', ...at(-1, 1.68, 7.92), 8));
}

/** Under the floor: the transformer in the middle with its pipes, and what the body lets hang down beside the bogies. */
function belly(kit: Car): void {
  kit.add(DARK, box(L - 14, 0.4, 18.8, ...at(L / 2 + 5, FOOT + 0.05, 0)), box(10.4, 4.2, 16.6, ...at(49.4, 4.65, 0)));
  for (const s of [-1, 1]) {
    kit.add(BOX, box(10.4, 3.9, 0.4, ...at(49.4, 4.55, s * 8.75)), box(10.9, 0.3, 1.4, ...at(49.4, 2.5, s * 8.4)));
    kit.add(M.black, ...[45.6, 53.2].map((d) => box(0.5, 0.14, 0.05, ...at(d, 5.4, s * 8.97))));
    // a box of terminals, turned towards whoever comes from the front, on an arm that the cable of the first axle hangs from
    const turned = (part: THREE.BufferGeometry): THREE.BufferGeometry => part.rotateY((s * Math.PI) / 4).translate(...at(18.7, 6, s * 8.6));
    kit.add(DUST, turned(box(1.15, 1.2, 1.15))).add(CREAM, ...[-0.27, 0.27].map((x) => turned(box(0.48, 0.95, 0.05, x, 0, s * 0.6)))).add(paint('#6f9a7c', 'bare'), ...[-0.27, 0.27].map((x) => turned(box(0.44, 0.3, 0.05, x, 0, s * 0.63))));
    arm(kit, 19.9, s);
    arm(kit, 81.95 + s * 5.4, s);
    if (s < 0) arm(kit, 71.85, s);
    kit.add(BOX, ...[45.2, 49.4, 53.6].flatMap((d) => [box(0.22, 0.5, 0.12, ...at(d, 6.28, s * 9)), box(0.5, 0.24, 0.12, ...at(d, 2.86, s * 9))]));
    kit.add(FRAME, ...[43.95, 54.85].map((d) => box(0.9, 0.36, 0.12, ...at(d, 6.32, s * 8.9))));
    outlet(kit, s);
  }
  // the housings of the couplers, and ducts from the transformer to the bogies
  kit.add(DARK, box(6.9, 1.9, 4, ...at(8.25, 5.65, 0)), box(10.8, 1.9, 4, ...at(102.1, 5.65, 0)), box(4.8, 1.5, 8, ...at(41.8, 5.95, 0)), box(13.2, 1.5, 8, ...at(61.2, 5.95, 0)));
  // the bar between the two halves, of which each has its part
  kit.add(GEAR, rod(0.55, 2.5, 'x', ...at(108.5, 5.6, 0), 12));
}

/** Behind the transformer: the tap that its oil is let out by, among plates, and a pipe that leads away. */
function outlet(kit: Car, s: number): void {
  const plate = [[8.95, 4.4], [8.95, 5.9], [8.2, 5.3], [8.2, 4.4]].map(([z, y]): [number, number] => [s * z, y]);
  kit.add(DUST, box(1.1, 0.7, 0.6, ...at(55.1, 5.2, s * 8.4)), box(2, 0.45, 1.2, ...at(55.6, 4.6, s * 8.3)), box(2.4, 0.62, 1.2, ...at(55.8, 2.86, s * 8.3)), stretched(plate, L / 2 - 56.6, L / 2 - 56.45));
  kit.add(M.brass, rod(0.27, 1.2, 'z', ...at(55.9, 3.68, s * 8.2), 12)).add(CREAM, rod(0.38, 0.2, 'z', ...at(55.9, 3.68, s * 8.85), 16), rod(0.36, 0.16, 'z', ...at(55.9, 3.68, s * 7.75), 16));
  kit.add(TUBE, box(0.1, 0.5, 0.1, ...at(55.9, 4.2, s * 8.55)), ...pipe([at(55.9, 4.12, s * 5.8), at(62.6, 4.12, s * 5.8), at(63.3, 4.4, s * 5.8), at(63.5, 5, s * 5.8), at(63.5, 6.7, s * 5.8)], 0.34));
}

/** An arm that hangs from the floor, with a cable at its foot. */
function arm(kit: Car, d: number, s: number): void {
  const cheek = [[8.4, 6.8], [9.35, 6.8], [9.05, 4.7], [8.5, 4.7]].map(([z, y]): [number, number] => [s * z, y]);
  const x = L / 2 - d;
  kit.add(DUST, ...[-0.27, 0.27].map((dx) => stretched(cheek, x + dx - 0.05, x + dx + 0.05)), box(0.5, 2.1, 0.12, x, 5.75, s * 8.56), box(0.64, 0.1, 0.6, x, 4.72, s * 8.78));
}

/** The half that leads is A; B is the same turned round, and it is the one whose pantograph is raised. */
export function hxd1(livery: Livery, half: 'A' | 'B'): Car {
  const kit = new Car();
  shell(kit, String(livery.number).padStart(4, '0'), half);
  front(kit);
  under(kit);
  rails(kit);
  belly(kit);
  roofGear(kit);
  cooler(kit);
  pantograph(kit, half === 'B');
  current(kit);
  return kit;
}
