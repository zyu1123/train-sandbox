import type * as THREE from 'three';
import type { Livery } from '../../../../../data/trains';
import { type Assembly, bar, box, rod, skin } from '../../../../drawing/build';
import { DARK, type Point, SIDES, type Side, type Spot, type Works, belt, cladding, drawn, fitRods, lathed, lookouts, over, papered, pierced, pipe, stick, strip, turned } from '../../../china/engines';
import { type BogieStyle, Car, M, type Shape, type SidePen, bothSides, loft, prism, roofAt, slabUp } from '../../../kit';
import { driven } from '../../../rods';
import { type Stock, steam } from '../../../stock';
import { COACHES, TRUCK_COAST } from './gs4-coaches';
import { boards, deck, smokebox, stairs } from './gs4-front';
import { BAND, BLACK, COAT, HALF, LINE, ORANGE, RED, SEAM, SILVER, along } from './gs4-look';
import { parlorLounge } from './gs4-parlor';
import { TENDER_TRUCKS, gs4Tender } from './gs4-tender';

/**
 * GS-4, the engine of the red and orange train between San Francisco and Los Angeles. Measured with cameras fitted at once to photographs of 4449
 * in Tacoma, Bolam, Chicago, Sacramento and Owosso and of 4439 in service. The real one is 31.1 mm high in this scale, a little more than there is
 * room for: all its heights are 3.5 % less.
 */

/** Places along the engine were measured backwards from the foremost edge of its apron: this is where that is in its own frame. */
const at = (d: number): number => 58.75 - d;

/** Height of the boiler's axis, and the radius of its cladding along it. */
const AXIS = 19.7;
const ROUND: Point[] = [[10.3, 6.95], [30.4, 6.95], [31, 7.1], [60, 7.4], [87, 7.7], [104.2, 8.6]];
const round = (d: number): number => along(ROUND, d);

const WORKS: Works = {
  wheel: 6.35, // 80 inches across
  axles: [at(34.7), at(49), at(62.3), at(75.65)],
  main: 1,
  crank: 2.54,
  rod: 18.1,
  bore: 6.35,
  cylinder: [at(22.8), at(14.8)],
  slide: 8.4,
  link: [at(36.3), 10.6],
  eccentric: 12.75,
  spindle: [at(25.7), 10.2],
  reach: { foot: 3.9, back: 1.9, trail: 1.62, union: [5.2, -0.15], out: { wheel: 5.1, coupling: 6.6, main: 7.7, cross: 7.7, eccentric: 8.8, link: 8.9, lever: 9.3 } },
  cuts: [
    ...[46, 100, 151, 209, 260, 314].map((angle) => ({ angle, at: 3.2, long: 1.9, wide: 1.4 })),
    ...[68, 125, 180, 235, 292].map((angle) => ({ angle, at: 3.9, long: 1.05, wide: 1.05 })),
  ],
  weights: [2.4, 4.15],
  bow: 14,
  hub: 1.35,
  bars: { coupling: { high: 1.55, channel: 0.85, eye: 1.05 }, main: { high: 1.95, channel: 1.2, eye: 1.45 } },
  joints: { at: [at(65.05)], size: 0.95 },
  colours: { disc: '#55524d', tyre: '#8d8981', hub: '#6a665f', rods: '#b9b6ad', groove: '#8b8880' },
};

// ---------------------------------------------------------------------------
// Boiler and casing

/** A sheet that lies on the cladding, with all its edges let into it. `span` tells where it begins and ends at a height. */
function laid(side: Side, heights: number[], span: (h: number) => Point, off = 0.1): THREE.BufferGeometry {
  const spot = (d: number, h: number, out: number): Spot => [at(d), h, side * Math.sqrt((round(d) + out) ** 2 - (h - AXIS) ** 2)];
  const row = (h: number, out: number): Spot[] => {
    const [front, rear] = span(h);
    const line = [0, 0.02, 0.3, 0.62, 0.81, 0.98, 1].map((t, i, all): Spot => spot(front + (rear - front) * t, h, i && i < all.length - 1 ? out : -0.2));
    line[0] = spot(front, h, -0.2);
    return side > 0 ? line : line.reverse();
  };
  const [low, high] = [heights[0], heights[heights.length - 1]];
  return loft([row(low, -0.2), ...heights.map((h) => row(h, off)), row(high, -0.2)]);
}

function boiler(kit: Car): void {
  kit.add(COAT.black, turned([[6.2, at(10.3)], ...ROUND.map(([d, r]): Point => [r, at(d)]), [6.5, at(104.2)]], AXIS));
  for (const d of [27.6, 38.4, 49, 60.4, 71.8, 87.4]) kit.add(COAT.deep, rod(round(d) + 0.05, 0.36, 'x', at(d), AXIS, 0, 48));
  // under the running boards the firebox goes straight down
  kit.add(DARK, box(24, 8, 14, at(92), 13.2, 0), box(64, 5, 9, at(48), 13, 0));
  for (const side of SIDES) {
    // the red band, whose front end leans back and whose rear end leans the other way, and the silver line on it
    const [low, high] = [17.3, 21.45];
    const ends = (h: number): Point => { const t = (h - low) / (high - low); return [32.4 + 4.6 * t ** 1.25, 104 - 2.6 * t]; };
    kit.add(COAT.red, laid(side, [low, 18.4, 19.4, 20.4, 21, high], ends));
    kit.add(COAT.line, laid(side, [high - 0.02, high + LINE - 0.02], () => ends(high), 0.14));
    const spot = (h: number): Spot => { const [d] = ends(h); return [at(d - 0.02), h, side * Math.sqrt((round(d) + 0.1) ** 2 - (h - AXIS) ** 2)]; };
    kit.add(COAT.line, ...pipe(LINE, ...[17.6, 18.6, 19.6, 20.6, high + 0.12].map(spot)));
  }
}

/** The casing that covers chimney, domes and pipes in one line from the smokebox to the cab: half its width, its lower edge, its top and how square it is. */
const HUMP: [d: number, half: number, low: number, top: number, square: number][] = [
  [11.35, 6, 23.2, 28.5, 9],
  [12.2, 6.02, 23.2, 28.7, 9],
  [22.4, 6, 23.2, 28.75, 8],
  [24.4, 5.9, 23.3, 29.25, 4.4],
  [29, 5.7, 23.6, 29.4, 3.3],
  [44, 5.4, 24, 29.5, 2.8],
  [72, 5.2, 24.4, 29.5, 2.6],
  [92, 4.9, 24.8, 29.4, 2.5],
  [99, 4.3, 25.2, 29, 2.4],
  [101.6, 3.2, 25.8, 28.3, 2.3],
  [102.4, 1.6, 26.4, 27.6, 2.2],
];

function casing(kit: Car): void {
  const section = ([, half, low, top, square]: (typeof HUMP)[number]): Point[] => Array.from({ length: 21 }, (_, i): Point => {
    const a = (Math.PI * i) / 20;
    return [half * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / square), low + (top - low) * Math.sin(a) ** (2 / square)];
  });
  kit.add(COAT.black, loft([...HUMP].reverse().map((one) => section(one).map(([z, y]): Spot => [at(one[0]), y, z])), 0.5));
  kit.add(COAT.black, drawn(section(HUMP[0]), at(11.5), at(11.3)));
  // on either side of the chimney the casing goes on upwards and inwards to a sharp edge, which lifts the smoke
  const wing: Point[] = [[4.72, 27.6], [6.04, 27.6], [6, 28.1], [5.75, 28.9], [5.35, 29.55], [4.95, 29.97], [4.72, 29.97], [4.72, 27.6]];
  const rise: Point[] = [[11.5, 0], [12.9, 0.7], [14.7, 1], [22.8, 1], [24.4, 0.55], [24.5, 0]];
  for (const side of SIDES) {
    const rows = [...rise].reverse().map(([d, k]) => wing.map(([z, y]): Spot => [at(d), 27.6 + (y - 27.6) * k, side * z]));
    kit.add(COAT.black, loft(side < 0 ? rows.map((row) => row.reverse()) : rows, 0.4));
  }
  kit.add(COAT.black, lathed([[2.55, 28], [2.55, 29.5], [2.7, 29.6], [2.7, 29.85], [2.1, 29.85]], at(17.4), 0, 32), rod(1.6, 1.3, 'y', at(21.6), 29, 0, 20));
  kit.add(DARK, rod(2.15, 0.1, 'y', at(17.4), 29.7, 0, 28));
  // the lids over the sand, the safety valves and the whistle in their openings
  for (const d of [38, 52]) kit.add(COAT.black, box(4.6, 0.3, 2.6, at(d), 29.55, 0));
  for (const z of [-1.3, 1.3]) kit.add(M.bogie, rod(0.5, 0.9, 'y', at(80), 29.4, z, 10));
}

function pipes(kit: Car): void {
  const { on } = cladding(AXIS, 7.4);
  for (const side of SIDES) {
    // the hand rail, which steps up half way along
    const rail: Spot[] = [[at(12.6), 24.6, 6.9], [at(40), 25.05, 6.85], [at(58.6), 25.35, 6.8], [at(60.6), 26, 6.65], [at(102), 26, 6.7]];
    kit.add(COAT.line, ...pipe(0.24, ...over(side, ...rail)));
    for (const [i, d] of [22, 33, 44, 55, 65, 76, 87, 97].entries()) {
      const [y, z] = i < 4 ? [24.75 + i * 0.18, 6.85] : [26, 6.68];
      kit.add(COAT.black, stick([at(d), y, side * z], [at(d), y - 1.1, side * (z - 1.5)], 0.12, 6));
    }
    // steam and water pipes on brackets under it
    const [long, short]: Spot[][] = [[[at(24.5), 22.6, 7.5], [at(70), 22.8, 7.8], [at(71), 24.2, 7.1], [at(71), 25.2, 6.3]], [[at(68), 25, 7], [at(99), 25.1, 7.6]]];
    kit.add(COAT.deep, ...pipe(0.42, ...over(side, ...long)), ...pipe(0.34, ...over(side, ...short)));
    for (const d of [26, 37, 48, 59, 69]) kit.add(COAT.deep, bar([at(d), 22.65, side * 7.6], [at(d), 22.65, side * 6.2], 0.24));
    for (const d of [75, 86, 96]) kit.add(COAT.deep, bar([at(d), 25, side * 7.3], [at(d), 24, side * 6.2], 0.24));
    // the check valve, red like the sheet that it stands on
    const x = at(38);
    kit.add(COAT.red, rod(0.62, 3.1, 'y', x, 19, side * 7.9, 14), ...[17.9, 18.9, 19.9].map((y) => rod(0.85, 0.28, 'y', x, y, side * 7.9, 16)), rod(0.72, 1, 'z', x, 20.7, side * 7.7, 16));
    kit.add(COAT.deep, ...pipe(0.6, [x, 20.7, side * 7.8], [at(36.6), 21.6, side * 7.4], [at(36), 23.4, side * 5.9]), rod(0.95, 0.3, 'z', x, 20.7, side * 8.25, 16));
    // hatches along the firebox
    for (const d of [90, 94, 98]) kit.add(COAT.deep, rod(0.42, 0.5, 'z', ...on(at(d), 23.3, side, 0.35), 10));
  }
  kit.add(COAT.black, box(1.8, 1.1, 0.9, at(27.4), 21.5, 7.1), box(1.8, 1.1, 0.9, at(27.4), 21.5, -7.1));
}

// ---------------------------------------------------------------------------
// Skirts and cab

const REAR = 117.3;
const CAB = 103.9;
const EAVES = 25.2;
/** The edges of a skirt, from the box beside the apron up and back over the running board, and forwards again along its foot. */
const UPPER: Point[] = [[6.1, 6.8], [8.2, 9.6], [10.5, 12.7], [12, 15], [12.9, 15.9], [13.8, 16.6], [14.9, 17.1], [16.3, 17.45], [18, 17.55], [44, 17.6], [65, 17.75], [88, 18.05], [CAB, 18.2]];
const LOWER: Point[] = [[6.1, 2.3], [7.35, 4.5], [10, 6.65], [12.5, 8.3], [15, 9.4], [18, 10.35], [21.5, 10.95], [26, 11.4], [31.5, 11.7], [40, 11.95], [61, 12.35], [87, 12.75], [REAR, 12.95]];
const SKIRT: Point[] = [...LOWER, [REAR, EAVES], [CAB, EAVES], ...[...UPPER].reverse()].map(([d, h]) => [at(d), h]);

function skirtSide(pen: SidePen, livery: Livery): void {
  const p = (d: number): number => REAR - d; // from its rear edge forwards
  const line = (points: Point[], lift: number, color = SILVER, wide = LINE): void => pen.line(points.map(([d, h]) => [p(d), h + lift]), wide, color);
  pen.fill(0, pen.width, pen.low, pen.high, ORANGE);
  // joints with rows of rivets, and the lids over what has to be reached
  for (const d of [18.8, 33, 47.4, 61, 74.5, 88]) {
    const [low, high] = [along(LOWER, d), along(UPPER, d)];
    for (let h = low + 0.7; h < high - 0.5; h += 0.62) pen.disc(p(d), h, 0.09, SEAM.orange);
  }
  pen.seam(p(45.4), p(36), 12.7, 16.8, SEAM.orange, 0.1);
  pen.seam(p(16.6), p(14.2), 12.2, 14.2, SEAM.orange, 0.1);
  line(LOWER, 0.14);
  line(UPPER.slice(0, 9), -0.12, SILVER, 0.2);
  line(UPPER.slice(8), -0.14);
  // the cab: the same bands go on under and beside its window
  pen.fill(0, p(CAB), BAND.head - 0.15, BAND.gutter, RED);
  pen.fill(0, p(CAB), BAND.gutter, pen.high, BLACK);
  for (const h of [BAND.head - 0.15, BAND.gutter]) pen.fill(0, p(CAB), h - LINE / 2, h + LINE / 2, SILVER);
  pen.pane(p(114.4), p(111.7), 18.8, 23.2, 0.2, '#3a3936', 0.3);
  pen.pane(p(111.3), p(108.7), 18.8, 23.2, 0.2, '#3a3936', 0.3);
  pen.fill(p(114.8), p(108.4), 18.2, 18.55, '#3a3936');
  pen.text(`${livery.number}`, p(111.4), 15.7, 3, SILVER, 6.2, 'roman');
  pen.fill(p(114.4), p(108.6), 13.6, 13.8, SEAM.orange);
}

const ROOF: Shape = { half: HALF + 0.12, bottom: 13, gutter: EAVES - 0.2, rise: 4.35, flat: 2.15 };
const arch = Array.from({ length: 25 }, (_, i): Point => { const z = ROOF.half * Math.cos((Math.PI * i) / 24); return [z, roofAt(ROOF, z)]; });

function skirts(kit: Car, livery: Livery): void {
  const [low, high] = [2.3, EAVES];
  bothSides(REAR - 6.1, low, high, 14, (pen) => skirtSide(pen, livery)).forEach((drawing, far) => papered(kit, drawing, SKIRT, [at(REAR), at(6.1), low, high], far ? -HALF : HALF));
  for (const side of SIDES) {
    kit.add(COAT.black, pierced(SKIRT, [], 0.12, side * (HALF - 0.15)));
    kit.add(COAT.black, ...strip(UPPER.slice(8).map(([d, h]): Point => [at(d), h - 0.16]), 0.26, side * 5.8, side * (HALF - 0.2)));
  }
}

function cab(kit: Car): void {
  const middle = at((REAR + CAB) / 2);
  const long = REAR - CAB;
  kit.add(COAT.black, prism(arch.map(([z, y]) => [z * 0.985, y - 0.12]), at(REAR + 1.2), at(CAB - 0.8)), skin(arch, at(REAR + 1.4), at(CAB - 1)));
  kit.add(COAT.black, box(0.3, 13.2, 2 * HALF - 0.6, at(CAB + 0.2), 18.8, 0), box(long, 0.4, 2 * HALF - 0.6, middle, 13.1, 0));
  kit.add(DARK, box(0.3, 12.4, 2 * HALF - 0.6, at(REAR - 0.3), 19, 0), box(1.7, 14, 13, at(REAR + 1.2), 19.6, 0));
  kit.add(COAT.black, box(6, 0.7, 5.4, middle, 29.35, 0), box(1.6, 0.5, 9.4, at(REAR - 1.6), 28.4, 0));
  lookouts(kit, at(CAB) + 0.1, [7.9, 9.3], [20.6, 24]);
  for (const side of SIDES) {
    // a shield against the wind in front of the cab, over the running board
    kit.add(COAT.black, box(2.4, 3.6, 0.3, at(CAB - 1.2), 21.2, side * 9.6), box(3, 0.2, 2, at(CAB - 1.4), 24.4, side * 9), bar([at(REAR - 0.4), EAVES - 0.35, side * 10.2], [at(CAB - 0.6), EAVES - 0.35, side * 10.2], 0.24));
    // hand rails at the door, and the ladder under it
    for (const d of [116.9, 118.9]) kit.add(COAT.line, ...pipe(0.22, ...over(side, [at(d), 24, 9.9], [at(d), 23.8, 10.35], [at(d), 9.6, 10.35], [at(d), 4.4, 10])));
    kit.add(COAT.black, box(2.6, 0.3, 0.5, at(117.9), 12.8, side * 9.9), box(2.6, 0.3, 0.5, at(117.9), 24, side * 9.8));
    for (const d of [114.6, 117.2]) kit.add(COAT.deep, bar([at(d), 13, side * 9.3], [at(d), 2.4, side * 9.5], 0.3));
    for (let h = 2.6; h < 12.6; h += 1.9) kit.add(COAT.deep, box(2.6, 0.22, 0.9, at(115.9), h, side * 9.4));
    // the injector and its pipes
    kit.add(COAT.deep, rod(0.7, 6.2, 'y', at(111.6), 10, side * 8.8, 14), rod(0.95, 0.4, 'y', at(111.6), 7.2, side * 8.8, 14), ...pipe(0.6, ...over(side, [at(111.6), 7, 8.8], [at(110.4), 5, 8.6], [at(106), 5, 8.4])));
    kit.add(COAT.deep, ...pipe(0.4, ...over(side, [at(110), 12.6, 8.8], [at(107.6), 10.4, 9], [at(97), 10, 9], [at(86), 9.4, 9], [at(83), 11.6, 8.8])), ...pipe(0.34, ...over(side, [at(106), 12.4, 9.3], [at(104), 11.4, 9.3], [at(88), 11.2, 9.3], [at(86), 12.4, 9.2])));
  }
}

// ---------------------------------------------------------------------------
// What is under the skirts

function cylinders(kit: Car): void {
  const [bore, chest] = [WORKS.bore, 10.2];
  for (const side of SIDES) {
    const wrap = (more: number): Point[] => belt([7.7, bore, 2.3 + more], [8.2, chest, 1.65 + more]).map(([z, y]) => [side * z, y]);
    kit.add(COAT.black, drawn(wrap(0), at(22.6), at(16)), drawn(wrap(0.1), at(16.5), at(15.9)));
    kit.add(COAT.grey, turned([[0, at(14.55)], [1.9, at(14.7)], [2.2, at(15)], [2.2, at(16)]], bore, side * 7.7, 32), turned([[0, at(14.3)], [1.2, at(14.4)], [1.5, at(14.7)], [1.5, at(16)]], chest, side * 8.4, 26));
    kit.add(COAT.deep, rod(2, 0.7, 'x', at(22.8), bore, side * 7.7, 26), rod(0.8, 1.2, 'x', at(23.3), bore, side * 7.7, 14), rod(1.3, 1.6, 'x', at(23.2), chest, side * 9, 20), rod(0.24, 0.3, 'x', at(14.5), bore, side * 7.7, 10));
    // steam comes down to it from the smokebox
    kit.add(COAT.black, stick([at(19.3), 11, side * 7.6], [at(19.3), 17.6, side * 5.8], 1.5, 20));
    // the bar on which the crosshead slides, held at both ends, with the bolts through its bearings
    kit.add(M.bright, box(9.9, 1.12, 1.7, at(29.2), WORKS.slide, side * 7.75));
    for (let d = 25.2; d < 34; d += 1.55) kit.add(M.steel, rod(0.2, 0.24, 'z', at(d), WORKS.slide + 0.2, side * 8.66, 6));
    kit.add(COAT.deep, box(0.9, 5, 3.2, at(35), 10.6, side * 7), box(1.2, 1.2, 2.6, at(23.9), WORKS.slide, side * 7.4), box(12.5, 0.9, 1.6, at(30), 12.6, side * 7));
    // the frame in which the link swings, with the shaft that lifts the rod in it
    kit.add(COAT.deep, box(5.4, 1.5, 0.5, at(40.4), 10.9, side * 9.35), box(1, 3, 0.5, at(38), 11.6, side * 9.35), box(6.4, 0.5, 3, at(40), 12.5, side * 8.2), rod(0.7, 0.7, 'z', at(41.8), 10.9, side * 9.4, 14));
    kit.add(M.steel, bar([at(37.8), 10.2, side * 9.3], [at(37.8), 11.4, side * 9.3], 0.44));
    kit.add(M.dark, ...[15.4, 18.8, 22].map((d) => rod(0.26, 1.3, 'y', at(d), 3.7, side * 7.7, 8)), bar([at(15), 3.1, side * 7.7], [at(22.4), 3.1, side * 7.7], 0.22));
  }
  // two air pumps side by side hang from the running board on the left
  for (const d of [58, 67.6]) {
    kit.add(COAT.deep, rod(1.4, 3.1, 'y', at(d + 3.4), 10.7, -8.6, 20), rod(0.95, 3.1, 'y', at(d), 10.7, -8.9, 18), box(5.6, 0.4, 2.4, at(d + 1.8), 9.05, -8.8), box(5.6, 0.4, 2.4, at(d + 1.8), 12.3, -8.6));
    for (const h of [9.8, 10.4, 11]) kit.add(COAT.deep, rod(1.52, 0.22, 'y', at(d + 3.4), h, -8.6, 20));
  }
}

function frame(kit: Car): void {
  for (const side of SIDES) kit.add(M.dark, box(76, 3.4, 0.9, at(48.5), 7.6, side * 3.3));
  kit.add(M.dark, box(100, 0.8, 7.4, at(60.5), 9.4, 0), box(11, 10, 10.6, at(19), 9.6, 0), box(6, 5, 7, at(13), 7.6, 0), box(19.4, 2.6, 13, at(94), 10.2, 0), box(5, 4, 12, at(113), 9.6, 0));
  for (const x of WORKS.axles) {
    kit.add(M.dark, rod(0.8, 9.4, 'z', x, WORKS.wheel, 0, 12));
    // the hangers of the brake between the wheels
    for (const side of SIDES) kit.add(M.dark, slabUp([[x - 6.5, 9.6], [x - 7.3, 9.6], [x - 7.1, 1.6], [x - 6.3, 1.6]], 0.3, side * 5.4), box(0.8, 2.6, 0.9, x - 6.1, 4.2, side * 5.2));
  }
}

/** The truck under the front, whose frame is hidden between its wheels. */
function leading(kit: Assembly): void {
  for (const side of SIDES) kit.add(M.dark, box(16, 1.6, 0.8, 0, 3.6, side * 3.4));
  kit.add(M.dark, box(4, 2.6, 7, 0, 4.6, 0), rod(0.5, 9, 'z', 6.95, 2.86, 0, 8), rod(0.5, 9, 'z', -6.95, 2.86, 0, 8));
}

/** The truck under the firebox: one casting outside its wheels, with the booster behind its last axle. */
function trailing(kit: Assembly): void {
  const profile: Point[] = [[13.4, 6], [13.4, 7.2], [9, 7.4], [2, 7.7], [-2, 7.7], [-9, 7.4], [-10.6, 6.6], [-10.6, 4.2], [-8.6, 3.6], [-7.2, 5.2], [-3.4, 5.2], [-2, 3.4], [2, 3.4], [3.4, 5.2], [7.2, 5.2], [9, 4.6]];
  for (const side of SIDES) {
    const z = side * 7.1;
    kit.add(COAT.deep, pierced(profile, [], 0.45, z), box(18, 0.5, 0.5, 0.6, 6.6, side * 7.65));
    for (const x of [5.25, -5.25]) {
      kit.add(COAT.deep, box(2.6, 2.9, 1.3, x, 3.75, z), rod(1, 0.5, 'z', x, 3.61, side * 7.9, 18), box(0.5, 2.4, 0.6, x + 1.9, 4.6, side * 7.4), box(0.5, 2.4, 0.6, x - 1.9, 4.6, side * 7.4));
    }
    // steps and a sand pipe hang from it
    kit.add(M.dark, rod(0.6, 3.2, 'x', 0, 2.6, side * 7.3, 12), box(3.4, 1.4, 1.2, 0, 3.9, z));
  }
  kit.add(M.dark, box(2, 1.6, 14, 12, 6.4, 0), box(2, 2, 14, -9.4, 5.6, 0), box(4, 2, 14, 0, 6.6, 0), box(5, 3.4, 6, -9.4, 3.2, 0));
}

const LEADING: BogieStyle = { base: 13.9, wheel: 2.86, frame: 'none', wheels: ['#8d8981', '#5e5b55', '#77736b'], own: leading };
const TRAILING: BogieStyle = { base: 10.5, wheel: 3.61, frame: 'none', wheels: ['#8d8981', '#5e5b55', '#77736b'], own: trailing };

// ---------------------------------------------------------------------------

function gs4(livery: Livery): THREE.Group {
  const kit = new Car();
  boiler(kit);
  casing(kit);
  pipes(kit);
  smokebox(kit, at);
  boards(kit, at);
  stairs(kit, at);
  deck(kit, at);
  skirts(kit, livery);
  cab(kit);
  cylinders(kit);
  frame(kit);
  const engine = kit.body();
  fitRods(engine, WORKS);
  return engine;
}

/** Two coaches that share a truck: it belongs to the first of them, and the second one, which runs turned round, has none there. */
const SECOND = 'twin-second';

/** The engine, its tender, and the train behind them. */
export const GS4: Stock = {
  body(kind, livery) {
    if (kind === 'engine') return gs4(livery);
    return (kind === 'tender' ? gs4Tender() : kind === 'lounge' ? parlorLounge() : COACHES[kind === SECOND ? 'twin' : kind]()).body();
  },
  alike: { [SECOND]: 'twin' },
  trucks: (kind) => (kind === 'engine' ? [null, null, LEADING, TRAILING] : kind === 'tender' ? TENDER_TRUCKS : [TRUCK_COAST, kind === SECOND ? null : TRUCK_COAST]),
  ...driven(WORKS),
  stacks: steam([at(17.4), 29.9, 0], (Math.PI / 2) * WORKS.wheel, [at(15), 3, 8]),
};
