import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { bar, box, rod, shade } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { Car, FacePen, M, type SidePen, loft, prism, slab, slabUp } from '../kit';
import { type Level, type Point, type Section, Shell, type Spot, read, trued } from './shell';
import { crest, dongfeng, glass, hose, janney, loop, pipe, shutters, slits, warning, yoke } from './gear';

/**
 * DF4B diesel locomotive, measured with cameras fitted to photographs of 9233
 * (from both sides), 9240, 6540, 2212, 2658, 9039 and 9294. Cab I is in front,
 * the fans are next to cab II. Distances `d` are from the foremost point of a
 * cab backwards, `x` from the middle of the engine forwards.
 */

const LENGTH = 128.06;
const HALF = LENGTH / 2;
const WIDE = 10.34;
/** What is given below for the body is so much smaller in truth; what hangs from the floor is told in true millimetres. */
const TRUE: Section = { y: 0.975, z: 0.96 };

const SHELL = new Shell({
  length: LENGTH,
  half: WIDE,
  reach: 10.6,
  foot: 7.63,
  bend: { bow: 1.6, across: 2, along: 7 },
  // leaning forwards up to the rail below the windscreens, and back above it
  profile: [[4, 1.26], [18, 0], [25, 1.81]],
  // the brow over the windscreens comes down round the corners to the gutter along the side
  eaves: [[0, 24.22], [0.96, 24.05], [2, 23.8], [3, 23.4], [3.9, 23.2], [12.2, 23.2], [12.65, 22.95]],
});

interface Look {
  body: string;
  band: string;
  roof: string;
  apron: string;
  plough: string;
  vane: string;
  /** The edges of the band that comes to a point on the front, by the distance from the middle. */
  above: Point[];
  below: Point[];
  /** The badge on the front: height of the middle of its ring, and the radius of that. */
  badge: [y: number, r: number];
  /** Built in Ziyang, for goods trains, and later given a box on each hood that cools the cab. */
  ziyang: boolean;
  depot: string;
}

const LOOKS: Record<string, Look> = {
  // 9233
  green: {
    body: '#1c5b41', band: '#b9dfd4', roof: '#8f989d', apron: '#77828d', plough: '#bd2a22', vane: '#b7c4bb',
    above: [[0, 14.16], [1.25, 14.8], [2.06, 15.28], [3.3, 15.97], [4.04, 16.3], [5.1, 16.78], [6.3, 17.13], [7.3, 17.36], [8.2, 17.45], [9, 17.46]],
    below: [[0, 12.99], [2, 14.2], [3.24, 14.94], [4.5, 15.42], [5.4, 15.76], [6.35, 16.06], [7.2, 16.33], [8.2, 16.47], [9, 16.47]],
    badge: [15.75, 1.12], ziyang: true, depot: '京局怀段',
  },
  // 2658
  orange: {
    body: '#e0341c', band: '#eca71e', roof: '#7d8b99', apron: '#565963', plough: '#c0261f', vane: '#7c3a38',
    above: [[0, 12.55], [1, 13.3], [2, 14.22], [3, 14.95], [4, 15.62], [5, 16.2], [6, 16.7], [7, 17.1], [8, 17.35], [9, 17.46]],
    below: [[0, 10.7], [1.12, 11.94], [2, 12.8], [3.14, 13.65], [4.1, 14.36], [5.12, 15.05], [6.35, 15.77], [7.5, 16.27], [8.6, 16.45], [9, 16.47]],
    badge: [15.6, 1.82], ziyang: false, depot: '宁局邕段',
  },
};

const WHITE = '#eeece4';
const RED = '#b0281f';

/** Slats that stand upright in an opening with rounded corners. */
function upright(pen: SidePen, x0: number, x1: number, y0: number, y1: number, body: string, slats: number, r = 0.45): void {
  pen.round(x0 - 0.2, x1 + 0.2, y0 - 0.2, y1 + 0.2, r + 0.2, shade(body, 1.25));
  pen.round(x0, x1, y0, y1, r, shade(body, 0.4));
  const step = (x1 - x0) / slats;
  for (let i = 0; i < slats; i++) pen.fill(x0 + (i + 0.3) * step, x0 + (i + 0.8) * step, y0 + 0.12, y1 - 0.12, shade(body, 1.12));
}

/** One of the windows along the engine, and the slats below it. */
function bay(pen: SidePen, x0: number, x1: number, body: string): void {
  pen.pane(x0 + 0.2, x1 - 0.2, 18.45, 21.85, 0.45, shade(body, 0.45), 0.2);
  upright(pen, x0 + 0.25, x1 - 0.25, 12.95, 16.25, body, 9);
}

/** The pair of hatches through which the engine draws its air. */
function hatches(pen: SidePen, x0: number, x1: number, body: string): void {
  const middle = (x0 + x1) / 2;
  for (const [a, b] of [[x0, middle - 0.12], [middle + 0.12, x1]]) {
    pen.seam(a, b, 12.95, 17.05, shade(body, 0.4), 0.18);
    pen.round(a + 0.95, b - 0.95, 13.4, 16.4, 0.2, '#37332f');
  }
}

/** A door and the step below it. */
function door(pen: SidePen, a: number, b: number, body: string): void {
  const [x0, x1] = [Math.min(a, b), Math.max(a, b)];
  pen.line([[x0, 12.4], [x0, 21.9], [x0 + 0.35, 22.25], [x1 - 0.35, 22.25], [x1, 21.9], [x1, 12.4], [x1 - 0.35, 12.05], [x0 + 0.35, 12.05], [x0, 12.4]], 0.17, shade(body, 0.4));
  pen.fill(x0 + 0.5, x1 - 0.55, 8.8, 9.6, '#3b3a37');
}

/** The part of the drawing of a side that belongs to a cab: what lies round the corner, its windows, its door. */
function cabSide(pen: SidePen, p: Look, end: 1 | -1, number: number): void {
  const X = (y: number, d: number): number => HALF + end * SHELL.onSheet(y, d);
  const between = (y: number, d0: number, d1: number): [number, number] => [Math.min(X(y, d0), X(y, d1)), Math.max(X(y, d0), X(y, d1))];
  const dark = shade(p.body, 0.45);
  // the band rises by its own width behind the front
  const rise: Point[] = [[X(17, 0.9), 16.46], [X(17, 2.5), 16.52], [X(17, 4.5), 16.48], [X(17, 7.1), 16.42], [X(17, 8.4), 17.08]];
  const crestOf: Point[] = [[X(17, 0.9), 17.45], [X(17, 2.5), 17.53], [X(17, 4.5), 17.46], [X(17, 7.1), 17.38], [X(17, 8.4), 18.12]];
  pen.poly([...rise, ...crestOf.reverse()], p.band);
  pen.poly([[X(9.9, 6.3), 9.68], [X(9.9, 13), 9.68], [X(9.9, 13), 10.24], [X(9.9, 6.3), 10.24]], p.band);
  // a fixed window on the corner, and one that slides
  glass(pen, [[X(18.5, 1.3), 18.55], [X(23, 2.5), 23.05], [X(23, 4), 23.05], [X(18.5, 4), 18.55]], 0.75, dark, 0.2);
  const [f0, f1] = between(20, 4.5, 7.3);
  pen.round(f0, f1, 18.3, 22.75, 0.8, shade(p.body, 1.2));
  pen.pane(...between(20, 4.85, 6.75), 18.7, 22.4, 0.4, dark, 0.12);
  pen.text(end > 0 ? 'I' : 'II', X(21, 7.95), 21.45, 1.05, WHITE, undefined, 'song');
  door(pen, X(20, 8.55), X(20, 11.75), p.body);
  pen.pane(...between(20, 9, 10.85), 18.9, 21.6, 0.45, dark, 0.28);
  // the number starts where the viewer's left is
  const [n0, n1] = between(12, 3.03, 7.27);
  dongfeng(pen, '4', number, pen.far ? n1 : n0, pen.far ? n0 : n1, 11.98, 0.96, WHITE);
  if (!p.ziyang) warning(pen, X(15.3, 4.95), 14.95, 15.72, 0.5, 1.9, WHITE);
  pen.text('救援吊座', X(8.05, 6.82), 8.05, 0.46, WHITE, 1.95, 'hei');
}

/** The plate of the works, at the left end of either side. */
function maker(pen: SidePen, x: number, ziyang: boolean): void {
  const s = pen.far ? -1 : 1;
  if (ziyang) {
    pen.round(x - 1.85, x + 1.85, 7.84, 9.6, 0.3, WHITE);
    pen.round(x - 1.68, x + 1.68, 8.0, 9.44, 0.22, RED);
    pen.poly([[-1.45, 8.62], [-1.2, 9.28], [-0.85, 9.3], [1.5, 8.86], [1.5, 8.62]].map(([a, y]): Point => [x + s * a, y]), WHITE);
    pen.poly([[-0.95, 8.84], [-0.9, 9.1], [-0.5, 9.08], [0.7, 8.84]].map(([a, y]): Point => [x + s * a, y]), RED);
    pen.fill(x - 1.5, x + 1.5, 8.48, 8.55, WHITE);
    pen.text('资阳内燃机车厂', x, 8.26, 0.36, WHITE, 2.9, 'hei');
    pen.text('最高速度100km/h', x + s * 4.9, 8.2, 0.42, WHITE, 4.6, 'hei');
    return;
  }
  // the badge of the Dalian works: a barrel with DL in a ring between the words for traction
  const barrel: Point[] = [[-1.6, 9.35], [0, 9.65], [1.6, 9.35], [1.6, 8.3], [0, 8.05], [-1.6, 8.3], [-1.6, 9.35]];
  pen.line(barrel.map(([a, y]) => [x + a, y]), 0.1, WHITE);
  pen.line(Array.from({ length: 17 }, (_, i): Point => [x + 0.5 * Math.cos((i * Math.PI) / 8), 9.16 + 0.33 * Math.sin((i * Math.PI) / 8)]), 0.07, WHITE);
  pen.text('火', x - s * 0.98, 9.08, 0.55, WHITE, undefined, 'hei');
  pen.text('力', x + s * 0.98, 9.08, 0.55, WHITE, undefined, 'hei');
  pen.text('DL', x, 9.2, 0.36, WHITE, undefined, 'hei');
  pen.text('大连机车车辆厂', x, 8.66, 0.3, WHITE, 1.9, 'hei');
  pen.text('1999', x, 8.34, 0.34, WHITE, undefined, 'hei');
}

function side(pen: SidePen, p: Look, number: number): void {
  const dark = shade(p.body, 0.4);
  const X = (x: number): number => HALF + x;
  pen.fill(0, LENGTH, pen.low, pen.high, p.body);
  pen.modelling(0.1);
  pen.fill(8.4, LENGTH - 8.4, 17.08, 18.12, p.band);
  pen.fill(13, LENGTH - 13, 9.68, 10.24, p.band);
  // the cooling room: slats above, and below them four doors that are all slats
  const walls = [-51.1, -43.8, -36.4, -29.2, -22.2];
  for (const [i, x0] of walls.slice(0, 4).entries()) {
    const x1 = walls[i + 1];
    upright(pen, X(x0 + 0.75), X(x0 + 6.35), 18.7, 21.85, p.body, 13, 0.6);
    pen.fill(X(x0 + 0.55), X(x1 - 0.55), 11.5, 16.95, dark);
    const step = (x1 - x0 - 1.1) / 17;
    for (let k = 0; k < 17; k++) pen.fill(X(x0 + 0.55 + (k + 0.25) * step), X(x0 + 0.55 + (k + 0.8) * step), 11.5, 16.95, shade(p.body, 1.02));
    pen.seam(X(x0 + 0.08), X(x1 - 0.08), 11.12, 17.05, dark, 0.13);
  }
  // the door in the middle, and what each side has next to it
  const plan = pen.far
    ? { bays: [[-19.1, -13.1], [-9.2, -3.2], [25.9, 31.8], [37.1, 43]], pair: [7.2, 16.3], door: [-1.4, 1.7] }
    : { bays: [[2.6, 8.6], [12.5, 18.4], [25.6, 31.5], [37, 42.8]], pair: [-15.9, -6.8], door: [-1.7, 1.4] };
  for (const [a, b] of plan.bays) bay(pen, X(a), X(b), p.body);
  hatches(pen, X(plan.pair[0]), X(plan.pair[1]), p.body);
  const [d0, d1] = plan.door;
  door(pen, X(d0), X(d1), p.body);
  pen.pane(X(d0 + 0.6), X(d1 - 0.6), 18.95, 21.7, 0.45, dark, 0.22);
  cabSide(pen, p, 1, number);
  cabSide(pen, p, -1, number);
  maker(pen, X(pen.far ? 47.1 : -47.1), p.ziyang);
  pen.text(p.depot, X(pen.far ? -6.05 : 6.05), 11.53, 0.95, WHITE, 3.5, 'song');
  for (const x of [-37.4, 37.4]) pen.text('架车处', X(x), 8, 0.4, WHITE, 1.3, 'hei');
}

function face(pen: FacePen, p: Look): void {
  const w = SHELL.edge;
  pen.fill(-w, w, pen.low, pen.high, p.body);
  pen.modelling(0.08);
  const line = (points: Point[], s: number): Point[] => points.map(([a, y]) => [s * a, y]);
  for (const s of [1, -1]) {
    pen.poly([...line(p.above, s), ...line(p.below, s).reverse()], p.band);
    pen.pane(s < 0 ? -7.62 : 1.17, s < 0 ? -1.17 : 7.62, 18.72, 23.08, 0.8, shade(p.body, 0.5), 0.22);
    if (p.ziyang) warning(pen, s * 7.16, 11.52, 12.36, 0.54, 2.5, WHITE);
  }
  crest(pen, 0, ...p.badge, WHITE);
}

/** Where the lamps are: off the centre line, the white one outside. */
const LAMPS = { y: 14.13, white: 8.11, red: 6.7 };

/** The ledges, ribs and rails that run round the front, and the brow over it. */
function belts(kit: Car, p: Look): void {
  const body = paint(p.body);
  const band = paint(p.band);
  const way = (y: number, d: number): number => SHELL.way(y, d);
  kit.add(body, SHELL.gutter([[0, -0.2], [0.34, -0.2], [0.42, 0.02], [0.34, 0.16], [0, 0.2]], 12.65));
  // ribs run round the front in the lower band and end in steps on the sides
  for (const [y0, y1, d] of [[8.72, 9.24, 4.9], [9.24, 9.72, 5.65], [9.72, 10.26, 6.42]]) {
    const [a, b] = [way(y0, d), (y0 + y1) / 2];
    const section: Point[] = [[0, y0], [0.16, y0 + 0.04], [0.16, b - 0.05], [0.06, b - 0.03], [0.06, b + 0.03], [0.16, b + 0.05], [0.16, y1 - 0.04], [0.06, y1]];
    kit.add(band, SHELL.belt(section.map(([off, y]) => ({ off, y, from: -a, to: a })), 0.3));
  }
  // the lower edge of the front hangs a little lower than that of the side
  const hem = way(7.4, 7.1);
  kit.add(body, SHELL.belt([[-0.3, 7.12], [0, 7.13], [0, 7.65]].map(([off, y]) => ({ off, y, from: -hem, to: hem }))));
  const ledge = (from: number, to: number) => SHELL.belt([[0, 10.44], [0.55, 10.46], [0.6, 10.54], [0.55, 10.62], [0, 10.62]].map(([off, y]) => ({ off, y, from, to })));
  const [l0, l1] = [way(10.5, 1.78), way(10.5, 7.6)];
  kit.add(body, ledge(-7.35, 7.35), ledge(l0, l1), ledge(-l1, -l0));
}

/** The apron below the front, and the plough with its three slots on either side. */
function plough(kit: Car, p: Look): void {
  const red = paint(p.plough);
  const around = (y: number, off: number, d: number) => ({ y, off, from: -SHELL.way(y, d), to: SHELL.way(y, d) });
  SHELL.plate(kit, paint(p.apron), [around(3.95, -0.32, 5.2), around(5.6, -0.3, 5.65), around(6.5, -0.3, 6.1), around(7.2, -0.3, 6.65), around(7.66, -0.3, 7)]);
  SHELL.plate(kit, red, [around(1.25, -0.02, 3.4), around(2.54, -0.04, 4.15), around(4, -0.2, 4.95), around(4.02, -0.34, 4.9)]);
  for (const s of [1, -1]) {
    for (const [a0, a1, y0, y1] of [[1.46, 7.25, 3.2, 3.7], [0.96, 6.8, 2.33, 2.82], [0.43, 6.3, 1.46, 1.98]]) {
      const middle = (y0 + y1) / 2;
      const off = read([[1.25, -0.02], [2.54, -0.04], [4, -0.2]], middle) + 0.05;
      kit.add(M.grille, SHELL.belt([[y0, 0.2], [middle, 0], [y1, 0.2]].map(([y, inset]) => ({ off, y, from: s > 0 ? a0 + inset : -a1 + inset, to: s > 0 ? a1 - inset : -a0 - inset }))));
    }
    // plates to step on at its foot
    kit.add(red, slab([[HALF - 1.4, s * 4.6], [HALF + 0.4, s * 5], [HALF + 0.25, s * 7.2], [HALF - 1, s * 9.2], [HALF - 2, s * 9.7]], 1.2, 1.34));
  }
}

/** The lamps low down, in boxes that stand out from the front, and the big one on the hood. */
function lampBoxes(kit: Car, p: Look): void {
  const [frame, dull] = [paint('#cfd2cf'), paint('#c9cdca')];
  for (const s of [1, -1]) {
    kit.add(paint(p.body), slab([[HALF - 0.32, s * 5.68], [HALF - 0.32, s * 9.17], [HALF - 2.9, s * 9.75], [HALF - 2.9, s * 5.68]], 13.32, 14.94));
    kit.add(frame, box(0.24, 1.74, 3.6, HALF - 0.32, LAMPS.y, s * 7.42));
    kit.sign(3.56, 1.7, (pen) => {
      pen.fill(-1.78, 1.78, 0, 1.7, '#dfe0da');
      pen.round(-1.56, 1.56, 0.2, 1.5, 0.2, '#a9afad');
      for (let i = 0; i < 10; i++) pen.fill(-1.42 + i * 0.3, -1.3 + i * 0.3, 0.24, 1.46, '#cfd3d0');
      for (const z of [LAMPS.white, LAMPS.red]) pen.disc(s * (7.42 - z), 0.85, 0.64, '#6f7574');
    }, (board) => board.translate(HALF - 0.19, LAMPS.y, s * 7.42));
    // the little marker lamp on the side
    if (p.ziyang) kit.add(paint('#e4e4dd'), rod(0.4, 0.75, 'x', HALF - 4.3, 14.88, s * 10.12, 12, 0.24), box(0.5, 0.2, 0.7, HALF - 4.3, 15.12, s * 9.95));
  }
  const roof = paint(p.roof);
  kit.add(roof, rod(1.4, 6, 'x', HALF - 4.25, 26.4, 0, 32));
  kit.add(paint(shade(p.roof, 0.65)), rod(1.44, 0.34, 'x', HALF - 1.32, 26.4, 0, 32));
  kit.add(dull, rod(1.08, 0.1, 'x', HALF - 1.14, 26.4, 0, 28));
  kit.add(roof, rod(0.6, 0.5, 'y', HALF - 3, 28, 0, 16), rod(0.68, 0.14, 'y', HALF - 3, 28.28, 0, 16), loop(HALF - 5.15, 27.75, 0, 0.36));
}

/** An upright rail beside a door. */
function handrail(kit: Car, x: number, s: number): void {
  kit.add(paint('#b9a59c', 'bare'), bar([x, 9.15, s * 10.68], [x, 18.95, s * 10.68], 0.2), ...[9.25, 18.85].map((y) => box(0.3, 0.2, 0.55, x, y, s * 10.5)));
}

/** Rails, wipers, horns, the coupler and what hangs next to it. */
function fittings(kit: Car, p: Look): void {
  const rail = paint(p.ziyang ? shade(p.body, 1.25) : '#d5d6d0', 'bare');
  const roof = paint(p.roof);
  for (const s of [1, -1]) {
    const on = (a: number, y: number, off: number): Spot => [SHELL.nose(y, a) + off, y, s * a];
    kit.add(rail, ...pipe(0.2, on(2.7, 17.86, 0), on(2.7, 17.86, 0.35), on(5.2, 17.86, 0.36), on(7.4, 17.86, 0.35), on(7.4, 17.86, 0)));
    kit.add(rail, ...pipe(0.2, ...SHELL.round(17.95, s * SHELL.way(17.95, 3.1), s * SHELL.way(17.95, 7.5), 0.3, 4)));
    kit.add(M.black, ...pipe(0.13, on(5.75, 23.8, 0.32), on(6.95, 21.35, 0.22)), bar(on(7.33, 22, 0.24), on(s > 0 ? 7.15 : 6.45, 19.6, 0.24), 0.17));
    // rails beside the doors, and the glass that keeps the wind off the window
    for (const d of [8.4, 12.75]) handrail(kit, HALF - d, s);
    kit.add(paint(p.vane), box(0.14, 4.1, 0.72, HALF - 3.8, 20.55, s * 10.19));
  }
  for (const z of p.ziyang ? [-1.95, 0, 1.95] : [-2.15]) {
    kit.add(p.ziyang ? paint('#a79468') : roof, rod(0.13, 1.1, 'x', HALF - 6.3, 29.42, z, 10), rod(0.14, 0.45, 'x', HALF - 5.55, 29.42, z, 12, 0.46));
    kit.add(roof, rod(0.5, 0.45, 'x', HALF - 7.1, 29.42, z, 14), box(0.5, 1.1, 0.3, HALF - 7.1, 28.85, z));
  }
  if (!p.ziyang) {
    kit.add(roof, box(0.5, 0.9, 0.5, HALF - 7.8, 28.75, -3.8), box(0.16, 1, 0.16, HALF - 7.6, 29.45, -3.8));
    // slits in the shoulders of the hood
    for (const s of [1, -1]) for (const y of [26.85, 27.08, 27.31, 27.54]) kit.add(M.grille, box(1.3, 0.1, 0.5, HALF - 12.3, y, s * (7.42 + (27.54 - y) * 0.65)));
  } else {
    kit.add(paint(shade(p.roof, 0.86)), box(4.3, 2.1, 7.3, HALF - 9.97, 29.23, 0), box(4.4, 0.12, 7.4, HALF - 9.97, 30.27, 0));
    kit.add(M.grille, box(3.5, 1.4, 7.36, HALF - 9.97, 29.15, 0));
  }
  janney(kit, HALF + 1.9, 5.4);
  yoke(kit, HALF + 1.9, 5.4);
  kit.add(M.black, bar([HALF - 1.8, 5.1, -2.9], [HALF - 0.3, 5.05, -2.9], 0.42), ...hose([HALF - 0.4, 5.05, -2.9], [HALF + 1.5, 2.6, -2.65], [HALF + 0.35, 1.7, -0.35]));
  kit.add(paint('#b5392c'), bar([HALF - 0.3, 5.3, -2.6], [HALF - 0.2, 4.7, -3.6], 0.18));
  kit.add(paint(p.apron, 'bare'), ...pipe(0.18, [HALF - 1.6, 3.9, 7.6], [HALF - 1.75, 5.05, 7.5], [HALF - 1.5, 5.2, 5.9], [HALF - 1, 5.05, 4.3], [HALF + 0.3, 4.2, 1.2]), box(0.6, 1, 0.9, HALF - 1.6, 5.3, 5.9));
}

/** Everything that stands out from a front. */
function front(p: Look, number: number): Car {
  const kit = new Car();
  belts(kit, p);
  plough(kit, p);
  lampBoxes(kit, p);
  fittings(kit, p);
  // the plate with the name and the number lies on the ribs
  kit.sign(5.74, 1.5, (pen) => {
    pen.fill(-2.87, 2.87, 0, 1.5, WHITE);
    pen.fill(-2.69, 2.69, 0.17, 1.33, RED);
    dongfeng(pen, '4', number, -2.42, 2.42, 0.75, 1.02, WHITE);
  }, (board) => board.translate(SHELL.nose(9.5, 0) + 0.22, 9.52, 0));
  return kit;
}

/** The section of the roof between the cabs, as (z, y) from one gutter to the other: steep sides under a flat top. */
const CROWN = 28.85;
const ROOF: Point[] = (() => {
  const right: Point[] = [[WIDE, 22.95], [10.6, 22.95], [10.6, 23.32], [WIDE - 0.12, 23.36], [7, 28.35], [5.2, 28.58], [2.8, 28.78]];
  return [...right, [0, CROWN], ...right.map(([z, y]): Point => [-z, y]).reverse()];
})();

/** The hood over a cab, fitted to its outline in eight photographs, which passes into that section. */
const HOOD: Level[] = [24.3, 24.7, 25.2, 25.8, 26.4, 27, 27.5, 27.9, 28.2, 28.35, 28.46, 28.58, 28.68, 28.78, CROWN].map((y) => {
  const up = Math.min((y - 24.2) / (CROWN - 24.2), 1);
  const end = read(ROOF.slice(3, 8).map(([z, h]): Point => [h, z]), y);
  const half = end + 1.2 * Math.sin(Math.PI * Math.min((y - 24.2) / 4.15, 1));
  return { y, half, end, back: 0.9 + 6.93 * (1 - (1 - up ** 1.28) ** (1 / 1.28)), bow: 1.6 + 2.6 * up, across: Math.min(half, 5 - 2.6 * up), along: 7 + 1.2 * up };
});
/** How far from the front the two meet, in a joint that leans back. */
const joint = (y: number): number => 13.1 + 0.27 * (y - 23.4);

/** Where the two chargers breathe out through the roof. */
const EXHAUSTS = [-10.9, 12.75];

/** What stands on the roof between the cabs, after the outlines of 9039 and 9294 against the sky. */
function roofGear(kit: Car, p: Look): void {
  const roof = paint(p.roof);
  const dark = paint(shade(p.roof, 0.72));
  for (const z of [-6.92, 6.92]) kit.add(dark, box((HALF - joint(28.38)) * 2 - 0.4, 0.24, 0.26, 0, 28.38, z));
  // a strip over each joint
  const strip = prism(ROOF.map(([z, y]): Point => [z * 1.007, y + 0.05]), -0.14, 0.14).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, -0.27, 0, 0, 0)).translate(HALF - joint(0), 0, 0);
  kit.add(roof, strip, strip.clone().rotateY(Math.PI));
  // covers that can be lifted off the engine
  const cover = (x0: number, x1: number): THREE.BufferGeometry => prism([[6, 28.3], [6, 28.72], [2.8, 29], [0, 29.07], [-2.8, 29], [-6, 28.72], [-6, 28.3]], x0, x1);
  kit.add(roof, ...[[-8.9, -4.2], [-2.4, 2.4], [4.2, 9], [15.2, 19.7], [21.8, 26.4], [28.5, 33.1], [35.2, 39.8]].map(([a, b]) => cover(a, b)));
  for (const x of [-48.5, -41.4, -34.6, -27.6, -20.6, -12.9, -3.3, 3.3, 9.9, 17.5]) kit.add(M.steel, loop(x, 28.55, 6.45), loop(-x, 28.55, -6.45));
  for (const x of EXHAUSTS) kit.add(paint('#5f5650'), box(2.4, 1.6, 2.4, x, 29.45, 0)).add(M.black, box(1.9, 0.06, 1.9, x, 30.26, 0));
  for (const x of [-43, -29.4]) shutters(kit, x, CROWN, 11.8, 4.8, dark);
  if (p.ziyang) {
    kit.add(paint(shade(p.roof, 0.86)), box(19.6, 0.16, 1.2, -41.5, 28.68, 4.9));
    // the eye of a camera, or so it looks, behind the box on cab II
    kit.add(roof, rod(0.62, 2.8, 'x', -50.8, 29.2, 4.4, 16), box(0.5, 0.7, 0.5, -50.8, 28.6, 4.4));
  }
  // slits in the slopes next to the doors in the middle
  for (const s of [1, -1]) {
    const x = s * 7.7;
    const at = (t: number, off: number): [number, number] => [23.5 + 3.4 * t + off * 0.56, (WIDE - 0.2 - (3.4 * t * 3.22) / 4.99 + off * 0.83) * s];
    const [[y0, z0], [y1, z1]] = [at(0, 0.03), at(1, 0.03)];
    const board = new THREE.PlaneGeometry(2.6, Math.hypot(y1 - y0, z1 - z0));
    board.rotateX(-Math.atan2(Math.abs(z1 - z0), y1 - y0));
    if (s < 0) board.rotateY(Math.PI);
    kit.paste(slits(2.6, 4.05, 9, p.roof), board.translate(x, (y0 + y1) / 2, (z0 + z1) / 2));
    const [y, z] = at(1.04, 0.16);
    kit.add(roof, bar([x - 1.4, y, z], [x + 1.4, y, z], 0.3));
    for (const at of [-1.95, 2.2]) handrail(kit, s * at, s);
  }
}

/** Where the seams of the doors in front of the batteries are; the last part of the box has none. */
const SEAMS = [-12.8, -9.25, -5.75, -2.35, 2.9, 6.4, 9.85, 13.25, 16.6];
const BOXED = { middle: (SEAMS[0] + SEAMS[8]) / 2, long: SEAMS[8] - SEAMS[0], low: 2.8, high: 6.45, out: 9.77 };

/**
 * What hangs from the floor. It looks the same from either side: `along` counts from the middle to the viewer's right, so that the
 * tank with the batteries at its flanks and the two reservoirs for air are alike by a half turn. The DF4D has the same, except the fast ones.
 */
export function underfloor(kit: Car, p: Pick<Look, 'apron'>): void {
  const grey = paint(p.apron);
  const dull = paint(shade(p.apron, 0.86));
  const red = paint('#b0402f');
  const doors = boxes(p);
  kit.add(M.dark, box(LENGTH - 17, 0.7, 16.6, 0, 6.9, 0));
  const { middle, long, low, high, out } = BOXED;
  for (const s of [1, -1]) {
    const flank = new Car();
    const board = new THREE.PlaneGeometry(long, high - low);
    flank.paste(doors, board.translate(middle, (low + high) / 2, out + 0.05));
    // the tank draws in towards the rails below them
    flank.add(dull, prism([[0, 1.43], [8.4, 1.43], [out, low], [out, high], [0, high]], SEAMS[0], SEAMS[8]));
    flank.add(grey, box(long + 0.2, 0.12, 0.34, middle, high + 0.05, out - 0.08));
    for (const along of SEAMS.slice(0, 7).flatMap((x, i) => (i === 3 ? [] : [(x + SEAMS[i + 1]) / 2 - 0.3]))) {
      flank.add(grey, box(0.32, 0.95, 0.12, along, 6.4, out + 0.08)).add(red, bar([along, 6.05, out + 0.1], [along - 0.05, 5.35, out + 0.28], 0.15));
    }
    flank.add(paint('#e4e4dd'), rod(0.34, 0.5, 'z', 2.1, 6.95, 9.3, 14));
    // a reservoir lies across on its stand, with a dished end
    flank.add(grey, rod(1.74, 5.6, 'z', -15, 4.8, 6.1, 26), rod(1.74, 0.4, 'z', -15, 4.8, 9.1, 26, 1.15), box(0.75, 0.75, 0.14, -14.9, 4.85, 9.34));
    flank.add(dull, ...[-16, -14].map((x) => box(1.5, 1.7, 0.5, x, 2.25, 8)));
    // chains with their hooks, and the pipes of the heating
    for (const x of [-19.2, 18.3]) flank.add(M.steel, bar([x, 7.6, 9.3], [x, 6.4, 9.3], 0.16)).add(red, bar([x, 6.5, 9.3], [x + 0.12, 5.3, 9.3], 0.32));
    flank.add(M.black, box(0.36, 3.4, 0.36, 17.2, 5.85, 9.1), box(0.36, 2.3, 0.36, 18.7, 3.5, 9.1));
    kit.include(flank, new THREE.Matrix4().makeRotationY(s > 0 ? 0 : Math.PI));
    for (const e of [1, -1]) hangers(kit, grey, red, s, e);
  }
}

/** Over a truck: the bracket to lift the engine by, and what would swing too far if it went round curves with the truck: the sand boxes, the steps on the outer one, and a brake cylinder. */
function hangers(kit: Car, grey: Paint, red: Paint, s: number, e: number): void {
  const X = (v: number): number => e * (37.5 + v);
  const plate = (line: Point[], a0: number, a1: number): THREE.BufferGeometry => slabUp(line.map(([v, h]): Point => [X(v), h]), (a1 - a0) / 2, (s * (a0 + a1)) / 2);
  const block = ([v0, v1]: Point, [h0, h1]: Point, [a0, a1]: Point): THREE.BufferGeometry => box(v1 - v0, h1 - h0, a1 - a0, X((v0 + v1) / 2), (h0 + h1) / 2, (s * (a0 + a1)) / 2);
  kit.add(grey, plate([[4.24, 7.6], [4.14, 7.2], [3.83, 6.89], [2.15, 6.84], [1.78, 6.65], [1.51, 6.28], [1.37, 5.6], [-1.35, 5.59], [-2.98, 7.22], [-3.28, 7.6]], 8.9, 9.9));
  kit.add(grey, plate([[1.27, 5.62], [0.51, 4.61], [0.51, 4.26], [-0.58, 4.26], [-0.58, 4.61], [-1.35, 5.62]], 9.45, 9.75));
  kit.add(red, rod(0.55, 0.12, 'z', X(0), 6.95, s * 9.94, 18)).add(M.grille, rod(0.38, 0.14, 'z', X(0), 6.95, s * 9.96, 16));
  for (const [v, way] of [[17.1, 1], [-17.05, -1]]) {
    const [x, z] = [X(v), s * 7.95];
    kit.add(grey, rod(1.7, 2.15, 'y', x, 4.08, z, 26), rod(1.76, 0.14, 'y', x, 3, z, 26), rod(0.62, 0.55, 'y', x, 2.7, z, 26, 1.68), rod(1, 0.22, 'y', x, 5.25, z, 20), rod(0.8, 1.4, 'y', x, 6, z, 16), rod(0.3, 0.85, 'y', x, 2, z, 10));
    kit.add(M.bogie, ...pipe(0.28, [x, 1.75, s * 7.6], [X(v - way * 0.6), 1.15, s * 6.6], [X(v - way * 3.6), 1.15, s * 6.4], [X(v - way * 4.5), 0.72, s * 5.5]), block([v - way * 1.5 - 0.1, v - way * 1.5 + 0.1], [1.1, 3.6], [6.4, 6.6]));
  }
  kit.add(grey, block([14.76, 17.27], [5.92, 6.08], [8.1, 9.5]), block([14.65, 17.24], [3.12, 3.28], [8.3, 9.5]), block([16.95, 17.15], [4.1, 5.92], [9.1, 9.35]), plate([[14.77, 5.92], [15.63, 5.92], [15.71, 4.18], [15.43, 4.18]], 9.2, 9.35));
  kit.add(grey, rod(0.6, 2.1, 'x', X(17.6), 6.3, s * 8.3, 16), ...[16.6, 18.6].map((v) => rod(0.68, 0.2, 'x', X(v), 6.3, s * 8.3, 16)));
}

/** The doors in front of the batteries, with three slits in each, on either side of the round lids over the gauges of the tank. */
function boxes(p: Pick<Look, 'apron'>): HTMLCanvasElement {
  const { middle, long, low, high } = BOXED;
  const pen = new FacePen(long / 2, low, high, 16);
  const [dark, light] = [shade(p.apron, 0.5), shade(p.apron, 1.35)];
  const X = (along: number): number => along - middle;
  pen.fill(-long / 2, long / 2, low, high, p.apron);
  for (const x of SEAMS.slice(1, 8)) pen.line([[X(x), low], [X(x), high]], 0.12, dark);
  for (const i of [0, 1, 2, 4, 5, 6]) {
    const [x0, x1] = [X(SEAMS[i]), X(SEAMS[i + 1])];
    pen.line([[x0 + 0.3, high - 0.3], [x0 + 0.3, low + 0.26], [x1 - 0.3, low + 0.26], [x1 - 0.3, high - 0.3]], 0.07, light);
    for (const y of [4.72, 4.98, 5.24]) pen.fill((x0 + x1) / 2 - 0.45, (x0 + x1) / 2 + 0.45, y - 0.07, y + 0.07, WHITE);
  }
  for (const x of [-1.45, 2.05]) pen.line(Array.from({ length: 21 }, (_, i): Point => [X(x) + 0.56 * Math.cos((i * Math.PI) / 10), 4.3 + 0.56 * Math.sin((i * Math.PI) / 10)]), 0.1, dark);
  pen.fill(X(-0.55), X(1.15), 3.35, 4, '#33363a');
  pen.fill(X(-0.6), X(1.2), 3.25, 3.35, light);
  pen.text('燃油容积9000升', X(0.35), 5.55, 0.42, WHITE, 3.6, 'hei');
  return pen.canvas;
}

export function df4b(livery: Livery): Car {
  const p = LOOKS[livery.id] ?? LOOKS.green;
  const number = livery.number ?? 0;
  const body = new Car();
  SHELL.walls(body, (pen) => side(pen, p, number), (pen) => face(pen, p));
  const roof: Paint = paint(p.roof);
  const hood = SHELL.hood(HOOD, joint);
  const turned = new THREE.Matrix4().makeRotationY(Math.PI);
  body.add(roof, hood, hood.clone().applyMatrix4(turned), loft([-1, 1].map((s) => ROOF.map(([z, y]): Spot => [s * (HALF - joint(y)), y, z])), 0.5));
  const end = front(p, number);
  body.include(end, new THREE.Matrix4()).include(end, turned);
  roofGear(body, p);
  const kit = trued(body, TRUE);
  underfloor(kit, p);
  for (const s of [1, -1]) {
    const at = s > 0 ? '' : 'rear-';
    const lamp = (name: 'head' | 'tail', r: number, back: number, y: number, z: number): Car => kit.lamp(`${at}${name}`, r, s * (HALF - back), y * TRUE.y, s * z * TRUE.z);
    lamp('head', 1, 1.02, 26.4, 0);
    for (const z of [1, -1]) {
      lamp('head', 0.54, 0.12, LAMPS.y, z * LAMPS.white);
      lamp('tail', 0.54, 0.12, LAMPS.y, z * LAMPS.red);
    }
  }
  return kit;
}

/** Where the engine breathes out. */
export const stacks4 = (): Spot[] => EXHAUSTS.map((x) => [x, 29.6, 0]);
