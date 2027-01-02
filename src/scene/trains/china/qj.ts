import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { type Assembly, bar, box, rod, skin } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { type BogieStyle, Car, type FacePen, M, type Shape, type SidePen, bothSides, loft, prism, roofAt, slab, slabUp } from '../kit';
import { driven } from '../rods';
import { type Stock, steam } from '../stock';
import {
  BLACK, CHALK, DARK, GILT, GOLD, IRON, type Line, type Plough, type Point, RED, ROPE, SCARLET, SIDES, type Spot, WHITE, type Works,
  badge, belt, buckeye, button, cladding, coal, drawn, fitRods, headlamp, lathed, lookouts, manhole, over, papered, pierced, pilot, pipe, plate, sheet, star, stick, strip, tenderEnd, turned,
} from './engines';

/**
 * QJ, the standard engine for goods trains, with its twelve-wheeled tender.
 * Measured with cameras fitted to photographs of 6200, 1043, 2655, 6924 and
 * 2204 at once, and from a drawing of the right-hand side.
 */

/** Places along the engine were measured backwards from its leading axle: this is where that is in its own frame. */
const at = (d: number): number => 42.05 - d;

/** Height of the boiler's axis, and radii of the smokebox and of the boiler in its cladding. */
const [AXIS, SMOKE, BARREL] = [19.35, 6.43, 6.93];

const { on, clinging } = cladding(AXIS, BARREL);

/** Half the width over the edges of the running boards, and over the cab. */
const [EDGE, CAB] = [9.95, 10];

/** Two small openings in the drivers, to either side of the crank pin. */
const SMALL = [20, 340].map((angle) => ({ angle, at: 3.4, long: 0.55, wide: 0.55 }));

const WORKS: Works = {
  wheel: 4.69, // 1500 mm across
  axles: [at(17.96), at(27.93), at(37.93), at(47.87), at(57.87)],
  main: 2,
  crank: 2.5,
  rod: 19.5,
  bore: 4.72,
  cylinder: [at(11.43), at(4.56)],
  slide: 6.4,
  link: [at(26.6), 9.1],
  eccentric: 11.2,
  spindle: [at(15.6), 8.7],
  reach: { foot: 3.55, back: 1.45, trail: 1.5, union: [2.9, -1.3], out: { wheel: 5.1, coupling: 6.6, main: 7.55, cross: 7.55, eccentric: 8.4, link: 8.5, lever: 9 } },
  cuts: [
    ...[45, 135, 225, 315].map((angle) => ({ angle, at: 2.92, long: 1.9, wide: 1.6 })),
    ...[90, 270].map((angle) => ({ angle, at: 2.88, long: 1.8, wide: 1.05 })),
    { angle: 180, at: 2.45, long: 1.1, wide: 0.95 },
    ...SMALL,
  ],
  // the large weight leaves no room for more of them
  mainCuts: [
    ...[42, 314].map((angle) => ({ angle, at: 2.95, long: 1.85, wide: 1.55 })),
    { angle: 76, at: 2.98, long: 1.75, wide: 1 },
    { angle: 272, at: 2.8, long: 1.85, wide: 1.02 },
    ...SMALL,
  ],
  weights: [
    { rim: 4.38, edge: [[0, 4.38], [0.02, 3.58], [-0.17, 2.86], [-0.5, 2.5], [-0.9, 2.08], [-1.24, 1.55], [-1.5, 0.95], [-1.63, 0.31], [-1.66, -0.55], [-1.5, -1.4], [-1.08, -2.3], [-1.13, -2.85], [-1.42, -4.14]] },
    { rim: 4.15, edge: [[-2.27, 3.47], [-2.38, 2.76], [-2.56, 1.75], [-2.73, 0.75], [-2.82, -0.3], [-2.83, -1.3], [-2.8, -2.2], [-2.77, -3.09]] },
  ],
  hub: 1.25,
  bars: { coupling: { high: 0.72, channel: 0, eye: 0.92, cup: [0.5, 0.5] }, main: { high: 1, channel: 0.36 } },
  joints: { at: [at(26.47), at(39.98), at(49.51)], size: 0.7 },
  colours: { disc: RED, tyre: WHITE, hub: '#7b7063', rods: '#8d8579', groove: '#625b51' },
};

/** For ribs and bands, which stand out so little that light has to tell them from the sheets under them. */
const LIGHTER = '#7a766f';
const RAISED = paint(LIGHTER);

/** Whether an engine has brass rings round its boiler, as those did that crews had made their own. */
const decked = (livery: Livery): boolean => livery.id === '1043';

/** Rods are dark with oil in service, and bright on an engine that is looked after. */
const works = (livery: Livery): Works => (decked(livery) ? { ...WORKS, colours: { disc: RED, tyre: WHITE, hub: '#b8b0a2', rods: '#c3baa8', groove: '#7d7466', cross: RED } } : WORKS);

// ---------------------------------------------------------------------------
// Boiler and casing

function boiler(kit: Car, livery: Livery): void {
  kit.add(IRON, rod(SMOKE, 21.6, 'x', at(10.2), AXIS, 0, 48), rod(BARREL, 37.8, 'x', at(39.8), AXIS, 0, 48), rod(BARREL - 0.24, 19.9, 'x', at(68.65), AXIS, 0, 48, BARREL));
  for (const d of [21.3, 29.1, 37, 44.7, 52.4, 59.85, 65, 70.9, 76.8]) kit.add(decked(livery) ? GILT : RAISED, rod(BARREL + 0.08, 0.5, 'x', at(d), AXIS, 0, 48));
  // the firebox, whose flanks go straight down from the middle of the boiler
  const flank: Point[] = [[at(78.6), 19.2], [at(78.6), 9.6], [at(64.25), 8.3], [at(62.2), 12.4], [at(62.2), 19.2]];
  kit.add(IRON, slabUp(flank, BARREL - 0.12));
  for (const side of SIDES) {
    // the sides of the ash pan slope outwards under it
    const slope = [[at(85.5), 10], [at(64.4), 7.9]].map(([x, y]) => over(side, [x, y + 1.6, 6.6], [x, y, 9.2], [x, y - 0.3, 9.2], [x, y - 0.3, 6.6], [x, y + 1.6, 6.6]));
    const [rear, front] = side > 0 ? [...slope].reverse() : slope;
    kit.add(IRON, loft([rear.map(() => rear[0]), rear, front, front.map(() => front[0])], 0.4), box(20, 2.6, 0.4, at(74.5), 7.6, side * 6.3));
  }
}

/** The casing over chimney, sand box and dome: open at the top round the chimney, and rounded off behind. */
function casing(kit: Car, livery: Livery): void {
  const [half, low, high] = [3.12, 24, 29.4];
  for (const side of SIDES) {
    const wall: Point[] = [[at(14.2), low], [at(-0.3), low], [at(-0.3), 29], [at(-0.05), 29.6], [at(0.5), 29.8], [at(14.2), 29.75]];
    kit.add(IRON, slabUp(wall, 0.14, side * (half - 0.14)));
  }
  kit.add(IRON, box(0.3, 5, half * 2, at(-0.15), 26.5, 0), box(0.45, 0.24, half * 2, at(0.6), 29.67, 0), box(14, 0.4, half * 2 - 0.2, at(7), 26.2, 0));
  kit.add(IRON, lathed([[1.72, 25.5], [1.72, 29.5], [1.99, 29.65], [1.99, 29.93], [1.55, 29.93]], at(7.87), 0, 32));
  kit.add(DARK, rod(1.58, 0.1, 'y', at(7.87), 29.6, 0, 24));

  /** Its outline from above, back along the right-hand side and forwards again along the left. */
  const plan = (inset: number, y: number): Spot[] => {
    const [w, deep] = [half - inset, 2.7 - inset];
    const back = Array.from({ length: 13 }, (_, i): Spot => {
      const a = (Math.PI * i) / 12;
      return [at(44.2) + inset + deep * (1 - Math.sin(a)), y, w * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8];
    });
    return [[at(14.1), y, w], ...back, [at(14.1), y, -w]];
  };
  const r = 1.1;
  const rounds = Array.from({ length: 6 }, (_, i) => (Math.PI / 2) * (i / 5));
  kit.add(IRON, loft([plan(0, low), ...rounds.map((a) => plan(r * (1 - Math.cos(a)), high - r + r * Math.sin(a)))]));
  kit.add(IRON, slab(plan(r, high).map(([x, , z]): Point => [x, z]), high - 0.3, high + 0.02));
  kit.add(IRON, slabUp([[at(14), 28.2], [at(14.1), 29.75], [at(16), 29.42], [at(16), 28.2]], half));
  kit.add(IRON, box(11.4, 1.7, 7.5, at(31.25), 25.9, 0)); // the sand box is wider than the casing
  // the hatch over the sand
  kit.add(IRON, box(5.4, 0.2, 3.4, at(32.4), high + 0.1, 0));
  for (const [d, z] of [[29.9, 1.9], [34.8, 1.9], [29.9, -1.9], [34.8, -1.9]]) kit.add(IRON, box(0.5, 0.34, 0.8, at(d), high + 0.12, z));
  if (decked(livery)) {
    const hoop: Point[] = [[half, 25], ...rounds.map((a): Point => [half - r * (1 - Math.cos(a)), high - r + r * Math.sin(a)])].map(([z, y]) => [z + 0.07, y + 0.05]);
    const across = [...hoop, ...hoop.map(([z, y]): Point => [-z, y]).reverse()];
    for (const d of [24.2, 36]) kit.add(GILT, skin(across, at(d + 0.32), at(d - 0.32)));
  }

  for (const side of SIDES) {
    const [rear, y] = side > 0 ? [41.9, 27.5] : [40.75, 27];
    plate(kit, side, [at(rear), at(rear - 4.7), y, y + 1.45], half + 0.08, (pen) => {
      pen.fill(0, 4.7, y, y + 1.45, BLACK);
      pen.round(0, 4.7, y, y + 1.45, 0.5, WHITE);
      pen.round(0.12, 4.58, y + 0.12, y + 1.33, 0.42, RED);
      pen.text('大同机车工厂', pen.far ? 2.6 : 2.05, y + 0.92, 0.62, WHITE, 3.1, 'hei');
      pen.text(livery.number === 1043 ? '1983' : '1982', pen.far ? 3.6 : 3.1, y + 0.4, 0.4, WHITE, 1.2, 'hei');
      badge(pen, pen.far ? 0.62 : 4.05, y + 0.78, 0.26, WHITE);
    }, 40);
    // a pipe goes up to the hatch
    const way: Spot[] = side > 0 ? [[26.6, 24.4, 4.6], [27.1, 25, 3.5], [27.1, 28.1, 3.4], [29.4, 29.1, 3], [31.2, 29.6, 1.9]] : [[27.1, 24.1, 4.9], [28.2, 24.3, 4.4], [28.4, 25.4, 3.5], [28.4, 28, 3.4], [29.2, 29, 3.1], [30.2, 29.6, 1.9]];
    kit.add(CHALK, ...pipe(0.32, ...over(side, ...way.map(([d, h, z]): Spot => [at(d), h, z]))));
  }
}

/** What stands on the boiler: safety valves and whistle, the turbine that makes the light, and the steam's way to all of them. */
function mountings(kit: Car, livery: Livery): void {
  const red = decked(livery) ? SCARLET : IRON;
  // the two safety valves side by side, and in front of them the valve of the steam that goes to the pumps
  for (const [z, top] of [[0.2, 29.1], [-1.65, 28.95]]) {
    kit.add(red, lathed([[0.5, 25.6], [0.5, top - 2], [0.56, top - 1.95], [0.56, top - 1.5], [0.42, top - 1.45], [0.42, top - 0.42], [0.16, top - 0.38], [0.16, top - 0.2], [0.23, top - 0.18], [0.23, top], [0, top]], at(54.2), z, 14));
  }
  kit.add(red, lathed([[0.42, 25.8], [0.42, 27.1], [0.24, 27.3], [0.24, 27.6], [0.08, 27.65], [0.08, 28.3], [0, 28.3]], at(52), -1.26, 12), ...pipe(0.36, [at(52), 26.6, -1.2], [at(50.6), 26.6, 0.4], [at(50.2), 26.2, 1.6]));
  // the whistle: a bell under a tube
  kit.add(IRON, lathed([[0.24, 25.8], [0.24, 27.4], [0.45, 27.6], [0.64, 28.1], [0.64, 28.5], [0.4, 28.9], [0.4, 29.9], [0, 29.9]], at(58.1), -0.45, 14), rod(0.2, 1.6, 'x', at(58.8), 27.3, -0.45, 8), rod(0.34, 0.5, 'x', at(59.6), 27.3, -0.45, 10));
  // the generator lies across a stool with its turbine behind, and blows off through a pipe of its own
  const [y, z] = [27.75, -0.8];
  kit.add(IRON, box(2.4, 1.6, 1.6, at(69.4), 26.4, z), turned([[0, at(67.5)], [1.05, at(67.5)], [1.05, at(68)], [0.85, at(68.05)], [0.85, at(69.8)], [1.15, at(69.9)], [1.2, at(70.9)], [0.95, at(71.7)], [0, at(71.8)]], y, z, 22));
  kit.add(IRON, rod(0.32, 0.7, 'y', at(68.8), y + 1.05, z, 10), ...pipe(0.26, [at(69.6), y + 0.8, z], [at(69.6), 29, z], [at(70.4), 29, z], [at(71), y + 0.9, z]), stick([at(67), 25.9, -1.45], [at(66.9), 29.2, -1.45], 0.16, 8));
  // the hood over the steam manifold, up against the cab
  const hood: Point[] = [[4.4, 24], [4.33, 26.4], [4.05, 27.3], [2.9, 28.15], [1.5, 28.42], [0, 28.45], [-1.5, 28.42], [-2.9, 28.15], [-4.05, 27.3], [-4.33, 26.4], [-4.4, 24]];
  kit.add(IRON, drawn(hood, at(78.6), at(72.8)));
  // the way into the dome is on the right
  kit.add(IRON, button([at(51.7), 23.9, 3.7], [0, 0.77, 0.64], 1.7, 1.8, 30));
  for (const side of SIDES) {
    for (const d of [53.95, 40.7, 25.2]) kit.add(M.bogie, button(on(at(d), 19.6, side, -0.2), [0, 0.06, side], 0.45, 0.55, 12));
    for (const d of [73.6, 65.7, 60.3]) kit.add(M.dark, button(on(at(d), 24.5, side, -0.25), [0, 0.76, side * 0.65], 0.55, 0.4, 14));
    for (const [d, y] of [[28.6, 19.25], [70.6, 19]]) kit.add(IRON, box(4.4, 0.22, 1.1, at(d), y, side * 7.3)); // steps
    // sand runs down to the wheels
    const ways: Point[][] = [[[34.8, 25.3], [38.3, 20], [39.8, 16.9]], [[31.4, 25.3], [33.6, 20], [34.2, 16.9]], [[28.4, 25.3], [27.6, 20], [27.4, 16.9]], [[25.4, 25.3], [24, 20.6], [22.2, 16.9]]];
    for (const way of ways) kit.add(IRON, ...clinging(0.26, side, ...way.map(([d, y]): Point => [at(d), y])));
    // the hand rail
    const z = side * 6.85;
    kit.add(CHALK, rod(0.12, 60, 'x', at(44), 23.5, z, 8));
    for (const d of [16, 27.2, 38.6, 50.4, 62.3]) kit.add(CHALK, stick(on(at(d), 23, side, -0.1), [at(d), 23.5, z], 0.1, 6), rod(0.22, 0.4, 'x', at(d), 23.5, z, 8));
  }
}

/** The pipes, which are not the same on both sides. */
function plumbing(kit: Car): void {
  // right: the feed water comes from the cab in a wound pipe to the valve in front of the sand box, and another lies on the board
  const lagged: Spot[] = [[at(73), 22, 6.9], [at(50), 22.15, 6.9], [at(28.4), 22.4, 6.9], [at(25.6), 22.7, 6.7], [at(23), 24, 5.8], [at(22.3), 24.9, 5]];
  kit.add(ROPE, ...pipe(0.62, ...lagged), ...pipe(0.5, [at(66), 17.25, 7.6], [at(17), 17.25, 7.6], [at(14.2), 18, 7.2]));
  kit.add(ROPE, ...pipe(0.5, [at(21.6), 20.4, 7], [at(19), 20, 6.9], [at(13), 19.2, 6.9], [at(11), 20, 6.9]));
  kit.add(IRON, button([at(24), 24.3, 4.4], [0, 0.72, 0.69], 1, 0.7, 16), button([at(24), 24.9, 4.9], [0, 1, 0.2], 0.62, 1.3, 12), stick([at(24), 26.2, 5.1], [at(24), 27, 5.2], 0.13, 6));
  // left: two valves side by side, one pipe forwards to the smokebox and one down through the board
  for (const d of [23.2, 24.9]) {
    kit.add(IRON, button([at(d), 24, -4.6], [0, 0.72, -0.69], 0.85, 0.8, 14), button([at(d), 24.6, -5.1], [0, 1, -0.25], 0.55, 1.4, 12));
    kit.add(SCARLET, stick([at(d), 26, -5.5], [at(d), 27.3, -5.7], 0.16, 6));
  }
  kit.add(IRON, ...pipe(0.62, [at(23.2), 24.6, -5.6], [at(22.4), 23.6, -6.4], [at(22.2), 21, -7], [at(21), 20, -7.2], [at(13.6), 19.8, -7.1]));
  kit.add(IRON, ...pipe(0.62, [at(24.9), 24.6, -5.6], [at(24.9), 23.4, -6.5], [at(24.6), 20, -7.35], [at(25.2), 16.6, -7.4]));
}

/** Red pipes at the firebox of 1043, and a brass star on either cylinder. */
function finery(kit: Car): void {
  const z = -7.45;
  kit.add(SCARLET, ...pipe(0.28, [at(77.9), 18.5, z], [at(76.5), 18.2, z], [at(76.1), 13.6, z], [at(70), 12.95, z], [at(69.3), 10.5, z]));
  kit.add(SCARLET, stick([at(83.1), 8.9, -8.8], [at(85.4), 3.3, -8.8], 0.16, 8), button([at(19.5), 21.1, -5.9], [0, 0.25, -1], 0.6, 0.45));
  for (const side of SIDES) kit.add(GILT, star(0.5).translate(at(8.05), 7, side * 10.4));
}

// ---------------------------------------------------------------------------
// Running boards and what is under them

function boards(kit: Car): void {
  const right: Point[] = [[at(2.6), 16.85], [at(71.5), 16.65], [at(72.4), 14.93], [at(78.6), 14.93]];
  const left: Point[] = [[at(3.6), 16.72], [at(7.6), 16.72], [at(7.9), 16.94], [at(21.1), 16.94], [at(21.4), 16.62], [at(78.6), 16.6]];
  for (const [side, line] of [[1, right], [-1, left]] as const) {
    kit.add(IRON, ...strip(line, 0.3, side * 6, side * (EDGE - 0.12)));
    kit.add(CHALK, ...strip(line, 0.36, side * (EDGE - 0.12), side * EDGE));
  }
  // pipes hang below their edges in clamps
  const low = (from: number, drop: number): Spot[] => [[at(from), 16.75 - drop, 9.6], [at(71 - drop), 16.6 - drop, 9.6], [at(72.6 - drop), 14.9 - drop, 9.6], [at(78.4), 14.9 - drop, 9.6]];
  for (const [from, drop] of [[6, 0.7], [19, 1.45]]) kit.add(IRON, ...pipe(0.34, ...low(from, drop)));
  for (const drop of [0.6, 1.1, 1.6, 2.1]) kit.add(IRON, ...pipe(0.28, [at(23), 16.7 - drop, -9.5], [at(78), 16.6 - drop, -9.5]));
  for (const d of [69, 57.8, 41.9, 25.1]) kit.add(IRON, box(0.3, 1.75, 0.46, at(d), 15.7, 9.6), box(0.3, 2.1, 0.46, at(d + 1.2), 15.4, -9.5));
  for (const side of SIDES) {
    // the air tanks
    const line: Point[] = [[0, 9.02], [0.9, 8.95], [1.45, 8.6], [1.78, 8.05]];
    const tank = [...line, ...line.map(([r, x]): Point => [r, -x]).reverse()];
    kit.add(IRON, turned(tank, 12.93, side * 8.1, 30).translate(at(41.1), 0, 0));
    for (const d of [34.6, 47.5]) kit.add(IRON, rod(1.86, 0.55, 'x', at(d), 12.93, side * 8.1, 30), box(0.55, 2.2, 0.4, at(d), 15.4, side * 8.1));
  }
}

function cylinders(kit: Car, livery: Livery): void {
  const [bore, chest] = [4.72, 8.7];
  const steel = paint(works(livery).colours.rods, 'bare');
  for (const side of SIDES) {
    const wrap = (more: number): Point[] => belt([7.6, bore, 2.62 + more], [8.47, chest, 1.76 + more]).map(([z, y]) => [side * z, y]);
    kit.add(IRON, drawn(wrap(0), at(11.79), at(3.95)), drawn(wrap(0.12), at(11.79), at(11.3)), drawn(wrap(0.12), at(4.4), at(3.95)));
    if (!decked(livery)) kit.add(IRON, box(3.9, 2.7, 0.2, at(7.9), 5.4, side * 10.24)); // a lid in the cladding
    // the chest reaches further than the cylinder, and behind it runs the guide of the valve's rod
    const z = side * 8.47;
    kit.add(IRON, rod(1.33, 1.2, 'x', at(3.4), chest, z, 24), rod(0.9, 0.3, 'x', at(2.7), chest, z, 18), rod(1.62, 0.35, 'x', at(12.4), chest, z, 24), rod(1.36, 4.4, 'x', at(14.5), chest, z, 24));
    kit.add(IRON, rod(2.3, 0.3, 'x', at(3.85), bore, side * 7.6, 30), rod(0.75, 1.6, 'x', at(12.4), bore, side * 7.55, 16));
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      kit.add(M.bogie, rod(0.15, 0.2, 'x', at(2.75), chest + 1.12 * Math.sin(a), z + 1.12 * Math.cos(a), 6));
    }
    // steam comes down to it from the smokebox
    kit.add(IRON, stick([at(7.85), 9.8, side * 8.15], [at(7.85), 14.2, side * 6.9], 1.42, 26, 1.3), stick([at(7.85), 14.1, side * 6.95], [at(7.85), 17.4, side * 5.6], 1.26, 26, 1.12));
    kit.add(IRON, stick([at(7.85), 13.95, side * 6.97], [at(7.85), 14.4, side * 6.84], 1.5, 26));
    // drain cocks
    kit.add(M.steel, bar([at(4.6), 1.85, side * 7.9], [at(11.6), 1.85, side * 7.9], 0.26));
    for (const d of [4.9, 8, 11.2]) kit.add(M.dark, rod(0.26, 1, 'y', at(d), 1.9, side * 7.9, 8));

    // the bar over the crosshead, and the bracket at its end in which the expansion link swings
    kit.add(steel, box(12.4, 0.95, 1.15, at(18.1), WORKS.slide, side * 7.55));
    for (const d of [13.6, 15.6, 17.6, 19.6, 21.6]) kit.add(M.steel, rod(0.17, 0.2, 'z', at(d), WORKS.slide, side * 8.2, 6));
    const arm: Point[] = [[26.9, 9], [23.9, 11.4], [23, 11.45], [22.95, 7.75], [24.3, 7.7], [26.4, 8.4]].map(([d, y]) => [at(d), y]);
    const hole: Point[] = [[25.6, 9.1], [23.75, 10.5], [23.65, 8.7], [24.4, 8.6]].map(([d, y]) => [at(d), y]);
    kit.add(IRON, pierced(arm, [hole], 0.2, side * 9.1));
    kit.add(IRON, box(3, 4.8, 1, at(21.4), 9.2, side * 6.4), box(5.4, 0.24, 2.8, at(21), 11.6, side * 7.4), box(0.8, 5, 2.4, at(23.5), 9, side * 7.7), rod(0.55, 0.7, 'z', at(26.6), 9.1, side * 9.15, 16));
    // the shaft that lifts the rod in the link, when the driver reverses
    kit.add(IRON, rod(0.55, 5, 'z', at(28.4), 11.5, side * 6.2, 14), rod(0.8, 0.9, 'z', at(28.4), 11.5, side * 8.2, 16), ...pipe(0.6, [at(28.2), 11.7, side * 8.4], [at(24), 11.4, side * 8.4]));
    for (const z1 of [7.95, 8.85]) kit.add(steel, bar([at(28.7), 11.4, side * z1], [at(28.2), 9.1, side * z1], 0.3));
    // the lubricator that feeds them, behind the steam pipe
    kit.add(IRON, box(2.7, 1.5, 1.6, at(16.5), 11.8, side * 8.4), box(2.1, 0.2, 2, at(16.5), 12.65, side * 8.4), rod(0.55, 1, 'y', at(18.9), 10.9, side * 8.6, 12), box(3, 0.24, 2, at(17), 10.35, side * 8));
    kit.add(SCARLET, rod(0.24, 0.9, 'y', at(15), 11.9, side * 9.3, 8), rod(0.4, 0.14, 'y', at(19.5), 12, side * 8.8, 12));
    kit.add(M.steel, ...pipe(0.2, [at(15.2), 12.2, side * 9.2], [at(13.6), 11.6, side * 9], [at(12.4), 10.5, side * 9]), bar([at(19.5), 11, side * 8.8], [at(19.5), 12, side * 8.8], 0.16));
  }
}

/** How far out the frame is, and what is hung beside it, which is close behind the wheels. */
const [FRAME, BESIDE] = [3.3, 3.95];
/** The upper and the lower edge of the frame, how high the openings for the axle boxes go, and the feet on either side of those. */
const [TOP, LOW, NOTCH, FOOT] = [7.7, 3.08, 6.6, 2.76];

/** All as it is in a drawing of the left-hand side: a heavy bar that is open below at every axle, with springs above it that are linked to each other. */
function frame(kit: Car): void {
  const [first, , , , last] = WORKS.axles;
  const notches = WORKS.axles.flatMap((x): Point[] => [
    [x + 3.5, LOW], [x + 2.9, FOOT], [x + 1.65, FOOT], [x + 1.4, NOTCH - 0.25], [x + 1.15, NOTCH], [x - 1.15, NOTCH], [x - 1.4, NOTCH - 0.25], [x - 1.65, FOOT], [x - 2.9, FOOT], [x - 3.5, LOW],
  ]);
  const outline: Point[] = [[at(1), 8.1], [at(1), 5.45], [at(11), 5.45], [first + 4.4, 4.5], [first + 4, LOW + 0.1], ...notches, [last - 5, LOW], [last - 11.7, 4.5], [last - 13.2, 5.8], [at(75), 5.8], [at(75), TOP], [at(12), TOP], [at(11), 8.1]];
  for (const side of SIDES) kit.add(M.dark, pierced(outline, [], 0.45, side * FRAME));
  kit.add(M.dark, box(74, 0.5, 6.2, at(38), TOP - 0.3, 0), box(9, 9, 11, at(7.9), 8.6, 0), box(12.4, 1.3, 7, at(1.7), 6.55, 0), box(12.4, 1.8, 3, at(1.7), 5.1, 0), box(12, 4, 8, at(88), 10.5, 0));
  // thin plates on which the boiler stands
  for (const i of [0, 1, 2]) kit.add(M.dark, box(0.25, AXIS - BARREL - TOP + 0.6, 6, (WORKS.axles[i] + WORKS.axles[i + 1]) / 2, (AXIS - BARREL + TOP) / 2 + 0.2, 0));
  /** A spring of five leaves with a buckle round it, lying on the back of its longest, which is the upper one. */
  const spring = (x: number, y: number, half: number, z: number): void => {
    for (let k = 0; k < 5; k++) kit.add(M.dark, box(2 * half * (1 - k * 0.17), 0.2, 0.8, x, y - k * 0.21, z));
    kit.add(M.dark, box(0.75, 1.3, 1, x, y - 0.42, z));
  };
  const hanger = (x: number, low: number, high: number, side: number): void => {
    kit.add(M.dark, box(0.24, high - low, 0.24, x, (high + low) / 2, side * BESIDE), rod(0.3, 0.34, 'z', x, low, side * BESIDE, 10), rod(0.3, 0.34, 'z', x, high, side * BESIDE, 10));
  };
  const beam = (x0: number, x1: number, y: number, side: number): void => void kit.add(M.dark, box(Math.abs(x1 - x0), 0.34, 0.3, (x0 + x1) / 2, y, side * BESIDE));
  WORKS.axles.forEach((x, i) => {
    kit.add(M.dark, rod(0.8, 9.4, 'z', x, WORKS.wheel, 0, 12));
    for (const side of SIDES) {
      // the axle box, which goes up and down in its opening
      kit.add(M.bogie, box(2.5, 2.7, 1.3, x, WORKS.wheel, side * FRAME));
      // brake blocks on their hangers
      kit.add(M.dark, slabUp([[x - 5.15, 7.2], [x - 5.55, 7.2], [x - 5.3, 1.4], [x - 4.7, 1.4]], 0.3, side * 5.3), rod(0.3, 2.3, 'z', x - 5.35, 7, side * 4.3, 10), rod(0.42, 1.2, 'z', x - 5, 1.7, side * 5.4, 10));
      if (i > 3) continue;
      spring(x, 9.9, 3.65, side * FRAME);
      kit.add(M.dark, box(0.6, 1, 0.8, x, 8.2, side * FRAME));
      for (const e of [1, -1]) kit.add(M.dark, rod(0.2, 1.1, 'z', x + e * 3.4, 10.1, side * (FRAME + 0.35), 8));
      // every second one of its ends is held by the frame, and the others share their load with the next spring
      const isLinked = (e: number): boolean => (i % 2 ? e > 0 : e < 0) && i < 4;
      for (const e of [1, -1]) hanger(x + e * 3.4, isLinked(e) ? 5.6 : 6.3, 10.4, side);
    }
  });
  for (const side of SIDES) {
    for (const i of [0, 2]) beam(WORKS.axles[i] - 3.4, WORKS.axles[i + 1] + 3.4, 5.6, side);
    // the last axle is under the firebox, which leaves no room for a spring over it: it has one on either side, and a lever between them
    const [front, rear] = [last + 5.1, last - 5.7];
    spring(front, 6.5, 2.3, side * BESIDE);
    spring(rear, 6.6, 2.5, side * BESIDE);
    beam(last + 3.5, last - 3.3, 7.3, side);
    hanger(last + 3.5, 6.3, 7.4, side);
    hanger(last - 3.3, 6.3, 7.4, side);
    hanger(rear - 2.3, 6.4, 7.7, side);
  }
}

/** The lamps over its gear. They hang from the running boards, on the clamps of the pipes under their edges, outside of the tanks: three on either side. */
function gearLamps(kit: Car): void {
  const [thick, long, y, z] = [0.3, 0.62, 14.95, 9.95];
  for (const side of SIDES) for (const d of [25.1, 41.9, 57.8]) {
    const x = at(d + (side > 0 ? 0 : 1.2));
    kit.add(IRON, box(0.34, 0.2, 0.75, x, y + 0.05, side * 9.8));
    const end = Array.from({ length: 6 }, (_, i): [number, number] => [thick * Math.sin((i * Math.PI) / 10), y - long + thick * (1 - Math.cos((i * Math.PI) / 10))]);
    kit.lens('gear', lathed([...end, [thick, y]], x, side * z, 14));
  }
}

// ---------------------------------------------------------------------------
// The front

/** The smoke deflectors: how high, where they end behind and in front, and how far out, for each line along them. */
const LEAF: Line[] = [
  [7.6, at(-4.78), at(-5.57), 9.7],
  [7.9, at(-4.5), at(-5.57), 9.7],
  [16.5, at(3.62), at(-5.57), 9.7],
  [16.5, at(14.08), at(-5.57), 9.7],
  [22.4, at(14.08), at(-5.57), 9.7],
  [23.5, at(14.08), at(-5.57), 9.53],
  [24.4, at(14.08), at(-5.55), 9.3],
  [25.1, at(14.08), at(-5.2), 9.1],
  [25.8, at(14.06), at(-4.35), 8.82],
  [26.5, at(13.95), at(-3.55), 8.28],
  [27.05, at(13.5), at(-2.75), 7.8],
  [27.4, at(12.9), at(-1.8), 7.4],
];

/** The heights of the ribs pressed into them, two by two. */
const RIBS = [23.04, 22.14, 20.63, 19.75, 18.25, 17.4, 15.97, 15.12, 13.63, 12.82, 11.27, 10.45];

/** How far out they are at a height. */
const leafAt = (y: number): number => {
  const i = Math.max(LEAF.findIndex(([high]) => high >= y), 1);
  const [[y0, , , z0], [y1, , , z1]] = [LEAF[i - 1], LEAF[i]];
  return z0 + ((z1 - z0) * (y - y0)) / (y1 - y0 || 1);
};

function deflectors(kit: Car, livery: Livery): void {
  for (const side of SIDES) {
    kit.add(IRON, sheet(LEAF, side));
    for (const y of RIBS) {
      const rear = y > 16.48 ? 13.33 : 3.62 - (16.48 - y) * 0.947 - 0.75;
      kit.add(RAISED, box(rear + 4.87, 0.46, 0.76, at((rear - 4.87) / 2), y, side * leafAt(y)));
    }
    // stays to the smokebox and to the casing, and a stiffener inside
    kit.add(IRON, ...pipe(0.42, ...over(side, [at(-1.7), 27.1, 7.6], [at(-0.8), 24.7, 5.1])), ...pipe(0.42, ...over(side, [at(13.4), 26.9, 7.6], [at(13.4), 23.7, 4.9])));
    kit.add(IRON, slabUp([[at(3.4), -0.1], [at(4.6), -0.1], [at(4.6), 0.1], [at(3.4), 0.1]], 2.2).rotateX(side * -0.25).translate(0, 26.9, side * 5.25));
    const inner = [8, 16, 22.4, 24.4, 25.8, 27.1].map((y): Spot => [at(4.3), y, leafAt(y) - 0.3]);
    kit.add(IRON, ...pipe(0.45, ...over(side, ...inner.slice(1))));
  }
  if (!decked(livery)) return;
  slogan(kit);
  for (const side of SIDES) kit.add(CHALK, ...pipe(0.2, ...LEAF.filter(([, x]) => x < at(12)).map(([y, x, , out]): Spot => [x, y, side * out])));
}

/** What the crew wrote on the deflectors of 1043: “full of vigour”. */
function slogan(kit: Car): void {
  const signs: [string, number, number][] = [['朝', -3.2, 22.5], ['气', 0.35, 21], ['蓬', 4.4, 19.65], ['勃', 8.3, 18.3]];
  for (const [sign, d, y] of signs) {
    const size = 1.5;
    plate(kit, -1, [at(d) - size / 2, at(d) + size / 2, y - size / 2, y + size / 2], 10.12, (pen) => {
      pen.fill(0, size, pen.low, pen.high, BLACK);
      for (const rib of RIBS) pen.fill(0, size, rib - 0.23, rib + 0.23, LIGHTER);
      pen.text(sign, size / 2, y, 1.3, GOLD, undefined, 'xing');
    }, 40);
  }
}

/** The end of the smokebox with its door, and what is fixed to it. */
function face(kit: Car, livery: Livery): void {
  const [rim, door] = [19.5, 18.9]; // heights of the middle of the plate and of the door in it
  kit.add(IRON, rod(6.95, 0.36, 'x', at(-0.55), rim, 0, 56));
  kit.add(IRON, turned([[0, at(-2.35)], [1.5, at(-2.25)], [2.6, at(-1.95)], [3.05, at(-1.65)], [3.1, at(-1.5)], [3.3, at(-1.55)], [3.5, at(-1.4)], [3.95, at(-0.7)]], door));
  for (let i = 0; i < 28; i++) {
    const a = (Math.PI * 2 * (i + 0.5)) / 28;
    kit.add(IRON, rod(0.15, 0.2, 'x', at(-0.8), rim + 6.65 * Math.sin(a), 6.65 * Math.cos(a), 6));
  }
  // ribs outwards from the door, the hinges on the left and the dogs that hold it shut
  const ray = (a: number, r: number, d: number): Spot => [at(d), door + r * Math.sin((a * Math.PI) / 180), r * Math.cos((a * Math.PI) / 180)];
  for (const [a, r] of [[-1, 6.4], [45, 6.4], [90, 6.9], [135, 6.4], [181, 6.4]]) kit.add(IRON, bar(ray(a, 3.9, -0.72), ray(a, r, -0.72), 0.16));
  for (const y of [door + 1.9, door - 1.9]) kit.add(IRON, bar([at(-1.95), y, -1.6], [at(-1.5), y, -3.9], 0.42), box(0.9, 1.1, 0.8, at(-1.25), y, -4.2));
  kit.add(IRON, bar([at(-1.3), door - 1.6, -4.2], [at(-1.3), door + 1.6, -4.2], 0.2));
  for (const a of [35, 75, 105, 145, 215, 255, 285, 325]) kit.add(IRON, bar(ray(a, 2.9, -1.75), ray(a, 3.5, -1.65), 0.34));
  headlamp(kit, at(-4.75), 21.07);
  kit.add(IRON, box(3.2, 0.4, 1.7, at(-2.4), 19.75, 0), box(0.3, 1.2, 1.4, at(-1.7), 19.2, 0));
  const number = `QJ${livery.number}`;
  kit.add(IRON, box(0.2, 1.3, 3.86, at(-4.22), 18.7, 0));
  kit.sign(3.76, 1.2, (pen: FacePen) => {
    pen.fill(-1.88, 1.88, 0, 1.2, BLACK);
    pen.round(-1.88, 1.88, 0, 1.2, 0.16, WHITE);
    pen.round(-1.78, 1.78, 0.1, 1.1, 0.1, RED);
    pen.text(number, 0, 0.58, 1.05, WHITE, 3.2, 'hei');
  }, (board) => board.translate(at(-4.34), 18.7, 0));
  kit.add(CHALK, bar([at(-2.2), 14.77, -3.25], [at(-2.2), 14.77, 3.25], 0.24), ...[-3, 3].map((z) => bar([at(-0.6), 14.77, z], [at(-2.2), 14.77, z], 0.2)));
  // horns, one behind the other on the right, each on a foot
  for (const [y, z] of [[25.37, 4.88], [24.31, 6.24]]) kit.add(paint('#7a3530', 'bare'), rod(0.2, 1.9, 'x', at(0.05), y, z, 8, 0.36), rod(0.37, 0.14, 'x', at(-0.95), y, z, 14), bar([at(0.4), y, z], [at(0.4), y - 1.3, z - 1.3], 0.3));
}

/** The board on the front deck, which every depot painted its own way. */
function sign(pen: FacePen, livery: Livery): void {
  const [half, high] = [6.45, 4.7];
  if (livery.id === '6200') {
    pen.fill(-half, half, 0, high, '#36456a');
    pen.poly([[-half, high], [half, high], [0, 0.15]], '#a3b7c3');
    badge(pen, 0, 3.49, 0.69, '#6b2f33');
    const wing: Point[] = [[0.25, 1.7], [3.5, 2.26], [4.6, 2.74], [3.3, 2.46], [5.2, 3.1], [3, 2.74], [0.7, 2.28]];
    pen.poly(wing, '#d8bf5c');
    pen.poly(wing.map(([x, y]) => [-x, y]), '#d8bf5c');
    pen.text(`QIAN JIN ${livery.number}`, 0, 1.02, 1.3, WHITE, 8.1, 'hei');
    return;
  }
  pen.fill(-half, half, 0, high, WHITE);
  pen.fill(-half + 0.16, half - 0.16, 0.16, high - 0.16, RED);
  pen.text('前进', -3.9, 2, 1.7, GOLD, 3.4, 'xing');
  badge(pen, 0, 2.9, 1.1, GOLD);
  pen.text(`${livery.number}`, 3.9, 2, 1.8, GOLD, 3.6, 'hei');
}

const PLOUGH: Plough = {
  foot: [[0, 50.15], [2.5, 49.75], [4.4, 48.8], [5.64, 47.9]],
  top: [[0, 48.7], [1.5, 48.6], [2.9, 48.35], [3.9, 47.95]],
  y0: 0.95,
  y1: 4.3,
  slots: [[3.7, 1.35, 2.1], [2.95, 1.3, 2.45], [2.25, 1.3, 2.7], [1.5, 1.3, 3.2], [0.75, 1.3, 2.85], [0, 1.3, 2.8], [-0.75, 1.3, 2.85], [-1.5, 1.3, 3.2], [-2.25, 1.3, 2.7], [-2.95, 1.3, 2.45], [-3.7, 1.35, 2.1]],
  wing: [[5.1, 1.75], [4.35, 2.75], [4.2, 2.6], [4.2, 1.95]],
};

function deck(kit: Car, livery: Livery): void {
  kit.add(IRON, box(12, 0.3, 19.2, at(0.2), 7.55, 0));
  // the beam, drawn down in the middle to the coupler
  const right: Point[] = [[9.95, 7.52], [9.95, 5.86], [5.8, 5.86], [5.07, 5.64], [4.3, 5], [3.9, 4.3], [3.9, 3.9]];
  const beam = [...right.map(([z, y]): Point => [-z, y]), ...[...right].reverse()];
  kit.add(SCARLET, drawn(beam, at(-4.6), at(-5.9)));
  pilot(kit, PLOUGH, SCARLET);
  buckeye(kit, at(-10.03), 5.6, 1, at(-5.9));
  // the lamp on the beam, in a white ring
  kit.add(CHALK, rod(0.72, 0.1, 'x', at(-5.93), 6.8, 7.71, 20));
  kit.lamp('tail', 0.45, at(-5.95), 6.8, 7.71);
  // the rod that uncouples, the air hose and its pipe
  kit.add(SCARLET, ...pipe(0.26, [at(-6.2), 6.6, 6.4], [at(-6.2), 8.3, 6.1], [at(-6.2), 8.3, -7.5], [at(-6.2), 6.6, -7.7]), ...pipe(0.5, [at(-5.6), 7.9, -3.4], [at(-6.3), 7.6, -3.7], [at(-6.4), 5, -3.8]));
  kit.add(M.steel, ...pipe(0.5, [at(-6.4), 5, -3.8], [at(-7.1), 3.2, -3.5], [at(-7.9), 2.2, -2.6]));

  kit.add(IRON, box(0.24, 4.7, 12.9, at(-5.72), 10.7, 0));
  kit.sign(12.9, 4.7, (pen) => sign(pen, livery), (board) => board.translate(at(-5.86), 10.7, 0));
  for (const z of [-4.4, 4.4]) kit.add(IRON, box(0.5, 1, 0.5, at(-5.6), 8, z));
  for (const side of SIDES) {
    kit.add(CHALK, ...pipe(0.34, ...over(side, [at(-5.2), 7.7, 6.5], [at(-5.2), 9, 7.3], [at(-5.2), 14.6, 7.35], [at(-0.8), 19.7, 6.7])));
    kit.add(CHALK, ...pipe(0.34, ...over(side, [at(-5.7), 8.6, 9.75], [at(-6.4), 9.1, 9.75], [at(-6.4), 14.6, 9.75], [at(-5.7), 15.1, 9.75])));
    // steps
    for (const z of [7.65, 9.6]) kit.add(IRON, box(0.5, 3.7, 0.3, at(-5.3), 4.2, side * z));
    kit.add(IRON, box(1.7, 0.2, 2.2, at(-5.3), 4.75, side * 8.6), box(1.9, 0.2, 2.7, at(-5.3), 2.5, side * 8.8));
  }
  // behind the board the feed pump on the right and the air pump on the left
  kit.add(IRON, rod(1.25, 3, 'y', at(-2.2), 11.6, 4.7, 20), rod(1, 2.6, 'y', at(-2.2), 8.9, 4.7, 18), rod(1.4, 0.35, 'y', at(-2.2), 10.1, 4.7, 20), rod(1.4, 0.35, 'y', at(-2.2), 13.1, 4.7, 20));
  kit.add(IRON, rod(1.5, 2.4, 'y', at(-1.9), 12, -4.9, 22), rod(1.25, 3, 'y', at(-1.9), 9.1, -4.9, 20));
  for (const y of [8, 8.6, 9.2, 9.8, 10.4]) kit.add(IRON, rod(1.45, 0.24, 'y', at(-1.9), y, -4.9, 20));
  kit.add(M.steel, ...pipe(0.5, [at(-2), 12.6, 3.4], [at(-2), 12.6, -3.4]), ...pipe(0.4, [at(-2), 9, -4], [at(-3.4), 9, -3], [at(-3.4), 9, 3.4], [at(-2.4), 9, 4.2]));
}

// ---------------------------------------------------------------------------
// Cab

const ROOF: Shape = { half: 10.15, bottom: 12.32, gutter: 23.65, rise: 4.65, flat: 2.2 };

function cabSide(pen: SidePen, livery: Livery): void {
  const p = (d: number): number => 94.14 - d; // from its rear edge forwards
  pen.fill(0, pen.width, pen.low, pen.high, BLACK);
  pen.seam(p(93.5), p(90.2), 13.1, 23.2, '#2a2b2c', 0.16);
  pen.pane(p(93), p(90.7), 19.2, 22.6, 0.25, '#2a2b2c', 0.16);
  pen.fill(p(91), p(90.6), 17.5, 17.8, '#b8a98a');
  pen.fill(p(89.2), p(82.8), 18.3, 23.2, '#4a463f');
  pen.pane(p(88.9), p(86.3), 18.6, 22.9, 0.35, '#2a2b2c', 0.16);
  pen.pane(p(85.7), p(83.1), 18.6, 22.9, 0.35, '#2a2b2c', 0.16);
  pen.pane(p(82.2), p(79.6), 18.4, 23, 0.4, '#2a2b2c', 0.16);
  if (livery.id === '6200') {
    pen.text('前进', p(pen.far ? 82.6 : 86), 13.95, 1.3, WHITE, 2.7, 'song');
    pen.text(`${livery.number}`, p(pen.far ? 85.8 : 82.8), 13.95, 1.4, WHITE, 3.2, 'hei');
    return;
  }
  // a red flag with the number, and beside it “youth”, the name that the crew had earned
  const flag: Point[] = pen.far ? [[81.9, 16.4], [84.5, 16.25], [87.2, 15.6], [87.7, 12.8], [85, 13.35], [82.7, 13]] : [[87.7, 16.4], [85.1, 16.25], [82.4, 15.6], [81.9, 12.8], [84.6, 13.35], [86.9, 13]];
  pen.poly(flag.map(([d, y]) => [p(d), y]), WHITE);
  const [cx, cy] = [84.8, 14.6];
  pen.poly(flag.map(([d, y]) => [p(cx + (d - cx) * 0.94), cy + (y - cy) * 0.88]), RED);
  pen.text(`前进 ${livery.number}`, p(cx), 14.55, 1.05, GOLD, 4.2, 'song');
  ['青', '年', '號'].forEach((sign, i) => pen.text(sign, p(80.5), 17.1 - i * 1.9, 1.15, GOLD, undefined, 'wei'));
  pen.fill(p(89.6), p(88.8), 14.3, 15.9, '#c9ac57');
}

function cab(kit: Car, livery: Livery): void {
  const [rear, front, low, high] = [at(94.14), at(78.52), 12.32, 23.96];
  const [long, middle] = [front - rear, (front + rear) / 2];
  bothSides(long, low, high, 20, (pen) => cabSide(pen, livery)).forEach((drawing, far) => {
    kit.paste(drawing, new THREE.PlaneGeometry(long, high - low).rotateY(far * Math.PI).translate(middle, (low + high) / 2, far ? -CAB : CAB));
  });
  kit.add(IRON, box(long - 0.02, high - low, CAB * 2 - 0.06, middle, (low + high) / 2, 0));
  const arch = Array.from({ length: 25 }, (_, i): Point => {
    const z = ROOF.half * Math.cos((Math.PI * i) / 24);
    return [z, roofAt(ROOF, z)];
  });
  kit.add(IRON, skin(arch, at(94.8), at(78.2)), prism(arch.map(([z, y]) => [z * 0.995, y - 0.16]), at(94.7), at(78.3)));
  // air gets out under a raised lid, and through two round openings with caps
  kit.add(IRON, box(5.4, 0.6, 6.2, at(83.1), 28.3, 0), box(5.8, 0.24, 6.8, at(83.1), 28.98, 0));
  for (const d of [80.7, 83.1, 85.5]) kit.add(IRON, box(0.4, 0.4, 6.2, at(d), 28.7, 0));
  for (const [d, r] of [[87.4, 1], [92, 1.55]]) kit.add(IRON, lathed([[r * 0.8, 28], [r * 0.8, 28.6], [r, 28.62], [r, 28.72], [r * 0.6, 28.95], [0, 29]], at(d), 0, 26));
  for (const side of SIDES) {
    kit.add(IRON, bar([at(79.7), 27.15, side * 6.5], [at(91.1), 27.15, side * 6.5], 0.24));
    for (const d of [80.9, 89.4]) kit.add(IRON, box(0.8, 1.1, 0.24, at(d), 26.5, side * 6.5));
    kit.add(IRON, slabUp([[at(76.9), 24.3], [at(78.6), 24.75], [at(78.6), 24.95], [at(76.9), 24.5]], 1.6, side * 8)); // a roof over the front window
    const step = ([d, y, z]: Spot): Spot => [at(d), y, side * z];
    // hand rails at the door and at the corner, and the ladder, which stands out at its foot
    kit.add(decked(livery) ? CHALK : IRON, ...pipe(0.3, step([90, 19.6, 10]), step([90, 19.8, 10.3]), step([90, 7, 10.3]), step([90, 6.6, 9.9])), ...pipe(0.3, step([93.9, 19.6, 10]), step([93.9, 19.8, 10.3]), step([93.9, 6, 10.3])));
    kit.add(IRON, bar(step([78.35, 15.35, 9.7]), step([78.35, 23.4, 9.7]), 0.26));
    for (const d of [90.4, 93.4]) kit.add(IRON, bar(step([d, 12.3, 8.7]), step([d, 2.1, 10.05]), 0.34));
    for (let i = 0; i < 5; i++) kit.add(IRON, box(3, 0.22, 1, at(91.9), 2.3 + i * 2.1, side * (10 - i * 0.27)));
    // the injector, and its pipes along the ash pan and under the floor
    const [z, x] = [side * 8.6, at(87.4)];
    kit.add(IRON, rod(0.62, 3, 'y', x, 5.6, z, 14), rod(0.78, 0.4, 'y', x, 4.4, z, 14), rod(0.78, 0.4, 'y', x, 6.9, z, 14), rod(0.34, 3, 'y', x, 2.8, z, 10), rod(0.3, 5, 'y', at(88.6), 9.4, z, 8), rod(0.4, 2, 'x', at(88.4), 5.9, z, 10));
    kit.add(IRON, ...pipe(0.55, [at(86.6), 6.9, z], [at(85.8), 8, z], [at(84.4), 8.7, z], [at(65), 6.75, z], [at(63.4), 7.4, side * 8.2], [at(61.6), 12.4, side * 7.4], [at(60.2), 14.9, side * 7.2], [at(59.6), 16.5, side * 7.2]));
    for (const y of [11.9, 11.2]) kit.add(IRON, ...pipe(0.34, [at(85.6), y - 0.6, side * 9.4], [at(84.8), y, side * 9.4], [at(75.6), y, side * 9.4], [at(74.2), y + 1.4, side * 9]));
  }
  lookouts(kit, front + 0.05, [7.35, 9.55], [17.9, 22.9]);
  kit.add(M.dark, box(2, 13, 14, at(95.3), 19, 0), box(1.6, 0.4, 12, at(95.2), 12.6, 0));
}

// ---------------------------------------------------------------------------

export function qj(livery: Livery): THREE.Group {
  const kit = new Car();
  boiler(kit, livery);
  casing(kit, livery);
  mountings(kit, livery);
  plumbing(kit);
  if (decked(livery)) finery(kit);
  boards(kit);
  cylinders(kit, livery);
  frame(kit);
  gearLamps(kit);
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
const aft = (d: number): number => 134.4 - d;

/** Half its width, its two ends, and the upper edge of its flanks, which steps down behind the coal. */
const [TANK, HEAD, TAIL] = [9.6, 97.2, 167.5];
const RIM: Point[] = [[HEAD, 24.5], [137, 24.5], [138.5, 24.1], [139.7, 23.3], [140.8, 22.6], [142.2, 22.32], [TAIL, 22.3]].map(([d, y]) => [aft(d), y]);

function tenderSide(pen: SidePen, livery: Livery): void {
  const p = (d: number): number => TAIL - d; // from its rear edge forwards
  pen.fill(0, pen.width, pen.low, pen.high, BLACK);
  const [x, y] = decked(livery) ? [101.5, 10.35] : [101.6, 13];
  pen.text('水箱容积50千升', p(x), y, 0.5, WHITE, 3, 'hei');
  pen.text('煤装载重量21.5吨', p(x), y - 0.85, 0.5, WHITE, 3, 'hei');
  if (!decked(livery)) {
    pen.seam(p(102.7), p(98.2), 8.7, 11.7, '#2a2b2c', 0.14);
    badge(pen, p(133.2), 16.65, 1.2, WHITE);
    return;
  }
  // three million kilometres without an accident
  const words: [string, number][] = [['安', 101.6], ['全', 104.9], ['走', 108.2], ['行', 111.6], ['3', 114.3], ['0', 116.1], ['0', 117.9], ['万', 120.6], ['公', 123.9], ['里', 127.2]];
  for (const [sign, d] of words) {
    const middle = pen.far ? d : 228.8 - d;
    pen.text(sign, p(middle), 16.4, /\d/.test(sign) ? 3 : 2.5, WHITE, /\d/.test(sign) ? 1.15 : 2.2, 'hei');
  }
  // the badge of the youth league, a flag over a wreath, and the plate of the depot
  const b = pen.far ? 133.1 : 97.8;
  pen.disc(p(b), 16.1, 1.7, GOLD);
  pen.disc(p(b), 16.1, 1.2, '#c0564a');
  const w = pen.far ? 1 : -1;
  pen.poly([[b - 1.9 * w, 18.3], [b + 1.5 * w, 18.3], [b + 1.9 * w, 16.5], [b - 1.4 * w, 16.6]].map(([d, h]) => [p(d), h]), RED);
  const plateAt = pen.far ? 133.05 : 101.5 + 6;
  pen.fill(p(plateAt) - 2.75, p(plateAt) + 2.75, 9.05, 10.85, WHITE);
  pen.fill(p(plateAt) - 2.62, p(plateAt) + 2.62, 9.18, 10.72, RED);
  pen.text((livery.depot ?? '').replace(/^(..)(..)$/, '$1 $2'), p(plateAt), 9.95, 1.05, GOLD, 4.6, 'hei');
}

/** Tank, bunker, and what stands on them. */
function bunker(kit: Car, livery: Livery): void {
  const flank: Point[] = [[aft(TAIL), 8.6], [aft(HEAD), 8.6], ...RIM];
  bothSides(TAIL - HEAD, 8.6, 24.5, 14, (pen) => tenderSide(pen, livery)).forEach((drawing, far) => {
    papered(kit, drawing, flank, [aft(TAIL), aft(HEAD), 8.6, 24.5], far ? -TANK : TANK);
  });
  const [long, middle] = [TAIL - HEAD, aft((HEAD + TAIL) / 2)];
  kit.add(IRON, box(long, 13.6, TANK * 2 - 0.04, middle, 15.42, 0), box(0.3, 2.2, TANK * 2 - 0.2, aft(139.4), 23.2, 0));
  for (const side of SIDES) {
    kit.add(IRON, slabUp(flank, 0.13, side * (TANK - 0.15)), ...strip(RIM, 0.3, side * (TANK - 0.3), side * (TANK + 0.1)));
    if (decked(livery)) kit.add(CHALK, box(35.4, 0.2, 0.3, aft(118.9), 24.7, side * (TANK - 0.02)), box(long, 0.26, 0.1, middle, 8.5, side * (TANK - 0.02)));
  }
  // the hood in front reaches as high as the roof of the cab
  const hood: Shape = { half: TANK - 0.03, bottom: 22, gutter: 24.4, rise: 3.6, flat: 2.2 };
  const arch = Array.from({ length: 25 }, (_, i): Point => {
    const z = hood.half * Math.cos((Math.PI * i) / 24);
    return [z, roofAt(hood, z)];
  });
  kit.add(IRON, prism([...arch, [-hood.half, 22], [hood.half, 22]], aft(101.2), aft(HEAD)), skin(arch.map(([z, y]) => [z * 1.01, y + 0.1]), aft(101.5), aft(HEAD - 0.1)));
  // the coal is heaped up behind it and slopes down to the back and to both sides
  const ridge: Point[] = [[101, 28.3], [106, 28.9], [113, 28.9], [121, 28.2], [129, 27.1], [140, 24.6]];
  coal(kit, aft(137), aft(102.8), 7.6, (x, z) => {
    const i = Math.max(ridge.findIndex(([d]) => d >= 134.4 - x), 1);
    const [[d0, y0], [d1, y1]] = [ridge[i - 1], ridge[i]];
    const top = y0 + ((y1 - y0) * (134.4 - x - d0)) / (d1 - d0);
    return top - (top - 24) * Math.abs(z / 9.3) ** 2.6;
  });
  // tool box, and the lids over the water
  kit.add(IRON, box(12, 1.9, 7, aft(148), 23.2, 3.6), box(12.3, 0.2, 7.3, aft(148), 24.2, 3.6));
  for (const d of [158.4, 164]) kit.add(IRON, manhole(aft(d), 22.2));
}

function underframe(kit: Car): void {
  const [front, rear] = [96.4, 168.5];
  const middle = aft((front + rear) / 2);
  kit.add(M.dark, box(72, 1.2, 17.6, middle, 7.7, 0), box(60, 1.6, 4, middle, 6.4, 0));
  for (const side of SIDES) {
    kit.add(SCARLET, box(rear - front, 1.5, 0.3, middle, 7.65, side * 9.25), box(rear - front, 0.16, 0.7, middle, 6.92, side * 9.35), box(rear - front, 0.16, 0.7, middle, 8.38, side * 9.35));
    // the brake's cylinder, and steps at both ends
    kit.add(M.dark, rod(1.05, 4.4, 'x', aft(105.6), 7.1, side * 8.4, 16), rod(1.25, 0.4, 'x', aft(103.6), 7.1, side * 8.4, 16), rod(0.9, 7, 'x', aft(133.6), 5.6, side * 6.2, 14), ...[-2.2, 2.2].map((d) => box(0.5, 1.4, 1.5, aft(133.6) + d, 6.5, side * 6.2)));
    for (const [d, foot] of [[98.4, 2.3], [101, 2.3], [165.5, 2.6], [167.9, 2.6]]) kit.add(IRON, box(0.3, 8.3 - foot, 0.3, aft(d), (8.3 + foot) / 2, side * 9.5));
    for (const [d, y] of [[99.7, 2.4], [99.7, 4.5], [166.7, 2.7], [166.7, 4.8]]) kit.add(IRON, box(2.7, 0.2, 1.2, aft(d), y, side * 9.3));
  }
  kit.add(SCARLET, box(0.5, 1.6, 19, aft(front + 0.2), 7.6, 0), box(0.7, 2.4, 19.2, aft(rear + 0.1), 7.35, 0));
  buckeye(kit, aft(172.35), 5.6, -1, aft(rear + 0.6));
}

function qjTender(livery: Livery): Car {
  const kit = new Car();
  bunker(kit, livery);
  underframe(kit);
  tenderEnd(kit, aft(TAIL), 22.22, [aft(169), 7.5]);
  return kit;
}

// ---------------------------------------------------------------------------

const DISC = [WHITE, '#5a564f', RED] as const;

/** The axle under the firebox, in a frame outside its wheels that rises over the axle box in an arch. */
function trailing(kit: Assembly): void {
  const profile: Point[] = [[11.6, 1.1], [11.6, 2.75], [5.2, 2.95], [4, 3.3], [3.4, 4.1], [3.1, 5.5], [2.6, 6.35], [1.9, 6.9], [1, 7.17], [-1, 7.17], [-1.9, 6.9], [-2.65, 6.45], [-3.2, 5.65], [-3.6, 4.3], [-4.1, 3.15], [-4.6, 2.85], [-5.3, 3.25], [-7, 3.4], [-7, 1.25]];
  const hole: Point[] = [[-1.5, 1.7], [-1.5, 4.8], [-1, 5.3], [1, 5.3], [1.5, 4.8], [1.5, 1.7]];
  for (const side of SIDES) {
    const z = side * 7.2;
    kit.add(M.dark, pierced(profile, [hole], 0.4, z));
    kit.add(M.dark, box(2.1, 3.3, 1.2, 0, 3.2, z), box(1.5, 1.6, 0.4, 0, 3.7, side * 7.9), rod(0.48, 0.95, 'z', -2.3, 2.3, z, 12), rod(0.48, 0.95, 'z', 3.1, 2.3, z, 12), rod(0.6, 0.9, 'z', -5.7, 4.1, z, 12));
  }
  kit.add(M.dark, box(1.2, 1, 14, 9, 1.9, 0), box(1.2, 1, 14, -6.6, 2.8, 0));
}

/** Three axles under one plate on either side, each axle box between two coil springs. */
function sixWheels(kit: Assembly): void {
  for (const side of SIDES) {
    const z = side * 7;
    kit.add(M.dark, slabUp([[-12.7, 5.95], [-12.7, 5.2], [-11.8, 4.9], [13.8, 4.9], [14.8, 5.4], [14.8, 5.95]], 0.6, z));
    for (const x of [9.375, 0, -9.375]) {
      kit.add(M.dark, box(2.4, 2.5, 1.4, x, 3.1, z), rod(1.08, 0.5, 'z', x, 3.05, side * 7.85, 18), rod(0.6, 0.2, 'z', x, 3.05, side * 8.15, 12));
      for (const dx of [-2, 2]) {
        kit.add(M.dark, rod(0.55, 2.8, 'y', x + dx, 3.5, z, 12), rod(0.3, 0.5, 'y', x + dx, 6.1, z, 8), box(1.6, 0.3, 1.4, x + dx, 2, z));
        for (const y of [2.5, 3.05, 3.6, 4.15, 4.7]) kit.add(M.dark, rod(0.74, 0.24, 'y', x + dx, y, z, 12));
      }
    }
  }
  kit.add(M.dark, box(3, 1.4, 13.4, 0, 5.3, 0));
}

const LEADING: BogieStyle = { base: 0, wheel: 2.87, frame: 'none', wheels: DISC, holes: 9 };
const TRAILING: BogieStyle = { base: 0, wheel: 3.5, frame: 'none', wheels: DISC, own: trailing };
const SIX: BogieStyle = { base: 18.75, wheel: 2.87, frame: 'none', axles: [9.375, 0, -9.375], wheels: [WHITE, '#5a564f', '#8d877c'], own: sixWheels };

export const QJ: Stock = {
  body: (kind, livery) => (kind === 'engine' ? qj(livery) : qjTender(livery).body()),
  trucks: (kind) => (kind === 'engine' ? [null, null, LEADING, TRAILING] : [SIX, SIX]),
  ...driven(WORKS),
  stacks: steam([at(7.87), 29.8, 0], (Math.PI / 2) * WORKS.wheel, [at(4), 2, 8]),
};
