import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { type Assembly, bar, box, facePolygon, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { type BogieStyle, Car, FacePen, M, type SidePen, bothSides, loft, mirrored, oval, slabUp } from '../kit';
import { driven } from '../rods';
import { type Stock, steam } from '../stock';
import {
  BLACK, CHALK, type Cut, DARK, GILT, GOLD, IRON, type Line, type Point, RED, SCARLET, SIDES, type Side, type Spot, WHITE, type Works,
  badge, belt, bowed, buckeye, button, cladding, coal, drape, drawn, fitRods, headlamp, lathed, lookouts, manhole, over, papered, pierced, pipe, plate, sheet, star, stick, strip, tenderEnd, turned,
} from './engines';

/**
 * RM, the engine for express trains, with its eight-wheeled tender. Measured
 * with cameras fitted to photographs of 1257, 1091, 1163, 1078 and 1001 at once.
 */

/** Places along the engine were measured backwards from its leading axle: this is where that is in its own frame. */
const at = (d: number): number => 33.45 - d;

/** Height of the boiler's axis, and radii of the smokebox and of the boiler in its cladding. */
const [AXIS, SMOKE, BARREL] = [18.17, 6.1, 6.35];
const { on, clinging } = cladding(AXIS, BARREL);

/** Half the width over the edges of the running boards, and over the cab. */
const [EDGE, CAB] = [9.85, 9.65];

type Row = [angle: number, at: number, long: number, wide: number];
/** The openings in a driver come in pairs, but for those in line with the crank. */
const paired = (rows: Row[]): Cut[] =>
  rows.flatMap(([angle, at, long, wide]) => (angle % 180 ? [angle, -angle] : [angle]).map((side) => ({ angle: side, at, long, wide })));
const BESIDE_PIN: Row[] = [[0, 3.65, 1.8, 1.15], [30, 3.55, 1.25, 0.95], [60, 3.35, 2.35, 1.1], [90, 3.2, 1.75, 1]];

const WORKS: Works = {
  wheel: 5.47, // 1750 mm across
  axles: [at(21.69), at(33.13), at(44.56)],
  main: 1,
  crank: 2.06,
  rod: 15.4,
  bore: 5.87,
  cylinder: [at(9.5), at(3.7)],
  slide: 7.5,
  low: 4.3,
  link: [at(22.1), 10.15],
  eccentric: 11.07,
  spindle: [at(13.3), 10.05],
  reach: { foot: 3.75, back: 1.85, trail: 1.62, union: [4.2, 0.4], out: { wheel: 5.1, coupling: 6.1, main: 6.75, cross: 6.75, eccentric: 7.6, link: 7.7, lever: 8 } },
  cuts: paired([...BESIDE_PIN, [120, 3.1, 2.4, 1.25], [150, 3.1, 1.7, 1], [180, 2.8, 1.9, 1]]),
  mainCuts: paired([...BESIDE_PIN, [120, 3.1, 1.25, 1], [150, 2.3, 0.55, 0.5]]),
  weights: [bowed(2.88, 11.5, 4.84), bowed(3.85, 11.5, 4.84)],
  hub: 1.27,
  bars: { coupling: { high: 1, channel: 0.62, eye: 0.65, cup: [0.28, 0.9] }, main: { high: 1.12, channel: 0.68, eye: 1.15, cup: [1.1, 0.7] } },
  joints: { at: [at(37.4)], size: 0.45 },
  colours: { disc: RED, tyre: WHITE, hub: '#8d8579', rods: '#8d8579', groove: '#766e63' },
};

/** For ribs and seams, which stand out so little that light has to tell them from the sheets under them. */
const LIGHTER = '#7a766f';
const RAISED = paint(LIGHTER);
const OLIVE = '#7d6c34';
const SKY = '#6f95ad';
const MOSS = '#59692f';

/** Whether an engine is one that its crew kept polished and decorated. */
const dressed = (livery: Livery): boolean => livery.id === '1091';

const works = (livery: Livery): Works => (dressed(livery) ? { ...WORKS, colours: { disc: RED, tyre: WHITE, hub: '#ded3bf', rods: '#cfc6b4', groove: '#b0a694' } } : WORKS);

// ---------------------------------------------------------------------------
// Boiler and casing

function boiler(kit: Car, livery: Livery): void {
  kit.add(IRON, rod(SMOKE, 24.7, 'x', at(10.6), AXIS, 0, 48), rod(BARREL, 41, 'x', at(43.35), AXIS, 0, 48));
  if (dressed(livery)) {
    for (const d of [22.4, 30.85, 38.9, 48.1, 50.45, 57.7]) kit.add(GILT, rod(BARREL + 0.07, 0.85, 'x', at(d), AXIS, 0, 48));
    kit.add(M.dark, rod(BARREL + 0.2, 0.36, 'x', at(53.2), AXIS, 0, 48));
  } else {
    for (const d of [22.9, 39.2, 51, 57, 60]) kit.add(RAISED, rod(BARREL + 0.07, 0.4, 'x', at(d), AXIS, 0, 48));
  }
  // the firebox, whose flanks go straight down from the middle of the boiler
  kit.add(IRON, slabUp([[at(63.8), 18.2], [at(63.8), 9.6], [at(49.3), 9.2], [at(49.3), 12.6], [at(50.4), 14.4], [at(50.4), 18.2]], 6.28));
  for (const side of SIDES) {
    // the sides of the ash pan slope outwards under it
    const rows = [[64.4, 8.7, 11.8], [53, 7.36, 11], [48.9, 8.3, 10.7]].map(([d, y, top]) => over(side, [at(d), top, 6.2], [at(d), y + 0.25, 7], [at(d), y, 7], [at(d), y, 6.2], [at(d), top, 6.2]));
    const line = side > 0 ? rows.reverse() : rows;
    kit.add(IRON, loft([line[0].map(() => line[0][0]), ...line, line[2].map(() => line[2][0])], 0.4), box(9.4, 3, 0.4, at(55), 6.6, side * 5.8));
  }
}

/** Half the width of the casing over chimney, sand box and dome, and where it begins inside the smokebox. */
const [HALF, LOW] = [3.1, 23];

/** The casing under a roof that is so high at places along the engine, from the front backwards. */
function tunnel(ridge: Point[]): THREE.BufferGeometry {
  const r = 1.2;
  const rows = [...ridge].reverse().map(([d, top]) => {
    const shoulder = Array.from({ length: 6 }, (_, i): Point => {
      const a = (Math.PI * i) / 10;
      return [HALF - r + r * Math.cos(a), top - r + r * Math.sin(a)];
    });
    return mirrored([[HALF, LOW], ...shoulder]).map(([z, y]): Spot => [at(d), y, z]);
  });
  const end = (row: Spot[]): Spot[] => row.map(() => [row[0][0], LOW, 0]);
  return loft([end(rows[0]), ...rows, end(rows[rows.length - 1])], 0.5);
}

function casing(kit: Car, livery: Livery): void {
  if (dressed(livery)) lowCasing(kit);
  else highCasing(kit);
  const top = dressed(livery) ? 28.5 : 28.2;
  kit.add(IRON, box(5.4, 0.2, 3, at(27.2), top + 0.1, 0)); // the hatch over the sand
  for (const [d, z] of [[24.9, 1.6], [29.5, 1.6], [24.9, -1.6], [29.5, -1.6]]) kit.add(IRON, box(0.5, 0.32, 0.7, at(d), top + 0.12, z));
  // what a man on the running board holds on to when he climbs up there
  const rail: Spot[] = dressed(livery)
    ? [[29.2, 27.9, 3.4], [24.4, 27.7, 3.4], [25.3, 25.8, 3.4], [25.1, 23.5, 4.1], [25.4, 22.7, 4.4]]
    : [[29.6, 27.5, 3.4], [24.7, 27.4, 3.4], [29.3, 25.7, 3.4], [28.2, 23.3, 3.8], [29, 22.9, 4.1]];
  for (const side of SIDES) kit.add(CHALK, ...pipe(0.26, ...over(side, ...rail.map(([d, y, z]): Spot => [at(d), y, z]))));
}

/** With walls that stand up on both sides of the chimney, as on 1257. */
function highCasing(kit: Car): void {
  kit.add(IRON, tunnel([[9.2, 28.7], [13.8, 28], [14, 28.2], [32.4, 28.2], [33.1, 27.9], [33.4, 27.3], [33.45, 26.6]]));
  const edge: Point[] = [[-1.75, LOW], [-1.79, 26.4], [-1.15, 27.25], [-0.58, 28.06], [0.48, 29], [4, 29.5], [9.3, 29.5]].map(([d, y]) => [at(d), y]);
  // the plate between them leans back like their front edges
  const front = edge.slice(0, 4);
  kit.add(IRON, slabUp([...front, ...front.map(([x, y]): Point => [x - 0.25, y - 0.05]).reverse()], HALF - 0.2));
  for (const side of SIDES) {
    kit.add(IRON, slabUp([...edge, [at(9.3), LOW]], 0.12, side * (HALF - 0.12)), ...pipe(0.5, ...edge.slice(4).map(([x, y]): Spot => [x, y - 0.12, side * (HALF - 0.28)])));
    // smoke gets out through four slanting slots
    const slot = (d: number, wide: number, lean: number, y0: number, y1: number): THREE.BufferGeometry =>
      slabUp([[at(d - lean + wide), y0], [at(d - lean), y0], [at(d), y1], [at(d + wide), y1]], 0.04, side * (HALF + 0.03));
    kit.add(DARK, ...[5.65, 6.5, 7.35, 8.2].map((d) => slot(d, 0.42, 0.85, 25.75, 28.35)), slot(10, 0.28, 0.3, 25.6, 27.4));
  }
  kit.add(IRON, lathed([[2, 24], [2, 29.15], [2.3, 29.3], [2.3, 29.6], [1.75, 29.6]], at(6.4), 0, 32));
  kit.add(DARK, rod(1.78, 0.1, 'y', at(6.4), 29.35, 0, 24));
}

/** Lower round the chimney, with a wing on either side to lift the smoke, as on 1091. */
function lowCasing(kit: Car): void {
  kit.add(IRON, tunnel([[-1.7, 27.55], [9.9, 27.55], [9.95, 28.42], [32.4, 28.5], [33.1, 28.2], [33.4, 27.6], [33.45, 26.9]]));
  const wing: Point[] = [[-1, 26.9], [1.4, 27.5], [4.9, 28.2], [6.85, 28.7], [8.15, 28.85], [10.3, 29.5], [11.1, 29.4], [11.1, 29.2], [9.5, 28.6], [7.2, 28], [5.2, 27.4], [3.65, 27], [-1, 26.6]];
  for (const side of SIDES) {
    const leaf = slabUp(wing.map(([d, y]) => [at(d), y - 28]), 0.12);
    kit.add(IRON, leaf.rotateX(side * 0.3).translate(0, 28, side * 3.35));
    plate(kit, side, [at(22), at(17.9), 25.35, 27.05], HALF + 0.08, makersPlate, 40);
  }
  kit.add(IRON, lathed([[2.35, 27], [2.4, 28.6], [2.55, 29.4], [3.2, 29.56], [3.2, 29.85], [2.2, 29.9]], at(6.4), 0, 32));
  kit.add(DARK, rod(2.25, 0.1, 'y', at(6.4), 29.65, 0, 24));
}

/** The plate of the works: a wheel over a slanting band. */
function makersPlate(pen: SidePen): void {
  pen.fill(0, pen.width, pen.low, pen.high, BLACK);
  const [x, y] = [pen.width / 2, pen.low + 0.85];
  const band = (more: number, color: string): void =>
    pen.poly([[0.1 - more, y + 0.42 + more], [0.5 - more, y - 0.42 - more], [4 + more, y - 0.42 - more], [3.6 + more, y + 0.42 + more]], color);
  band(0, GOLD);
  pen.disc(x, y, 0.82, GOLD);
  pen.disc(x, y, 0.7, SKY);
  band(-0.1, SKY);
  pen.text('四方机车车辆厂', x, y, 0.5, WHITE, 3, 'hei');
}

/** A smooth line through some points. */
const smooth = (points: Point[], steps: number): Point[] =>
  new THREE.SplineCurve(points.map(([a, b]) => new THREE.Vector2(a, b))).getPoints(steps).map(({ x, y }): Point => [x, y]);

/** The hood over the steam manifold: the right-hand half of its section, from its foot to the middle. */
const HOOD = smooth([[4.3, 22.3], [4.3, 24.2], [4.15, 25.2], [3.75, 26.15], [2.9, 26.75], [1.5, 27], [0, 27.05]], 16);

/** What stands on the boiler. */
function mountings(kit: Car, livery: Livery): void {
  // the way into the dome is on the right
  kit.add(IRON, button([at(40.9), AXIS + 4.28, 3.62], [0, 0.765, 0.647], 1.85, 1.3, 30));
  kit.add(IRON, drawn(mirrored(HOOD), at(63.9), at(58.8)));
  kit.add(DARK, drawn(mirrored(HOOD.map(([z, y]) => [z * 0.9, 22.3 + (y - 22.3) * 0.92])), at(58.9), at(58.76)));
  if (dressed(livery)) {
    dynamo(kit, 50.9, 25.85, 0);
    dynamo(kit, 56.5, 25.7, 0);
    kit.add(IRON, rod(0.24, 2.4, 'y', at(48.05), 25.5, 0, 10), rod(0.34, 0.5, 'y', at(48.05), 25.9, 0, 10), stick([at(54.8), 24.3, 0.3], [at(55.1), 27.6, 0.3], 0.12, 6));
  } else {
    dynamo(kit, 51.4, 25.4, 0.5);
    dynamo(kit, 57.6, 25.85, 0.5);
    // where the turbines blow off
    for (const [d, y] of [[56.9, 25.85], [50.3, 25.4]]) kit.add(IRON, ...pipe(0.44, [at(d), y - 0.8, 1.3], [at(d - 1), y - 0.9, 0.95], [at(d - 1.05), y + 1.9, 0.95]));
    // the safety valve with its silencer, and the cock of the steam that goes to them
    kit.add(IRON, lathed([[0.8, 24], [0.8, 25.3], [0.5, 25.4], [0.5, 25.8], [0.72, 25.85], [0.72, 26.2], [0.36, 26.3], [0.36, 26.8], [0.62, 26.95], [0.68, 28.1], [0.36, 28.25], [0.36, 28.95], [0, 28.95]], at(42), 0.5, 16));
    kit.add(IRON, new THREE.IcosahedronGeometry(0.36, 1).translate(at(43.7), 26.6, 0.5), rod(0.13, 1.5, 'x', at(42.8), 26.6, 0.5, 8), ...pipe(0.32, [at(42.4), 25.6, 0.5], [at(47), 25.3, 0.5], [at(49.4), 25.6, 0.5]), rod(0.5, 1, 'x', at(44.6), 25.5, 0.5, 12));
  }
  for (const side of SIDES) {
    const steps = side > 0 ? [[26.6, 19.7, 3], [25.2, 17.3, 3.6], [55, 17.9, 3.6], [55.7, 21.3, 6]] : [[52.5, 20.5, 6], [54.6, 17.9, 4]];
    for (const [d, y, long] of steps) kit.add(IRON, box(long, 0.2, 1.2, at(d), y, on(0, y, side, 0.45)[2]));
    // the hand rail
    const z = side * 6;
    kit.add(CHALK, rod(0.12, 44.2, 'x', at(35.6), 21.8, z, 8));
    for (const d of [15.5, 30.65, 42.5, 55.1]) kit.add(CHALK, stick(on(at(d), 21.3, side, -0.1), [at(d), 21.8, z], 0.1, 6), rod(0.2, 0.4, 'x', at(d), 21.8, z, 8));
    // sand runs down to the wheels
    const ways: Point[][] = side > 0
      ? [[[29.7, 22.5], [30.85, 21.2], [33, 19], [34.9, 17.15], [36, 15.4]], [[27.1, 22.6], [27.2, 21.7], [27.6, 19.3], [28.2, 18.1], [28.8, 15.4]]]
      : [[[29.9, 22.6], [29.7, 20.5], [29.7, 15.4]], [[33, 22.6], [33.7, 20.5], [33.7, 15.4]]];
    for (const way of ways) kit.add(M.dark, ...clinging(0.32, side, ...way.map(([d, y]): Point => [at(d), y])));
    // a wound hose goes down in front of the cab
    kit.add(IRON, ...clinging(0.7, side, [at(59.5), 22.8], [at(61.8), 21.8], [at(62.7), 20], [at(62.9), 15.4]));
    // the valve that lets water into the boiler
    const d = side > 0 ? 20.3 : 21.1;
    kit.add(IRON, stick(on(at(d), 17.4, side, -0.3), [at(d), 17.4, side * 7.3], 0.5, 12), rod(0.36, 2.3, 'y', at(d), 16.9, side * 7, 12), rod(0.6, 0.3, 'y', at(d), 17.9, side * 7, 12));
    kit.add(side > 0 ? IRON : SCARLET, rod(0.55, 0.16, 'z', at(d), 17.4, side * 7.6, 14));
  }
}

/** A turbine, and behind it the generator that it drives, lying along the boiler. */
function dynamo(kit: Car, d: number, y: number, z: number): void {
  const x = at(d);
  kit.add(IRON, turned([[0, x + 1.35], [0.75, x + 1.25], [1.15, x + 0.75], [1.2, x + 0.3], [1.2, x - 0.5], [0.95, x - 0.55], [0.95, x - 0.8], [1.3, x - 0.85], [1.3, x - 1.2], [0, x - 1.2]], y, z, 22));
  kit.add(IRON, box(0.8, 0.5, 0.8, x - 0.1, y + 1.3, z), box(1.9, 1.7, 1.4, x, y - 1.3, z));
}

// ---------------------------------------------------------------------------
// Running boards and what is under them

/** Height of the boards, and of the step before the cab on the right. */
const [BOARD, STEP] = [15.1, 13.5];

function boards(kit: Car, livery: Livery): void {
  const start = dressed(livery) ? 2.6 : 13;
  const ways: [side: Side, d0: number, d1: number, y: number][] = [[1, 2.6, 54.2, BOARD], [1, 53.5, 63.8, STEP], [-1, 2.6, 63.8, BOARD]];
  for (const [side, d0, d1, y] of ways) {
    const edge = (coating: typeof IRON, from: number, to: number): void => {
      kit.add(coating, box(to - from, 0.46, 0.14, at((from + to) / 2), y, side * (EDGE - 0.07)));
    };
    kit.add(IRON, box(d1 - d0, 0.3, 3.9, at((d0 + d1) / 2), y, side * (EDGE - 2.05)));
    edge(CHALK, Math.max(d0, start), d1);
    if (d0 < start) edge(IRON, d0, start);
  }
  kit.add(IRON, box(0.2, BOARD - STEP, 3.4, at(54), (BOARD + STEP) / 2, 8));
  if (dressed(livery)) return railing(kit);
  for (const side of SIDES) {
    // a red notice hangs where the white edge begins
    plate(kit, side, [at(14), at(11.95), 13.75, 15.3], EDGE + 0.07, (pen) => {
      pen.fill(0, pen.width, pen.low, pen.high, RED);
      for (const y of [14.9, 14.5, 14.1]) pen.fill(0.35, 1.7, y - 0.09, y + 0.09, WHITE);
    }, 32);
    kit.add(SCARLET, box(2.05, 1.55, 0.1, at(12.98), 14.525, side * (EDGE + 0.01)));
  }
}

function railing(kit: Car): void {
  for (const side of SIDES) {
    const z = side * (EDGE - 0.1);
    const post = (d: number, y0: number, y1: number): void => void kit.add(CHALK, rod(0.11, y1 - y0, 'y', at(d), (y0 + y1) / 2, z, 8));
    const rail = (d0: number, d1: number, y: number): void => void kit.add(CHALK, rod(0.11, d1 - d0, 'x', at((d0 + d1) / 2), y, z, 8));
    for (const d of [13.8, 21.1, 30.6, 39.6, 49.2]) post(d, BOARD, 18.2);
    post(58.55, side > 0 ? STEP : BOARD, 18.2);
    for (const y of [17.26, 18.2]) rail(13.8, 58.55, y);
    if (side < 0) continue;
    // lower beside the cab, where one steps down
    post(63.7, STEP, 16.8);
    for (const y of [15.75, 16.8]) rail(58.55, 63.7, y);
  }
}

/** Pipes and air tanks under the boards, which are not the same on both sides. */
function plumbing(kit: Car, livery: Livery): void {
  const line = (z: number, thick: number, ...points: Point[]): void => void kit.add(IRON, ...pipe(thick, ...points.map(([d, y]): Spot => [at(d), y, z])));
  line(9.2, 0.42, [3, 13.1], [45.3, 13.1], [47.5, 14.2], [52, 14.2], [53.7, 12.9], [62.7, 12.45], [64, 11.4], [70, 11.2]);
  line(9.2, 0.38, [3, 13.83], [45.3, 13.83], [46, 13.6]);
  line(-9.2, 0.36, [4, 14.25], [60.4, 14.25], [62.2, 13.9], [62.8, 13], [62.8, 12.2], [63.6, 11.2], [71, 10.9]);
  line(-9.2, 0.36, [14, 13.7], [59.6, 13.7], [61.3, 13.4], [61.8, 12.5], [61.8, 11.6], [62.6, 10.6], [69.5, 10.2]);
  for (const d of [18, 27.5, 36.5, 46.2]) kit.add(IRON, box(0.28, 1.1, 0.4, at(d), 14.3, 9.25));
  for (const d of [19, 28.5, 37.5, 47.2, 57]) kit.add(IRON, box(0.28, 1.6, 0.4, at(d), 14.2, -9.2));
  const tank = (rear: number, front: number, r: number, y: number, z: number, coating = IRON): void => {
    kit.add(coating, turned([[0, at(front)], [r * 0.75, at(front + 0.15)], [r, at(front + 0.6)], [r, at(rear - 0.6)], [r * 0.75, at(rear - 0.15)], [0, at(rear)]], y, z, 24));
  };
  const [y, z] = [11.78, 8.2];
  tank(44.1, 34.1, 0.78, y, z, dressed(livery) ? paint(SKY, 'bare') : IRON);
  for (const d of [35, 43.1]) kit.add(dressed(livery) ? paint('#cf8a45', 'bare') : IRON, rod(0.84, 0.5, 'x', at(d), y, z, 24), box(0.4, 2.8, 0.3, at(d), 13.6, z));
  if (dressed(livery)) kit.add(CHALK, box(1, 0.7, 0.1, at(39), y, z + 0.78));
  reverser(kit);
}

/** On the left a cylinder worked by compressed air pushes the rod to the lifting shaft, and so reverses the engine. */
function reverser(kit: Car): void {
  const [y, z] = [12.5, -7.15];
  kit.add(IRON, turned([[0, at(37.4)], [0.82, at(37.45)], [0.82, at(40.5)], [0.97, at(40.55)], [0.97, at(41.1)], [0, at(41.2)]], y, z, 24), box(0.6, 1.6, 0.6, at(39.4), 13.9, z));
  // its crosshead runs between two bars
  for (const high of [0.85, -0.85]) kit.add(IRON, box(4.2, 0.3, 1, at(34.7), y + high, -6.75));
  kit.add(IRON, box(0.35, 2.1, 1, at(32.8), y, -6.75), box(0.6, 1.4, 0.6, at(34.4), 14, -6.75));
  kit.add(M.steel, rod(0.22, 3, 'x', at(36.1), y, z, 10), box(1, 1.3, 0.8, at(34.6), y, -6.75));
  kit.add(IRON, stick([at(34.4), y, -6.9], [at(23.3), y - 0.05, -8.7], 0.36, 12), rod(0.56, 0.7, 'z', at(23.3), y - 0.05, -8.75, 14));
}

function cylinders(kit: Car, livery: Livery): void {
  const [bore, chest] = [WORKS.bore, 10.07];
  const steel = paint(works(livery).colours.rods, 'bare');
  for (const side of SIDES) {
    const [z, v] = [side * 6.7, side * 7.3];
    const wrap = belt([6.7, bore, 2.5], [7.3, chest, 1.75]).map(([a, y]): Point => [side * a, y]);
    kit.add(IRON, drawn(wrap, at(8.9), at(4.6)), rod(2.5, 5.8, 'x', at(6.6), bore, z, 40));
    kit.add(IRON, turned([[0, at(2.85)], [1.2, at(2.95)], [2, at(3.2)], [2.46, at(3.42)], [2.46, at(3.75)]], bore, z, 36), rod(2.1, 0.4, 'x', at(9.65), bore, z, 30), rod(0.8, 1.6, 'x', at(10.4), bore, z, 16));
    if (dressed(livery)) dove(kit, side);
    else kit.add(IRON, box(2.9, 2.2, 0.2, at(6.65), 8.1, side * 9.14)); // a lid in the cladding
    kit.add(IRON, rod(1.3, 6.2, 'x', at(6.9), chest, v, 24), rod(1.5, 0.8, 'x', at(4), chest, v, 26), rod(1.5, 0.5, 'x', at(9.85), chest, v, 26), rod(0.95, 0.3, 'x', at(3.5), chest, v, 18));
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      kit.add(M.bogie, rod(0.14, 0.2, 'x', at(3.52), chest + 1.22 * Math.sin(a), v + 1.22 * Math.cos(a), 6));
    }
    // the valve's rod is guided in a half-round shell behind the chest
    const shell = Array.from({ length: 13 }, (_, i): Point => [v + 1.25 * Math.cos((Math.PI * i) / 12), chest + 1.2 * Math.sin((Math.PI * i) / 12)]);
    kit.add(IRON, drawn(shell, at(16), at(10)), box(2.6, 0.4, 2, at(15.7), 10.2, side * 7.6));
    kit.add(DARK, rod(0.5, 0.1, 'z').scale(2.2, 0.75, 1).translate(at(12.4), 10.6, v + side * 1.17));
    // steam comes down to it from the smokebox
    kit.add(IRON, stick([at(8.8), 10.8, side * 6.8], [at(8.35), 14, side * 6.3], 1.4, 26, 0.85), stick([at(8.35), 13.9, side * 6.3], [at(8.35), 16.4, side * 5], 0.85, 26));
    // drain cocks
    kit.add(M.steel, bar([at(4.1), 2.75, z], [at(9.2), 2.75, z], 0.24));
    for (const d of [4.3, 6.6, 8.9]) kit.add(M.dark, rod(0.24, 0.9, 'y', at(d), 3, z, 8));
    // the crosshead slides between two bars
    for (const [y, high] of [[WORKS.slide, 0.58], [4.3, 0.66]]) kit.add(steel, box(11.2, high, 1.1, at(15.6), y, side * 6.75));
    hanger(kit, side, livery);
  }
}

/** What the bars and the expansion link hang in: a plate across the engine with a hoop round the main rod, and a bracket behind it. */
function hanger(kit: Car, side: Side, livery: Livery): void {
  const hoop = Array.from({ length: 15 }, (_, i): Point => {
    const a = ((27 - (207 * i) / 14) * Math.PI) / 180;
    return [6.65 + 2.45 * Math.cos(a), 5.93 + 2.45 * Math.sin(a)];
  });
  const across = (points: Point[]): Point[] => points.map(([a, y]) => [side * a, y]);
  kit.add(IRON, drawn(across([[4.2, 11.6], [8.1, 11.6], [8.65, 11.3], [8.83, 10.8], ...hoop]), at(16.55), at(16.15), [across(oval(6.65, 5.93, 2.1))]));

  const arm: Point[] = [[16.4, 10.5], [18.1, 10.53], [19, 10.77], [25, 10.77], [26, 10.5], [28.1, 10.5], [28.2, 10.2], [27.9, 9.3], [27, 8.95], [26, 8.9], [25, 9.6], [19.4, 9.6], [18.2, 8.97], [16.4, 8.97]];
  const eyes: Point[] = [[18, 9.72], [26.7, 9.66]];
  const place = (points: Point[]): Point[] => points.map(([d, y]) => [at(d), y]);
  const green = dressed(livery);
  kit.add(green ? paint('#5f7348') : IRON, pierced(place(arm), eyes.map(([d, y]) => oval(at(d), y, 0.5, 0.52, 16)), 0.3, side * 8.4));
  if (green) for (const [d, y] of eyes) kit.add(CHALK, pierced(oval(at(d), y, 0.74, 0.76, 20), [oval(at(d), y, 0.5, 0.52, 16)], 0.05, side * 8.74));
  kit.add(green ? paint('#d59a4a', 'bare') : IRON, rod(0.75, 0.3, 'z', at(22.1), 10.17, side * 8.8, 18));
  kit.add(IRON, box(0.6, 1.5, 4.4, at(27.8), 9.7, side * 6.4), box(3, 4.6, 0.8, at(17.9), 9, side * 4.6));
  // the shaft that lifts the rod in the link when the driver reverses
  kit.add(IRON, rod(0.45, 4.4, 'z', at(23), 12.5, side * 6.4, 14), rod(0.7, 0.8, 'z', at(23), 12.5, side * 8, 16), ...pipe(0.5, [at(23), 12.6, side * 8.3], [at(19.7), 12.2, side * 8.3]));
  for (const z of [7.3, 8.1]) kit.add(steelOf(livery), bar([at(19.7), 12.3, side * z], [at(19.5), 10.2, side * z], 0.28));
  const red: Point[] = [[22.7, 11.95], [18.1, 12.7]];
  kit.add(SCARLET, ...strip(red.map(([d, y]) => [at(d), y]), 0.26, side * 8.9, side * 9.1));
  if (green) kit.add(SCARLET, bar([at(19.65), 12.4, side * 9], [at(19.65), 15, side * 9], 0.3));
  // a short ladder hangs from the running board
  for (const d of [22.3, 24.4]) kit.add(IRON, bar([at(d), 14.9, side * 9.15], [at(d), 3.1, side * 9.15], 0.28));
  for (const y of [7.55, 5.55]) kit.add(IRON, box(2.1, 0.22, 0.5, at(23.35), y, side * 9.15));
  kit.add(IRON, box(2.5, 0.2, 1.3, at(23.35), 3.15, side * 9.1));
}

const steelOf = (livery: Livery) => paint(works(livery).colours.rods, 'bare');

/** A white dove on either cylinder of 1091. */
function dove(kit: Car, side: Side): void {
  const outline: Point[] = [[7.81, 8.63], [7.17, 8.77], [6.8, 8.77], [6.35, 8.59], [6.09, 8.81], [5.82, 8.77], [5.88, 7.99], [5.55, 7.71], [5.64, 7.34], [6.19, 7.19], [6.45, 7.02], [6.9, 7.12], [6.63, 7.41], [7.17, 7.48], [7.53, 7.37], [7.87, 7.69], [7.76, 8.04], [7.17, 7.97], [7.71, 8.34]];
  kit.add(CHALK, slabUp(outline.map(([d, y]) => [at(d), y]), 0.05, side * 9.2));
}

function frame(kit: Car): void {
  for (const side of SIDES) kit.add(M.dark, box(62, 2.4, 0.9, at(34), 7.2, side * 3.3));
  // the saddle between the cylinders carries the smokebox
  kit.add(M.dark, box(62, 0.6, 6.2, at(34), 8.2, 0), box(5.6, 8, 10.4, at(6.6), 8.6, 0), box(9, 1.3, 7, at(-1.2), 6.4, 0), box(13, 2, 8, at(71), 9.6, 0), box(5, 3.6, 3, at(75), 7.1, 0));
  for (const x of WORKS.axles) {
    kit.add(M.dark, rod(0.85, 9.4, 'z', x, WORKS.wheel, 0, 12));
    for (const side of SIDES) {
      // leaf springs over the axles, and brake blocks between the wheels
      kit.add(M.dark, box(6, 0.32, 0.9, x, 10.9, side * 3.9), box(4.4, 0.32, 0.9, x, 10.58, side * 3.9), box(2.8, 0.32, 0.9, x, 10.26, side * 3.9));
      kit.add(M.dark, box(0.3, 8.4, 0.4, x - 5.72, 6.8, side * 5.1), slabUp([[x - 6.1, 4.3], [x - 6.3, 1.7], [x - 5.2, 1.7], [x - 5.4, 4.3]], 0.35, side * 5.1));
    }
  }
}

// ---------------------------------------------------------------------------
// The front

/** The smoke deflectors: how high, where they end behind and in front, and how far out, for each line along them. */
const LEAF: Line[] = [
  [7.05, at(-4.6), at(-5.49), 9.8],
  [15.06, at(3.97), at(-5.49), 9.8],
  [15.06, at(13.43), at(-5.49), 9.8],
  [22.3, at(13.43), at(-5.49), 9.8],
  [23.2, at(13.43), at(-5.49), 9.62],
  [24.2, at(13.43), at(-5.45), 9],
  [25.2, at(13.4), at(-4.1), 8.45],
  [26.1, at(13.2), at(-2.7), 7.55],
];

/** How far out they are at a height. */
const leafAt = (y: number): number => {
  const i = Math.max(LEAF.findIndex(([high]) => high >= y), 1);
  const [[y0, , , z0], [y1, , , z1]] = [LEAF[i - 1], LEAF[i]];
  return z0 + ((z1 - z0) * (y - y0)) / (y1 - y0 || 1);
};

function deflectors(kit: Car, livery: Livery): void {
  // two ribs are pressed into each strip of sheet
  const ribs = dressed(livery) ? [25.4, 24.1, 21.41, 20.5, 19.23, 18.3, 17, 16.08] : [25.4, 24.1, 22, 21, 19.46, 18.51, 16.94, 15.98];
  for (const side of SIDES) {
    kit.add(IRON, sheet(LEAF, side));
    for (const y of ribs) kit.add(RAISED, box(y > 25 ? 15.5 : 16.9, 0.4, 0.68, at(y > 25 ? 4.95 : 4.25), y, side * leafAt(y)));
    // stays to the smokebox, and a stiffener inside
    kit.add(IRON, ...pipe(0.36, ...over(side, [at(-1.8), 25.6, 7.7], [at(-1.6), 22.9, 4.5])), ...pipe(0.36, ...over(side, [at(1.9), 24.6, 8.2], [at(0.4), 22.6, 4.8])));
    const inner = [12, 22.3, 24.2, 26].map((y): Spot => [at(-1.4 + (y > 23 ? (y - 23) * 0.5 : 0)), y, side * (leafAt(y) - 0.3)]);
    kit.add(IRON, ...pipe(0.42, ...inner));
    kit.add(IRON, ...strip([[at(-4.3), 7.4], [at(-0.6), 11.2], [at(3.6), 15]], 0.2, side * 6.4, side * 9.6)); // the footplate comes down behind them
    if (dressed(livery)) kit.add(IRON, stick([at(-1.4), 22.9, side * 10], [at(8.9), 22.9, side * 10], 0.13, 8), ...[-1.2, 8.7].map((d) => stick([at(d), 22.9, side * 9.6], [at(d), 22.9, side * 10], 0.13, 8)));
    else kit.add(CHALK, box(0.12, 15.2, 0.3, at(-5.56), 14.7, side * 9.8));
    if (dressed(livery)) flag(kit, side);
  }
}

/** A red flag with the badge of the railways on the deflectors of 1091. */
function flag(kit: Car, side: Side): void {
  const [x0, x1, y0, y1] = [at(2.2), at(-3.5), 17.6, 21.8];
  const outline: Point[] = [[-3.46, 21.77], [-2.66, 21], [-0.6, 20.85], [0.6, 21.13], [1.4, 20.52], [1.86, 17.67], [0.4, 18.3], [-0.9, 18.15], [-2.4, 17.69]].map(([d, y]) => [at(d), y]);
  const pen = bothSides(x1 - x0, y0, y1, 32, (p) => {
    p.fill(0, p.width, y0, y1, RED);
    badge(p, 2.95, 19.55, 0.92, WHITE);
    badge(p, 2.95, 19.55, 0.86, GOLD);
  })[side > 0 ? 0 : 1];
  papered(kit, pen, outline, [x0, x1, y0, y1], side * 10.18);
  kit.add(SCARLET, slabUp(outline, 0.02, side * 10.14));
  kit.add(GILT, stick([at(-3.4), 21.9, side * 10.2], [at(-2.3), 17.4, side * 10.2], 0.12, 8));
}

/** A sign standing at x and facing forwards: a drawing on an outline of (z, y) points that is the same on both sides. */
function emblem(kit: Car, right: Point[], x: number, draw: (pen: FacePen) => void): void {
  const heights = right.map(([, y]) => y);
  const pen = new FacePen(Math.max(...right.map(([z]) => z)), Math.min(...heights), Math.max(...heights), 32);
  draw(pen);
  kit.paste(pen.canvas, facePolygon(mirrored(right), x));
  kit.add(IRON, drawn(mirrored(right), x - 0.16, x - 0.02));
}

/** The sign on top of the smokebox: two red wings over a plate with the number, and a star on a disc. */
function crest(kit: Car, livery: Livery): void {
  const [y, r] = [25.32, 1.28];
  const below = [-90, -72, -54, -36].map((a): Point => [r * Math.cos((a * Math.PI) / 180), y + r * Math.sin((a * Math.PI) / 180)]);
  const right: Point[] = [...below, [2.85, 24.65], [2.95, 26], [3.2, 27.3], [0.95, 26.3], [0.75, 26.4], [0.4, 26.55], [0, 26.6]];
  const green = !dressed(livery);
  emblem(kit, right, at(-2.7), (pen) => {
    pen.fill(-3.2, 3.2, pen.low, pen.high, RED);
    pen.disc(0, y, r, GOLD);
    pen.disc(0, y, r * 0.86, '#e9dfb9');
    const tips = Array.from({ length: 10 }, (_, i): Point => {
      const a = (i * Math.PI) / 5;
      return [(i % 2 ? 0.2 : 0.5) * Math.sin(a), y + 0.72 + (i % 2 ? 0.2 : 0.5) * Math.cos(a)];
    });
    pen.poly(tips, RED);
    pen.poly([[-2.95, 26], [-2.85, 24.65], [2.85, 24.65], [2.95, 26]], green ? '#a9b99b' : '#4d4a44');
    if (!green) return pen.text(`${livery.number}`, 0, y, 1.35, GOLD, 4, 'hei');
    const words: [string, number, number][] = [['人', -2.25, 1.1], [`${livery.number}`, 0, 1.5], ['民', 2.25, 1.1]];
    for (const [text, x, size] of words) {
      pen.text(text, x + 0.07, y - 0.07, size, '#4a5a48', 3.2, 'hei');
      pen.text(text, x, y, size, WHITE, 3.2, 'hei');
    }
  });
  kit.add(IRON, box(0.3, 1.6, 0.5, at(-2.4), 24.6, 0));
}

/** The words round the smokebox door of an engine that has been decorated: “brave the wind and the waves, press forward”. */
const RING: [sign: string, angle: number][] = [['乘', 188], ['风', 162], ['破', 137], ['浪', 112], ['奋', 66], ['勇', 41], ['前', 16], ['进', -10]];

function wreath(kit: Car): void {
  const [x, y, inner, outer] = [at(-3.2), 17.95, 3.85, 6.12];
  const [from, to] = [(-50 * Math.PI) / 180, (230 * Math.PI) / 180];
  const band = new THREE.Shape();
  band.absarc(0, 0, outer, from, to, false);
  band.absarc(0, 0, inner, to, from, true);
  kit.add(SCARLET, new THREE.ExtrudeGeometry(band, { depth: 0.14, bevelEnabled: false, curveSegments: 40 }).rotateY(Math.PI / 2).translate(x - 0.14, y, 0));
  const spot = (angle: number, r: number, off: number): Spot => [x + off, y + r * Math.sin((angle * Math.PI) / 180), -r * Math.cos((angle * Math.PI) / 180)];
  for (const [sign, angle] of RING) {
    kit.sign(1.7, 1.7, (pen) => {
      pen.fill(-0.85, 0.85, 0, 1.7, RED);
      pen.text(sign, 0, 0.85, 1.55, WHITE, undefined, 'hei');
    }, (board) => board.rotateX(((angle - 90) * Math.PI) / 180).translate(...spot(angle, 4.98, 0.03)));
  }
  kit.add(GILT, star(0.85).rotateY(Math.PI / 2).translate(...spot(89, 5, 0.05)));
  // it is made of plates
  for (const angle of [200, 125, 3, -24]) kit.add(DARK, bar(spot(angle, inner, 0), spot(angle, outer, 0), 0.08));
  for (const angle of [215, 90, -35]) kit.add(IRON, bar(spot(angle, 5.6, -0.1), spot(angle, 5.6, -1.2), 0.3));
}

/** The end of the smokebox with its door, and what is fixed to it. */
function face(kit: Car, livery: Livery): void {
  const door = 18.3;
  kit.add(IRON, rod(6.17, 0.36, 'x', at(-1.74), AXIS, 0, 56));
  kit.add(IRON, turned([[0, at(-3)], [1.4, at(-2.95)], [2.3, at(-2.75)], [2.8, at(-2.45)], [2.9, at(-2.25)], [3.45, at(-2.25)], [3.6, at(-2.1)], [3.65, at(-1.9)]], door));
  const ray = (a: number, r: number, d: number): Spot => [at(d), door + r * Math.sin((a * Math.PI) / 180), r * Math.cos((a * Math.PI) / 180)];
  for (let i = 0; i < 24; i++) kit.add(IRON, rod(0.14, 0.2, 'x', at(-2), AXIS + 5.9 * Math.sin((i * Math.PI) / 12), 5.9 * Math.cos((i * Math.PI) / 12), 6));
  // the dogs that hold it shut, and its hinges on the left
  for (const a of [15, 45, 75, 105, 135, 225, 255, 285, 315, 345]) kit.add(IRON, bar(ray(a, 2.95, -2.4), ray(a, 3.6, -2.3), 0.34));
  for (const y of [20.8, 17]) kit.add(IRON, bar([at(-2.6), y, -1.8], [at(-2.3), y, -5.6], 0.5), box(0.9, 1.3, 0.8, at(-2.3), y, -5.9));
  kit.add(IRON, bar([at(-2.3), 17, -5.9], [at(-2.3), 20.8, -5.9], 0.2));
  kit.add(CHALK, bar([at(-2.9), 13.85, -3.05], [at(-2.9), 13.85, 3.05], 0.26));
  for (const z of [-2.9, 2.9]) kit.add(IRON, bar([at(-1.9), 13.85, z], [at(-2.9), 13.85, z], 0.2));
  crest(kit, livery);
  if (dressed(livery)) {
    wreath(kit);
    headlamp(kit, at(-6.15), 19.55, 0, 1.18, 3, CHALK);
    kit.add(IRON, box(3.4, 0.4, 1.8, at(-4.3), 18.3, 0), box(1.6, 0.7, 1.1, at(-3.4), 17.8, 0));
    return;
  }
  headlamp(kit, at(-5.7), 21.33, 0, 1.02, 2.9, CHALK);
  headlamp(kit, at(-6), 17.8, 0, 1.02, 2.9, CHALK);
  kit.add(IRON, box(3.2, 0.3, 1.6, at(-3.9), 20.1, 0), box(3.2, 0.3, 1.6, at(-4.2), 16.55, 0), box(0.24, 4.6, 0.8, at(-3), 18.6, 0));
  kit.add(IRON, box(0.14, 1.2, 3.1, at(-5.41), 15.32, 0), box(2.6, 0.24, 0.6, at(-4.1), 16, 0));
  kit.sign(3.02, 1.15, (pen) => {
    pen.fill(-1.51, 1.51, 0, 1.15, RED);
    pen.text(`${livery.number}`, 0, 0.56, 1.2, WHITE, 2.7, 'hei');
  }, (board) => board.translate(at(-5.5), 15.32, 0));
}

/** The board across the front of 1257. */
function sign(pen: FacePen, livery: Livery): void {
  pen.fill(-6.1, 6.1, 0, pen.high, OLIVE);
  badge(pen, -4.13, 2.36, 0.86, WHITE);
  pen.text('人', -2.2, 1.95, 1.9, WHITE, undefined, 'xing');
  pen.text('民', -0.75, 1.65, 1.15, WHITE, undefined, 'xing');
  [...`${livery.number}`].forEach((digit, i) => pen.text(digit, 0.3 + i * 1.3, 1.7, 1.9, WHITE, undefined, 'hei'));
}

function deck(kit: Car, livery: Livery): void {
  kit.add(IRON, box(9.4, 0.24, 19.2, at(-0.9), 7.18, 0));
  // the beam, a channel open towards the back
  const beam = at(-5.73);
  kit.add(SCARLET, box(0.3, 1.65, 19.7, beam - 0.15, 6.22, 0), box(1.3, 0.18, 19.7, beam - 0.65, 6.96, 0), box(1.3, 0.18, 19.7, beam - 0.65, 5.49, 0));
  for (const side of dressed(livery) ? ([1] as const) : SIDES) {
    kit.add(CHALK, rod(0.78, 0.12, 'x', beam + 0.04, 6.08, side * 7.95, 22));
    kit.lamp('tail', 0.46, beam + 0.05, 6.08, side * 7.95);
  }
  plough(kit);
  buckeye(kit, at(-10.15), 5.5, 1, beam, [1.7, 1.05]);
  const reach: Spot[] = [[at(-6), 5.9, 6.4], [at(-6.15), 7.5, 6.4], [at(-6.2), 7.8, 6.1], [at(-6.2), 7.8, -6.1], [at(-6.15), 7.5, -6.4], [at(-6), 5.9, -6.4]];
  kit.add(SCARLET, ...pipe(0.25, ...reach), ...[4.6, -0.4, -3.8].map((z) => box(0.2, 0.8, 0.3, at(-6.1), 7.4, z)));
  // the air hose
  const hose: Spot[] = dressed(livery)
    ? [[-5.4, 7.6, -1.1], [-6.1, 8.1, -1.6], [-6.6, 7.9, -2.4], [-6.8, 6.8, -3], [-6.8, 5, -3.15], [-6.8, 1.2, -3.1]]
    : [[-5.4, 7.3, 3.3], [-6.2, 7.6, 3], [-6.7, 7.1, 2.5], [-6.8, 6, 2.05], [-6.8, 4.8, 1.6], [-7, 3.7, 0.6], [-7.1, 2.5, -0.4], [-7.1, 1.5, -0.95]];
  kit.add(M.steel, ...pipe(0.42, ...hose.map(([d, y, z]): Spot => [at(d), y, z])));
  // a man climbing up holds on to these: they begin at a deflector on the right and at the smokebox on the left
  const [right, left]: Spot[][] = [
    [[-4.5, 17.5, 9.4], [-4.5, 16.7, 8.7], [-4.5, 16, 8.8], [-4.5, 11.4, 7.1], [-4.6, 8.1, 6.6], [-4.6, 7.6, 6.2], [-4.6, 7.45, 5.4]],
    [[-2, 18.1, -5.6], [-3, 17.2, -5.6], [-4.2, 11.7, -7.1], [-4.3, 8, -7.2], [-4.4, 7.6, -6.8], [-4.5, 7.45, -6]],
  ];
  for (const rail of [right, left]) kit.add(CHALK, ...pipe(0.34, ...rail.map(([d, y, z]): Spot => [at(d), y, z])));
  if (dressed(livery)) for (const side of SIDES) kit.add(CHALK, ...pipe(0.26, ...over(side, [at(-5.6), 14.3, 9.85], [at(-6.3), 14, 9.85], [at(-6.3), 8.6, 9.85], [at(-5.6), 8.3, 9.85])));
  for (const side of SIDES) {
    // steps
    kit.add(IRON, box(0.2, 3.7, 1.9, at(-5.9), 3.6, side * 6.35), box(1.7, 0.2, 2.2, at(-5.3), 1.8, side * 6.6), box(0.8, 0.16, 1.2, at(-6.2), 3.95, side * 6.9));
  }
  pumps(kit);
  if (dressed(livery)) return;
  kit.add(IRON, box(0.2, 4.5, 12.2, at(-5.38), 10.07, 0), ...[-4.8, 4.8].map((z) => box(0.4, 1.4, 0.4, at(-5.2), 7.8, z)));
  kit.sign(12.2, 4.5, (pen) => sign(pen, livery), (board) => board.translate(at(-5.5), 10.07, 0));
}

/** The pumps and coolers in front of the smokebox. */
function pumps(kit: Car): void {
  kit.add(IRON, box(1.9, 3, 3.7, at(-3.2), 10.3, -1.35), box(0.3, 3.2, 0.2, at(-4.2), 10.3, -1.35), box(1.9, 2.6, 2, at(-3), 11.8, 5.2));
  kit.add(IRON, rod(0.62, 3.4, 'y', at(-3), 8.9, 5.1, 14), ...[7.6, 8.05, 8.5, 8.95, 9.4, 9.85, 10.3].map((y) => rod(1.05, 0.22, 'y', at(-3), y, 5.1, 20)));
  kit.add(IRON, rod(0.95, 2.4, 'z', at(-3.4), 8.9, -5.4, 20), rod(1.15, 0.4, 'z', at(-3.4), 8.9, -4.4, 20), rod(1.15, 0.4, 'z', at(-3.4), 8.9, -6.4, 20), rod(0.8, 2.2, 'y', at(-3.2), 10.4, -5.6, 16));
  kit.add(IRON, rod(0.5, 3.6, 'z', at(-3.8), 8.2, 1.9, 12), box(1.6, 1.4, 1, at(-3.4), 8.2, 0.9));
  kit.add(M.steel, ...pipe(0.4, [at(-3.6), 12.9, 4.4], [at(-3.9), 12.8, 3.4], [at(-3.9), 10.6, 2.6], [at(-3.6), 8.6, 2.4]), ...pipe(0.4, [at(-3.4), 11.6, -3], [at(-3.6), 12.3, -4.2], [at(-3.6), 12, -5.4], [at(-3.4), 11.3, -5.7]));
}

/** Where the front of the plough is, as (x, y, z) at places from the middle outwards: along its foot, and along its upper edge. */
const FOOT: Spot[] = [[at(-7.55), 1.3, 0], [at(-7.04), 1.22, 0.95], [at(-6.56), 1.15, 1.85], [at(-5.83), 1.06, 3.2], [at(-4.95), 0.95, 4.6]];
const CREST: Spot[] = [[at(-5.75), 3.6, 0], [at(-5.52), 2.97, 0.95], [at(-5.3), 2.35, 1.85], [at(-5.13), 1.7, 3.2], [at(-4.9), 1.02, 4.6]];

/** Two horns beside the coupler, two wings behind them, and a sloping grate in front of the rails. */
function plough(kit: Car): void {
  const read = (line: Spot[], z: number): Spot => {
    const i = Math.max(line.findIndex((spot) => spot[2] >= Math.abs(z)), 1);
    const [a, b] = [line[i - 1], line[i]];
    const t = (Math.abs(z) - a[2]) / (b[2] - a[2]);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z];
  };
  /** On its front at a height, a little in front of it. */
  const on = (z: number, y: number): Spot => {
    const [foot, crest] = [read(FOOT, z), read(CREST, z)];
    return [foot[0] + ((crest[0] - foot[0]) * (y - foot[1])) / (crest[1] - foot[1]) + 0.06, y, z];
  };
  for (const side of SIDES) {
    const turn = (line: Spot[], back = 0, down = 0): Spot[] => line.map(([x, y, z]) => [x - back, y - down, side * z]);
    const rows = [turn(FOOT, 0.4, 0.5), turn(FOOT, 0, 0.5), turn(FOOT), turn(CREST), turn(CREST, 0.4)];
    kit.add(SCARLET, loft(side > 0 ? rows : rows.map((row) => [...row].reverse()), 0.4));
    const half = (points: Point[]): Point[] => points.map(([z, y]) => [side * z, y]);
    kit.add(SCARLET, drawn(half([[1.8, 4.3], [1.8, 1.9], [4.55, 0.85]]), at(-4.75), at(-4.95), [half([[2.3, 3.25], [2.3, 2.35], [3.05, 2.1]])]));
    // each horn has a rib on either side
    const rib = (foot: number): Point[] => [[-4.9, 6.4], [-5.7, 6.4], [-5.95, 6.1], [-6.14, 5.5], [-6.25, 4.8], [-6.25, 4.1], [-6.17, 3.4], [-6.12, foot], [-5, foot]].map(([d, y]) => [at(d), y]);
    for (const [z, foot] of [[0.6, 2.55], [1.82, 1.55]]) kit.add(SCARLET, slabUp(rib(foot), 0.12, side * z));
    kit.add(SCARLET, box(0.2, 4, 1.2, at(-5.6), 4.2, side * 1.2), box(0.16, 0.85, 1, at(-5.75), 0.68, side * 3.8));
    for (const [z, low, high] of [[0.25, 1.4, 3.3], [0.75, 1.36, 2.95], [1.25, 1.32, 2.6], [1.75, 1.28, 2.2], [2.25, 1.2, 1.65]]) {
      const slot = [[-0.17, low], [0.17, low], [0.17, high], [-0.17, high]].map(([dz, y]) => on(side * z + dz, y));
      kit.add(DARK, drape(slot));
    }
  }
}

// ---------------------------------------------------------------------------
// Cab

/** The right-hand half of the section of its roof, from the eaves to the middle. */
const ROOF = smooth([[9.9, 22.73], [9.62, 23.4], [9.1, 24.2], [8.1, 25.2], [6.2, 26.25], [4.4, 26.8], [2.75, 27.04], [0, 27.2]], 22);

function cabSide(pen: SidePen, livery: Livery): void {
  const p = (d: number): number => 75.45 - d; // from its rear edge forwards
  const frame = '#2a2b2c';
  pen.fill(0, pen.width, pen.low, pen.high, BLACK);
  pen.pane(p(69.05), p(64.95), 17.9, 21.85, 0.5, dressed(livery) ? WHITE : frame, 0.28);
  pen.pane(p(74.5), p(70.3), 17.9, 21.85, 0.5, frame, 0.22);
  pen.fill(p(72.55), p(72.25), 17.9, 21.85, frame);
  for (const y of [15.88, 14.35, 12.83]) {
    pen.fill(p(74.6), p(64.6), y - 0.1, y + 0.12, LIGHTER);
    pen.fill(p(74.6), p(64.6), y - 0.2, y - 0.1, '#4a463f');
  }
  if (dressed(livery)) {
    pen.fill(p(74.9), p(70), 17.3, 17.62, '#cf8a45');
    pen.fill(p(71.95), p(65.5), 13.25, 15.15, MOSS);
  }
  const word = (text: string, d: number, y: number, size: number): void => pen.text(text, p(d), y, size, WHITE, 3.4, dressed(livery) ? 'xing' : 'hei');
  if (dressed(livery)) {
    word('人民', pen.far ? 67.05 : 70.4, 14.25, 1.55);
    word('1091', pen.far ? 70.2 : 67.3, 14.35, 2);
  } else {
    word('人民', pen.far ? 69.95 : 72.25, 15.1, 1);
    word(`${livery.number}`, pen.far ? 72.25 : 69.95, 15.1, 1.06);
  }
}

function cab(kit: Car, livery: Livery): void {
  const [rear, front, low, high] = [at(75.45), at(63.84), 11.85, 22.9];
  const [long, middle, half] = [front - rear, (front + rear) / 2, (low + high) / 2];
  bothSides(long, low, high, 20, (pen) => cabSide(pen, livery)).forEach((drawing, far) => {
    kit.paste(drawing, new THREE.PlaneGeometry(long, high - low).rotateY(far * Math.PI).translate(middle, half, far ? -CAB : CAB));
  });
  kit.add(IRON, box(long - 0.02, high - low, CAB * 2 - 0.06, middle, half, 0), drawn(mirrored(ROOF), at(78.85), at(63.6)));
  kit.add(IRON, box(5, 0.3, 4.6, at(71.5), 27.25, 0), box(0.4, 0.3, 5.2, at(68.9), 27.35, 0)); // a hatch in the roof
  // behind the sides the doors stand further in
  kit.add(IRON, box(2.9, 11.4, 16.7, at(76.85), 17.1, 0), box(14.6, 0.4, 17.4, at(71.1), 11.75, 0));
  for (const side of SIDES) {
    plate(kit, side, [at(78.25), at(75.55), 11.9, 22.6], 8.4, (pen) => {
      pen.fill(0, pen.width, pen.low, pen.high, BLACK);
      pen.seam(0.2, 2.5, 12.1, 22.4, '#2a2b2c', 0.12);
      pen.pane(0.5, 2.25, 18.3, 21.4, 0.2, '#2a2b2c', 0.14);
    });
    kit.add(dressed(livery) ? CHALK : IRON, box(15.1, 0.32, 0.26, at(71.2), 22.7, side * 9.85));
    kit.add(IRON, box(2.3, 0.2, 3, at(62.75), 22.35, side * 7.9), bar([at(63.65), 15.6, side * 9.45], [at(63.65), 22.4, side * 9.45], 0.22));
    for (const d of [66.5, 74.5]) kit.add(IRON, box(0.7, 0.4, 0.24, at(d), 26.35, side * 6.2)); // lugs to lift the roof by
    // hand rails beside the door
    for (const [d, top, wall, z] of [[75.55, 18.5, 9.3, 9.72], [78.8, 19, 8.2, 8.62]]) {
      kit.add(dressed(livery) && d > 76 ? IRON : CHALK, ...pipe(0.26, ...over(side, [at(d), top, wall], [at(d), top - 0.1, z], [at(d), 5.4, z], [at(d), 5.2, wall])));
    }
    if (dressed(livery)) kit.add(CHALK, rod(0.34, 0.9, 'x', at(73.1), 15.15, side * 9.98, 12, 0.2)); // a lamp shines on the way up
    climb(kit, side, livery);
    injector(kit, side, livery);
  }
  lookouts(kit, front + 0.05, [6.45, 8.6], [18, 21.8]);
  kit.add(M.dark, box(1.9, 12.4, 13, at(79.2), 17.9, 0), box(2.4, 0.4, 12, at(79.2), 11.8, 0));
}

/** The ladder to the cab: a plate with five openings, which stands out at its foot. */
function climb(kit: Car, side: Side, livery: Livery): void {
  const [y0, y1, wide] = [2.85, 11.75, 3.15];
  const step = (y1 - y0) / 5;
  const holes = Array.from({ length: 5 }, (_, i): Point[] => {
    const [low, high] = [y0 + i * step + 0.3, y0 + (i + 1) * step - 0.1];
    return [[0.34, low + 0.2], [0.54, low], [wide - 0.54, low], [wide - 0.34, low + 0.2], [wide - 0.34, high - 0.2], [wide - 0.54, high], [0.54, high], [0.34, high - 0.2]];
  });
  const flat = pierced([[0, y0], [wide, y0], [wide, y1], [0, y1]], holes, 0.12);
  // from its foot upwards it leans towards the engine
  const lean = (-side * 1.7) / (y1 - y0);
  kit.add(dressed(livery) ? paint('#cdd2ce', 'bare') : IRON, flat.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0, lean, 0, 0)).translate(at(78.45), 0, side * 9.1 - lean * y0));
}

/** Under the cab: the pump that feeds the boiler with steam, and its pipes along the ash pan. */
function injector(kit: Car, side: Side, livery: Livery): void {
  const z = side * 8.3;
  kit.add(IRON, rod(0.62, 2.4, 'x', at(72.6), 9.4, z, 14), rod(0.8, 0.4, 'x', at(71.6), 9.4, z, 14), rod(0.8, 0.4, 'x', at(73.6), 9.4, z, 14), rod(0.4, 2.4, 'y', at(72.6), 10.4, z, 10), box(1.2, 1, 1, at(73), 8.4, z));
  const runs: Point[][] = [[[71.4, 9.4], [66.8, 8.95], [55.4, 8.15]], [[71, 8.6], [68, 8.2], [54, 7.8], [50.6, 7.5]], [[70, 7.4], [60, 7.1], [53.6, 7.1], [49.8, 6.6], [48, 9], [47.2, 10.6]]];
  runs.forEach((run, i) => kit.add(i && dressed(livery) ? M.steel : IRON, ...pipe(0.38, ...run.map(([d, y]): Spot => [at(d), y, side * (7.75 + i * 0.12)]))));
  if (side < 0) {
    kit.add(IRON, ...pipe(0.42, [at(58.7), 15.2, -7.8], [at(58.9), 13, -7.8], [at(60), 11.3, -7.8], [at(63.6), 10.3, -7.6]));
    kit.add(SCARLET, bar([at(63), 11.2, -8.6], [at(59), 8, -8.35], 0.3), bar([at(59), 8, -8.35], [at(57.7), 10.3, -8.3], 0.3)); // it opens the ash pan
  }
  // the end of the ash pan's shaft in its bearing
  kit.add(IRON, pierced([[at(58.6), 3], [at(55.8), 3], [at(55.8), 6.25], [at(58.6), 6.25]], [[[at(58), 4.6], [at(56.5), 4.6], [at(56.5), 5.95], [at(58), 5.95]]], 0.3, side * 7.1), box(1.2, 4, 0.5, at(57.2), 6.6, side * 6.55));
}

// ---------------------------------------------------------------------------

export function rm(livery: Livery): THREE.Group {
  const kit = new Car();
  boiler(kit, livery);
  casing(kit, livery);
  mountings(kit, livery);
  boards(kit, livery);
  plumbing(kit, livery);
  cylinders(kit, livery);
  frame(kit);
  deflectors(kit, livery);
  face(kit, livery);
  deck(kit, livery);
  cab(kit, livery);
  const engine = kit.body();
  fitRods(engine, works(livery));
  return engine;
}

// ---------------------------------------------------------------------------
// Tender

/** The same places for the tender, which has a frame of its own. */
const aft = (d: number): number => 107.3 - d;

/** Half its width, its two ends, and the upper edge of its flanks, which steps down behind the coal. */
const [TANK, HEAD, TAIL] = [9.55, 80.9, 132];
const RIM: Point[] = [[HEAD, 23.3], [117, 23.3], [117.1, 21.2], [117.5, 20.8], [TAIL, 20.8]].map(([d, y]) => [aft(d), y]);

function tenderSide(pen: SidePen, livery: Livery): void {
  const p = (d: number): number => TAIL - d; // from its rear edge forwards
  pen.fill(0, pen.width, pen.low, pen.high, BLACK);
  pen.seam(p(85.4), p(85.2), 7.6, 23.3, '#4a463f', 0.12); // where the hood was riveted on
  const small = dressed(livery) ? [83.5, 10.95] : [85.2, 11.7];
  pen.text('煤15吨', p(small[0]), small[1], 0.66, WHITE, 2.6, 'hei');
  pen.text('水35吨', p(small[0]), small[1] - 0.8, 0.66, WHITE, 2.6, 'hei');
  if (dressed(livery)) return badge(pen, p(106.8), 17.2, 1.18, GOLD);
  badge(pen, p(105.8), 15.55, 1.07, WHITE);
  pen.text('人民', p(pen.far ? 105.6 : 108.2), 8.75, 0.95, WHITE, 2, 'hei');
  pen.text(`${livery.number}`, p(pen.far ? 108.2 : 105.6), 8.75, 1, WHITE, 2.4, 'hei');
}

/** Tank, bunker, and what stands on them. */
function bunker(kit: Car, livery: Livery): void {
  const low = 7.57;
  const flank: Point[] = [[aft(TAIL), low], [aft(HEAD), low], ...RIM];
  bothSides(TAIL - HEAD, low, 23.3, 14, (pen) => tenderSide(pen, livery)).forEach((drawing, far) => {
    papered(kit, drawing, flank, [aft(TAIL), aft(HEAD), low, 23.3], far ? -TANK : TANK);
  });
  const [long, middle] = [TAIL - HEAD, aft((HEAD + TAIL) / 2)];
  kit.add(IRON, box(long, 20.8 - low, TANK * 2 - 0.04, middle, (20.8 + low) / 2, 0), box(0.3, 2.6, TANK * 2 - 0.2, aft(116.8), 22, 0));
  for (const side of SIDES) kit.add(IRON, slabUp(flank, 0.13, side * (TANK - 0.15)), ...strip(RIM.slice(0, 2), 0.26, side * (TANK - 0.3), side * (TANK + 0.08)));
  // the hood in front reaches as high as the roof of the cab
  kit.add(IRON, drawn(mirrored([[TANK - 0.03, 22], ...ROOF.map(([z, y]): Point => [(z * (TANK - 0.03)) / 9.9, y])]), aft(85.3), aft(HEAD)));
  coal(kit, aft(114.6), aft(86.8), 7.4, (x, z) => 24 - Math.max(aft(x) - 104, 0) * 0.06 - Math.abs(z / 9) ** 2.4 * 1.4);
  for (const d of [121.5, 127]) kit.add(IRON, manhole(aft(d), 20.8));
}

function underframe(kit: Car): void {
  const [front, rear] = [79.9, 132.7];
  const middle = aft((front + rear) / 2);
  kit.add(DARK, box(51.6, 1, 18.2, middle, 7.2, 0));
  kit.add(M.dark, box(46, 1.6, 4.6, middle, 6, 0));
  for (const side of SIDES) {
    kit.add(SCARLET, box(rear - front, 1.05, 0.3, middle, 6.3, side * 9.05), box(rear - front, 0.16, 0.6, middle, 6.86, side * 9.15), box(rear - front, 0.16, 0.6, middle, 5.74, side * 9.15));
    kit.add(M.dark, rod(1, 4.2, 'x', aft(105), 5.2, side * 6.4, 16), rod(1.2, 0.4, 'x', aft(103), 5.2, side * 6.4, 16));
    // steps at the rear, and the rail to hold on to
    for (const d of [129.6, 132]) kit.add(IRON, box(0.28, 3.6, 0.28, aft(d), 4, side * 9.1));
    for (const y of [2.3, 4]) kit.add(IRON, box(2.6, 0.2, 1.2, aft(130.8), y, side * 9));
    kit.add(CHALK, ...pipe(0.28, ...over(side, [aft(131.4), 15.9, 9.5], [aft(131.4), 15.6, 9.85], [aft(131.4), 5, 9.85], [aft(131.4), 4.7, 9.2])));
  }
  kit.add(SCARLET, box(0.5, 1.5, 18.4, aft(front + 0.2), 6.3, 0), box(0.7, 1.9, 18.8, aft(rear), 6.3, 0));
  buckeye(kit, aft(135.05), 5.5, -1, aft(rear + 0.5));
}

function rmTender(livery: Livery): Car {
  const kit = new Car();
  bunker(kit, livery);
  underframe(kit);
  tenderEnd(kit, aft(TAIL), 20.82, [aft(133.15), 6.4]);
  return kit;
}

// ---------------------------------------------------------------------------

/** The axle under the firebox, whose frame outside its wheels sweeps up in front. */
function trailing(kit: Assembly): void {
  const beam: Point[] = [[-4.6, 5.46], [4, 5.46], [4.9, 6.5], [5.3, 7.3], [4.7, 7.4], [4.1, 6.6], [3.4, 6.1], [-4.6, 6.1]];
  for (const side of SIDES) {
    const z = side * 7.1;
    kit.add(M.dark, slabUp(beam, 0.4, z), box(4.6, 0.36, 0.9, -1.6, 6.85, z), ...[-3.3, 0.1].map((x) => box(0.5, 0.9, 0.6, x, 6.35, z)), box(2.3, 2.9, 1.1, 0, 3.6, z), rod(0.95, 0.4, 'z', 0, 3.4, side * 7.8, 18));
    for (const x of [-1.7, 1.7]) kit.add(M.dark, box(0.6, 4, 0.8, x, 3.7, z));
    kit.add(M.dark, box(4.2, 0.5, 0.7, 0, 1.75, z));
  }
  kit.add(M.dark, box(1.2, 1, 13.8, 4.2, 6.2, 0), box(1.2, 1, 13.8, -4.4, 5.8, 0));
}

/** Cast frames with coil springs in their middle and round lids on the axle boxes. */
function fourWheels(kit: Assembly): void {
  const frame: Point[] = [[7.4, 2.1], [7.4, 4.3], [4.4, 4.7], [2.7, 5.7], [-2.7, 5.7], [-4.4, 4.7], [-7.4, 4.3], [-7.4, 2.1], [-4.4, 2.1], [-2.7, 1.2], [2.7, 1.2], [4.4, 2.1]];
  const windows: Point[][] = [[[4.2, 2.7], [2.6, 2.2], [2.6, 4.7], [4.2, 4]], [[-4.2, 2.7], [-2.6, 2.2], [-2.6, 4.7], [-4.2, 4]], [[-1.9, 1.9], [1.9, 1.9], [1.9, 4.5], [-1.9, 4.5]]];
  for (const side of SIDES) {
    const z = side * 6.7;
    kit.add(M.dark, pierced(frame, windows, 0.45, z), box(3.4, 0.7, 1.5, 0, 5.1, z));
    for (const x of [-1.15, 0, 1.15]) {
      kit.add(M.dark, rod(0.34, 2.8, 'y', x, 3.2, z, 10));
      for (const y of [2.2, 2.75, 3.3, 3.85, 4.4]) kit.add(M.dark, rod(0.5, 0.26, 'y', x, y, z, 12));
    }
    for (const x of [-5.73, 5.73]) kit.add(M.dark, box(2.6, 2.5, 1.3, x, 3.1, side * 6.8), rod(1, 0.4, 'z', x, 3.05, side * 7.5, 18), rod(0.5, 0.2, 'z', x, 3.05, side * 7.75, 12));
  }
  kit.add(M.dark, box(2.6, 1.2, 12.8, 0, 5.2, 0));
}

const LEADING: BogieStyle = { base: 12.72, wheel: 2.62, frame: 'none', wheels: [WHITE, '#5a564f', '#8d877c'], holes: 9 };
const POLISHED: BogieStyle = { base: 12.72, wheel: 2.62, frame: 'none', wheels: [WHITE, RED, GOLD], holes: 9 };
const TRAILING: BogieStyle = { base: 0, wheel: 3.3, frame: 'none', wheels: [WHITE, '#5a564f', '#8d877c'], own: trailing };
const FOUR: BogieStyle = { base: 11.46, wheel: 2.87, frame: 'none', wheels: [WHITE, '#5a564f', '#8d877c'], own: fourWheels };

export const RM: Stock = {
  body: (kind, livery) => (kind === 'engine' ? rm(livery) : rmTender(livery).body()),
  trucks: (kind, liveryId) => (kind === 'engine' ? [null, null, liveryId === '1091' ? POLISHED : LEADING, TRAILING] : [FOUR, FOUR]),
  ...driven(WORKS),
  stacks: steam([at(6.4), 29.8, 0], (Math.PI / 2) * WORKS.wheel, [at(3), 2, 7]),
};
