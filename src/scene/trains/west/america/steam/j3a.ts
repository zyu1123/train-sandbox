import type * as THREE from 'three';
import type { Livery } from '../../../../../data/trains';
import { type Assembly, bar, box, rod } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type BogieStyle, Car, M, type SidePen, bothSides, loft, slabUp, tapered } from '../../../kit';
import { driven } from '../../../rods';
import { type Stock, steam } from '../../../stock';
import { DARK, type Point, SIDES, type Spot, type Works, belt, cladding, drape, drawn, fitRods, lathed, over, papered, pierced, pipe, stick, strip, turned } from '../../../china/engines';
import { COACHES_J3A, truckJ3a } from './j3a-coaches';
import { front } from './j3a-front';
import { COAT, LIGHT, SEAM } from './j3a-look';
import { roundEnd } from './j3a-observation';
import { TENDER_J3A, j3aTender } from './j3a-tender';

/**
 * J-3a, the grey engine with the bullet nose that Henry Dreyfuss drew for the train between New York and Chicago in 1938. None of the ten is left:
 * this is measured with cameras fitted at once to five photographs of them. It is one of the last five, whose drivers are discs with a few
 * round holes.
 */

/** Places along the engine are distances back from a plane 2.1 mm ahead of its apron: this is where that is in its own frame. */
const at = (d: number): number => 52.75 - d;

/** The height of the boiler's axis, the radius of its casing, and that of the wider part in front of the cab. */
const AXIS = 19.5;
const CASING = 6.85;
const WIDER = { r: 7.6, from: 84.4 };
const CAB = 92.2;
const REAR = 103;
/** Half the width over skirts and cab. */
const HALF = 9.95;

const WORKS: Works = {
  wheel: 6.27, // 79 inches across
  axles: [at(37.9), at(51.2), at(64.6)],
  main: 1,
  crank: 2.3,
  rod: 18.5,
  bore: 6.55,
  cylinder: [at(25.2), at(18.8)],
  slide: 8.35,
  low: 4.75,
  link: [at(40.5), 12.6],
  eccentric: 10.75,
  spindle: [at(28.6), 10.7],
  reach: { foot: 3.9, back: 1.7, trail: 1.62, union: [4, -0.1], out: { wheel: 5.1, coupling: 6.4, main: 7.25, cross: 7.25, eccentric: 8.2, link: 8.3, lever: 8.7 } },
  cuts: [
    { angle: 52, at: 3.95, long: 2, wide: 2 },
    { angle: 122, at: 3, long: 1.45, wide: 1.45 },
    { angle: 226, at: 3.4, long: 2, wide: 2 },
    { angle: 294, at: 4, long: 1.9, wide: 1.9 },
  ],
  weights: [5.32, 5.32],
  hub: 1.3,
  bars: { coupling: { high: 1.3, channel: 0.6, eye: 1.45 }, main: { high: 1.6, channel: 0.9, eye: 1.6 } },
  joints: { at: [at(53.4)], size: 0.8 },
  colours: { disc: '#c9ccc8', tyre: '#dcdcd5', hub: '#a4a8a6', rods: '#c9cac3', groove: '#999d9b' },
};

// ---------------------------------------------------------------------------
// Boiler and casing

/** The casing seen from behind: round above the axis, and straight down below it. */
const arch = (r: number, foot: number): Point[] => [[r, foot], ...Array.from({ length: 37 }, (_, i): Point => { const a = (Math.PI * i) / 36; return [r * Math.cos(a), AXIS + r * Math.sin(a)]; }), [-r, foot]];

function boiler(kit: Car): void {
  kit.add(COAT.light, turned([[6.6, at(13.45)], [CASING, at(13.6)], [CASING, at(15.9)]], AXIS, 0, 56), drawn(arch(CASING, 16.2), at(WIDER.from), at(15.8)), drawn(arch(WIDER.r, 16.2), at(CAB), at(WIDER.from)));
  for (const d of [27.6, 50.4, 67]) kit.add(COAT.seam, rod(CASING + 0.03, 0.14, 'x', at(d), AXIS, 0, 56));
  kit.add(DARK, box(70, 5, 9, at(51), 14, 0), box(18, 8, 13, at(92), 13, 0));
}

/**
 * The casing on top, in which chimney, domes and pipes are hidden: half its width and its crown along it. In front it begins like a wedge behind
 * the fin, with an opening for air in either flank.
 */
const HUMP: [d: number, half: number, crown: number][] = [[13.9, 0.4, 28.72], [15, 1, 28.77], [17.9, 2.6, 28.8], [19.4, 2.84, 28.8], [22, 2.9, 28.8], [75, 2.9, 28.8], [84, 2.9, 28.5], [94.4, 2.8, 28.35], [96.2, 2, 28.1]];
const PROFILE: Point[] = [[1, -3.7], [0.995, -2.2], [0.95, -1.4], [0.82, -0.72], [0.55, -0.22], [0.25, -0.03], [0, 0]];

function casing(kit: Car): void {
  const row = ([d, half, crown]: (typeof HUMP)[number], more = 0): Spot[] => {
    const right = PROFILE.map(([z, y]): Spot => [at(d), crown + y + more, half * z + more]);
    return [...right, ...right.slice(0, -1).reverse().map(([x, y, z]): Spot => [x, y, -z])];
  };
  kit.add(COAT.light, loft([...HUMP].reverse().map((one) => row(one)), 0.5));
  kit.add(DARK, rod(1.25, 0.5, 'y', at(19.4), 28.62, 0, 24));
  // joints between its sheets, and the lugs that hold them down
  for (const d of [21.5, 31.8, 41.5, 50.2, 62, 72, 80]) {
    const crown = d < 75 ? 28.8 : 28.62;
    kit.add(COAT.seam, loft([row([d + 0.07, 2.9, crown], 0.03), row([d - 0.07, 2.9, crown], 0.03)]));
    for (const side of SIDES) kit.add(COAT.dark, box(0.5, 0.75, 0.34, at(d), 26.1, side * 3));
  }
  // the openings behind the fin with seven slats in each
  for (const side of SIDES) {
    const spot = (d: number, h: number, off: number): Spot => [at(d) + off * 0.5, h, side * (0.4 + ((d - 13.9) * 2.2) / 4 + off)];
    const [low, high] = [(d: number) => 26.6 - (d - 14.2) * 0.14, (d: number) => 27.7 - (d - 14.2) * 0.06];
    const hole = [spot(17.7, low(17.7), 0.06), spot(14.3, low(14.3), 0.06), spot(14.3, high(14.3), 0.06), spot(17.7, high(17.7), 0.06)];
    kit.add(DARK, drape(side > 0 ? hole.reverse() : hole));
    for (let i = 0; i < 8; i++) {
      const d = 14.3 + (i * 3.4) / 7;
      kit.add(COAT.rail, bar(spot(d, low(d), 0.07), spot(d, high(d), 0.07), 0.11));
    }
  }
}

function pipes(kit: Car): void {
  const { on } = cladding(AXIS, CASING);
  // on the right the steam to the injector and a thinner one over it
  kit.add(COAT.light, ...pipe(0.5, [at(37), 19.2, 7.35], [at(47), 19.4, 7.4], [at(79), 19.3, 7.4], [at(83.4), 20.1, 7.5], [at(85.2), 20.2, 8]));
  kit.add(COAT.deep, rod(0.46, 1.6, 'x', at(37), 19.2, 7.35, 12), rod(0.3, 1.6, 'z', at(37.6), 19.2, 7.6, 10), rod(0.5, 0.24, 'z', at(37.6), 19.2, 8.4, 12));
  kit.add(COAT.light, ...pipe(0.24, [at(39.5), 21.3, 6.75], [at(66), 21.3, 6.75], [at(67), 22, 6.5]));
  kit.add(COAT.light, ...pipe(0.4, [at(19.5), 17.8, 7.1], [at(26), 17.8, 7.1], [at(27), 18.4, 7.1], [at(27), 19.6, 7.1]));
  // on the left the wide pipe from the heater, which comes down over the shoulder and runs back to its valve
  kit.add(COAT.light, ...pipe(0.72, [at(15.4), 24.6, -5.2], [at(15.9), 24.4, -5.9], [at(17), 22.3, -6.7], [at(18.3), 20.2, -7.1], [at(20), 19.5, -7.15], [at(38.4), 19.3, -7.15]));
  kit.add(COAT.deep, rod(0.55, 1.8, 'x', at(38.6), 19.3, -7.2, 12), rod(0.36, 1.7, 'z', at(38.6), 19.3, -7.5, 10), rod(0.6, 0.24, 'z', at(38.6), 19.3, -8.4, 12));
  for (const [side, places] of [[1, [48, 60, 72]], [-1, [24, 32]]] as const) for (const d of places) kit.add(COAT.deep, box(0.4, 0.3, 1, at(d), 19.35, side * 7.1));
  const thin = (thick: number, ...points: Point[]): void => { kit.add(COAT.deep, ...pipe(thick, ...points.map(([d, h]) => on(at(d), h, -1, 0.3)))); };
  thin(0.34, [17.2, 24], [36, 23.9]);
  thin(0.34, [25.2, 24], [25.4, 21.4], [28.6, 21]);
  thin(0.3, [31.5, 24], [31.7, 23.2]);
  for (const [d, h] of [[24.6, 24], [31.5, 24], [25.3, 22.4]]) kit.add(COAT.deep, rod(0.42, 0.9, 'z', ...on(at(d), h, -1, 0.3), 10));
  // small plates riveted to the side
  for (const [d, h] of [[27.4, 20.9], [30, 20.7]]) kit.add(COAT.seam, box(1.5, 1.4, 0.1, at(d), h, Math.sqrt(CASING ** 2 - (h - AXIS) ** 2) + 0.02));
}

/** The board along the boiler from the ladder to the skirt, whose bright edge can be seen from afar. */
function boards(kit: Car): void {
  for (const side of SIDES) {
    const plan = [[15.5, 6.6], [15.5, 9.05], [16, 9.2], [49, 9.7], [49, 6.6]].map(([d, a]): Point => [at(d), side * a]);
    kit.add(COAT.light, tapered(plan, plan, 16.62, 17.08));
    kit.add(COAT.rail, bar([at(15.9), 16.86, side * 9.2], [at(48.8), 16.86, side * 9.7], 0.3));
  }
}

// ---------------------------------------------------------------------------
// Skirts and cab

const EAVES = 22.9;
const UPPER = 16.85;
/** Where the flat side begins behind the bend at its front end, and its outline from there: under the skirt, over the wheel, and up along the cab. */
const FLAT = 50;
const SKIRT: Point[] = ([[FLAT, 13.4], [64, 13.4], [65.6, 13.15], [67, 12.55], [68.2, 11.75], [69.3, 10.7], [70.3, 9.5], [71.1, 7.9], [REAR, 11.4], [REAR, EAVES], [CAB, EAVES], [CAB, UPPER], [FLAT, UPPER]] as Point[]).map(([d, h]) => [at(d), h]);

function skirtSide(pen: SidePen, livery: Livery): void {
  const p = (d: number): number => REAR - d; // from the rear edge forwards
  const frame = '#4c5052';
  pen.fill(0, pen.width, pen.low, pen.high, LIGHT);
  for (const d of [77.6, 85]) pen.line([[p(d), 7], [p(d), UPPER]], 0.1, SEAM);
  pen.line([[p(CAB), 9], [p(CAB), UPPER]], 0.1, SEAM);
  // two sashes that slide past each other, each with three panes over three
  for (const [d0, d1] of [[95, 98.3], [98.6, 101.9]]) {
    pen.pane(p(d1), p(d0), 17.2, 21.3, 0.12, frame, 0.18);
    pen.fill(p(d1), p(d0), 19.2, 19.34, frame);
    pen.fill(p((d0 + d1) / 2 + 0.07), p((d0 + d1) / 2 - 0.07), 17.2, 21.3, frame);
  }
  pen.fill(p(102.3), p(94.6), 16.6, 16.85, SEAM);
  pen.text(`${livery.number}`, p(98), 14.9, 1.15, '#eeeee7', 4, 'latin');
  pen.fill(p(102.6), p(91), 13.42, 13.58, '#54585a');
}

/** Half the roof of the cab, from its eaves up to the crown. */
const VAULT: Point[] = [[HALF, EAVES], [9.75, 23.2], [9.1, 23.95], [7.7, 25], [6, 25.95], [4, 26.95], [2, 27.75], [0, 28.05]];
const roofed = (foot: number, less = 0): Point[] => {
  const right: Point[] = [[HALF - less, foot], ...VAULT.map(([z, y]): Point => [z * (1 - less / HALF), y - less * 0.6])];
  return [...right, ...right.slice(0, -1).reverse().map(([z, y]): Point => [-z, y])];
};

function skirts(kit: Car, livery: Livery): void {
  const area: [number, number, number, number] = [at(REAR), at(FLAT), 7.9, EAVES];
  bothSides(REAR - FLAT, 7.9, EAVES, 14, (pen) => skirtSide(pen, livery)).forEach((drawing, far) => papered(kit, drawing, SKIRT, area, far ? -HALF : HALF));
  for (const side of SIDES) {
    kit.add(COAT.light, pierced(SKIRT, [], 0.1, side * (HALF - 0.13)));
    // at its front end it is bent inwards round an upright line
    const bend = Array.from({ length: 6 }, (_, i): Point => { const a = (Math.PI / 2) * (i / 5); return [at(FLAT - 1.3 * Math.sin(a)), HALF - 1.3 * (1 - Math.cos(a))]; });
    const rows = [13.4, UPPER].map((h) => [...bend.map(([x, z]): Spot => [x, h, side * z]), [at(48.7), h, side * 6.7] as Spot]);
    kit.add(COAT.light, loft(side > 0 ? rows.map((row) => row.reverse()) : rows));
    const lid = [...bend, [at(48.7), 6.7] as Point, [at(FLAT + 0.1), 6.7] as Point].map(([x, z]): Point => [x, side * z]);
    kit.add(COAT.light, tapered(lid, lid, UPPER - 0.2, UPPER), ...strip([[at(FLAT), UPPER - 0.1], [at(CAB), UPPER - 0.1]], 0.2, side * 6.7, side * (HALF - 0.05)));
  }
}

function cab(kit: Car): void {
  const middle = at((CAB + REAR) / 2);
  const long = REAR - CAB;
  kit.add(COAT.light, drawn(roofed(UPPER), at(CAB + 0.24), at(CAB)));
  // the roof, with a lid over the opening for fresh air
  const vault = roofed(EAVES).slice(1, -1);
  kit.add(COAT.light, loft([REAR + 1, CAB].map((d) => vault.map(([z, y]): Spot => [at(d), y, z])), 0.5));
  kit.add(COAT.light, box(4.2, 0.6, 5.4, at(99.2), 28, 0));
  kit.add(DARK, drawn(roofed(UPPER, 0.25), at(REAR - 0.1), at(CAB + 0.2)), box(long - 0.6, 5.4, 2 * HALF - 0.8, middle, 14.2, 0));
  // a black hood goes on from it over the gap to the tender
  const hood = roofed(21.7, -0.08);
  const under = [...hood].reverse().map(([z, y]): Point => [z * 0.965, y > 22 ? y - 0.35 : y]);
  kit.add(COAT.dark, drawn([...hood, ...under], at(REAR + 3.5), at(REAR + 0.9)));
  for (const side of SIDES) {
    // the window in its front wall beside the boiler
    kit.add(COAT.dark, box(0.2, 3.1, 1.7, at(CAB) + 0.05, 18.95, side * 8.7));
    kit.add(M.grille, box(0.2, 2.7, 1.3, at(CAB) + 0.09, 18.95, side * 8.7));
    // hand rails at the door, and the steps under it
    kit.add(COAT.rail, ...pipe(0.22, ...over(side, [at(102.6), 21.6, 9.9], [at(102.6), 21.4, 10.3], [at(102.6), 12.4, 10.3], [at(102.6), 12.2, 9.9])));
    for (const d of [100.4, 103.4]) kit.add(COAT.dark, bar([at(d), 12.4, side * 8.9], [at(d), 3, side * 9.1], 0.3));
    for (const h of [3.1, 5.2, 7.3, 9.4]) kit.add(COAT.dark, box(3.2, 0.22, 1, at(101.9), h, side * 9));
    // the pipes under it, and a bright reservoir
    kit.add(COAT.bright, rod(0.55, 2.2, 'y', at(96.6), 9.5, side * 8.5, 14));
    kit.add(COAT.deep, ...pipe(0.44, ...over(side, [at(98.4), 3.4, 8.2], [at(98.2), 7.2, 8.5], [at(97.4), 7.8, 8.6], [at(88), 8.2, 8.6], [at(86.4), 9.6, 8.6])), ...pipe(0.4, ...over(side, [at(84.6), 6.9, 8.5], [at(74.4), 7, 8.5], [at(72.6), 7.6, 8.3], [at(72), 9.6, 8.2])));
    kit.add(COAT.dark, bar([at(96.6), 8.6, side * 8.5], [at(96.6), 12.4, side * 8.5], 0.3), bar([at(80), 7, side * 8.5], [at(80), 10.4, side * 5.8], 0.24));
  }
}

// ---------------------------------------------------------------------------
// What is under the boiler

function cylinders(kit: Car): void {
  const [bore, chest] = [WORKS.bore, 10.7];
  for (const side of SIDES) {
    const wrap = belt([7.1, bore, 2.15], [7.6, chest, 1.6]).map(([z, y]): Point => [side * z, y]);
    kit.add(COAT.deep, drawn(wrap, at(25), at(18.7)));
    // covers of brushed aluminium in front, and a bright ring behind the valve
    kit.add(COAT.bright, turned([[0, at(17.4)], [1.2, at(17.5)], [1.9, at(17.8)], [2.2, at(18.2)], [2.25, at(18.8)]], bore, side * 7.1, 36), turned([[0, at(16.4)], [0.9, at(16.46)], [1.4, at(16.7)], [1.62, at(17.1)], [1.65, at(18.8)]], chest, side * 7.6, 32));
    kit.add(COAT.bright, rod(1.68, 0.5, 'x', at(25.2), chest, side * 7.6, 28), rod(1, 0.9, 'x', at(25.8), chest, side * 7.6, 20));
    kit.add(COAT.dark, rod(1.7, 0.5, 'x', at(25.2), bore, side * 7.1, 24), rod(0.7, 1.3, 'x', at(25.8), bore, side * 7.1, 14));
    // the pots on top of it, of which the larger one has a flat lid
    kit.add(COAT.deep, lathed([[0.95, 11.6], [0.95, 12.7], [1.25, 13.4], [1.25, 14.9], [1.42, 14.95], [1.42, 15.25], [0, 15.25]], at(20), side * 7.3, 20), lathed([[0.6, 11.6], [0.6, 13], [0.75, 13.3], [0.72, 14], [0.4, 14.4], [0, 14.5]], at(23.2), side * 7.4, 16));
    kit.add(COAT.dark, stick([at(21.6), 11, side * 6.2], [at(21.6), 16.8, side * 5.4], 1.3, 18));
    // the two bars between which the crosshead slides, on their bearing at the rear
    for (const h of [WORKS.slide, WORKS.low!]) kit.add(M.bright, box(9.6, 0.7, 1.16, at(30.2), h, side * 7.25));
    kit.add(M.dark, box(0.7, 5.2, 1.6, at(35.2), 6.7, side * 6.7), box(9.8, 0.4, 1.2, at(30.2), WORKS.slide + 0.5, side * 6.7), box(1, 4.4, 1.4, at(25.6), WORKS.bore, side * 6.7));
    gearFrame(kit, side);
    // the cocks under it
    kit.add(M.dark, ...[19.4, 21.8, 24.4].map((d) => rod(0.26, 1.2, 'y', at(d), 4, side * 7.1, 8)), bar([at(19), 3.5, side * 7.1], [at(24.8), 3.5, side * 7.1], 0.22));
  }
  // a reservoir on the left, over the valve gear
  kit.add(COAT.deep, rod(0.62, 7, 'x', at(30.8), 14.8, -7.9, 16), box(0.5, 2.4, 0.5, at(28.6), 15.7, -7.6), box(0.5, 2.4, 0.5, at(34.4), 15.7, -7.6));
  // and pipes behind the pots on the right
  kit.add(COAT.deep, ...pipe(0.34, [at(25.4), 12.8, 8.2], [at(27.4), 14.6, 8.4], [at(30.6), 14.4, 8.2], [at(31.8), 16.6, 7.8]), ...pipe(0.3, [at(24.4), 15.2, 7.6], [at(29.4), 15.4, 7.8], [at(29.4), 12.2, 7.9]), rod(0.6, 1.5, 'x', at(28), 13.6, 8, 12));
}

/** The plate in which the valve gear hangs, with an arched opening, and the shaft over the arms behind it. */
function gearFrame(kit: Car, side: 1 | -1): void {
  const frame: Point[] = [[33.6, 10.4], [33.6, 14.1], [36.4, 14.7], [37.5, 15.3], [38.3, 14.8], [39.6, 13.9], [39.6, 11.2], [38.9, 11.2], [38.6, 12.3], [37.2, 13], [35.4, 12.8], [34.5, 11.8], [34.3, 10.4]].map(([d, h]): Point => [at(d), h]);
  kit.add(COAT.deep, pierced(frame, [], 0.24, side * 8.95));
  kit.add(COAT.deep, box(0.8, 3.8, 0.5, at(42), 13, side * 8.95), box(0.6, 4.4, 0.5, at(43.8), 13.3, side * 8.9), rod(0.3, 5.6, 'x', at(41.4), 15.5, side * 8.9, 10), box(3.6, 0.6, 0.44, at(40.8), 12.6, side * 8.98));
  for (const d of [34.1, 38, 43.8]) kit.add(COAT.dark, box(0.7, 0.8, 5, at(d), 14.4, side * 6.4));
}

function frame(kit: Car): void {
  for (const side of SIDES) kit.add(M.dark, box(58, 3.2, 0.9, at(46), 7.6, side * 3.3));
  kit.add(M.dark, box(84, 0.8, 7.4, at(58), 9.6, 0), box(9, 9.6, 9.6, at(21.8), 9.6, 0), box(16, 2.6, 12, at(80.4), 10.6, 0), box(11, 3.4, 12, at(96.4), 10.2, 0), box(5, 3.4, 7, at(14.4), 8.2, 0));
  for (const x of WORKS.axles) {
    kit.add(M.dark, rod(0.8, 9.4, 'z', x, WORKS.wheel, 0, 12));
    // the hangers of the brake between the wheels
    for (const side of SIDES) kit.add(M.dark, slabUp([[x - 6.5, 9.6], [x - 7.1, 9.6], [x - 7, 1.6], [x - 6.4, 1.6]], 0.28, side * 5.4), box(0.7, 2.4, 0.9, x - 6, 4.2, side * 5.2));
  }
}

// ---------------------------------------------------------------------------
// The trucks

const [SMALL, LARGE] = [2.86, 4.05];
const PAINT = ['#d3d4cd', '#a9adab', '#878c8b'] as const;
const DULL = ['#b3b6b3', '#6e7374', '#85898a'] as const;

/** Under the front, its frame hidden between the wheels. */
const LEADING: BogieStyle = {
  base: 14.2,
  wheel: SMALL,
  frame: 'none',
  wheels: PAINT,
  own(kit: Assembly) {
    for (const side of SIDES) kit.add(M.dark, box(16, 1.6, 0.8, 0, 3.6, side * 3.4));
    kit.add(M.dark, box(4, 3.2, 7, 0, 4.9, 0), rod(0.5, 9, 'z', 7.1, SMALL, 0, 8), rod(0.5, 9, 'z', -7.1, SMALL, 0, 8));
    // plain discs: these lie over the bolts that a pair of wheels has here
    for (const side of SIDES) for (const x of [7.1, -7.1]) kit.add(paint(PAINT[1]), rod(SMALL * 0.72, 0.12, 'z', x, SMALL, side * 5.59, 28));
  },
};

/** The small axle in front of the truck under the firebox. */
const AHEAD: BogieStyle = { base: 0, wheel: SMALL, frame: 'none', wheels: DULL };
const APART = 10.8;

/** The frame of that truck is one casting outside its wheels, highest over the large axle at its rear, from which everything here is measured. */
const TRAILING: BogieStyle = {
  base: 0,
  wheel: LARGE,
  frame: 'none',
  wheels: DULL,
  own(kit: Assembly) {
    const outline: Point[] = [[-2.2, 2.7], [-1.5, 2.7], [-1.5, 6.1], [1.5, 6.1], [1.5, 2.7], [6, 2.5], [9.7, 2.8], [9.7, 5], [12.5, 5], [12.5, 2.4], [14.4, 2], [17.2, 2.6], [17.8, 4.4], [15.8, 5.3], [13.4, 6.2], [3.6, 6.4], [2.8, 7.2], [0.7, 7.65], [-1.4, 7.4], [-2.4, 6.6], [-4.4, 5], [-7, 4.6], [-7, 3.2], [-4, 3.2]];
    const hole = (x: number, y: number, r: number): Point[] => Array.from({ length: 14 }, (_, i): Point => { const a = (Math.PI * 2 * i) / 14; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
    for (const side of SIDES) {
      const z = side * 7.1;
      kit.add(COAT.under, pierced(outline, [hole(4.4, 4.6, 0.95), hole(7.6, 4.6, 0.95), hole(16, 3.7, 0.5)], 0.42, z));
      for (const [x, y, wide] of [[0, LARGE, 3.1], [APART, SMALL, 2.9]]) kit.add(COAT.under, box(wide, 2.5, 1.2, x, y + 0.2, side * 7), rod(0.9, 0.5, 'z', x, y, side * 7.8, 18));
      kit.add(COAT.dark, box(15, 0.5, 0.5, 7, 6.6, side * 7.36));
      for (const x of [2.3, 9.4, 12.8]) kit.add(COAT.dark, rod(0.34, 3, 'y', x, 4.4, side * 7.7, 8));
    }
    kit.add(M.dark, box(2, 1.6, 14, 6, 6.6, 0), box(2, 1.7, 14, -5.6, 4.15, 0), box(4, 1.6, 13, 14.6, 4.6, 0), rod(0.6, 13.6, 'z', 0, LARGE, 0, 10), rod(0.55, 13.6, 'z', APART, SMALL, 0, 8));
  },
};

// ---------------------------------------------------------------------------

function j3a(livery: Livery): THREE.Group {
  const kit = new Car();
  boiler(kit);
  casing(kit);
  pipes(kit);
  boards(kit);
  front(kit, at);
  skirts(kit, livery);
  cab(kit);
  cylinders(kit);
  frame(kit);
  const engine = kit.body();
  fitRods(engine, WORKS);
  return engine;
}

/** The engine, its tender, and the train behind them. */
export const J3A: Stock = {
  body(kind, livery) {
    if (kind === 'engine') return j3a(livery);
    return (kind === 'tender' ? j3aTender() : kind === 'observation' ? roundEnd() : COACHES_J3A[kind]()).body();
  },
  trucks: (kind) => (kind === 'engine' ? [null, null, LEADING, AHEAD, TRAILING] : kind === 'tender' ? TENDER_J3A : [truckJ3a(kind), truckJ3a(kind)]),
  ...driven(WORKS),
  stacks: steam([at(18.6), 28.9, 0], (Math.PI / 2) * WORKS.wheel, [at(19), 3.4, 7.6]),
};
