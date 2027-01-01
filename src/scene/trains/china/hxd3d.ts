import type * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { type Assembly, bar, box, rod, shade } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { type BogieStyle, Car, FacePen, GASKET, M, type SidePen, bothSides, loft, slab, slabUp, tapered } from '../kit';
import { type Plate, emblem, hexie, numbered } from './hexie';
import { type Arm, type Edge, type Place, atEnd, cornerOf, faceOf, hose, knuckle, onFace, onSide, papered, pipe, placed, ribbed, ring, singleArm, stretched, tubes, wallOf } from './modern';
import { type Spot, coil, damper } from './shaoshan';

/**
 * HXD3D, after 0250 of the Beijing depot. Its shape is measured from photographs of 0055, 0142, 0168 and 0250,
 * whose cameras were worked out together. d is the distance back from the lamps; both ends are alike.
 */
const L = 137.8;
const HALF = 9.7;
/** Heights: the crease where the body is drawn in towards the rail, the sill, the top of the walls, the flat of the roof. */
const CREASE = 4.65;
const SILL = 9.63;
const EAVES = 22.06;
const TOP = 25.12;
/** Half the width of that flat part, and of the drawing of the front. */
const FLAT = 8.23;
const FACE = 8.06;
/** Where the louvres begin, behind the cab. */
const LOUVRES = 17.1;

const RED = '#a9242f';
const MAROON = '#56333c';
const CRIMSON = '#bb3d4c';
const GREY = '#5d6164';
const WHITE = '#eeebe0';
const STEEL = '#c3c7c8';

const ROOF = paint('#b0525f');
const CAB = paint(CRIMSON);
const DUST = paint('#8d8484');
const APRON = paint('#474c4f');
const FEET = paint('#c25c3c');
const GLAZE = paint('#72342f', 'bare');
const PALE = paint('#a7b0b8', 'bare');
const YELLOW = paint('#d8a92f');
const RUBY = paint('#8e2a31');
const DARK = paint('#5f5f5c');

const FRAME = paint('#77726b');
const CASTING = paint('#88847d');
const LID = paint('#97938c');
const CABLE = paint('#b9b196', 'bare');
const TAN = paint('#b59d7d');
const BLUISH = paint('#8b9398');
const TREAD = paint('#a59f97');
const LABEL = paint('#d6cdb9', 'bare');
const SOOT = paint('#565b5e');

/** The radius of the wheels, and where the axles are in the front bogie. */
const WHEEL = 3.906;
const AXLES = [13.594, 1.094, -13.594];
const TRUCK = { base: 27.19, wheel: WHEEL, frame: 'none', wheels: ['#c0bbb0', '#8b8077', '#4f4b45'] } as const;

export const BOGIE_HXD3D: BogieStyle = { ...TRUCK, axles: AXLES, own: (kit) => truck(kit, 1) };
/** The rear one is the front one turned round. */
export const REAR_HXD3D: BogieStyle = { ...TRUCK, axles: [13.594, -1.094, -13.594], own: (kit) => truck(kit, -1) };

const EDGES: Edge[] = [
  [4.65, 1.95, 7.95, 3.9],
  [6.5, 1.2, 8, 3.1],
  [7.8, 0.68, 8, 2.72],
  [8.7, 0.2, 8, 2.45],
  [9.65, 0, 8, 2.35],
  [11.2, 0.03, 7.95, 2.45],
  [12.6, 0.15, 7.93, 2.62],
  [13.5, 0.43, 7.93, 2.88],
  [14.42, 0.85, 7.9, 3.32],
  [16, 1.59, 7.9, 4.17],
  [18, 2.65, 7.92, 5.27],
  [20, 3.7, 7.95, 6.38],
  [21, 4.2, 7.98, 7.07],
  [21.7, 4.5, 8, 7.9],
  [EAVES, 4.67, 8.05, 8.9],
];

/** The opening round the leading wheel, as (d, y) from the crease up to the sill. */
const ARCH: [number, number][] = [[6.6, CREASE], [6.8, 5.2], [7.2, 6.2], [7.6, 6.95], [8.3, 7.42], [9.1, 7.62], [9.6, 7.65]];

/** The brow and the roof of the cab, as (d, y), and the edge under them, as (d, a). */
const BROW: [number, number][] = [[4.67, EAVES], [5, 22.5], [5.35, 22.9], [5.85, 23.2], [6.4, 23.45], [7, 23.65], [7.8, 23.8], [9, 24], [11.5, 24.42], [14, 24.85], [15.6, TOP], [LOUVRES, TOP]];
const RIM: [number, number][] = [[4.67, 8.05], [5.1, 8.2], [5.7, 8.45], [6.5, 8.77], [7.3, 9.08], [8.1, 9.4], [8.9, 9.71], [LOUVRES, 9.71]];

/** The line through points running back from the front, read at d. */
function readAt(points: readonly (readonly [number, number])[], d: number): number {
  const i = points.findIndex(([at]) => at >= d);
  if (i <= 0) return points[i < 0 ? points.length - 1 : 0][1];
  const [[d0, v0], [d1, v1]] = [points[i - 1], points[i]];
  return v0 + ((v1 - v0) * (d - d0)) / (d1 - d0);
}

const flatAt = (d: number): number => Math.min(8.05 + (d - 4.67) * 0.0165, FLAT);

/** The number as it stands on the front and beside the cabs, with its middle at x. */
const small = (number: string, x: number): Plate => ({
  digits: `3D${number}`,
  letters: [x - 3, x - 1.78, 0.95],
  d: [x - 1.68, x - 1.3, 0.58],
  number: [x - 1.36, x + 2.77, 0.95],
});

function side(pen: SidePen, number: string): void {
  const view = pen.far ? (x: number): number => L - x : (x: number): number => x;
  pen.fill(0, L, CREASE, EAVES, RED);
  pen.modelling(0.1);
  pen.fill(0, L, CREASE, SILL, GREY);
  for (const end of [1, -1] as const) {
    const X = (d: number): number => (end > 0 ? L - d : d);
    const span = (d0: number, d1: number): [number, number] => (end > 0 ? [L - d1, L - d0] : [d0, d1]);
    const at = (points: [number, number][]): [number, number][] => points.map(([d, y]) => [X(d), y]);
    pen.poly(at([[-1, 14.42], [3.2, 14.55], [7.1, 14.8], [10.7, 15.05], [12.85, 15.9], [16.6, 17], [20, 18.15], [24.6, 19.5], [32.5, EAVES], [-1, EAVES]]), MAROON);
    cabSide(pen, number, end, X, span, at);
    sill(pen, end, X, span);
  }
  // 和谐, and the number after it, start from the same place for whoever stands beside the engine
  hexie(pen, '和', 51.84, 59, 13.34, 18.5, WHITE);
  hexie(pen, '谐', 60.7, 68.24, 13.26, 18.46, WHITE);
  pen.quiet(view(51.6), view(68.5), 13, 18.8);
  numbered(pen, { digits: `3D${number}`, letters: [69.6, 72.55, 1.95], d: [72.8, 73.7, 1.15], number: [73.98, 87.2, 2.8] }, 13.22, WHITE);
  for (const [y, wide] of [[8.85, 1.9], [8.4, 2.1], [7.95, 1.9]]) pen.stripe(view(57.8 - wide / 2), view(57.8 + wide / 2), y - 0.1, y + 0.1, '#c9c7bd');
}

type Span = (d0: number, d1: number) => [number, number];

/** The door of a cab with its rails' feet, the window before it, and what is written there. */
function cabSide(pen: SidePen, number: string, end: 1 | -1, X: (d: number) => number, span: Span, at: (points: [number, number][]) => [number, number][]): void {
  pen.round(...span(7.92, 11.05), 16.4, 20.08, 0.6, '#e6e3d6');
  pen.pane(...span(8.15, 10.45), 16.65, 19.9, 0.45, GASKET, 0.08);
  pen.line(at([[12.1, 10.9], [12.1, 20.6], [12.35, 21.15], [12.9, 21.35], [14.9, 21.35], [15.45, 21.15], [15.7, 20.6], [15.7, 11.6], [15.45, 11.1], [14.9, 10.9], [12.6, 10.9]]), 0.12, shade(MAROON, 0.6));
  for (const y of [12.8, 16.05]) pen.fill(...span(12.68, 12.98), y - 0.8, y + 0.8, STEEL);
  // the same from left to right on both sides, with the number of the cab after that of the engine
  const middle = pen.far ? L - X(7.65) : X(7.65);
  const from = (x: number): number => (pen.far ? L - middle - x : middle + x);
  numbered(pen, small(number, middle), 13.32, WHITE);
  pen.text(end > 0 ? 'I' : 'II', from(2.92), 13.69, 1.14, WHITE, 0.4, 'song');
  pen.text('京局京段', from(0), 11.75, 1.02, WHITE, 4.2, 'hei');
  // keep off, live wires: on the cut-off corner
  for (const [text, x, y] of [['电化', -0.42, 11.54], ['区段', 0.42, 11.54], ['严禁', -0.42, 10.98], ['攀登', 0.42, 10.98]] as const) {
    pen.text(text, X(1.375) + (pen.far ? -x : x), y, 0.33, WHITE, 0.56, 'hei');
  }
  pen.poly(([[0.12, 0.31], [-0.2, -0.08], [-0.02, -0.07], [-0.12, -0.31], [0.2, 0.1], [0.03, 0.09]] as const).map(([x, y]): [number, number] => [X(1.375) + x, 11.27 + y]), WHITE);
  pen.quiet(X(1.375) - 0.8, X(1.375) + 0.8, 10.75, 11.8);
}

/** The grey sill: a step let into it, the box for the towing hook, maker's plates and small notices. */
function sill(pen: SidePen, end: 1 | -1, X: (d: number) => number, span: Span): void {
  const dark = '#34383a';
  pen.round(...span(12.5, 15.35), 8.05, 8.95, 0.35, dark);
  pen.fill(...span(5.25, 7.85), 8.05, 9.3, dark);
  pen.disc(X(6.3), 8.6, 0.42, '#8b8f90');
  pen.disc(X(10.3), 8.7, 0.55, shade(GREY, 0.8));
  pen.disc(X(10.3), 8.7, 0.45, GREY);
  pen.disc(X(38.3), 8.6, 0.22, '#c9c7bd');
  pen.fill(...span(39.08, 39.22), 8.2, 9, '#c9c7bd');
  if (end > 0) {
    for (const [d0, d1] of [[24.45, 27.5], [21.85, 24.3]]) pen.fill(...span(d0, d1), 8.05, 9.15, '#b9b7a6');
    pen.text('7200 kW', X(20.05), 8.7, 0.62, WHITE, 2.1, 'hei');
  } else pen.text('160km/h', X(18.75), 8.8, 0.5, WHITE, 2.2, 'hei');
}

function face(pen: FacePen, number: string): void {
  pen.fill(-FACE, FACE, CREASE, EAVES, GREY);
  pen.fill(-FACE, FACE, SILL, EAVES, RED);
  pen.fill(-FACE, FACE, 14.42, EAVES, shade(MAROON, 1.16));
  // the windscreen: two panes in one black border
  pen.round(-6.88, 6.88, 16.35, 21.15, 0.2, '#2b3033');
  for (const s of [-1, 1]) {
    const [x0, x1] = s < 0 ? [-6.37, -0.53] : [0.53, 6.37];
    pen.pane(x0, x1, 16.67, 20.83, 0.12, '#2b3033', 0);
    pen.seam(...((s < 0 ? [-6.6, -4.5] : [4.5, 6.6]) as [number, number]), 15, 16.1, shade(MAROON, 0.8), 0.1);
    pen.fill(...((s < 0 ? [-6.15, -4.55] : [4.55, 6.15]) as [number, number]), 15.05, 15.3, '#2b2f31');
    // the lamps stand on plates of bare steel
    pen.fill(...((s < 0 ? [-7.3, -5.8] : [5.8, 7.3]) as [number, number]), 9.71, 12.91, STEEL);
  }
  pen.round(-5.75, 5.75, 9.72, 14.33, 0.15, shade(RED, 0.62));
  pen.round(-5.62, 5.62, 9.84, 14.2, 0.12, RED);
  for (const s of [-1, 1] as const) grille(pen, s);
  pen.quiet(-4.5, 4.5, 10.6, 12.75);
  hexie(pen, '和', -3.92, -1.76, 12.75, 14.2, WHITE);
  hexie(pen, '谐', 1.6, 3.89, 12.75, 14.2, WHITE);
  pen.quiet(-4, 4, 12.75, 14.25);
  emblem(pen, 12.75, 1.22, '#aeb6b9');
  numbered(pen, small(number, 0.14), 9.8, WHITE);
  for (const s of [-1, 1]) {
    pen.text('AC380V', s * 5.05, 9.4, 0.36, WHITE, 1.4, 'hei');
    pen.text('DC600V/AC380V', s * 6, 6.95, 0.36, WHITE, 2.4, 'hei');
    pen.text('电空制动', s * 7.05, 9.05, 0.3, WHITE, 1.2, 'hei');
  }
}

/** A panel of mesh between the lamps, with its upper inner corner cut out to make room for the emblem. */
function grille(pen: FacePen, s: 1 | -1): void {
  const rim: [number, number][] = [[1.1, 10.85], [4.24, 10.85], [4.24, 12.62], [1.46, 12.62], [1.4, 12.27], [1.25, 12], [1.1, 11.85]];
  const field = rim.map(([x, y]): [number, number] => [s * x, y]);
  pen.poly(field, '#8d7a7a');
  for (const y of [11, 11.2, 11.4, 11.8, 12, 12.2, 12.4]) {
    for (let x = y < 11.9 ? 1.32 : 1.62; x < 4.1; x += 0.2) pen.disc(s * x, y, 0.06, '#4c4243');
  }
  pen.line([...field, field[0]], 0.21, '#b4b6b6');
  pen.line([[s * 1.1, 11.61], [s * 4.24, 11.61]], 0.15, '#b4b0ae');
}

/** The row of louvres in the slope between the walls and the roof, x from the middle and y along the slope. */
function louvres(pen: FacePen): void {
  const half = L / 2 - LOUVRES;
  const dark = '#54212a';
  pen.fill(-half, half, 0, pen.high, CRIMSON);
  pen.fill(-half, half, 0.08, 0.16, dark);
  const panel = (d: number, wide: number): void => {
    const x = L / 2 - d - wide;
    pen.seam(x, x + wide, 0.3, 3.02, shade(CRIMSON, 0.7), 0.1);
    pen.fill(x + 0.1, x + wide - 0.1, 0.26, 0.48, dark);
    pen.fill(x + 0.1, x + wide - 0.1, 0.48, 0.66, shade(CRIMSON, 1.12));
    pen.fill(x + 0.45, x + wide - 0.45, 0.95, 2.82, '#a3525d');
    for (let i = 0.7; i < wide - 0.7; i += 0.4) pen.fill(x + i, x + i + 0.14, 0.98, 2.79, '#934752');
    pen.quiet(x + 0.55, x + wide - 0.55, 1.05, 2.72);
    for (const at of [x + 0.3, x + wide - 0.3]) pen.disc(at, 0.86, 0.13, '#4a4644');
  };
  for (let i = 0; i < 6; i++) panel(50.37 + i * 6.28, 5.65);
  for (let i = 0; i < 5; i++) for (const d of [18.05 + i * 6.15, L - 18.05 - i * 6.15 - 5.55]) panel(d, 5.55);
  for (const d of [49.2, L - 49.2]) for (const off of [-0.28, 0.28]) pen.fill(L / 2 - d + off - 0.06, L / 2 - d + off + 0.06, 0, pen.high, dark);
}

/** The lid between the lamps is a flat sheet. Its upper part stands out from the face, which leans back there. */
function lid(): THREE.BufferGeometry {
  const rows = [[14.33, 0.81, 0.81], [14.33, 0.81, 0.32], [13.5, 0.43, 0.26], [12.81, 0.21, 0.21]];
  return loft(rows.map(([y, face, out]) => ([[face, 5.69], [out, 5.69], [out, -5.69], [face, -5.69]] as const).map(([d, z]): [number, number, number] => [L / 2 - d, y, z])));
}

/** The body: sides, corners, faces, louvres and roof. */
function shell(kit: Car, number: string): void {
  const edge = EDGES.map(([y, , , back]): [number, number] => [L / 2 - back, y]);
  const arch = ARCH.map(([d, y]): [number, number] => [L / 2 - d, y]).reverse();
  const front = [...arch, ...edge];
  const outline = [...front, ...front.map(([x, y]): [number, number] => [-x, y]).reverse()];
  const pen = new FacePen(FACE, CREASE, EAVES, 24);
  face(pen, number);
  const slope = new FacePen(L / 2 - LOUVRES, 0, 3.4, 16);
  louvres(slope);
  const drawings = bothSides(L, CREASE, EAVES, 16, (sheet) => side(sheet, number));
  ([1, -1] as const).forEach((s, i) => {
    const on = onSide(L, CREASE, EAVES, s);
    kit.paste(drawings[i], papered(wallOf(outline, HALF, s), on));
    for (const end of [1, -1] as const) kit.paste(drawings[i], papered(atEnd(end, cornerOf(EDGES, L, HALF, end > 0 ? s : s > 0 ? -1 : 1)), on));
    const rows = [LOUVRES - L / 2, L / 2 - LOUVRES].map((x): [number, number, number][] => {
      const row: [number, number, number][] = [[x, EAVES, s * HALF], [x, TOP, s * FLAT]];
      return s > 0 ? row : row.reverse();
    });
    kit.paste(slope.canvas, papered(loft(rows), (x, y) => [0.5 + (s * x) / (L - 2 * LOUVRES), (y - EAVES) / (TOP - EAVES)]));
  });
  for (const end of [1, -1] as const) {
    for (const sheet of [faceOf(EDGES, L), lid()]) kit.paste(pen.canvas, papered(atEnd(end, sheet), onFace(FACE, CREASE, EAVES, end)));
  }
  roof(kit);
}

function roof(kit: Car): void {
  const across = [1, 0.6, 0.25, -0.25, -0.6, -1];
  /** A row across the roof, d back from the end; it is a little higher in the middle. */
  const row = (d: number): [number, number, number][] => {
    const high = 0.1 * Math.min(Math.max((d - 11.5) / 4, 0), 1);
    return across.map((k) => [L / 2 - d, readAt(BROW, d) + high * (1 - k * k), k * flatAt(d)]);
  };
  const back = [...BROW].reverse().map(([d]) => d);
  const steps = [...new Set([...BROW, ...RIM].map(([d]) => d))].sort((a, b) => b - a);
  for (const end of [1, -1] as const) {
    kit.add(CAB, atEnd(end, loft(back.map(row))));
    for (const s of [1, -1]) {
      const slope = steps.map((d): [number, number, number][] => {
        const line: [number, number, number][] = [[L / 2 - d, EAVES, s * readAt(RIM, d)], [L / 2 - d, readAt(BROW, d), s * flatAt(d)]];
        return s > 0 ? line : line.reverse();
      });
      kit.add(CAB, atEnd(end, loft(slope)));
    }
  }
  const flat = (x: number): [number, number, number][] => row(LOUVRES).map(([, y, z]) => [x, y, z]);
  kit.add(ROOF, loft([flat(LOUVRES - L / 2), flat(L / 2 - LOUVRES)]));
  // gritted for walking on, with a hatch and a rail at either end of it
  kit.add(DUST, loft([-1, 1].map((s) => flat(s * 19.2).map(([x, y, z]): [number, number, number] => [x, y + 0.03, z * 0.985]))));
  kit.add(paint('#9a9190'), box(9, 0.25, 5, 0, 25.32, 0));
  for (const x of [-3.6, 3.6]) kit.add(M.bright, ...pipe([[x, 25.3, -1.6], [x, 25.95, -1.6], [x, 25.95, 1.6], [x, 25.3, 1.6]], 0.18));
}

/** The headlamps in their housing on the brow, the lamps and rails on the face, the sockets and hoses below. */
function front(kit: Car, end: 1 | -1): void {
  const [head, tail] = end > 0 ? (['head', 'tail'] as const) : (['rear-head', 'rear-tail'] as const);
  /** A place on the front, x to the right of whoever looks at it. */
  const at = (d: number, y: number, x: number): [number, number, number] => [end * (L / 2 - d), y, -end * x];
  const housing: [Paint, d0: number, d1: number, low: number, high: number, y0: number, y1: number][] = [
    [CAB, 5, 9.6, 2.26, 1.65, 22.45, 24.07],
    [M.grille, 4.93, 5.05, 2.26, 1.65, 22.5, 24.07],
    [paint('#b4bab6'), 4.86, 5.05, 2.02, 1.5, 22.66, 23.92],
  ];
  for (const [coat, d0, d1, low, high, y0, y1] of housing) {
    kit.add(coat, stretched([[low, y0], [high, y1], [-high, y1], [-low, y0]], end * (L / 2 - d0), end * (L / 2 - d1)));
  }
  for (const s of [-1, 1]) {
    kit.lamp(head, 0.58, ...at(4.8, 23.27, s * 0.85));
    kit.add(M.light, rod(0.66, 0.3, 'x', ...at(0.08, 12.05, s * 6.55), 18), rod(0.66, 0.3, 'x', ...at(0, 10.6, s * 6.55), 18));
    kit.lamp(head, 0.55, ...at(-0.02, 12.05, s * 6.55)).lamp(tail, 0.55, ...at(-0.1, 10.6, s * 6.55));
    kit.add(M.bright, ...pipe([at(0.1, 12.7, s * 7.6), at(-0.5, 12.45, s * 7.6), at(-0.5, 10.05, s * 7.6), at(0, 9.8, s * 7.6)], 0.24));
    kit.add(M.bright, ...pipe([at(0.15, 12.6, s * 4.75), at(-0.2, 12.45, s * 4.75), at(-0.2, 11.25, s * 4.75), at(0, 11.1, s * 4.75)], 0.16));
    wiper(kit, at, s);
    sockets(kit, at, s);
  }
  under(kit, end, at);
}

function wiper(kit: Car, at: Place, s: number): void {
  const out = -0.18;
  kit.add(M.grille, box(0.5, 0.5, 0.7, ...at(1.35, 15.6, s * 5)));
  kit.add(M.steel, bar(at(1.42 + out, 15.65, s * 4.9), at(1.98 + out, 16.72, s * 2.7), 0.17), bar(at(1.9 + out, 16.52, s * 0.35), at(1.98 + out, 16.72, s * 4.3), 0.2));
}

/** What an engine plugs into the next one or into its train: sockets for the current, each with a guard of wire, cocks and hoses for the air. */
function sockets(kit: Car, at: Place, s: number): void {
  const gear = paint('#8b8f8c');
  const drum = (color: Paint, d: number, y: number, x: number): void => {
    kit.add(gear, rod(0.78, 0.9, 'x', ...at(d + 0.6, y, x), 16));
    kit.add(color, rod(0.64, 0.7, 'x', ...at(d, y - 0.05, x), 16));
    kit.add(M.bright, ...pipe([at(d - 0.2, y - 0.2, x - 0.7), at(d - 0.35, y - 1.5, x - 0.7), at(d - 0.35, y - 1.5, x + 0.7), at(d - 0.2, y - 0.2, x + 0.7)], 0.14));
  };
  drum(paint('#c3ccce'), -0.3, 8.65, s * 5.05);
  drum(paint('#ae362f'), 0.6, 5.75, s * 6.15);
  kit.add(gear, box(0.5, 0.6, 0.6, ...at(0.1, 8.4, s * 7.05)));
  hose(kit, at, 0.7, 5.6, s * 4.2, 3.4, YELLOW);
}

/** The apron drawn in towards the rail, the coupler in its pocket, the plough, the steps and the uncoupling rod. */
function under(kit: Car, end: 1 | -1, at: Place): void {
  const outline = (points: [number, number][]): [number, number][] =>
    [...points.map(([d, a]): [number, number] => [L / 2 - d, a]), ...[...points].reverse().map(([d, a]): [number, number] => [L / 2 - d, -a])];
  const upper = outline([[6.6, 9.71], [3.9, 9.71], [1.95, 7.95]]);
  kit.add(APRON, atEnd(end, tapered(outline([[6.35, 7.2], [4.5, 5.7], [2.6, 4.6]]), upper, 1.17, CREASE)));
  kit.add(DARK, atEnd(end, slab(outline([[2.6, 7.7], [4.5, 9.5], [6.9, 9.5]]), CREASE, 7.9)));
  kit.add(DARK, box(1.7, 0.6, 5.3, ...at(0.65, 6.3, 0)), box(3, 1.4, 1.4, ...at(0.4, 5.1, 0)));
  // on both sides of it a bracket that reaches down to the plough
  for (const x of [-2.4, 2.4]) kit.add(DARK, box(1.6, 1.5, 0.5, ...at(0.8, 5.3, x)), box(1.2, 2.6, 0.5, ...at(1.1, 3.5, x)));
  knuckle(kit, end * (L / 2 + 2.95), end, 5.3);
  plough(kit, end);
  for (const s of [-1, 1]) {
    // a tray for the shunter's foot
    kit.add(DARK, box(2.4, 0.28, 2.3, ...at(0, 1.35, s * 6.4)), box(0.25, 1.4, 2.3, ...at(1.3, 1.95, s * 6.4)), box(3, 0.3, 0.4, ...at(2.8, 2.4, s * 6.4)));
  }
  // the rod that lifts the coupler's pin, with its handle on the left
  kit.add(M.steel, ...pipe([at(1, 4.2, 0.9), at(1, 4.2, -7), at(1.1, 3.9, -7.5), at(1.1, 3, -7.65)], 0.16));
  kit.add(RUBY, bar(at(1.1, 3, -7.65), at(1.15, 1.9, -7.8), 0.2));
}

/** Two blades that meet in the middle, black with yellow bars. */
function plough(kit: Car, end: 1 | -1): void {
  const [low, high] = [1.15, 3.45];
  const pen = new FacePen(4.6, low, high, 24);
  pen.fill(-4.6, 4.6, low, high, '#3a3f42');
  for (const s of [-1, 1]) {
    pen.poly([[s * 0.2, low], [s * 1.3, low], [s * 2.15, high], [s * 1.1, high]], '#d9ab30');
    pen.poly([[s * 2.8, low], [s * 4, low], [s * 4.6, 2.5], [s * 3.4, 3]], '#d9ab30');
  }
  const x = (d: number): number => L / 2 - d;
  const rows: [number, number, number][][] = [
    [[x(1.6), 2.7, 4.6], [x(-0.1), high, 0], [x(1.6), 2.7, -4.6]],
    [[x(0.9), low, 4.6], [x(-0.95), low, 0], [x(0.9), low, -4.6]],
  ];
  // seen from behind as well, past the ends of the apron
  for (const side of [rows, [rows[1], rows[0]]]) {
    kit.paste(pen.canvas, atEnd(end, papered(loft(side), (_x, y, z) => [0.5 - z / 9.2, (y - low) / (high - low)])));
  }
}

const RAISED: Arm = { shaft: [30.8, 28.4], knee: [40.7, 30.65], head: [28.5, 33.9], half: 6.1 };
const FOLDED: Arm = { shaft: [30.8, 28.4], knee: [40.9, 28.75], head: [28.3, 29.5], half: 6.1 };

/** What stands on the roof over one end. The two ends mirror each other: every kind of thing stays on its side. */
function roofGear(kit: Car, end: 1 | -1): void {
  const at: Place = (d, y, a) => [end * (L / 2 - d), y, a];
  for (const [d, a] of [[29.4, 3.25], [29.4, -3.25], [33.9, 0]]) {
    const [x, , z] = at(d, 0, a);
    kit.add(FEET, rod(0.9, 0.16, 'y', x, 25.25, z, 14), rod(0.42, 0.5, 'y', x, 27.35, z, 10));
    kit.add(GLAZE, ...ribbed(x, 25.3, 27.15, z, 0.68, 7));
  }
  kit.add(paint('#4a4f57'), box(0.55, 0.45, 7.2, ...at(29.4, 27.65, 0)), box(5.2, 0.45, 0.9, ...at(31.6, 27.65, 0)), box(2.4, 0.8, 1.5, ...at(29.8, 28.1, 0)));
  for (const s of [-1, 1]) {
    kit.add(paint('#4a4f57'), bar(at(29.5, 27.65, s * 3.2), at(33.6, 27.65, s * 0.5), 0.36));
    kit.add(paint('#dcd8cb', 'bare'), ...pipe([at(33.9, 27.7, s * 0.7), at(36.4, 28.05, s * 1.9), at(38.4, 27.5, s * 3.3), at(39.3, 26.4, s * 4.1), at(39.5, 25.4, s * 4.3)], 0.2));
    kit.add(FEET, rod(0.22, 0.6, 'y', ...at(39.5, 25.6, s * 4.3), 8));
  }
  singleArm(kit, at, end > 0 ? FOLDED : RAISED);
  arrester(kit, at);
  transformer(kit, at, end);
  cabRoof(kit, at, end);
  // eyes to lift the roof by, and the stubs beside them
  for (const [d, a] of [[18.9, 5.7], [18.7, -6.6], [49, 6], [50.4, 6], [49, -6], [50.4, -6]]) {
    kit.add(d === 50.4 ? DUST : ROOF, slabUp([[-0.62, 25.1], [0.62, 25.1], [0.36, 26.05], [0, 26.25], [-0.36, 26.05]].map(([x, y]): [number, number] => [x + end * (L / 2 - d), y]), 0.12, a));
  }
  for (const [d, a] of [[16.8, 5.2], [17.8, -6.9]]) kit.add(RUBY, rod(0.7, 0.2, 'y', ...at(d, 25.3, a), 12), rod(0.42, 1.2, 'y', ...at(d, 25.9, a), 10, 0.32));
  if (end > 0) kit.add(DUST, rod(0.5, 0.7, 'y', ...at(45.4, 25.5, 5.6), 12), rod(0.85, 0.35, 'y', ...at(45.4, 25.95, 5.6), 14, 0.5));
}

function arrester(kit: Car, at: Place): void {
  const [x, , z] = at(23.9, 0, 3.4);
  kit.add(FEET, box(2.2, 0.5, 1.8, x, 25.4, z), rod(0.42, 0.6, 'y', x, 28.85, z, 10));
  kit.add(PALE, ...ribbed(x, 25.65, 28.6, z, 0.55, 9));
  kit.add(FEET, ...pipe([at(23.9, 28.95, 3.4), at(25.3, 29, 3.4), at(26.8, 28.2, 3.3), at(29.2, 27.7, 3.25)], 0.18));
}

/** The voltage transformer: its insulator leans inwards from a wedge. */
function transformer(kit: Car, at: Place, end: 1 | -1): void {
  kit.add(FEET, stretched([[-3.7, 25.1], [-3.7, 25.65], [-6.8, 26.6], [-6.8, 25.1]], end * (L / 2 - 27), end * (L / 2 - 24.1)));
  const [from, to] = [at(25.7, 26.45, -5.4), at(25.5, 28.4, -4)];
  const along = (t: number): [number, number, number] => [0, 1, 2].map((i) => from[i] + (to[i] - from[i]) * t) as [number, number, number];
  kit.add(GLAZE, bar(from, to, 0.6));
  for (let i = 0; i < 6; i++) kit.add(GLAZE, bar(along((i + 0.35) / 6), along((i + 0.7) / 6), 1));
  kit.add(FEET, box(0.7, 0.7, 0.7, ...to), ...pipe([to, at(26.4, 28.5, -3.6), at(27.8, 27.8, -3.4), at(29.2, 27.7, -3.25)], 0.18));
}

/** The horns over the cab, and the small things behind them. */
function cabRoof(kit: Car, at: Place, end: 1 | -1): void {
  // a flat horn with a drum, and two trumpets
  kit.add(YELLOW, box(1.8, 0.85, 2.3, ...at(8, 24.35, 4.3)), rod(0.38, 0.7, 'y', ...at(8.5, 25.05, 4.7), 12));
  kit.add(M.grille, box(0.1, 0.5, 1.9, ...at(7.08, 24.35, 4.3)));
  for (const [d, a, long] of [[6.85, 1.9, 3.1], [7.35, -0.5, 2.1]]) {
    const bell = rod(0.62, 0.9, 'x', 0, 0, 0, 16, 0.2);
    kit.add(YELLOW, (end > 0 ? bell.rotateY(Math.PI) : bell).translate(...at(d + 0.45, 24.9, a)), rod(0.2, long - 0.8, 'x', ...at(d + 0.4 + long / 2, 24.9, a), 8));
    kit.add(YELLOW, rod(0.42, 0.7, 'x', ...at(d + long, 24.9, a), 10));
    kit.add(M.grille, rod(0.4, 0.06, 'x', ...at(d - 0.02, 24.9, a), 12));
  }
  kit.add(RUBY, box(0.9, 0.9, 1, ...at(11, 24.8, -1.35)), box(1.1, 0.9, 0.8, ...at(15.4, 25.9, 1.75)), box(0.9, 0.5, 0.6, ...at(15.4, 25.3, 1.75)));
  kit.add(YELLOW, rod(0.42, 0.7, 'y', ...at(11, 25.5, -1.35), 12, 0.2), rod(0.42, 1.2, 'y', ...at(10.5, 25, 0.7), 12, 0.25));
  kit.add(RUBY, rod(0.62, 0.35, 'y', ...at(15, 25.4, 0.45), 14), rod(0.7, 0.6, 'y', ...at(15, 25.85, 0.45), 14, 0.15));
}

/** An axle box, seen from the engine's right: the arm under its forward spring reaches further. From the axle, as (x, y). */
const AXLE_BOX: [number, number][] = [
  [2.9, 4.45], [2.9, 4.1], [2.3, 4], [1.7, 3.6], [1.2, 3.05], [0.9, 2.6], [0.7, 2.45], [-0.6, 2.45], [-1.4, 3], [-2.3, 3.5], [-2.75, 4], [-2.85, 4.45],
];
/** The brackets under the frame to which the axle boxes are tied: their shape, how far from the pivot they are, and whose they are. */
const BRACKET: [number, number][] = [[-1.6, 5.55], [-0.85, 4.6], [-0.85, 4.35], [-0.45, 4.25], [-0.45, 3.5], [0.45, 3.5], [0.45, 4.25], [0.85, 4.35], [0.85, 4.6], [1.7, 5.55]];
const BRACKETS = [[8.05, AXLES[0]], [-4.55, AXLES[1]], [-8.4, AXLES[2]]] as const;

/** The bogie of three axles. The frame lies outside the wheels, and every axle box hangs between two springs and is tied to the frame by a rod. */
function truck(kit: Assembly, way: 1 | -1): void {
  for (const s of [-1, 1]) {
    const at = (x: number, y: number, z: number): Spot => [way * x, y, s * z];
    // the side beam is low in the middle, where the body stands on it
    kit.add(FRAME, slabUp([[-19.4, 7.64], [-19.4, 5.5], [19.4, 5.5], [19.4, 7.64], [11.4, 7.64], [10.4, 6.1], [-10.4, 6.1], [-11.4, 7.64]], 0.55, s * 6.5));
    kit.add(FRAME, box(38.9, 0.14, 1.5, 0, 5.52, s * 6.55), box(21, 0.14, 1.5, 0, 6.14, s * 6.55));
    kit.add(M.grille, box(23, 1.5, 0.1, 0, 6.88, s * 5.75));
    for (const x of [-3, 0, 3]) coil(kit, x, s * 6.65, 6.2, 7.6, 0.85);
    for (const axle of AXLES) axleBox(kit, way * axle, s);
    for (const [foot, axle] of BRACKETS) {
      const to = Math.sign(axle - foot);
      kit.add(CASTING, slabUp(placed(BRACKET, way * foot, way), 0.3, s * 6.85));
      kit.add(LABEL, box(0.95, 0.55, 0.05, ...at(foot, 5.14, 7.17)));
      kit.add(CASTING, box(Math.abs(axle - foot) - 2.6, 0.56, 0.5, ...at(foot + to * (Math.abs(axle - foot) / 2 - 0.6), 3.82, 6.5)));
      kit.add(M.brass, ...[-0.6, 0.6].map((dx) => box(0.26, 0.34, 0.4, ...at(foot + dx, 3.8, 6.95))));
      if (axle !== AXLES[2]) kit.add(CASTING, ring(0.15, 0.34, 0.3, ...at(foot + to * 1.05, 3.82, 6.85)));
    }
    // upright dampers beside the outer axles, with a blue cap, and one that lies against an arm of the body
    for (const axle of [AXLES[0], AXLES[2]]) {
      const x = axle - 0.25;
      kit.add(SOOT, rod(0.37, 2, 'y', ...at(x, 6.2, 7.85), 12)).add(paint('#83a3b4', 'bare'), rod(0.41, 0.4, 'y', ...at(x, 6.4, 7.85), 12));
      kit.add(CASTING, rod(0.26, 0.5, 'y', ...at(x, 5, 7.85), 8), box(0.8, 0.28, 1.4, ...at(x, 4.75, 7.5)));
    }
    kit.add(BLUISH, rod(0.3, 4.3, 'x', ...at(-6.75, 6.5, 7.6), 12), rod(0.17, 2, 'x', ...at(-3.7, 6.5, 7.6), 8), box(0.5, 0.55, 1.2, ...at(-9, 6.5, 7.3)));
    kit.add(CASTING, slabUp([[-3.5, 7.6], [-2, 7.6], [-2.2, 6.2], [-3.3, 6.2]].map(([x, y]): [number, number] => [way * x, y]), 0.18, s * 8.3), box(0.6, 0.5, 1.1, ...at(-2.75, 6.5, 7.8)));
    // an upright one on a tray, with two wires going up from it
    kit.add(CASTING, slabUp([[3.7, 5.5], [6, 5.5], [5.7, 4.72], [4.2, 4.72]].map(([x, y]): [number, number] => [way * x, y]), 0.25, s * 7.2), box(1.5, 0.16, 1.9, ...at(4.92, 4.8, 8)));
    damper(kit, way * 5.15, s * 8.4, 4.9, 7.55, 0.27);
    kit.add(CABLE, ...pipe([at(4.4, 4.9, 8.7), at(4, 5.6, 8.8), at(3.6, 7.5, 8.8)], 0.13), ...pipe([at(5.6, 4.9, 8.7), at(6.2, 5.7, 8.8), at(6.5, 7.5, 8.8)], 0.13));
    // a box of terminals with a stiff hose to the foot of the bracket behind it
    kit.add(LID, box(1.3, 1.35, 1.1, ...at(8.25, 6.3, 7.85))).add(LABEL, box(0.36, 0.5, 0.05, ...at(8, 6.4, 8.42)), box(0.36, 0.5, 0.05, ...at(8.5, 6.4, 8.42)));
    kit.add(CABLE, ...pipe([at(6.4, 7.5, 7.7), at(6.35, 5.3, 7.7), at(6.3, 4.2, 7.6), at(6.6, 3.66, 7.6), at(7.5, 3.62, 7.4)], 0.22));
    // cables to the ends of the axles
    kit.add(CABLE, ...pipe([at(11.65, 7.5, 8.9), at(11.6, 5.5, 8.7), at(11.9, 4.4, 8.4), at(12.6, 3.85, 8.1), at(13.2, 3.8, 7.9)], 0.13));
    kit.add(CABLE, ...pipe([at(-17.35, 7.5, 8.9), at(-17.3, 5.8, 8.8), at(-16.9, 4.6, 8.6), at(-16, 3.9, 8.4), at(-14.9, 3.65, 8.1), at(-14, 3.8, 7.9)], 0.13));
    kit.add(CABLE, ...pipe([at(-1.9, 7.5, 7.95), at(-2, 5.2, 8), at(-1.8, 4.3, 8.2), at(-1.2, 3.75, 8.4), at(0.7, 3.75, 8.7)], 0.13));
    kit.add(CABLE, ...pipe([at(2.5, 7.5, 8.85), at(2.55, 6, 8.8), at(2.9, 5, 8.5), at(3.2, 4.2, 7.6)], 0.13));
    // the middle axle earths the engine
    kit.add(BLUISH, rod(0.86, 0.22, 'z', ...at(AXLES[1], WHEEL, 7.98), 16)).add(TAN, rod(0.46, 0.75, 'z', ...at(AXLES[1], WHEEL - 0.05, 8.4), 12));
    for (const e of [-1, 1]) {
      // at both ends a bracket with a scraper for the wheel, and a pipe that blows sand before it
      kit.add(FRAME, slabUp([[e * 19.5, 5.5], [e * 17.1, 5.5], [e * 17.6, 4], [e * 18.9, 4]], 0.5, s * 6.5)).add(M.grille, box(0.9, 0.5, 0.06, e * 18.25, 4.5, s * 7.02));
      kit.add(FRAME, slabUp([[e * 17.75, 4.1], [e * 17.5, 3], [e * 17.2, 2.1], [e * 17.7, 1.9], [e * 18.3, 2.8], [e * 18.5, 4.1]], 0.45, s * 5.35));
      kit.add(M.dark, ...tubes([[e * 22.9, 4.7, s * 6], [e * 21.4, 3.55, s * 6.1], [e * 19.9, 2.75, s * 6.1], [e * 18.6, 2.35, s * 5.8]], 0.2), bar([e * 18.7, 2.4, s * 5.8], [e * 17.6, 1.42, s * 5.1], 0.42));
    }
  }
  // the motors, and dark above them
  kit.add(M.dark, ...[10, 4.7, -10].map((x) => rod(2.05, 8.5, 'z', way * x, 4.1, 0, 20)));
  kit.add(M.grille, box(36, 1.9, 8.6, 0, 5.5, 0));
  // the backs of the wheels are dark within their rims
  kit.add(SOOT, ...AXLES.flatMap((x) => [-1, 1].map((s) => rod(2.87, 0.1, 'z', way * x, WHEEL, s * 4.42, 28))));
  for (const x of [18.4, 7.3, -6.9, -18.4]) kit.add(FRAME, box(1.7, 1.3, 12, way * x, 6.3, 0));
}

function axleBox(kit: Assembly, x: number, s: number): void {
  // the wheel is dark inside the disc of its brake; what shows that it turns stands out from this
  kit.add(paint('#625d56'), rod(2.42, 0.1, 'z', x, WHEEL, s * 5.495, 28));
  kit.add(CASTING, slabUp(placed(AXLE_BOX, x, s), 0.35, s * 6.75), rod(1.22, 0.9, 'z', x, WHEEL, s * 6.75, 18), rod(0.97, 0.45, 'z', x, WHEEL, s * 7.35, 18));
  kit.add(LID, rod(0.72, 0.4, 'z', x, WHEEL, s * 7.7, 16));
  kit.add(M.grille, ...[[0.45, 2.72], [-0.7, 2.68]].map(([dx, y]) => rod(0.14, 0.06, 'z', x + s * dx, y, s * 7.12, 8)));
  for (const e of [-1, 1]) {
    kit.add(CASTING, box(1.8, 0.3, 1.7, x + e * 2.05, 4.3, s * 6.6));
    coil(kit, x + e * 2.06, s * 6.62, 4.45, 5.45, 0.9);
  }
}

/** What can be seen below the sill: a floor, the transformer between the bogies, sand boxes, treads under the doors. */
function belly(kit: Car): void {
  kit.add(DARK, box(L - 13.6, 0.4, 18.9, 0, 7.85, 0));
  oil(kit);
  for (const s of [-1, 1]) {
    for (const x of [15.3, -15.55]) sandBox(kit, x, s);
    // valves of the air pipes, and a box behind them
    kit.add(DARK, box(1.9, 2.4, 1.8, -12.4, 5.6, s * 7.2)).add(BLUISH, rod(0.32, 0.6, 'z', -12.6, 7.05, s * 8.5, 10), rod(0.32, 0.6, 'z', -11.7, 7.05, s * 8.5, 10), ...tubes([[-13.6, 7.6, s * 8.6], [-13.6, 5.2, s * 8.5]], 0.16));
    for (const end of [1, -1]) ladder(kit, s, end);
  }
}

/** The transformer hangs in the middle. A pump drives its oil through a pipe along the foot of the tank and up to the coolers. */
function oil(kit: Car): void {
  kit.add(DARK, box(14.9, 5.7, 11, 1.45, 4.8, 0));
  kit.add(M.grille, box(27.4, 3, 9, 0, 6.15, 0));
  const steel = paint('#8c9297');
  for (const s of [-1, 1]) {
    const at = (x: number, y: number, z: number): Spot => [x, y, s * z];
    // the wall of the tank with its stiffeners, and ledges along its foot
    kit.add(DARK, ...[-5.85, -4.1, -1.15, 1.7, 4.5, 7.4, 8.75].map((x) => box(0.3, 4, 0.45, ...at(x, 5.6, 5.7))));
    kit.add(DARK, box(14.9, 0.18, 1.1, ...at(1.45, 3.62, 5.95)), box(14.9, 0.16, 0.8, ...at(1.45, 2.95, 5.8)));
    kit.add(steel, rod(0.32, 14.2, 'x', ...at(2.6, 2.54, 7.05), 12), ...tubes([at(9.65, 2.54, 7.05), at(10.6, 2.85, 6.95), at(11.9, 3.7, 6.5), at(13.6, 4.7, 6.1)], 0.32));
    kit.add(steel, rod(0.47, 0.3, 'x', ...at(-4.55, 2.54, 7.05), 14), ...[8.45, 8.85].map((x) => rod(0.5, 0.2, 'x', ...at(x, 2.54, 7.05), 14)));
    kit.add(M.grille, ...[-2.65, 0.2, 5.65].map((x) => rod(0.36, 0.12, 'x', ...at(x, 2.54, 7.05), 12)));
    for (const x of [-2.65, 0.2, 3, 5.65]) kit.add(DARK, box(0.8, 0.14, 1.9, ...at(x, 2.12, 6.4)), box(0.14, 0.6, 1.9, ...at(x + 0.33, 1.85, 6.4)));
    kit.add(steel, ...tubes([at(2.6, 3.45, 6.4), at(-5.5, 3.45, 6.4), at(-5.5, 5, 6.5)], 0.13));
    kit.add(CASTING, box(0.7, 1.25, 0.6, ...at(-5.85, 5.5, 6.6)));
    // down, through a valve, the pump and its bellows, and up again
    kit.add(steel, ...tubes([at(-0.4, 7.6, 6.4), at(-0.4, 5, 6.4), at(0, 4.75, 6.45), at(1.7, 4.75, 6.5)], 0.24));
    kit.add(SOOT, box(0.9, 0.9, 0.9, ...at(0.75, 4.7, 6.5)), rod(0.3, 1.2, 'z', ...at(0.75, 4.55, 6.9), 10)).add(TAN, rod(0.2, 0.7, 'x', ...at(0.5, 5.75, 6.7), 8));
    kit.add(steel, rod(0.62, 2.7, 'x', ...at(3, 4.8, 6.6), 14)).add(SOOT, rod(0.6, 2, 'x', ...at(5.45, 4.8, 6.6), 14), ...[4.38, 6.5].map((x) => rod(0.76, 0.22, 'x', ...at(x, 4.8, 6.6), 16)));
    kit.add(steel, ...[6.95, 7.3, 7.65, 8].map((x, i) => rod(i % 3 ? 0.5 : 0.6, 0.2, 'x', ...at(x, 4.8, 6.6), 14)), ...tubes([at(6.5, 4.8, 6.6), at(9.4, 4.85, 6.55), at(10.5, 5.35, 6.4), at(11.2, 6.3, 6.2), at(11.3, 7.6, 6.1)], 0.3));
    kit.add(LABEL, box(0.6, 0.65, 0.12, ...at(4.95, 4.35, 7.3)));
    kit.add(M.black, ...pipe([at(4.9, 4, 7.2), at(5.6, 3.55, 7), at(6.9, 3.5, 6.9), at(7.7, 4.2, 6.8)], 0.12), ...pipe([at(1, 4.3, 7), at(1.6, 3.7, 6.9), at(3.4, 3.6, 6.9), at(4.6, 4.1, 7)], 0.12));
    // a box of terminals with white and green plates
    kit.add(DUST, box(1.7, 1.1, 0.9, ...at(10.85, 7.05, 8.9))).add(LABEL, ...[10.45, 11.22].map((x) => box(0.68, 0.98, 0.06, ...at(x, 7.05, 9.38))));
    kit.add(paint('#7fa07a', 'bare'), ...[10.45, 11.22].map((x) => box(0.6, 0.3, 0.05, ...at(x, 7.1, 9.42)))).add(M.bright, ...pipe([at(9.8, 7.6, 9.2), at(9.8, 6.55, 9.2), at(10.2, 6.4, 9.2)], 0.15));
  }
}

/** A box for sand, whose front leans back between two cheeks so that the lid can be reached. */
function sandBox(kit: Car, x: number, s: number): void {
  const metal = paint('#838887');
  const out = (line: [number, number][]): [number, number][] => line.map(([z, y]) => [s * z, y]);
  kit.add(metal, stretched(out([[9.42, 5.12], [9.42, 5.82], [8.65, 7.65], [5.8, 7.65], [5.8, 4.28], [8.15, 4.28]]), x - 1.4, x + 1.4));
  for (const e of [-1.44, 1.44]) kit.add(metal, stretched(out([[9.5, 7.65], [9.5, 5.08], [8.2, 4.22], [5.7, 4.22], [5.7, 7.65]]), x + e - 0.07, x + e + 0.07));
  kit.add(PALE, rod(0.46, 0.3, 'z', 0, 0, 0, 14).rotateX(-s * 0.4).translate(x, 6.85, s * 9.1), bar([x - 0.7, 7.05, s * 9.15], [x + 0.6, 6.8, s * 9.3], 0.17));
}

/** The treads under a door, and the curved plate that carries them. */
function ladder(kit: Car, s: number, end: number): void {
  const X = (d: number): number => end * (L / 2 - d);
  for (const y of [6.3, 4.42, 2.55]) kit.add(TREAD, box(2.9, 0.2, 1.5, X(14.4), y, s * 8.9), box(2.9, 0.34, 0.12, X(14.4), y - 0.05, s * 9.62));
  const arm = [[12.35, 7.65], [12.3, 6.1], [12.25, 5.2], [11.75, 4.5], [11.7, 3.9], [11.95, 3.1], [12.55, 2.55], [13.4, 2.2], [13.4, 2.62], [12.8, 2.92], [12.35, 3.35], [12.15, 3.95], [12.25, 4.35], [12.7, 4.75], [12.75, 5.2], [12.8, 6.1], [12.8, 7.65]];
  kit.add(TREAD, slabUp(arm.map(([d, y]): [number, number] => [X(d), y]), 0.12, s * 9.4));
}

/** The long rails either side of the doors. */
function rails(kit: Car): void {
  for (const end of [1, -1]) {
    for (const d of [16.3, 11.76]) {
      const x = end * (L / 2 - d);
      for (const s of [-1, 1]) {
        kit.add(M.bright, ...pipe([[x, 8.25, s * 9.7], [x, 8.6, s * 10.1], [x, 19.3, s * 10.1], [x, 19.65, s * 9.7]], 0.28));
      }
    }
  }
}

export function hxd3d(livery: Livery): Car {
  const kit = new Car();
  shell(kit, String(livery.number).padStart(4, '0'));
  belly(kit);
  rails(kit);
  for (const end of [1, -1] as const) {
    front(kit, end);
    roofGear(kit, end);
  }
  return kit;
}
