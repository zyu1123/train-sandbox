import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { bar, box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { over } from '../bullet';
import { type Car, FacePen, type Hull, M, RAISED, SidePen, type Station, buildStreamliner, halfSection, hung, loft, mirrored, oval, prism, rounded, slab, slabUp } from '../kit';

/**
 * DC01, the first trains of the Shanghai metro. Four photographs of them, from
 * either side, from the ballast and from above, solved together: body, front,
 * doors and roof are where those agree. Distances `d` are from the foremost
 * point of a driving car, and from the front end of the others.
 */

const CAB = 147.1;
const MIDDLE = 138.1;
/** From here back the walls run straight; the cab in front of it is drawn in a little. */
const BEND = 13.4;

/** The walls lean in from the sill up to the gutter, over which the roof is one flat arch. */
function section(d: number): Station {
  const t = Math.min((d - 0.9) / (BEND - 0.9), 1);
  const mix = (a: number, b: number): number => a + (b - a) * t;
  return {
    d,
    top: mix(23.72, 23.75),
    bottom: 6.13 - 1.29 * Math.min(Math.max((d - 1) / 6.6, 0), 1),
    half: mix(8.1, 8.8),
    belt: mix(20.7, 20.97),
    e: mix(2, 2.05),
    tuck: mix(-0.53, -0.39),
    swell: mix(0.78, 1.85),
  };
}

const WHITE = '#e8e5db';
const ROOF = '#d3d0c6';
const RED = '#c33b3f';
const PANEL = '#5a5d5e';
const BLACK = '#232627';
const BLUE = '#2f6da8';

type Line = ReadonlyArray<readonly [number, number]>;

/** Lower and upper edge of the stripe. */
const STRIPE = [10.12, 11.24] as const;
const GUTTER = 20.97;

// ---------------------------------------------------------------------------
// Sides

/** A pair of doors that stand back a little in their opening, and slide behind the wall. */
function entrance(pen: SidePen, c: number): void {
  const [low, high] = [7.05, 18.85];
  pen.round(c - 4.65, c + 4.65, low, high, 0.45, '#3a3d3c');
  pen.fill(c - 4.65, c + 4.65, low, low + 1, '#3a3d3c');
  pen.fill(c - 4.42, c + 4.42, low, high - 0.28, WHITE);
  pen.fill(c - 4.42, c + 4.42, ...STRIPE, RED);
  for (const s of [-1, 1]) {
    pen.pane(c + s * 2.1 - 1.42, c + s * 2.1 + 1.42, 13.08, 18.5, 0.3, '#17191a', 0.16);
    pen.fill(c + s * 4.42 - 0.35, c + s * 4.42 + 0.35, low, low + 0.75, '#5d5a54');
  }
  pen.fill(c - 0.07, c + 0.07, low, high - 0.28, '#3a3d3c');
  pen.fill(c - 4.42, c + 4.42, 12.5, 12.72, '#a5a298');
  pen.fill(c - 4.65, c + 4.65, low - 0.08, low + 0.08, '#8d8a81');
}

/** A window of which the upper part tips inwards. */
function light(pen: SidePen, x: number): void {
  pen.pane(x - 4.97, x + 4.97, 13.03, 18.72, 0.5, '#17191a', 0.18);
  pen.stripe(x - 4.9, x + 4.9, 16.86, 17.04, '#dcdad1');
}

/** The sign of the metro: an M between two bows. `r` is the radius of the disc it stands on. */
function metro(pen: SidePen | FacePen, x: number, y: number, r: number, color: string, wide = 0.21): void {
  const bow = (from: number, to: number): Line => Array.from({ length: 19 }, (_, i) => {
    const a = ((from + ((to - from) * i) / 18) * Math.PI) / 180;
    return [x + 0.7 * r * Math.cos(a), y + 0.7 * r * Math.sin(a)] as const;
  });
  const zigzag: Line = [[-0.69, -0.1], [-0.4, -0.1], [-0.18, 0.24], [0, 0], [0.18, 0.24], [0.4, -0.1], [0.69, -0.1]].map(([a, b]) => [x + a * r, y + b * r] as const);
  pen.line([...bow(9, 188), ...zigzag, ...bow(-8, -166)], wide * r, color);
}

/** The lamps beside the doors at two opposite corners of a car, which show what keeps the train from leaving. */
function lamps(pen: SidePen, x: number): void {
  pen.round(x - 1.2, x + 1.2, 16.4, 18.65, 0.2, '#3a3d3c');
  ['#b5423f', '#5bbf7c', '#5bbf7c', '#8a7c4a', '#6e6a62'].forEach((color, i) => pen.disc(x, 18.3 - i * 0.4, 0.15, color));
}

function side(pen: SidePen, livery: Livery, cab: boolean, code: string): void {
  const L = pen.width;
  const at = (d: number): number => L - d;
  pen.fill(0, L, pen.low, pen.high, WHITE);
  pen.fill(0, L, ...STRIPE, RED);
  const doors = cab ? [0, 1, 2, 3, 4].map((n) => 22.45 + 28.36 * n) : [-2, -1, 0, 1, 2].map((n) => L / 2 + 28.36 * n);
  doors.forEach((c) => entrance(pen, at(c)));
  doors.slice(1).forEach((c) => light(pen, at(c - 14.18)));
  const number = (d: number): void => pen.text(code, at(d), 15.5, 1.6, BLACK, 4.1, 'hei');
  // the leading end has its lamps on the train's left, the other end on its right
  if (!cab) {
    lamps(pen, at(pen.far ? 5.4 : L - 5.4));
    number(pen.far ? L - 3.9 : 3.9);
    pen.fill(0, L, GUTTER - 0.06, GUTTER + 0.06, '#75736c');
    return;
  }
  number(15.2);
  number(L - 4);
  if (!pen.far) lamps(pen, at(L - 3.4));
  metro(pen, at(16.6), 18.25, 0.52, BLACK, 0.26);
  pen.text(String(livery.number), at(6.35), 6, 1.35, BLUE, 1.7, 'hei');
  pen.fill(0, at(2.05), GUTTER - 0.06, GUTTER + 0.06, '#75736c');

  // the driver's door, with a grey sill under it
  pen.round(at(8.35), at(3.72), 7.1, 18.85, 0.6, '#3a3d3c');
  pen.round(at(8.15), at(3.9), 7.2, 18.62, 0.5, WHITE);
  pen.fill(at(8.15), at(3.9), ...STRIPE, RED);
  pen.pane(at(7.52), at(4.67), 10.2, 18.42, 0.4, '#17191a', 0.16);
  pen.fill(at(8.3), at(3.85), 6.84, 7.12, '#8d8a81');
}

// ---------------------------------------------------------------------------
// Front

/** The upper edge of the grey on the front, half of it, as seen from in front. */
const ARCH: Line = [
  [6.78, 11.38], [7.1, 11.5], [7.38, 11.82], [7.46, 12.4], [7.36, 14.56], [7.27, 17.33], [7.26, 19.6], [7.13, 20.03], [6.88, 20.34], [6.5, 20.53], [6, 20.67], [5, 20.95], [4, 21.2], [2.67, 21.53], [2, 21.67], [1, 21.76], [0, 21.78],
];
/** The rubber round one of the windows. */
const PANE: Line = [
  [7.21, 14.56], [7.12, 17.33], [7.12, 18], [7.1, 19.6], [6.98, 19.95], [6.77, 20.22], [6.45, 20.38], [4.97, 20.8], [3.97, 21.06], [3.62, 21.14], [3.36, 21.1], [3.14, 20.95], [3, 20.65], [2.94, 20.2], [2.94, 14.15], [2.97, 13.92], [3.05, 13.74],
  [5.22, 11.68], [5.4, 11.55], [5.6, 11.51], [6.76, 11.51], [7.02, 11.61], [7.22, 11.83], [7.31, 12.22], [7.31, 12.5],
];
/** The rubber round a nest of lamps, and the red lamp in the point of it. */
const NEST: Line = [[7.41, 9], [7.4, 9.7], [7.2, 9.89], [5.53, 9.9], [5.25, 9.77], [4.12, 8.62], [4.08, 8.3], [4.16, 8.12], [4.35, 8.03], [7.16, 8.02], [7.34, 8.2]];
const TAIL: Line = [[5.56, 9.62], [5.4, 9.55], [4.36, 8.52], [4.34, 8.3], [4.42, 8.21], [5.56, 8.21]];
const HEAD = [6.45, 8.95, 0.56] as const;
/** The two small lamps above a window: from the middle, height and colour. */
const SMALL = [[5.17, 21.6, '#c9b766'], [6.45, 21.15, '#8c3036']] as const;

/** A sheet that covers the front and turns with it round its edges: half its width, and where it begins and ends. */
const WIDE = 10.8;
const LOW = 6;
const HIGH = 24.6;

function face(pen: FacePen, livery: Livery): void {
  const both = (line: Line, s: number): Line => line.map(([a, h]) => [s * a, h] as const);
  pen.fill(-WIDE, WIDE, LOW, HIGH, WHITE);
  pen.fill(-WIDE, WIDE, ...STRIPE, RED);
  pen.poly(mirrored([[0, 11.38], ...ARCH]), PANEL);
  for (const s of [-1, 1]) {
    pen.glazed(both(PANE, s), '#17191a', 0.25);
    // a blue blind keeps the light off the desk
    const top = s < 0 ? 13.87 : 13.44;
    const inner: Line = s < 0 ? [[3.07, 13.87], [3.12, 13.82]] : [[3.5, 13.44]];
    pen.poly(both([[7.14, top], ...inner, [5.3, 11.76], [5.62, 11.62], [6.74, 11.62], [6.96, 11.71], [7.12, 11.89], [7.2, 12.24], [7.2, 12.5]], s), '#6d9cc4');
    pen.line([[s * 2.67, 6.8], [s * 2.67, 11.38]], 0.06, '#b3b0a6');
    pen.line([[s * 2.67, 11.38], [s * 2.67, 21.5]], 0.08, '#3c3f40');
    pen.poly(both(NEST, s), '#dedbcd');
    pen.poly(both(TAIL, s), '#8f2f28');
    pen.line(both([...NEST, NEST[0], NEST[1]], s), 0.3, '#282a2a');
    pen.disc(s * HEAD[0], HEAD[1], HEAD[2] + 0.06, '#8d8f8a');
    for (const [a, h, color] of SMALL) {
      pen.disc(s * a, h, 0.43, '#9b988f');
      pen.disc(s * a, h, 0.39, '#efece2');
      pen.disc(s * a, h, 0.31, color);
    }
    pen.quiet(s * 6.45 - 0.45, s * 6.45 + 0.45, 20.7, 21.6);
    pen.quiet(s * 5.17 - 0.45, s * 5.17 + 0.45, 21.15, 22.05);
  }
  // where the train is going, and its number on cards that turn over
  pen.fill(-6.45, -3.2, 19.02, 19.97, '#6d716e');
  pen.fill(-6.36, -3.32, 19.17, 19.83, '#d6d8b8');
  pen.text(livery.blind ?? '', -4.84, 19.5, 0.6, '#33372f', 2.6, 'hei');
  [...String(livery.number).padStart(4, '0')].forEach((digit, i) => {
    const a = 3.6 + i * 0.835;
    pen.fill(a - 0.32, a + 0.32, 18.97, 19.93, '#33383a');
    pen.text(digit, a, 19.45, 0.92, '#dfe06a', undefined, 'hei');
    pen.fill(a + 0.24, a + 0.3, 19, 19.9, '#d6d8b8');
  });
  pen.quiet(3.2, 6.5, 18.9, 20);

  pen.disc(0, 13.44, 0.9, '#f1eee6');
  metro(pen, 0, 13.44, 0.9, RED);

  // how to open the door in the middle, and that people may leave by it
  pen.seam(-1.92, -0.76, 8.42, 9.73, '#a9a69b', 0.04);
  pen.text('安全门打开', -1.34, 9.28, 0.17, '#a9a69b', 0.98, 'hei');
  pen.text('拉下拉杆', -1.42, 9.02, 0.17, '#a9a69b', 0.8, 'hei');
  pen.fill(-1.44, -1.24, 8.78, 8.81, '#5d5b55');
  pen.fill(-1.4, -1.28, 8.52, 8.66, '#5d5b55');
  pen.quiet(-1.95, -0.72, 8.4, 9.76);
  pen.fill(0.75, 1.9, 8.37, 9.71, BLACK);
  pen.fill(0.8, 1.85, 8.6, 9.66, '#eeebe2');
  pen.poly([[0.8, 9.66], [0.98, 9], [1.02, 8.93], [0.92, 8.86], [0.8, 8.72]], BLACK);
  pen.line([[1.03, 9.09], [1.44, 9.66]], 0.05, BLACK);
  pen.disc(1.71, 9.38, 0.055, BLACK);
  pen.line([[1.62, 9.27], [1.47, 9.28], [1.4, 9.14]], 0.05, BLACK);
  pen.line([[1.6, 9.26], [1.5, 9.04], [1.42, 8.9], [1.23, 8.88]], 0.07, BLACK);
  pen.line([[1.5, 9.04], [1.66, 8.94], [1.64, 8.71]], 0.06, BLACK);
  pen.line([[1.58, 9.2], [1.64, 9.08], [1.73, 9.02]], 0.05, BLACK);
  pen.quiet(0.72, 1.93, 8.34, 9.74);

  pen.fill(-2.67, 2.67, 6.76, 6.84, '#6b6961');
}

/** How far back the front lies, seen at (a, h): a plate that leans back a little and is hardly bent. */
const lies = (a: number, h: number): number => 0.25 + 0.075 * (h - 7.5) + 0.15 * (a / 8) ** 2;

/** Where the sheet of the front meets the walls. */
const SEAM = 2.6;

/**
 * The front with its rounded border, back to where the walls begin. It is made
 * of rows from one side to the other, from the crown down, and has one drawing
 * laid round all of it, so that the stripe turns the corners.
 */
function mask(kit: Car, livery: Livery): void {
  const x = (d: number): number => CAB / 2 - d;
  const wall = (i: number, d: number): [number, number] => halfSection(section(d))[i];
  const last = halfSection(section(1)).length - 1;
  const [turn, across] = [7, 10];
  interface Spot {
    at: [number, number, number];
    uv: [number, number];
  }
  const rows: Spot[][] = [];
  for (let i = last; i > 0; i--) {
    // which way the outline faces here
    const [za, ya] = wall(Math.max(i - 1, 1), 1);
    const [zb, yb] = i < last ? wall(i + 1, 1) : [-za, ya];
    const len = Math.hypot(zb - za, yb - ya);
    const [nz, ny] = [(yb - ya) / len, (za - zb) / len];
    const r = 0.6 + 0.45 * Math.max(ny, 0);
    const from = lies(...wall(i, 1)) + r;
    const [z, y] = wall(i, from);
    const inner = [z - nz * r, y - ny * r] as const;
    const back = lies(...inner);
    // on the drawing the border lies as wide as it is long round the curve; the walls keep their heights
    const spot = (d: number, zz: number, yy: number, s: number): Spot => ({ at: [x(d), yy, zz], uv: [-(inner[0] + nz * s), i > 6 ? inner[1] + ny * s : yy] });
    const half = [spot(SEAM, ...wall(i, SEAM), (r * Math.PI) / 2 + SEAM - back - r)];
    for (let k = 0; k <= turn; k++) {
      const a = (Math.PI / 2) * (k / turn);
      half.push(spot(back + r * (1 - Math.sin(a)), inner[0] + nz * r * Math.cos(a), inner[1] + ny * r * Math.cos(a), r * (Math.PI / 2 - a)));
    }
    const flat = Array.from({ length: across - 1 }, (_, k): Spot => {
      const zz = inner[0] * (1 - (2 * (k + 1)) / across);
      return { at: [x(lies(zz, inner[1])), inner[1], zz], uv: [-zz, inner[1]] };
    });
    rows.push([...half, ...flat, ...half.map(({ at: [px, py, pz], uv: [u, v] }): Spot => ({ at: [px, py, -pz], uv: [-u, v] })).reverse()]);
  }
  const pen = new FacePen(WIDE, LOW, HIGH, 44);
  face(pen, livery);
  const sheet = loft(rows.map((row) => row.map((s) => s.at)), 1.4);
  // it comes with the number of row and column in place of a drawing
  const uv = sheet.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = rows[Math.round(uv.getX(i) * (rows.length - 1))][Math.round(uv.getY(i) * (rows[0].length - 1))].uv;
    uv.setXY(i, (u + WIDE) / (2 * WIDE), (v - LOW) / (HIGH - LOW));
  }
  kit.paste(pen.canvas, sheet);
}

/** What the front is hung with. */
function dress(kit: Car, hull: Hull, livery: Livery): void {
  const x = (d: number): number => CAB / 2 - d;
  mask(kit, livery);
  const on = (outline: Line, out: number): THREE.BufferGeometry => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(outline.map(([a, h]) => new THREE.Vector2(a, h))));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, x(lies(p.getX(i), p.getY(i)) - out), p.getY(i), -p.getX(i));
    return g;
  };
  for (const s of [-1, 1]) {
    kit.lens('head', on(oval(s * HEAD[0], HEAD[1], HEAD[2], HEAD[2], 20), 0.12));
    kit.lens('tail', on(s > 0 ? [...TAIL].reverse() : TAIL.map(([a, h]) => [-a, h] as const), 0.12));
  }

  // the wiper, whose arm lies across the lower corner of the window
  const black = paint('#1f2223');
  const along = (from: readonly [number, number], to: readonly [number, number], out: number, wide: number): void => {
    const [p, q] = [from, to].map(([a, h]): [number, number, number] => [x(lies(a, h) - out), h, -a]);
    kit.add(black, bar(p, q, wide));
  };
  along([-3.55, 12.12], [-6.72, 14.39], 0.34, 0.17);
  along([-3.75, 12.62], [-6.5, 14.52], 0.34, 0.08);
  along([-6.98, 16.6], [-6.53, 12.28], 0.24, 0.13);
  kit.add(black, rod(0.2, 0.4, 'x', x(lies(-3.55, 12.12) - 0.15), 12.12, 3.55, 12));

  // the cover over the hinges of the door, with the number of the train
  const white = paint(WHITE);
  const cover = slabUp([[-2, 8.15], [-1.98, 7], [-1.68, 6.84], [1.7, 6.84], [2, 7], [2.04, 8.15]], 0.4).rotateY(Math.PI / 2).translate(x(0.12), 0, 0);
  kit.add(white, cover);
  kit.sign(3.9, 1.2, (pen) => {
    pen.fill(-1.95, 1.95, 0, 1.2, WHITE);
    pen.text(String(livery.number), 0.05, 0.6, 1.28, BLUE, 1.5, 'hei');
    pen.quiet(-1.95, 1.95, 0, 1.2);
  }, (board) => board.translate(x(-0.31), 7.52, 0));
  const cream = paint('#cdc8ba');
  kit.add(cream, rod(0.13, 3.5, 'z', x(0.25), 6.58, 0, 10));
  for (const s of [-1, 1]) {
    kit.add(cream, box(0.4, 0.85, 0.32, x(0.15), 6.45, s * 2.08));
    // blocks with ribs keep two trains that meet from climbing over each other
    kit.add(M.black, box(0.7, 0.87, 4.52, x(0.4), 6.565, s * 5.76));
    for (const h of [6.3, 6.6, 6.9]) kit.add(M.black, box(0.3, 0.12, 4.3, x(0), h, s * 5.76));
    // the steps to the driver's door, and the rails to hold on to: one before it, one in its rear corner
    for (const d of [4.8, 8.2]) kit.add(white, box(0.3, 2, 0.37, x(d), 4.35, s * 8.67));
    kit.add(white, box(3.6, 0.16, 0.5, x(6.5), 3.4, s * 8.65));
    const hold = (d: number, h0: number, h1: number, out: number): void => {
      const [p, q] = [hull.flank(d, h0, s > 0 ? 1 : -1, out), hull.flank(d, h1, s > 0 ? 1 : -1, out)];
      kit.add(M.bright, bar(p.toArray(), q.toArray(), 0.2));
    };
    for (const [d, out] of [[3.35, 0.33], [8, 0.1]]) {
      hold(d, 13.75, 15.3, out);
      hold(d, 7.95, 11.55, out);
    }
  }

  // a dark sheet under the floor, drawn down to a point behind the coupler
  kit.add(M.hood, box(2.3, 0.1, 15.8, x(1.75), 6.16, 0));
  kit.add(paint('#55524c'), slabUp([[-8, 6.1], [-7.2, 5.5], [-3, 3], [-2.2, 2.75], [2.2, 2.75], [3, 3], [7.2, 5.5], [8, 6.1]], 0.12).rotateY(Math.PI / 2).translate(x(2.6), 0, 0));
  for (const [z, r] of [[-6.72, 0.72], [-7.7, 0.62]] as const) {
    kit.add(cream, rod(r, 0.8, 'x', x(2.1), 4.9, z, 18, r * 0.8));
    kit.add(M.grille, rod(r * 0.62, 0.06, 'x', x(1.69), 4.9, z, 16));
  }

  // the coupler with its boxes for the cables
  const plate = paint('#d8d4c7');
  kit.add(plate, box(1.6, 0.12, 5.07, x(-0.6), 5.42, -0.11));
  kit.add(M.dark, box(3.4, 1.1, 1.2, x(1.2), 4.5, 0));
  kit.add(plate, box(0.8, 1.6, 2.72, x(-0.8), 4.5, 0.12));
  kit.sign(2.72, 1.6, (pen) => {
    pen.fill(-1.36, 1.36, 0, 1.6, '#d8d4c7');
    // the hook on the one side goes into the hollow of the other train's coupler, and the other way round
    pen.poly(rounded(-1.2, -0.03, 0.17, 1.43, 0.42), '#8f918d');
    pen.fill(-0.68, -0.42, 0.42, 1, '#d8d4c7');
    pen.fill(-0.42, -0.2, 0.5, 0.78, '#3a3d3c');
    pen.poly(rounded(0.06, 1.2, 0.2, 1.4, 0.45), '#2f3231');
    pen.disc(0.02, 0.1, 0.13, '#8f918d');
  }, (board) => board.translate(x(-1.21), 4.5, 0.12));
  for (const s of [-1, 1]) {
    kit.add(plate, box(1, 1.5, 0.62, x(-0.55), 4.55, s * 2.19 + 0.1));
    kit.add(paint('#d9b13c', 'bare'), slabUp([[-0.13, 0], [0.13, 0], [0, 0.24]], 0.02).rotateY(Math.PI / 2).translate(x(-1.08), 3.98, s * 2.19 + 0.1));
  }
  kit.add(paint('#a3a49e'), box(0.45, 0.5, 0.42, x(-1.4), 4.52, 0.68));
  kit.add(cream, bar([x(-1.3), 3.72, 0.1], [x(-1.2), 2.55, -0.75], 0.16));

  // an aerial on the roof of the cab
  const [px, py, pz] = hull.crown(5.9, 0.76).toArray();
  kit.add(plate, box(0.7, 0.36, 0.55, px, py + 0.14, pz));
}

// ---------------------------------------------------------------------------
// Roof

/** A part of the roof let in from side to side, from one distance to another; the first is the end where the machine in it has its fans. */
interface Well {
  from: number;
  to: number;
  /** Where the cooler in it begins and ends. */
  unit?: readonly [number, number];
}

interface Top {
  wells: Well[];
  /** Where the first of the four bands is that hold the pair of long hoods. */
  hoods: number;
  /** Where the pantograph stands, and where its knee points. */
  arm?: readonly [d: number, knee: 1 | -1];
}

/** How far out the wells reach, the coolers in them, and the grey of the roof, up to a seam. */
const [OUT, UNIT, GREY] = [6.95, 5.7, 7.2];

/** The roof from above. */
function roofing(pen: SidePen, at: (d: number) => number, { wells }: Top): void {
  pen.fill(0, pen.width, -GREY, GREY, ROOF);
  const area = (d0: number, d1: number, a0: number, a1: number, color: string): void => pen.fill(Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1)), a0, a1, color);
  for (const { from, to, unit } of wells) {
    area(from, to, -OUT, OUT, '#55524c');
    if (!unit) continue;
    const [a, b] = unit;
    const u = (t: number): number => a + (b - a) * t;
    area(a, b, -UNIT, UNIT, '#c4c1b7');
    // two fans in a trough, slits to either side of them, and a smooth lid over the rest
    area(u(0.03), u(0.55), -3.5, 3.5, '#6f6b65');
    for (const t of [0.16, 0.42]) {
      const r = Math.min(Math.abs(b - a) * 0.125, 2.3);
      pen.disc(at(u(t)), 0, r, '#4b4843');
      pen.disc(at(u(t)), 0, r * 0.88, '#807b74');
      pen.disc(at(u(t)), 0, r * 0.28, '#c4c1b7');
      for (let i = 0; i < 6; i++) {
        const w = (Math.PI * i) / 3 + 0.3;
        pen.line([[at(u(t)) + r * 0.28 * Math.cos(w), r * 0.28 * Math.sin(w)], [at(u(t)) + r * 0.88 * Math.cos(w), r * 0.88 * Math.sin(w)]], 0.12, '#4b4843');
      }
      pen.quiet(at(u(t)) - r * 0.8, at(u(t)) + r * 0.8, -r * 0.8, r * 0.8);
    }
    for (const s of [-1, 1]) {
      for (const [t0, t1] of [[0.05, 0.19], [0.22, 0.36], [0.39, 0.53]]) area(u(t0), u(t1), s > 0 ? 4.7 : -5.35, s > 0 ? 5.35 : -4.7, '#6f6b65');
      pen.line([[at(u(0.78)), s * 5.2], [at(u(0.63)), s * 5.15], [at(u(0.64)), s * 3.7]], 0.09, '#8f8b82');
      for (const [t, z] of [[0.67, 4.4], [0.72, 4.6], [0.78, 4.6], [0.72, 3.4]]) pen.disc(at(u(t)), s * z, 0.12, '#6f6b65');
    }
    area(u(0.565), u(0.585), -UNIT, UNIT, '#8f8b82');
  }
}

function roof(kit: Car, hull: Hull, length: number, from: number, top: Top): void {
  const x = (d: number): number => length / 2 - d;
  const pen = new SidePen(length - from, -GREY, GREY, false, 14);
  roofing(pen, (d) => length - d, top);
  const across = 32;
  const row = (d: number): [number, number, number][] => Array.from({ length: across + 1 }, (_, i) => hull.crown(d, GREY * Math.cos((Math.PI * i) / across), 0.05).toArray() as [number, number, number]);
  const rows = [row(length), ...(from ? [row(BEND)] : []), row(from)];
  const sheet = loft(rows, 0.9);
  const p = sheet.attributes.position;
  sheet.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => [(p.getX(i) + length / 2) / (length - from), (p.getZ(i) + GREY) / (2 * GREY)]).flat(), 2));
  kit.paste(pen.canvas, sheet);

  // long hoods over the vents, held by bands
  const profile = (s: 1 | -1, half: number, high: number): [number, number][] => {
    const arc = Array.from({ length: 13 }, (_, i): [number, number] => {
      const w = (Math.PI * i) / 12;
      const [c, n] = [Math.cos(w), Math.sin(w)];
      const [, y, z] = hull.crown(40, s * 3.95 + Math.sign(c) * Math.abs(c) ** 0.55 * half, n ** 0.55 * high - 0.05).toArray();
      return [z, y];
    });
    return arc;
  };
  for (const s of [-1, 1] as const) {
    kit.add(paint('#dfdcd2'), prism(profile(s, 1.02, 0.66), x(top.hoods + 44.6), x(top.hoods - 0.7)));
    for (const n of [0, 1, 2, 3]) kit.add(paint('#a8a49a'), prism(profile(s, 1.12, 0.79), x(top.hoods + 14.65 * n) - 0.45, x(top.hoods + 14.65 * n) + 0.45));
  }
  // eyes to lift the coolers by
  for (const { unit } of top.wells) {
    if (!unit) continue;
    for (const [t, a] of [[0.36, -4.95], [0.68, -4.95], [0.45, -1.9], [0.78, -1.9]]) {
      const [ex, ey, ez] = hull.crown(unit[0] + (unit[1] - unit[0]) * t, a).toArray();
      kit.add(M.grille, box(0.75, 0.32, 0.22, ex, ey + 0.2, ez));
    }
  }
  if (top.arm) pantograph(kit, hull, x, top.arm);
}

/** The pantograph of set 101, painted red: one tube below its knee, two that spread above it. */
function pantograph(kit: Car, hull: Hull, x: (d: number) => number, [d, knee]: readonly [number, 1 | -1]): void {
  kit.dear(RAISED, () => {
    const [, crown] = hull.crown(d, 0).toArray();
    const red = paint('#a2433e');
    const grey = paint('#8f8b82');
    const base = crown - 0.15;
    for (const dx of [-4.6, 4.6]) for (const z of [-3, 3]) kit.add(M.insulator, rod(0.42, 0.7, 'y', x(d) + dx, crown - 0.45, z, 10));
    for (const z of [-3, 3]) kit.add(red, box(10, 0.36, 0.36, x(d), base, z));
    for (const dx of [-4.6, 0, 4.6]) kit.add(red, box(0.36, 0.36, 6.3, x(d) + dx, base, 0));
    const [foot, joint, head]: [number, number, number][] = [[x(d) - knee * 4, base + 0.35, 0], [x(d) + knee * 5.2, crown + 3.9, 0], [x(d) - knee * 1.6, crown + 7.7, 0]];
    kit.add(grey, bar(foot, joint, 0.55), rod(0.42, 1.6, 'z', ...foot, 12), rod(0.36, 1.7, 'z', ...joint, 12));
    kit.add(M.steel, bar([foot[0] + knee * 1.9, foot[1], 0.55], [joint[0] - knee * 0.5, joint[1] - 0.8, 0.45], 0.16));
    for (const s of [-1, 1]) {
      kit.add(red, bar([joint[0], joint[1], s * 0.6], [head[0], head[1] - 0.45, s * 2.15], 0.32));
      for (const dx of [-0.95, 0.95]) {
        kit.add(M.black, bar([head[0] + dx, head[1], 0], [head[0] + dx, head[1], s * 3.3], 0.3));
        kit.add(M.black, bar([head[0] + dx, head[1], s * 3.2], [head[0] + dx, head[1] - 0.3, s * 4.1], 0.26), bar([head[0] + dx, head[1] - 0.28, s * 4.05], [head[0] + dx, head[1] - 1.15, s * 5.05], 0.24));
      }
      kit.add(M.steel, box(2.2, 0.3, 0.3, head[0], head[1] - 0.25, s * 2.6));
    }
    kit.add(red, bar([joint[0] * 0.42 + head[0] * 0.58, joint[1] * 0.42 + head[1] * 0.58 - 0.2, -1.5], [joint[0] * 0.42 + head[0] * 0.58, joint[1] * 0.42 + head[1] * 0.58 - 0.2, 1.5], 0.2));
  });
}

/** The roofs of the three kinds of cars. The coolers at the ends of two cars look at each other over the gap. */
const TOPS: Record<Kind, Top> = {
  a: {
    wells: [{ from: 10.6, to: 28.8, unit: [12, 28.7] }, { from: 122.5, to: CAB, unit: [146.4, 126] }],
    hoods: 55.6,
  },
  b: {
    wells: [{ from: 0, to: 24.6, unit: [0.7, 21] }, { from: 102.4, to: 118.6 }, { from: 122.8, to: MIDDLE, unit: [137.4, 125.2] }],
    hoods: 53.6,
    arm: [110.5, 1],
  },
  c: {
    wells: [{ from: 0, to: 24.6, unit: [0.7, 21] }, { from: 122.8, to: MIDDLE, unit: [137.4, 125.2] }],
    hoods: 48.1,
  },
};

// ---------------------------------------------------------------------------
// Cars

/** A car with a cab, one with a pantograph, one with neither. */
type Kind = 'a' | 'b' | 'c';

/** Boxes under the floor: on the right or the left, from where to where, and their lower edge. */
const SLUNG: Record<'cab' | 'mid', readonly (readonly [side: 1 | -1, from: number, to: number, low: number])[]> = {
  cab: [[1, 46, 57.5, 2.4], [1, 67, 79.2, 1.7], [1, 80, 82.3, 1.8], [1, 83.2, 111.5, 1.7], [-1, 47, 53, 2.4], [-1, 55, 66, 1.9], [-1, 70, 84, 2.1], [-1, 88, 110.5, 1.8]],
  mid: [[1, 34, 46, 2], [1, 50, 71, 1.7], [1, 73.5, 86, 1.8], [1, 90, 104, 2.2], [-1, 34, 58, 1.7], [-1, 61, 67, 2.4], [-1, 70, 92, 1.8], [-1, 95, 103.5, 2.2]],
};

/** `name` is the kind of car and its number, as in `b-92022`. */
export function dc01(name: string, livery: Livery): Car {
  const [letter, code] = name.split('-');
  const kind = letter as Kind;
  const cab = kind === 'a';
  const L = cab ? CAB : MIDDLE;
  return buildStreamliner({
    length: L,
    stations: cab ? [SEAM, 4.4, 6, 7.6, 10.5, BEND].map(section) : [{ ...section(BEND), d: 0 }],
    endWall: WHITE,
    px: 16,
    side: (pen) => side(pen, livery, cab, code),
    fit: (kit, hull) => {
      const x = (d: number): number => L / 2 - d;
      roof(kit, hull, L, cab ? SEAM : 0, TOPS[kind]);
      const doors = cab ? [0, 1, 2, 3, 4].map((n) => 22.45 + 28.36 * n) : [-2, -1, 0, 1, 2].map((n) => L / 2 + 28.36 * n);
      for (const s of [1, -1] as const) {
        for (const c of doors) {
          // a step under every door, and a red lamp over it that is lit while it is open
          kit.add(paint('#c3c0b5'), slab([[x(c) - 3.92, -0.45], [x(c) + 3.92, -0.45], [x(c) + 3.92, 0.45], [x(c) - 3.92, 0.45]], 6.78, 6.98).translate(0, 0, s * 8.95));
          const lamp = hull.flank(c, 19.66, s, 0.08);
          kit.add(paint('#b7403d'), over(box(1.1, 0.34, 0.24, lamp.x, lamp.y, lamp.z), 0));
        }
      }
      for (const [s, from, to, low] of SLUNG[cab ? 'cab' : 'mid']) kit.add(paint('#a19d93'), hung(x((from + to) / 2), to - from, s * 6, 3.2, 4.9 - low, 4.9));
      for (const e of cab ? [-1] : [-1, 1]) {
        kit.add(M.bellows, box(0.6, 13.6, 9.6, e * (L / 2 + 1.9), 13.6, 0));
        kit.add(M.dark, box(2.9, 1, 1.5, e * (L / 2 + 0.7), 4.5, 0));
      }
      if (cab) dress(kit, hull, livery);
    },
  });
}
