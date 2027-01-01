import type * as THREE from 'three';
import type { Livery } from '../../../../data/trains';
import { bar, box, facePolygon, rod } from '../../../drawing/build';
import { type Paint, paint } from '../../../drawing/ink';
import { CHALK, DARK, GILT, GOLD, IRON, type Point, SIDES, type Side, type Spot, WHITE, button, drawn, lathed, papered, pierced, pipe, stick, turned } from '../../china/engines';
import { Car, FacePen, M, type SidePen, bothSides, loft, mirrored, slabUp } from '../../kit';
import { driven } from '../../rods';
import { type Stock, steam } from '../../stock';
import { GEAR, type Wheels, along, at, buffer, fitRods, footplate, frames, oilLamp, rearFrames, screw, trucks, vacuum } from './gresley';
import { TAIL, tenderOf } from './gresley-tender';

/**
 * 4472, the engine of the class A3 that everybody knows, in the green and
 * with the one chimney that it had from 1963 until the nineties. Measured with cameras
 * fitted to six photographs of it at once; `d` is how far something is behind the leading axle.
 */

const GREEN = '#78a159';
const APPLE = paint(GREEN);
const RAIL = paint('#55713f', 'bare');
const INK = '#4b4741'; // the black of what is drawn
const BLACK = paint(INK, 'bare');
// the same two where they run beside each other: no line of ink between them
const [BAND, FINE] = [paint(INK, 'bare', 0), paint(WHITE, 'bare', 0)];
const RED = '#b8463a';
const LINE = paint('#b5564a', 'bare'); // the red line along the black parts
const SHADE = '#a8402f'; // beside the golden numbers

const WHEELS: Wheels = { tyre: '#5a564f', disc: GREEN, hub: INK, line: WHITE };
const { bogie, pony, tender: carrying } = trucks(WHEELS);

const placed = (points: Point[], own = at): Point[] => points.map(([d, h]) => [own(d), h]);

// ---------------------------------------------------------------------------
// Boiler

/** The middle of the boiler in its cladding and its radius: a tube in front, which widens towards the firebox. */
function barrel(d: number): [y: number, r: number] {
  const t = Math.min(Math.max((d - 32) / 24, 0), 1);
  return [19.15 - 0.4 * t, 6.2 + 0.9 * t];
}

/** How far out it is at a height, and a spot on its skin. */
const outAt = (d: number, h: number): number => {
  const [y, r] = barrel(d);
  return Math.sqrt(Math.max(r ** 2 - (h - y) ** 2, 0));
};

const [SMOKE, NOSE] = [6.1, 19.31]; // radius of the smokebox, and the height of its middle

/** Half a section of the firebox: its flank, which comes out towards the foot, and above that the arc of the boiler. */
function firebox(more = 0): Point[] {
  const [y, r] = barrel(60);
  const flank: Point[] = [[8.5, 8.95], [8.3, 10.4], [8.1, 12], [7.9, 13.8], [7.7, 15.5], [7.46, 17.4]];
  const arc = Array.from({ length: 13 }, (_, i): Point => {
    const a = 0.1 + ((Math.PI / 2 - 0.1) * i) / 12;
    return [(r + more) * Math.cos(a), y + (r + more) * Math.sin(a)];
  });
  // whatever lies on it goes on a little further down
  return [...flank.map(([a, h], i): Point => (i ? [a + more, h] : [a + more * 1.14, h - more])), ...arc.slice(0, 12), [0, y + r + more]];
}

function boiler(kit: Car): void {
  kit.add(IRON, turned([[6.1, at(3.5)], [SMOKE, at(15.22)], [5, at(15.22)]], NOSE));
  const hoop = (d: number): Spot[] =>
    Array.from({ length: 41 }, (_, i) => {
      const [y, r] = barrel(d);
      const a = (i / 20 - 0.5) * Math.PI;
      return [at(d), y + r * Math.sin(a), r * Math.cos(a)];
    });
  kit.add(APPLE, loft([57, 44, 32, 15.2].map(hoop)));
  // the front of the firebox leans forwards from its foot
  const lean = (h: number): number => 56.4 + 0.52 * Math.max(19.2 - h, 0);
  const section = mirrored(firebox());
  kit.add(APPLE, loft([
    section.map(([z, y]): Spot => [at(70.2), y, z]),
    section.map(([z, y]): Spot => [at(lean(y)), y, z]),
    section.map(([z, y]): Spot => [at(lean(y)), y, z * 0.55]),
  ]));
  kit.add(IRON, box(12, 3.6, 7.8, at(55.5), 12.4, 0));
  // bands of black between two white lines
  for (const d of [15.75, 25.5, 35.1, 45.3, 55.8]) {
    const [y, r] = barrel(d);
    kit.add(FINE, rod(r + 0.05, 1, 'x', at(d), y, 0, 48)).add(BAND, rod(r + 0.09, 0.44, 'x', at(d), y, 0, 48));
  }
  kit.add(FINE, drawn(mirrored(firebox(0.05)), at(64), at(63)), drawn(mirrored(firebox(0.05)), at(69.9), at(69.3)));
  kit.add(BAND, drawn(mirrored(firebox(0.09)), at(63.72), at(63.28)), drawn(mirrored(firebox(0.09)), at(70.2), at(69.55)));
}

function mountings(kit: Car): void {
  kit.add(IRON, lathed([[2.8, 24.55], [2.4, 25.05], [2.1, 25.55], [2.02, 26.05], [2.15, 26.2], [2.48, 26.25], [2.52, 26.5], [2.4, 26.7], [2.34, 26.93], [1.9, 26.95], [1.85, 26.5]], at(8.8)));
  kit.add(DARK, rod(1.9, 0.3, 'y', at(8.8), 26.4, 0, 24));
  // it lets air into the superheater when no steam goes through
  kit.add(IRON, lathed([[1.15, 25], [1.15, 25.45], [0.8, 25.5], [0.78, 25.7], [1.18, 25.75], [1.18, 26.05], [1, 26.22], [0, 26.28]], at(13.8), 0, 20));
  for (const side of SIDES) {
    kit.add(IRON, drawn([[5.2, 21.7], [6.06, 21.9], [6.12, 22.15], [4.32, 24.85], [3.6, 24.6]].map(([z, y]): Point => [side * z, y]), at(14.7), at(10.2))); // the ends of the superheater
    kit.add(IRON, lathed([[0.8, 25.1], [0.8, 25.85], [0.56, 25.9], [0.56, 26.15], [0.82, 26.2], [0.82, 26.36], [0.5, 26.42], [0.5, 26.62], [0, 26.68]], at(67), side * 1.45, 16)); // safety valves
  }
  dome(kit);
}

/** The steam collector: a low dome drawn out backwards, `wide` to either side and so high. */
const DOME: [d: number, wide: number, top: number][] = [
  [33.1, 1, 25.4], [33.7, 2.3, 25.55], [34.5, 2.95, 25.85], [35.5, 3.4, 26.17], [36.7, 3.8, 26.38], [38.2, 4, 26.47], [40.5, 3.8, 26.5], [43, 3.4, 26.5],
  [45.5, 3, 26.49], [48, 2.45, 26.46], [49.6, 1.95, 26.36], [50.8, 1.4, 26.1], [51.8, 0.8, 25.86], [52.5, 0.3, 25.7],
];

function dome(kit: Car): void {
  const across = [1, 0.93, 0.85, 0.76, 0.67, 0.58, 0.48, 0.36, 0.18, 0, -0.18, -0.36, -0.48, -0.58, -0.67, -0.76, -0.85, -0.93, -1];
  const rows = [...DOME].reverse().map(([d, wide, top]) => {
    const [y, r] = barrel(d);
    return across.map((k): Spot => {
      const z = k * wide;
      const skin = y + Math.sqrt(r ** 2 - z ** 2);
      const t = Math.min(Math.max((1 - Math.abs(k)) / 0.62, 0), 1);
      const up = t * t * (3 - 2 * t);
      return [at(d), skin - 0.06 + (top - y - r + 0.06) * up, z];
    });
  });
  kit.add(APPLE, loft(rows, 0.9));
}

function plumbing(kit: Car): void {
  for (const side of SIDES) {
    // hand rails, which bend round the front of the smokebox
    const rail = along(side, [70, 21.2, 7.2], [56, 21.1, 6.95], [44, 21.2, 6.65], [32, 21.35, 6.15], [15.6, 21.5, 6]);
    kit.add(RAIL, ...pipe(0.26, ...rail));
    kit.add(IRON, ...pipe(0.26, ...along(side, [15.6, 21.5, 6], [4.2, 21.7, 5.95], [3, 21.85, 5.75], [2.6, 22.05, 5.1])));
    for (const d of [62, 52, 42, 32.5, 22.5]) kit.add(RAIL, stick([at(d), 21.25, side * (outAt(d, 21.25) - 0.1)], [at(d), 21.25, side * (outAt(d, 21.25) + 0.5)], 0.14, 8));
    kit.add(RAIL, ...pipe(0.24, ...along(side, [69.5, 17.42, 7.9], [59, 17.42, 7.9])), ...[69, 59.4].map((d) => stick([at(d), 17.42, side * 7.3], [at(d), 17.42, side * 7.95], 0.14, 8)));
    // plugs for washing the boiler out, and holes for cleaning the foot of the firebox
    for (const d of [64.7, 60.5, 57.1, 55]) {
      const [spot, out]: Spot[] = [[at(d), 22.6, side * 5.92], [0, 3.85, side * 5.97]];
      kit.add(APPLE, button(spot, out, 0.62, 0.16)).add(BLACK, button(spot, out, 0.3, 0.24, 10));
    }
    for (const [d, h] of [[67.76, 15.27], [63.95, 14.6]]) kit.add(BLACK, rod(0.52, 0.6, 'z', at(d), h, side * 7.62, 14));
    kit.add(M.brass, rod(0.62, 0.3, 'z', 0, 0, 0, 20).scale(1.45, 1, 1).translate(at(8.2), 19.45, side * 6.05));
    // steam comes down to the cylinders through this
    kit.add(IRON, stick([at(7.95), 17.4, side * 5.3], [at(8.3), 11.9, side * 7.35], 0.86, 18));
    kit.add(CHALK, bar([at(69.4), 9.02, side * 8.5], [at(61.7), 9.02, side * 8.5], 0.14));
  }
  // on the left the pipe of the ejector for the brakes, and a thin one for oil over it
  kit.add(APPLE, ...pipe(0.74, ...along(-1, [70, 19.6, 7.45], [56, 19.75, 7.45], [44, 19.85, 7.1], [32, 19.9, 6.6], [16, 19.9, 6.6])));
  kit.add(IRON, ...pipe(0.74, ...along(-1, [16, 19.9, 6.6], [6.8, 19.9, 6.55], [6.1, 19.9, 6.2], [6, 19.9, 5.6])));
  for (const d of [62, 50, 38, 26]) kit.add(APPLE, box(0.4, 1, 0.9, at(d), 19.8, -outAt(d, 19.8) - 0.05));
  kit.add(RAIL, ...pipe(0.18, ...along(-1, [70, 20.75, 7.15], [56, 20.7, 6.95], [44, 20.75, 6.65], [32, 20.85, 6.15], [16, 20.95, 6.05])));
}

// ---------------------------------------------------------------------------
// Running boards

/** The boards along the engine: their upper edge from the front backwards, and the lower one of the plate that hangs from them. */
const BOARD: Point[] = [
  [-5.5, 8.95], [-4.7, 9.02], [-3.5, 9.3], [-2.65, 10], [-2.1, 11.05], [-1.95, 11.65], [18.2, 11.65], [19.6, 11.8], [20.8, 12.25], [21.9, 12.72], [23.1, 13.02], [24.6, 13.08],
  [56, 13.08], [57.9, 12.95], [59.2, 12.6], [60.4, 11.95], [61.4, 11], [62.1, 10.2], [62.8, 9.55], [63.6, 9.1], [64.6, 8.88], [66, 8.85], [83, 8.85],
];
const UNDER: Point[] = [
  [83, 8.17], [66.4, 8.17], [65.2, 8.22], [64, 8.35], [63, 8.65], [62.1, 9.15], [61.5, 9.8], [60.8, 10.6], [59.9, 11.45], [59, 11.95], [57.8, 12.3], [56, 12.4],
  [25, 12.4], [23.6, 12.36], [22.4, 12.1], [21.3, 11.65], [20, 11.2], [18.6, 11.02], [-1.3, 11.02], [-1.6, 10.8], [-2.2, 9.6], [-3.2, 8.9], [-4.6, 8.62], [-5.5, 8.55],
];
const EDGE = 9.1;

function boards(kit: Car): void {
  const under = (drop: number): Point[] => BOARD.map(([d, h]): Point => [d, h - drop]).reverse();
  const foot = UNDER.slice(0, 19);
  for (const side of SIDES) {
    kit.add(IRON, pierced(placed([...BOARD, ...UNDER].reverse()), [], 0.13, side * (EDGE - 0.13)));
    kit.add(IRON, slabUp(placed([...BOARD, ...under(0.24)].reverse()), 2.35, side * 6.6));
    kit.add(LINE, pierced(placed([...foot.map(([d, h]): Point => [d, h + 0.03]), ...foot.map(([d, h]): Point => [d, h + 0.16]).reverse()]), [], 0.04, side * EDGE));
    // boxes from which oil is pumped to the axles
    for (const d of side > 0 ? [16.8, 29.7] : [29.7]) kit.add(IRON, box(2, 1.3, 1.3, at(d), d < 20 ? 12.3 : 13.7, side * 7.7), rod(0.5, 0.2, 'z', at(d), d < 20 ? 12.4 : 13.8, side * 8.45, 14));
    splashers(kit, side);
    // sand runs down in front of the wheels
    for (const d of [16.4, 31.4]) kit.add(M.dark, ...pipe(0.26, ...along(side, [d, 11.4, 5.9], [d, 6, 5.4], [d + 0.9, 1.2, 5.1])));
  }
}

/** The part of a circle round a driving wheel that is higher than `foot`, and a piece of a ring over it. */
function cap(d: number, r: number, foot: number): Point[] {
  const half = Math.acos((foot - GEAR.wheel) / r);
  return Array.from({ length: 19 }, (_, i) => {
    const a = -half + (half * i) / 9;
    return [at(d) - r * Math.sin(a), GEAR.wheel + r * Math.cos(a)];
  });
}

function arched(d: number, r0: number, r1: number, half: number): Point[] {
  const line = (r: number): Point[] => Array.from({ length: 17 }, (_, i) => {
    const a = -half + (half * i) / 8;
    return [at(d) - r * Math.sin(a), GEAR.wheel + r * Math.cos(a)];
  });
  return [...line(r1), ...line(r0).reverse()];
}

function splashers(kit: Car, side: Side): void {
  const layer = (coating: Paint, points: Point[], z0: number, z1: number): void => {
    kit.add(coating, slabUp(points, (z1 - z0) / 2, (side * (z0 + z1)) / 2));
  };
  for (const [d, foot] of [[24.2, 12.3], [39.13, 12.9], [54.06, 12.9]]) {
    layer(IRON, cap(d, 7.62, foot), 4.7, 6.4);
    layer(FINE, cap(d, 7.38, foot + 0.1), 6.3, 6.45);
    layer(APPLE, cap(d, 7.16, 13.2), 6.3, 6.5);
  }
  // over the middle one the plate for a name, which stays empty
  layer(GILT, arched(39.13, 7.6, 8.78, 0.6), 6.25, 6.5);
  layer(BLACK, arched(39.13, 7.72, 8.66, 0.585), 6.32, 6.56);
}

// ---------------------------------------------------------------------------
// Cylinders, and the brackets of the gear

function cylinders(kit: Car): void {
  const { bore } = GEAR;
  /** Round the cylinder and flat towards the boards. */
  const jacket = (side: Side, more: number): Point[] => {
    const arc = Array.from({ length: 13 }, (_, i): Point => {
      const a = -Math.PI * 0.62 + (Math.PI * 0.62 * i) / 12;
      return [7.1 + (1.95 + more) * Math.cos(a), bore + (1.95 + more) * Math.sin(a)];
    });
    return [[5.2 + more, 5.2] as Point, ...arc, [9.05 + more, 11.1 - more] as Point, [5.2 + more, 11.1 - more] as Point].map(([z, y]) => [side * z, y]);
  };
  for (const side of SIDES) {
    const z = side * 7.3;
    kit.add(IRON, drawn(jacket(side, 0), at(9.7), at(4)), drawn(jacket(side, 0.1), at(4.45), at(3.95)), drawn(jacket(side, 0.1), at(9.75), at(9.25)));
    kit.add(LINE, drawn(jacket(side, 0.05), at(8.95), at(8.83)), drawn(jacket(side, 0.05), at(4.87), at(4.75)));
    kit.add(IRON, turned([[0, at(3.15)], [1.2, at(3.2)], [1.75, at(3.45)], [1.95, at(3.8)], [1.95, at(4)]], bore, z, 28), rod(1.5, 1, 'x', at(10.2), bore, z, 24), rod(0.7, 0.8, 'x', at(10.9), bore, z, 14));
    kit.add(IRON, rod(1.25, 6.6, 'x', at(6.8), 10, side * 6.3, 22), box(4.6, 1.8, 1.1, at(12.6), 9.9, side * 7.1));
    // the bars that guide the crosshead, one above and two below, and what carries their rear ends
    kit.add(M.bright, box(9.4, 0.28, 1.1, at(15.6), 8.42, side * 7.4), ...[-0.42, 0.42].map((off) => box(9.4, 0.26, 0.24, at(15.6), 7.84, side * (7.4 + off))));
    for (const d of [11.2, 20]) kit.add(M.bright, box(0.6, 0.84, 1.08, at(d), 8.12, side * 7.4));
    kit.add(IRON, slabUp(placed([[21, 12.3], [20.4, 12.3], [19.9, 8.6], [20.4, 7.6], [21, 7.6]]), 1.5, side * 5.7), box(0.7, 0.5, 2.6, at(20.6), 8.75, side * 6.3));
    // the bracket of the link hangs from the boards
    for (const off of [7.72, 8.66]) kit.add(IRON, slabUp(placed([[31.6, 12.5], [30.6, 10.9], [26.9, 10.15], [25.6, 10.2], [25.2, 11], [25.6, 12.5], [27.3, 12.5], [27.1, 11.6], [29.6, 11.9], [30.2, 12.5]]), 0.12, side * off));
    // water leaves the cylinders through these
    kit.add(M.steel, ...pipe(0.22, ...along(side, [9.2, 5, 7.2], [9, 3.3, 7.3], [-2.2, 2.9, 7.3])), ...pipe(0.22, ...along(side, [4.6, 5, 7.2], [4.4, 3.4, 7.1], [-2.2, 3.15, 7.1])));
  }
}

// ---------------------------------------------------------------------------
// Front

/** The beam across the front as it is seen from there, on one side of the middle. */
const BEAM: Point[] = [[0, 5.87], [6.7, 5.87], [7.1, 6.02], [7.5, 6.4], [8, 6.75], [8.75, 6.9], [8.75, 8.7], [0, 8.7]];

function front(kit: Car, livery: Livery): void {
  // a flanged plate with a round edge, and the door in it
  kit.add(IRON, turned([[5.3, at(3)], [5.4, at(2.75)], [5.7, at(2.72)], [6, at(2.9)], [6.18, at(3.2)], [6.2, at(3.7)], [6, at(3.75)]], NOSE, 0, 56));
  kit.add(IRON, turned([[0, at(2.1)], [2, at(2.17)], [3.8, at(2.42)], [4.9, at(2.72)], [5.2, at(2.88)], [5.35, at(3.1)]], 19.4, 0, 44));
  for (const h of [21.17, 17.7]) kit.add(M.bright, bar([at(2.2), h, 2.8], [at(2.75), h, -5.5], 0.5), box(0.7, 0.9, 0.7, at(2.8), h, -5.75));
  kit.add(M.bright, rod(0.98, 0.3, 'x', at(2), 19.4, 0, 24), rod(0.3, 0.8, 'x', at(1.6), 19.4, 0, 10), bar([at(1.35), 19.4, 0], [at(1.3), 18.8, 2.1], 0.26), bar([at(1.55), 19.4, 0], [at(1.5), 17.4, 0.1], 0.26));
  kit.add(M.steel, ...pipe(0.24, [at(2.6), 22.17, 3.2], [at(1.8), 22.17, 3.1], [at(1.8), 22.17, -3.1], [at(2.6), 22.17, -3.2]));
  kit.add(IRON, box(0.3, 1.6, 0.5, at(2.55), 23.6, 0), box(0.8, 0.2, 0.7, at(2.2), 23.2, 0));
  // the saddle, and the slope from the beam up to it
  kit.add(IRON, drawn(mirrored([[5, 11.4], [4.7, 12.4], [4.5, 14.6], [0, 14.8]]), at(13), at(3.6)));
  kit.add(IRON, slabUp(placed([[-5.3, 8.4], [-5.3, 8.75], [-2.8, 8.8], [-0.9, 9.6], [0.8, 12.4], [3.8, 12.6], [3.8, 8.4]].reverse() as Point[]), 4.1));

  const pen = new FacePen(8.75, 5.87, 8.7, 32);
  pen.fill(-8.75, 8.75, 5.87, 8.7, RED);
  const edge = mirrored(BEAM.map(([a, h]): Point => [Math.max(a - 0.16, 0), h > 7 ? h - 0.16 : h + 0.16]));
  pen.line([...edge, edge[0]], 0.13, WHITE);
  pen.text('Nº', -3.35, 7.25, 1.25, GOLD, 1.6, 'gill');
  pen.text(`${livery.number}`, 2.45, 7.25, 1.25, GOLD, 4, 'gill');
  kit.paste(pen.canvas, facePolygon(mirrored(BEAM), at(-5.42)));
  kit.add(paint(RED), drawn(mirrored(BEAM), at(-5), at(-5.38)));
  for (const side of SIDES) {
    buffer(kit, at(-8.5), at(-5.4), 7.05, side * 5.9, 1);
    oilLamp(kit, at(-4.7), 9.75, side * 6.1);
    // steps
    kit.add(IRON, box(0.3, 3.4, 1.5, at(-3.6), 6.9, side * 8.1), box(1.4, 0.2, 1.7, at(-3.9), 5.3, side * 8.1));
  }
  screw(kit, at(-5.4), 7.1, 1);
  kit.add(M.steel, ...vacuum(at(-5.9), 9, 2.3, 1));
  // running backwards, one of them has a red glass
  kit.lens('tail', rod(0.42, 0.35, 'x', at(-4.76), 9.7, 6.1, 18), true);
}

// ---------------------------------------------------------------------------
// Cab

const CAB = 8.38;
/** Half a section of the roof, from the side of the cab to the middle. */
const ROOF: Point[] = [[8.4, 22.2], [8.25, 22.45], [7.57, 23.15], [6.5, 23.95], [5.6, 24.45], [4.85, 24.8], [3.3, 25.48], [1.65, 26.05], [0, 26.3]];
/** The side sheet, with the opening behind it. */
const SHEET: Point[] = [[81.9, 8.95], [70.2, 8.95], [70.2, 22.4], [81.9, 22.4], [81.9, 22.15], [80.6, 22.15], [79.9, 21.85], [79.5, 21.2], [79.5, 20.1], [79.7, 19.5], [80.3, 19.15], [81.9, 19.1]];

/** Large numbers in gold with a red shadow, as they were painted on these engines. */
export function shaded(pen: SidePen, text: string, x: number, y: number, size: number, wide: number, face: 'gill' = 'gill'): void {
  // the light falls on both sides from the left of whoever stands before them
  const off = pen.far ? -0.17 : 0.17;
  pen.text(text, x + off, y - 0.17, size, SHADE, wide, face);
  pen.text(text, x, y, size, GOLD, wide, face);
}

function cabSide(pen: SidePen, livery: Livery): void {
  const p = (d: number): number => 81.9 - d; // from its rear edge forwards
  pen.fill(0, pen.width, pen.low, pen.high, GREEN);
  pen.fill(p(70.95), p(70.2), pen.low, pen.high, INK);
  pen.line([[p(71), 22.2], [p(71), 9.15], [p(81.75), 9.15], [p(81.75), 19]], 0.14, WHITE);
  for (const [d0, d1] of [[78.55, 75.4], [74.6, 71.45]]) pen.pane(p(d0), p(d1), 17.8, 21.85, 0.6, INK, 0.24);
  pen.fill(p(78.2), p(71.3), 16.85, 17.1, INK);
  shaded(pen, `${livery.number}`, p(75.5), 14.95, 2.95, 8.4);
  pen.disc(p(75.2), 12.7, 0.5, GOLD);
  pen.disc(p(74.6), 9.95, 0.68, WHITE);
  pen.disc(p(74.6), 9.95, 0.54, INK);
}

function cab(kit: Car, livery: Livery): void {
  const area = [at(81.9), at(70.2), 8.95, 22.4] as const;
  const outline = placed(SHEET);
  bothSides(11.7, 8.95, 22.4, 26, (pen) => cabSide(pen, livery)).forEach((drawing, far) => papered(kit, drawing, outline, [...area], far ? -CAB : CAB));
  for (const side of SIDES) {
    kit.add(APPLE, slabUp(outline, 0.12, side * (CAB - 0.14)));
    kit.add(M.bright, ...pipe(0.24, ...along(side, [82.1, 18.6, 8.3], [82.4, 18.4, 8.3], [82.4, 9.9, 8.3], [82.1, 9.7, 8.3])));
    // the windows towards the front, on either side of the firebox
    const pane: Point[] = [[8.02, 20.95], [7.92, 22.6], [6.4, 23.7], [5.2, 24.3], [5.25, 23.7], [6.35, 22.1], [6.95, 20.95]];
    const grown = pane.map(([z, y]): Point => [z + (z > 7 ? 0.13 : -0.05), y + (y > 22 ? 0.14 : -0.14)]);
    kit.add(CHALK, drawn(grown.map(([z, y]): Point => [side * z, y]), at(70.6), at(70.07)));
    kit.add(paint('#6f7c79', 'bare'), drawn(pane.map(([z, y]): Point => [side * z, y]), at(70.6), at(70.02)));
  }
  // the plate round the firebox, the roof, and a hood on it that lets the hot air out
  kit.add(APPLE, drawn(mirrored([[CAB - 0.06, 8.95], ...ROOF.map(([z, y]): Point => [Math.min(z, CAB - 0.06), y - 0.1])]), at(70.7), at(70.15)));
  kit.add(IRON, drawn([...mirrored(ROOF), ...mirrored(ROOF.map(([z, y]): Point => [z - 0.24, y - 0.24])).reverse()], at(84.3), at(69.95)));
  kit.add(IRON, slabUp(placed([[77.2, 25.7], [70.6, 25.7], [70.6, 26.62], [77.2, 26.62]]), 2.4), box(7, 0.2, 5.2, at(73.9), 26.68, 0));
  for (const side of SIDES) kit.add(IRON, bar([at(84.3), 23.35, side * 7.55], [at(69.95), 23.35, side * 7.55], 0.2));
  footplate(kit);
}

// ---------------------------------------------------------------------------

export function a3(livery: Livery): THREE.Group {
  const kit = new Car();
  frames(kit);
  rearFrames(kit);
  boiler(kit);
  mountings(kit);
  plumbing(kit);
  boards(kit);
  cylinders(kit);
  front(kit, livery);
  cab(kit, livery);
  const engine = kit.body();
  fitRods(engine, WHEELS);
  return engine;
}

// ---------------------------------------------------------------------------
// Tender

const SILL = 9.1;

function tenderSide(pen: SidePen): void {
  const p = (d: number): number => TAIL - d;
  pen.fill(0, pen.width, pen.low, pen.high, GREEN);
  pen.fill(0, pen.width, 21.62, pen.high, INK);
  pen.fill(0, pen.width, 21.48, 21.62, WHITE);
  pen.fill(0, pen.width, SILL, SILL + 0.14, WHITE);
  pen.line([[p(84.75), SILL + 0.1], [p(84.75), 18.95]], 0.14, WHITE);
  // a black line between two white ones, with round corners
  const [x0, x1, y0, y1, r] = [p(130.7), p(86.95), 9.95, 20.55, 0.95];
  const ring = [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]].flatMap(([x, y, from]) =>
    Array.from({ length: 6 }, (_, i): Point => {
      const a = ((from + i * 18) * Math.PI) / 180;
      return [x + r * Math.cos(a), y + r * Math.sin(a)];
    }),
  );
  const loop = [...ring, ring[0], ring[1]];
  pen.line(loop, 0.96, WHITE);
  pen.line(loop, 0.46, INK);
}

/** The narrow passage inside it was made so that a crew could walk forwards from the train. */
const tender = (): Car => tenderOf({ coat: APPLE, brow: IRON, foot: SILL, arch: 25, draw: tenderSide, corridor: true });

/** The engine by itself, with its tender. */
export const A3: Stock = {
  body: (kind, livery) => (kind === 'engine' ? a3(livery) : tender().body()),
  trucks: (kind) => (kind === 'engine' ? [null, null, bogie, pony] : [carrying, carrying]),
  ...driven(GEAR),
  // three cylinders give six beats to a turn of the wheels
  stacks: steam([at(8.8), 26.9, 0], (Math.PI / 3) * GEAR.wheel, [at(-2), 2.9, 7.2]),
};
