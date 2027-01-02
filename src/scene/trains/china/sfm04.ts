import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { type Assembly, bar, box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { curve, over, ring } from '../bullet';
import { type Car, FacePen, type Hull, M, SidePen, type Station, buildStreamliner, hung, loft, mirrored, oval, slabUp, tapered, twin } from '../kit';
import { settled } from './crh';

/**
 * SFM04A, of Line 1 of the Beijing subway. Six photographs of its trains, from
 * either side and from footbridges, solved together: body, front, roof and what
 * is painted on them are where at least three of them agree.
 */

/** The body behind the cab, whose sides lean in from the stripe up to the gutter. */
const BODY: Station = { d: 0, top: 22.15, bottom: 5.45, half: 8.35, belt: 18, e: 2.55, tuck: 0.57, swell: 4 };

/** The cab, from its foremost point back to the seam in front of the first saloon wall. */
const NOSE: Station[] = (
  [
    [0, 11.75, 11.25, 0.5, 11.5, 2.4, 0.4, 0],
    [0.05, 12.65, 10.5, 1.21, 11.26, 2.36, 1.19, 1.27],
    [0.2, 13.65, 9.71, 2.35, 11.31, 2.27, 2.3, 2.56],
    [0.45, 14.55, 8.82, 3.58, 11.38, 2.18, 3.49, 3.84],
    [0.8, 15.34, 7.88, 4.85, 11.57, 2.1, 4.75, 5.04],
    [1.2, 16.02, 6.83, 5.96, 11.93, 2.05, 5.83, 6.02],
    [1.7, 16.74, 5.78, 6.9, 12.34, 2.02, 6.27, 6.96],
    [2.3, 17.46, 5.4, 7.25, 13.33, 2.11, 3.61, 7.18],
    [3.1, 18.23, 5.4, 7.42, 14.59, 2.24, 1.74, 6.04],
    [4.2, 19.13, 5.4, 7.6, 16.03, 2.39, 0.87, 4.82],
    [5.5, 19.81, 5.4, 7.94, 17.05, 2.51, 0.85, 4.29],
    [7.2, 20.53, 5.4, 8.2, 17.86, 2.61, 0.79, 3.93],
    [9.2, 21.16, 5.4, 8.25, 18.19, 2.64, 0.66, 4],
    [11.6, 21.69, 5.4, 8.29, 18.2, 2.62, 0.6, 4],
  ] as const
).map(([d, top, bottom, half, belt, e, tuck, swell]) => ({ d, top, bottom, half, belt, e, tuck, swell }));
const SEAM = 14.4;
/** How far up from its lower edge a wall is shaded as if it were round. */
const ROUND = 2.5;

const CAB = 120.1;
const MIDDLE = 118.75;

const ARCH = '#d6d5cd'; // the bright frame of the cab, and what is of the same sheet beside it
const SHOULDER = '#c3c4bf';
const STEEL = '#a79c8f'; // the lower walls mirror the ballast
const CHEEK = '#aca69d';
const BLACK = '#282a2b';
const DIM = '#3b4245'; // the parts of a window that nobody looks out of
const RED = '#b52f2c';
const ORANGE = '#ec6a37';
const HOOD = '#857b76';
const PLATE = '#c9c3b9';
const LETTER = '#efece3';
const NUMBER = '#b83d36';

type Line = ReadonlyArray<readonly [number, number]>;

/** The stripe: its upper edge, those of the orange in it, and its lower edge. */
const STRIPE = [11.45, 10.72, 9.78, 9] as const;
/** The front edge of the black on the flank of the cab, from its foot upwards. */
const PANEL: Line = [
  [5.7, 6.7], [5.1, 6.78], [4.45, 7], [3.65, 7.5], [3.07, 8], [2.65, 8.6], [2.43, 9], [2.2, 9.6], [2.13, 10], [2.1, 10.5], [2.12, 11], [2.25, 12], [2.56, 13], [3.01, 14], [3.56, 15], [4.36, 16], [5.32, 17], [6.3, 17.72], [7.5, 18.08], [9.7, 18.3],
];

// ---------------------------------------------------------------------------
// Sides

/** A pair of doors whose leaves slide away behind the wall. */
function entrance(pen: SidePen, c: number): void {
  pen.fill(c - 4.15, c + 4.15, 6.4, 6.58, '#dedbd1');
  for (const s of [-1, 1]) {
    pen.pane(c + s * 2.325 - 1.275, c + s * 2.325 + 1.275, 12.58, 17.86, 0.25, '#101213', 0.16);
    pen.fill(c + s * 4.05 - 0.11, c + s * 4.05 + 0.11, 6.58, 18.2, '#17191a');
  }
  pen.fill(c - 0.08, c + 0.08, 6.58, 18.2, '#17191a');
  pen.fill(c - 0.33, c + 0.33, 18.24, 18.84, '#3a559c');
  pen.fill(c - 0.16, c + 0.16, 18.34, 18.56, '#e8e9ea');
}

/** One long sheet of glass between two doors, of which only the middle is a window. */
function glazing(pen: SidePen, x0: number, x1: number, posts = 3.95): void {
  pen.round(x0, x1, 12.42, 17.75, 0.2, DIM);
  pen.pane(x0 + posts + 0.1, x1 - posts - 0.1, 12.55, 17.62, 0.12, '#17191a', 0.12);
}

interface Kind {
  cab: boolean;
  /** Its place in the train, the last figure of its number. */
  place: string;
}

const kindOf = (kind: string): Kind => ({ cab: kind.startsWith('cab'), place: kind.slice(-1) });

/** What all cars have in common, given their doors and the windows between them, as distances from the front end. */
function wall(pen: SidePen, at: (d: number) => number, code: string, doors: number[], first: number, last: number): void {
  const L = pen.width;
  pen.fill(0, L, pen.low, STRIPE[3], STEEL);
  pen.fill(0, L, STRIPE[3], STRIPE[0], RED);
  pen.fill(0, L, STRIPE[2], STRIPE[1], ORANGE);
  pen.fill(0, L, STRIPE[0], 18.2, BLACK);
  pen.fill(0, L, 18.2, pen.high, SHOULDER);
  pen.fill(0, L, 18.66, 18.76, '#8d8e8a');
  doors.forEach((c) => entrance(pen, at(c)));
  doors.slice(1).forEach((c, i) => {
    const mid = (c + doors[i]) / 2;
    glazing(pen, at(mid + 9.15), at(mid - 9.15));
  });
  const number = (d: number): void => pen.text(code, at(d), 10.02, 1.02, LETTER, 3.3, 'hei');
  number(doors[0] + 6.75);
  number(doors[3] - 6.5);
  // the same number on the shoulder, further back on the right-hand side
  for (const i of [0, 2]) pen.text(code, at((doors[i] + doors[i + 1]) / 2 + (pen.far ? -2 : 2.5)), 19.32, 1.1, NUMBER, 3.2, 'hei');
  const mid = (doors[1] + doors[2]) / 2;
  for (const y of [18.72, 18.36]) pen.disc(at(mid), y, 0.17, '#3a3a38');
  pen.fill(at(mid + 4.95), at(mid + 4.1), 17.9, 18.85, '#c33a34');
  pen.disc(at(mid + 4.52), 18.53, 0.29, '#f0ede6');
  pen.fill(at(mid + 4.55), at(mid + 3.95), 7.55, 8.7, '#b5403a');
  pen.fill(at(mid + 4.55), at(mid + 3.95), 7.55, 7.78, '#ded9cf');
  // a wheelchair, beside the space for one
  pen.disc(at(doors[3] - 7.75), 12.05, 0.27, '#e9e7df');
  for (const [d0, d1] of [[first, doors[0] - 5.5], [doors[3] + 5.5, last]]) if (d1 - d0 > 2) pen.round(at(d1), at(d0), 12.42, 17.75, 0.2, DIM);
}

function side(pen: SidePen, livery: Livery, { cab, place }: Kind): void {
  const L = pen.width;
  const at = (d: number): number => L - d;
  const line = (points: Line) => points.map(([d, y]) => [at(d), y] as const);
  const code = `010${livery.number}${place}`;
  if (!cab) {
    const doors = [-43.96, -14.63, 14.63, 43.96].map((d) => L / 2 + d);
    wall(pen, at, code, doors, 0.8, L - 0.8);
    return;
  }
  wall(pen, at, code, [22.15, 51.38, 80.76, 110.16], 200, L - 0.4);
  pen.fill(at(23.4), at(22), 18.9, 19, SHOULDER);
  // the emblem of the company, its name, and that again in English
  pen.disc(at(15.62), 19.6, 0.26, '#7fb0ae');
  pen.fill(at(16), at(15.4), 19.12, 19.28, '#6f8fae');
  pen.quiet(at(16.2), at(15.1), 19, 20);
  pen.text('北京市地铁运营有限公司', at(19), 19.62, 0.44, '#5f6365', undefined, 'hei');
  pen.text('BEIJING MASS TRANSIT RAILWAY', at(19), 19.2, 0.26, '#5f6365', 5.2);

  cabin(pen, at);
  // the edge of the black itself is that of a sheet of its own, which covers more than is left black here
  pen.poly([[at(SEAM), 18.3], [at(SEAM), pen.high], [L, pen.high], [L, pen.low], [at(5.9), pen.low], ...line(PANEL.map(([d, y]) => [d + (d < 6 ? 0.5 : 0), y] as const))], ARCH);
  pen.poly(line([[0, pen.low], [0, 6.4], [5.95, 6.4], [6.7, pen.low]]), ARCH);
  pen.line(line([[SEAM - 0.35, pen.low], [SEAM - 0.35, 20.1]]), 0.12, '#3b3b39');
}

/** The flank of the cab, in front of the seam: black down to the stripe and, before the driver's door, down to the sill. */
function cabin(pen: SidePen, at: (d: number) => number): void {
  const line = (points: Line) => points.map(([d, y]) => [at(d), y] as const);
  const [back, tip] = [at(SEAM - 0.35), at(0)];
  pen.fill(back, tip, pen.low, STRIPE[3], CHEEK);
  pen.fill(back, tip, STRIPE[3], 18.4, BLACK);
  pen.poly(line([[5.98, STRIPE[3]], [5.98, 8], [5.72, 6.7], [0, 6.7], [0, STRIPE[3]]]), BLACK);
  // the stripe begins in a half-circle, and the orange inside it in another
  const cap = (d: number, rx: number, y0: number, y1: number): Line =>
    Array.from({ length: 17 }, (_, i) => [d - rx * Math.sin((Math.PI * i) / 16), (y0 + y1) / 2 - ((y1 - y0) / 2) * Math.cos((Math.PI * i) / 16)] as const);
  pen.poly(line([[SEAM, STRIPE[3]], ...cap(5.92, 1.38, STRIPE[3], STRIPE[0]), [SEAM, STRIPE[0]]]), RED);
  pen.poly(line([[SEAM, STRIPE[2]], ...cap(6, 0.52, STRIPE[2], STRIPE[1]), [SEAM, STRIPE[1]]]), ORANGE);
  pen.line(line([[2.12, 10.16], [4.55, 10.16]]), 0.07, '#5b5f60');
  // the driver's door, the pane in front of it and the louvre below that
  pen.line(line([[9.68, 7.1], [6.05, 7.1], [6.05, 9], [6.18, 17.1], [6.5, 17.62], [9.68, 18.2], [9.68, 7.1]]), 0.11, '#4e4f4e');
  pen.line(line([[9.35, 8.95], [9.35, 7.35], [6.35, 7.35], [6.35, 8.95]]), 0.09, '#8b8882');
  pen.fill(at(6.95), at(6.7), 7.95, 8.75, '#77746f');
  pen.glazed(line([[6.75, 12.5], [6.8, 16.75], [7.05, 17.25], [7.5, 17.5], [8.85, 17.78], [8.85, 12.5]]), '#101213', 0.14);
  pen.fill(at(8.85), at(6.78), 14.86, 15.04, '#1b1d1e');
  pen.glazed(line([[3.12, 12.02], [3.32, 13], [3.72, 14], [4.32, 15], [5.12, 15.9], [5.24, 15.8], [5.26, 12.05]]), '#101213', 0.14);
  for (let i = 0; i < 6; i++) pen.line(line([[2.92 + 0.02 * i, 10.88 + 0.17 * i], [4.35 + 0.17 * i, 10.92 + 0.17 * i]]), 0.075, '#c9c8c0');
  pen.quiet(at(5.3), at(2.85), 10.75, 11.9);
}

/** That drawing on a sheet that ends where the black does: seen from the side the front is too steep for a clean edge. */
function flank(kit: Car, hull: Hull, s: 1 | -1): void {
  const [low, high] = [5.4, 18.4];
  const pen = new SidePen(SEAM, low, high, s < 0, 36);
  cabin(pen, (d) => SEAM - d);
  const [rear, foot] = [SEAM - 0.35, low + 0.06];
  const sheet = hull.onSide([...PANEL, [rear, 18.3], [rear, foot], [6.66, foot], [5.98, 6.4]], s);
  const { position: p, normal: n } = sheet.attributes;
  const uv: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const [d, y] = [CAB / 2 - p.getX(i), p.getY(i)];
    uv.push(s > 0 ? 1 - d / SEAM : d / SEAM, (y - low) / (high - low));
    // along the floor and at its rear end the sheet dips into the wall, whose colours it has there
    if (y < foot + 0.1 || d > rear - 0.1) p.setZ(i, p.getZ(i) - s * 0.25);
    // and like the wall it turns away from the light towards its foot
    const t = Math.max(1 - (y - low) / ROUND, 0);
    n.setXYZ(i, ...new THREE.Vector3().fromBufferAttribute(n, i).lerp(new THREE.Vector3(0, -0.7, s * 0.7), t).normalize().toArray());
  }
  sheet.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  kit.paste(pen.canvas, sheet);
}

/** The edge of a groove beside the black, laid on because the drawing of the side would smear it round the corner: as wide where the body faces forward as on the flank. */
function groove(hull: Hull, s: 1 | -1): THREE.BufferGeometry {
  const line = PANEL.slice(1, -2).map(([d, y], i, all) => [d - 0.42 + 0.3 * (i / all.length) ** 4, y + 0.42 * (i / all.length) ** 2] as const);
  const edge = (way: number): [number, number][] => line.map(([d, y], i) => {
    const [p, q] = [line[Math.max(i - 1, 0)], line[Math.min(i + 1, line.length - 1)]];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [u, v] = [(-0.1 * (q[1] - p[1])) / long, (0.1 * (q[0] - p[0])) / long];
    const steep = (hull.flank(d + u, y + v, s).z - hull.flank(d - u, y - v, s).z) / 0.2;
    const half = (way * 0.5) / Math.hypot(1, steep);
    return [d + u * half, y + v * half];
  });
  return hull.onSide([...edge(1), ...edge(-1).reverse()], s);
}

// ---------------------------------------------------------------------------
// Front

/** The edge of the glass and of the plate below it, half of it, from the bottom up as seen from in front. */
const EDGE: Line = [
  [0, 6.3], [5.76, 6.3], [5.79, 6.8], [5.79, 8.5], [5.81, 9.5], [5.86, 10.5], [5.91, 11.5], [5.97, 12.5], [6.04, 13.5], [6.12, 14.5], [6.24, 15.5], [6.39, 16.5], [6.56, 17.5], [6.77, 18.5], [6.85, 18.78], [0, 18.78],
];
const LOW = 6.2;
const HIGH = 18.9;
const WIDE = 7;

/** 北京 as it is written on the front, traced: outlines from the middle of the car to the viewer's left. */
const BEIJING: Line[] = [
  [[2.93, 8.14], [2.84, 8.23], [2.68, 8.21], [2.52, 8.07], [2.61, 7.93], [2.7, 7.75], [2.72, 7.58], [2.69, 7.45], [2.62, 7.38], [2.7, 7.31], [2.86, 7.29], [2.95, 7.15], [3.08, 7.05], [3.24, 7.07], [3.27, 7.13], [3.18, 7.21], [3.02, 7.26], [2.9, 7.35], [2.87, 7.5], [2.86, 7.72], [2.82, 7.92], [2.87, 8.04]],
  [[3.21, 7.56], [3.1, 7.63], [2.96, 7.61], [2.87, 7.53], [2.95, 7.44], [3.06, 7.35], [3.16, 7.33], [3.11, 7.42], [3.2, 7.5]],
  [[2.26, 8.09], [2.15, 8.14], [2.03, 8.08], [2, 7.96], [2.05, 7.86], [1.97, 7.8], [2, 7.73], [2.14, 7.68], [2.24, 7.6], [2.29, 7.5], [2.17, 7.47], [2.12, 7.4], [2.2, 7.32], [2.38, 7.33], [2.58, 7.34], [2.6, 7.38], [2.5, 7.42], [2.45, 7.5], [2.5, 7.59], [2.65, 7.65], [2.55, 7.71], [2.38, 7.74], [2.29, 7.82], [2.28, 7.95]],
  [[1.17, 8.25], [0.95, 8.24], [0.7, 8.24], [0.5, 8.27], [0.38, 8.27], [0.46, 8.2], [0.62, 8.12], [0.8, 8.04], [1, 7.97], [1.2, 7.9], [1.39, 7.89], [1.41, 7.95], [1.22, 8], [1.04, 8.04], [1.1, 8.15]],
  [[1.2, 7.84], [1.02, 7.86], [0.82, 7.94], [0.62, 8.04], [0.51, 8.05], [0.48, 7.98], [0.6, 7.9], [0.64, 7.78], [0.78, 7.72], [0.95, 7.73], [1.12, 7.64], [1.2, 7.64], [1.14, 7.71], [0.98, 7.79]],
  [[1.43, 7.6], [1.38, 7.77], [1.28, 7.81], [1.21, 7.68], [1.25, 7.57], [1.36, 7.55]],
  [[1.02, 7.6], [0.95, 7.46], [0.99, 7.33], [1.1, 7.32], [1.25, 7.38], [1.36, 7.35], [1.5, 7.25], [1.64, 7.15], [1.76, 7.14], [1.77, 7.22], [1.66, 7.32], [1.48, 7.42], [1.3, 7.47], [1.14, 7.47], [1.1, 7.58]],
  [[0.86, 7.66], [0.68, 7.66], [0.56, 7.53], [0.58, 7.42], [0.72, 7.36], [0.84, 7.43], [0.91, 7.58]],
];

/** The nest of the lamps on the viewer's left; those on the right are its mirror image. */
const NEST: Line = [[5.7, 6.55], [5.7, 9.64], [5.3, 9.52], [4.95, 9.24], [4.62, 8.84], [4.62, 6.55]];
/** Two white lamps above a red one: distance from the middle, height and radius. */
const LAMPS = [[5.16, 8.72, 0.36], [5.16, 7.86, 0.32], [5.18, 7.08, 0.36]] as const;

function face(pen: FacePen, livery: Livery): void {
  // the lower plate, ribbed where it meets the glass
  pen.fill(-WIDE, WIDE, LOW, 10.27, PLATE);
  for (let a = -5.8; a < 5.8; a += 0.232) pen.fill(a, a + 0.1, 8.88, 10.18, '#a8a298');
  pen.quiet(-WIDE, WIDE, 8.7, 10.22);
  BEIJING.forEach((stroke) => pen.poly(ring(stroke, 4).map(([a, y]) => [-a, y] as const), '#c1272d'));
  pen.quiet(-3.5, -0.2, 6.9, 8.4);
  pen.text(`010${livery.number}`, 2.5, 7.66, 0.94, '#c1382f', 2.45, 'hei');
  for (const s of [-1, 1]) {
    pen.poly(NEST.map(([a, y]) => [s * a, y] as const), '#8c8f8f');
    pen.line([...NEST, NEST[0]].map(([a, y]) => [s * a, y] as const), 0.13, '#2e3031');
    LAMPS.forEach(([a, y, r], i) => pen.disc(s * a, y, r + 0.07, i < 2 ? '#3a3e40' : '#b9776c'));
  }

  pen.fill(-WIDE, WIDE, 10.27, HIGH, BLACK);
  pen.glazed([[-5.97, 17.08], [0.05, 17.1], [-0.01, 10.84], [-5.36, 10.82]], '#17191a', 0.12);
  pen.glazed([[1.58, 17.98], [5.84, 17.97], [5.07, 10.84], [1.56, 10.85]], '#17191a', 0.12);
  // where the train is going
  pen.fill(-3.42, -0.27, 17.44, 18.38, '#3d4a4c');
  pen.text(livery.blind ?? '', -1.85, 17.91, 0.62, '#ff6a5a', 2.9, 'hei');
  pen.backlit(-3.42, -0.27, 17.44, 18.38);
  // the leaf on the train's left folds down as a ladder when passengers have to leave through the front
  pen.line([[4.62, 6.5], [0.73, 6.5], [0.73, 18.66], [6.72, 18.66]], 0.13, '#141617');
  pen.line([[1.02, 10.5], [1.02, 18.42], [6.42, 18.42]], 0.07, '#5d6263');
}

/** The colour of the front carried back over the cab, to both sides of the recess in the roof. */
const CROWN: Line = [
  [3.56, 0], [3.68, 1.8], [3.9, 3.1], [4.28, 4.5], [4.74, 5.7], ...curve([[5.36, 6.86], [6.1, 7.13], [7, 7.27], [8.2, 7.24], [10, 7.02], [12.4, 6.75], [SEAM, 6.5]], 4), [SEAM, 5.9], [12.6, 5.62], [7.75, 5.68], [8.05, 3.5], [8.25, 1.6], [8.3, 0],
];

/** What the front is hung with, and the roof of the cab. */
function dress(kit: Car, hull: Hull, livery: Livery): void {
  const pen = new FacePen(WIDE, LOW, HIGH, 40);
  face(pen, livery);
  const patch = hull.onFront(mirrored(EDGE.slice(1, -1)));
  const p = patch.attributes.position;
  const uv = Array.from({ length: p.count }, (_, i) => [0.5 - p.getZ(i) / (2 * WIDE), (p.getY(i) - LOW) / (HIGH - LOW)]).flat();
  patch.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  kit.paste(pen.canvas, patch);
  for (const s of [1, -1] as const) {
    flank(kit, hull, s);
    kit.add(paint('#aeada6', 'bare'), settled(groove(hull, s), 0.05));
  }
  for (const s of [-1, 1]) LAMPS.forEach(([a, y, r], i) => kit.lens(i < 2 ? 'head' : 'tail', over(hull.onFront(oval(s * a, y, r, r, 18)), 0.05)));

  const top = (d: number, a: number, out: number): [number, number, number] => hull.crown(d, a, out).toArray();
  kit.add(paint('#4a4541'), hull.onTop(twin([[7.6, 0], [7.6, 5.75], [12.8, 5.72], [SEAM, 5.95], [SEAM, 0]])));
  kit.add(paint(HOOD), over(hull.onTop(twin(CROWN))));
  kit.add(paint('#bdb4a8'), over(hull.onTop(twin([[8.35, 0], [8.28, 1.7], [8.1, 3.5], [7.98, 4.4], [8.7, 4.4], [8.85, 0]]))), over(hull.onTop(twin([[12.75, 0], [12.7, 4.35], [13.9, 4.35], [14, 0]]))));
  // the lid of the cooler over the cab, with a round grille to one side
  const L = CAB;
  const lid = (d: number, sunk = 0): [number, number, number][] => {
    const line = Array.from({ length: 13 }, (_, i) => top(d, 4.36 * Math.cos((Math.PI * i) / 12), 0.24 - sunk));
    return [[line[0][0], line[0][1] - 0.6, line[0][2]], ...line, [line[12][0], line[12][1] - 0.6, line[12][2]]];
  };
  kit.add(paint('#aaa098'), loft([lid(12.62, 0.6), lid(12.6), lid(11.4), lid(10.1), lid(8.85), lid(8.8, 0.6)], 0.5));
  kit.add(M.grille, over(hull.onTop(oval(11, -3, 1.1, 1.1, 20)), 0.02).translate(0, 0.2, 0));
  for (let i = -2; i <= 2; i++) kit.add(paint('#9b928a', 'bare'), bar(top(11 - Math.sqrt(1.1 - (i * 0.36) ** 2), 3 + i * 0.36, 0.34), top(11 + Math.sqrt(1.1 - (i * 0.36) ** 2), 3 + i * 0.36, 0.34), 0.1));

  const cap = paint('#cbc7bd');
  const [x, y] = top(13.45, 0, 0);
  kit.add(cap, box(1.2, 0.2, 1.2, x, y + 0.15, 0), rod(0.62, 0.2, 'y', x, y + 0.45, 0, 18)).add(M.dark, rod(0.3, 0.3, 'y', x, y + 0.25, 0, 10));
  for (const s of [-1, 1]) {
    const [ax, ay, az] = top(13.3, s * 5.65, 0);
    kit.add(cap, box(1.2, 0.26, 1.15, ax, ay + 0.42, az)).add(M.dark, box(0.7, 0.4, 0.7, ax, ay + 0.15, az));
    // a small lamp on a stalk, and the rail beside the driver's door
    const lamp = hull.flank(13.2, 19.25, s > 0 ? 1 : -1, 0.42);
    kit.add(M.bright, rod(0.2, 1, 'x', ...lamp.toArray(), 12), bar(lamp.toArray(), hull.flank(13.45, 19.2, s > 0 ? 1 : -1).toArray(), 0.18));
    const hold = [[6.02, 13.44, 0], [6.02, 13.4, 0.42], [6.2, 9.3, 0.42], [6.2, 9.28, 0]].map(([d, h, out]) => hull.flank(d, h, s > 0 ? 1 : -1, out).toArray());
    hold.slice(1).forEach((q, i) => kit.add(paint('#dcdad2'), bar(hold[i], q, 0.17)));
  }
  apron(kit, (d) => L / 2 - d);
}

// ---------------------------------------------------------------------------
// Below the front

/** The skirt seen from above, half of it, at three heights: from the edge of the opening for the coupler to its rear end. */
const SKIRT: readonly { y: number; line: Line }[] = [
  { y: 5.2, line: [[2.22, 4.47], [2.75, 5.2], [3.5, 5.9], [4.5, 6.5], [5.6, 6.95], [6.8, 7.25], [7.9, 7.42], [8.9, 7.47]] },
  { y: 3.6, line: [[2.89, 4], [3.25, 4.65], [3.85, 5.2], [4.7, 5.65], [5.8, 6], [7, 6.25], [8.1, 6.42], [9.2, 6.5]] },
  { y: 1.95, line: [[3, 3.1], [3.3, 3.95], [3.75, 4.65], [4.4, 5.2], [5.3, 5.68], [6.4, 6], [8, 6.05], [9.8, 6]] },
];
/** The edge of that opening: height, distance from the tip and from the middle. */
const MOUTH = [[5.6, 2, 4.52], [5.2, 2.22, 4.47], [4.8, 2.46, 4.4], [4.4, 2.65, 4.34], [4, 2.81, 4.21], [3.6, 2.89, 4], [3.2, 3, 3.63], [2.9, 2.96, 3.28], [2.64, 2.86, 2.6]] as const;

function skirtAt(y: number): [number, number][] {
  const [a, b, c] = SKIRT.map((s) => s.y);
  const w = [((y - b) * (y - c)) / ((a - b) * (a - c)), ((y - a) * (y - c)) / ((b - a) * (b - c)), ((y - a) * (y - b)) / ((c - a) * (c - b))];
  return SKIRT[0].line.map((_, i) => [0, 1].map((k) => SKIRT.reduce((sum, s, j) => sum + s.line[i][k] * w[j], 0)) as [number, number]);
}

/** The bumper with its ribbed blocks, the skirt under it, and the coupler in the opening of that. */
function apron(kit: Assembly, x: (d: number) => number): void {
  const metal = paint('#cfcbc1');
  const skirt = paint('#c2bdb3');
  for (const s of [-1, 1]) {
    // a tray that ends in a point on the flank, ribbed in front so that two trains that meet cannot climb
    const outer = (rear: Line): [number, number][] => [[0.4, 3.2], [0.4, 5], [0.62, 5.42], [1.75, 6.22], ...rear, [4.6, 3.2]].map(([d, a]) => [x(d), s * a]);
    kit.add(metal, tapered(outer([[4, 7], [5.23, 7.36]]), outer([[3, 6.86], [3.65, 7.1]]), 5.58, 6.36));
    for (const y of [5.63, 5.94, 6.25]) kit.add(metal, box(0.45, 0.17, 1.85, x(0.27), y, s * 4.12));

    const rows = MOUTH.map(([y, d, a]) => {
      const line = skirtAt(y);
      const rest = line.filter(([, b]) => b > a + 0.25);
      while (rest.length < 7) rest.unshift([(rest[0][0] + d) / 2, (rest[0][1] + a) / 2]);
      return [[d, a] as [number, number], ...rest.slice(-7)].map(([e, b]): [number, number, number] => [x(e), y, s * b]);
    });
    const turned = rows.map((row) => [...row].reverse());
    kit.add(skirt, loft(s > 0 ? turned : rows, 0.7));
    // its inner side can be seen through the opening
    kit.add(paint('#6a645d'), loft(s > 0 ? rows : turned, 0.7).translate(-0.12, 0, -s * 0.12));
    // a step for the driver, in a hole in the skirt
    kit.add(M.grille, loft([[7.35, 8.75, 5.1], [7.45, 8.3, 4.3], [7.55, 7.95, 3.7]].map(([d0, d1, y]) => {
      const out = (d: number): number => { const line = skirtAt(y); const i = Math.max(line.findIndex(([e]) => e >= d), 1); const [[e0, a0], [e1, a1]] = [line[i - 1], line[i]]; return a0 + ((a1 - a0) * (d - e0)) / (e1 - e0) + 0.07; };
      const row = [d0, d1].map((d): [number, number, number] => [x(d), y, s * out(d)]);
      return s > 0 ? row.reverse() : row;
    })));
    kit.add(metal, box(2, 0.22, 0.9, x(8.2), 3.6, s * 6.35));
  }
  // the lower edge runs on across the middle, under the coupler
  const low = [2.64, 2.3, 1.95].map((y) => {
    const half: Line = [[2.8, 0], [2.8, 1.5], ...skirtAt(y)];
    return [...[...half].reverse().map(([d, a]): [number, number, number] => [x(d), y, a]), ...half.slice(1).map(([d, a]): [number, number, number] => [x(d), y, -a])];
  });
  kit.add(skirt, loft(low, 0.7));
  kit.add(paint('#e2dfd6'), rod(0.26, 6.5, 'z', x(0.62), 6.05, 0, 12), box(1.4, 0.5, 6.5, x(1.35), 6.05, 0));
  kit.add(paint('#33302d'), box(4.6, 3, 7.8, x(6.6), 4, 0));

  const coupler = paint('#9a9a94');
  kit.add(coupler, slabAcross([[1.1, 3.34], [1.12, 5.04], [0.8, 5.33], [0, 5.42], [-0.8, 5.33], [-1.1, 5.04], [-1.1, 3.34]], x(-1), x(-1.95)));
  kit.add(M.dark, rod(0.75, 5, 'x', x(1.3), 4.4, 0, 14));
  kit.add(paint('#d8d5cc'), rod(0.52, 0.7, 'x', x(-2.25), 4.59, 0.41, 16, 0.26));
  kit.add(M.grille, rod(0.4, 0.06, 'x', x(-1.98), 4.46, -0.42, 16));
  kit.add(M.bright, bar([x(-1.6), 5.4, 0.9], [x(0.4), 5.9, 1.7], 0.14), bar([x(-1.6), 5.4, -0.9], [x(0.6), 4.9, -2.1], 0.14));
}

/** An outline of (z, y) points between two places along the car. */
const slabAcross = (points: Line, x0: number, x1: number): THREE.BufferGeometry => {
  const g = slabUp(points.map(([z, y]) => [z, y] as const), Math.abs(x1 - x0) / 2);
  return g.rotateY(Math.PI / 2).translate((x0 + x1) / 2, 0, 0);
};

// ---------------------------------------------------------------------------
// Roof

/** Half the width of the ribbed sheet between the smooth shoulders. */
const ROOF = 7.45;

/** The roof from above: ribs, and the coolers let into it. A cooler is given by its outer end and the way from there to its inner one. */
function roofing(pen: SidePen, at: (d: number) => number, coolers: readonly (readonly [end: number, way: 1 | -1])[]): void {
  pen.fill(0, pen.width, -ROOF, ROOF, '#a5a29b');
  for (let a = -6.24; a <= 6.3; a += 0.52) pen.fill(0, pen.width, a - 0.11, a + 0.11, '#84817b');
  for (const s of [-1, 1]) for (const a of [6.76, 7.05, 7.3]) pen.fill(0, pen.width, s * a - 0.07, s * a + 0.07, '#6d6a65');
  pen.quiet(0, pen.width, -ROOF, ROOF);
  for (const [end, way] of coolers) {
    const u = (t: number): number => at(end + way * t);
    const area = (t0: number, t1: number, a0: number, a1: number, color: string): void => pen.fill(Math.min(u(t0), u(t1)), Math.max(u(t0), u(t1)), a0, a1, color);
    const across = (t: number, wide: number, color: string): void => area(t - wide / 2, t + wide / 2, -4.42, 4.42, color);
    pen.poly([[u(0), -6.62], [u(0), 6.62], [u(25.3), 6.62], [u(24.4), 5.6], [u(24), 4.4], [u(23.9), 0], [u(24), -4.4], [u(24.4), -5.6], [u(25.3), -6.62]], '#4b4743');
    for (const s of [-1, 1]) {
      pen.poly([[u(0.5), s * 6.5], [u(0.5), s * 6], [u(1.4), s * 5.55], [u(22.6), s * 5.5], [u(23), s * 6.5]], '#bbbbb5');
      for (const t of [6, 12.4, 18.6]) area(t, t + 0.8, s > 0 ? 4.5 : -5.4, s > 0 ? 5.4 : -4.5, '#8d8880');
    }
    area(0, 23.6, -4.42, 4.42, '#b8b7b1');
    for (const s of [-1, 1]) {
      area(0.45, 9.7, s > 0 ? 3.1 : -4.15, s > 0 ? 4.15 : -3.1, '#4d4a47');
      for (let i = 0; i < 6; i++) area(0.6 + i * 1.53, 1.9 + i * 1.53, s > 0 ? 3.25 : -4, s > 0 ? 3.45 : -3.8, '#8f8b84');
    }
    for (const t of [2.5, 7.35]) {
      pen.disc(u(t), 0, 1.95, '#54504d');
      pen.disc(u(t), 0, 1.75, '#7c6f69');
      for (const r of [1.4, 1, 0.6]) pen.disc(u(t), 0, r, r === 1 ? '#7c6f69' : '#6a605b');
      for (let i = 0; i < 4; i++) {
        const [c, s] = [1.75 * Math.cos((i * Math.PI) / 4 + 0.2), 1.75 * Math.sin((i * Math.PI) / 4 + 0.2)];
        pen.line([[u(t) - c, -s], [u(t) + c, s]], 0.1, '#b5afa6');
      }
      pen.disc(u(t), 0, 0.3, '#cdc9c0');
      pen.quiet(u(t) - 1.7, u(t) + 1.7, -1.7, 1.7);
    }
    across(12.2, 0.42, '#55514d');
    across(17.2, 0.2, '#6b6763');
    across(0.1, 0.35, '#6b6763');
  }
}

function cover(kit: Car, hull: Hull, length: number, from: number, coolers: readonly (readonly [end: number, way: 1 | -1])[]): void {
  const pen = new SidePen(length - from, -ROOF, ROOF, false, 12);
  roofing(pen, (d) => length - d, coolers);
  const across = 32;
  const row = (d: number): [number, number, number][] => Array.from({ length: across + 1 }, (_, i) => hull.crown(d, ROOF * Math.cos((Math.PI * i) / across), 0.05).toArray() as [number, number, number]);
  const sheet = loft([row(length), row(from)], 0.9);
  const p = sheet.attributes.position;
  const uv = Array.from({ length: p.count }, (_, i) => [(p.getX(i) + length / 2) / (length - from), (p.getZ(i) + ROOF) / (2 * ROOF)]).flat();
  sheet.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  kit.paste(pen.canvas, sheet);
}

// ---------------------------------------------------------------------------
// Cars

/** Boxes under the floor on the right and on the left: from the front end to where each begins and ends, and their lower edge. A negative edge is a tank. */
const SLUNG: Record<'cab' | 'mid', readonly (readonly [side: 1 | -1, from: number, to: number, low: number])[]> = {
  cab: [
    [1, 29.8, 33.3, 2.7], [1, 34.5, 44.5, 2.6], [1, 46.5, 50.8, 2.7], [1, 51.9, 54.9, 2.7], [1, 63.9, 66.6, 2.7], [1, 68.5, 83, 2.6],
    [-1, 32.4, 35.4, 2.4], [-1, 36.2, 42, -4.1], [-1, 42.7, 45.5, 2.4], [-1, 45.9, 49.2, 2.3], [-1, 49.7, 54.5, 2.3], [-1, 59.2, 64.5, 2.4], [-1, 73.7, 76.6, 2.7], [-1, 78.7, 81.9, 1.9],
  ],
  mid: [
    [1, 31.7, 34.2, 2.6], [1, 38, 42.4, 2.5], [1, 43.7, 47.7, 2.5], [1, 51, 57, 2.6], [1, 60, 74, 2.6], [1, 76, 82, 2.7],
    [-1, 35.7, 39.2, 2.3], [-1, 39.7, 42.7, 2.3], [-1, 43.7, 47.7, 2.3], [-1, 50.2, 54.2, 2.3], [-1, 56.7, 60.7, 2.3], [-1, 68.2, 70.7, 2.6], [-1, 72.7, 75.7, 2.6], [-1, 78.7, 83, -4.1],
  ],
};

export function sfm04(name: string, livery: Livery): Car {
  const kind = kindOf(name);
  const { cab } = kind;
  const L = cab ? CAB : MIDDLE;
  return buildStreamliner({
    length: L,
    stations: cab ? [...NOSE, { ...BODY, d: SEAM }] : [BODY],
    hood: '#4b423c',
    px: 16,
    side: (pen) => side(pen, livery, kind),
    fit: (kit, hull) => {
      const x = (d: number): number => L / 2 - d;
      // both coolers have their fans at the end of the car
      cover(kit, hull, L, cab ? SEAM : 0, [[cab ? SEAM : 0.35, 1], [L - 0.35, -1]]);
      for (const [s, from, to, low] of SLUNG[cab ? 'cab' : 'mid']) {
        const mid = x((from + to) / 2);
        if (low < 0) kit.add(M.dark, rod(1.05, to - from, 'x', mid, -low, s * 5.9, 14));
        else kit.add(M.dark, hung(mid, to - from, s * 5.3, 3.4, 5.4 - low, 5.4));
      }
      // boards close the gap to the next car: the stripe runs on over them
      for (const e of cab ? [-1] : [-1, 1]) {
        for (const s of [-1, 1]) {
          for (const [y0, y1, a, color] of [[9, 11.45, 8.52, ORANGE], [5.5, 9, 8.2, '#c5beb2']] as const) kit.add(paint(color), box(1.6, y1 - y0, 0.3, e * (L / 2 + 0.8), (y0 + y1) / 2, s * (a - 0.15)));
        }
        kit.add(M.dark, box(2.6, 1.1, 1.6, e * (L / 2 + 0.6), 4.5, 0), box(3, 1.8, 2.2, e * (L / 2 - 1.8), 4.9, 0));
      }
      if (cab) dress(kit, hull, livery);
    },
  });
}
