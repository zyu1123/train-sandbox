import type * as THREE from 'three';
import type { Livery } from '../../../../data/trains';
import { box, rod } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { DARK, GILT, GOLD, IRON, type Point, SIDES, type Spot, drawn, lathed, papered, pipe, stick } from '../../china/engines';
import { papered as drawnOn } from '../../china/modern';
import { Car, FacePen, M, type SidePen, bothSides, loft, mirrored, slab, slabUp } from '../../kit';
import { driven } from '../../rods';
import { type Stock, steam } from '../../stock';
import { BLUE, INK, casing, casingEnd, lining, outAt } from './a4-casing';
import { GEAR, type Wheels, along, at, buffer, fitRods, footplate, frames, oilLamp, rearFrames, screw, trucks } from './gresley';
import { tenderOf } from './gresley-tender';

/**
 * 4468, the engine of the class A4 that has been faster than any other with steam, in garter blue with red wheels, and
 * with the plates over its motion that it was built with. Under the casing it is what the A3 is: `d` is how far
 * something is behind the leading axle.
 */

const COAT = paint(BLUE);
const RAIL = M.bright;
const COPPER = paint('#d98d5f', 'bare');
const WHITE = '#f1eee5';
const RED = '#97353a';
const SHADOW = '#b03a2c';

const WHEELS: Wheels = { tyre: '#bdb7a8', disc: RED, hub: RED, line: RED };
const { bogie, pony, tender: carrying } = trucks(WHEELS);

const placed = (points: Point[]): Point[] => points.map(([d, h]) => [at(d), h]);

/** Broad figures in gold that throw a red shadow, each `step` from the next: `way` is -1 where they run against the sheet. */
function figures(pen: FacePen | SidePen, text: string, x: number, y: number, high: number, step: number, way = 1): void {
  const size = high / 0.716;
  for (const [color, off] of [[SHADOW, high * 0.15], [GOLD, 0]] as const) {
    [...text].forEach((figure, i) => {
      // twice, a little apart, which makes them as broad as they were painted
      for (const wider of [-0.085, 0.085]) pen.text(figure, x + way * ((i - (text.length - 1) / 2) * step + off + wider * high), y - off, size, color, step, 'latin');
    });
  }
}

// ---------------------------------------------------------------------------
// Chimney

/** Half the casing of its two chimneys as it is seen from above, `more` wider all round: from the round front to the narrow rear. */
function outline(more: number): Point[] {
  const arc = (steps: number, d: number, r: number, from: number): Point[] =>
    Array.from({ length: steps + 1 }, (_, i): Point => {
      const angle = from + (i * Math.PI) / 2 / steps;
      return [d - (r + more) * Math.cos(angle), (r + more) * Math.sin(angle)];
    });
  const side: Point[] = [[8.8, 1.85], [10.4, 1.8], [11.8, 1.62], [13, 1.34], [13.9, 1.08]];
  return [...arc(6, 6.85, 1.85, 0), ...side.map(([d, a]): Point => [d, a + more]), ...arc(4, 14.6, 0.9, Math.PI / 2)];
}

/** How high the nose is where the chimney stands on it, and how high its upper edge is. */
const [nose, brim] = [
  [[2, 21.2], [3.7, 22.1], [6.6, 23], [9.8, 24], [13, 25], [16.6, 25.95]],
  [[0, 27.05], [12.2, 27.05], [13.6, 26.85], [14.5, 26.6], [15.5, 26.3], [17, 26]],
].map((points) => (d: number): number => {
  const i = Math.min(Math.max(points.findIndex(([x]) => x > d), 1), points.length - 1);
  const [[x0, y0], [x1, y1]] = [points[i - 1], points[i]];
  return y0 + ((y1 - y0) * (d - x0)) / (x1 - x0);
});

/** From the middle behind along the right side to the front, and along the left side back. */
const ring = (half: Point[], high: (d: number, i: number) => number): Spot[] => {
  const right = half.map(([d, a], i): Spot => [at(d), high(d, i), a]);
  return [...right.slice(1).reverse(), ...right.map(([x, y, z]): Spot => [x, y, -z])];
};

function chimney(kit: Car): void {
  const plain = outline(0);
  const tall = plain.map(([d]) => brim(d) - nose(d));
  // its foot flares out over the nose, the less the lower it is
  const rows = [[1, 0], [0.62, 0.02], [0.45, 0.14], [0.31, 0.36], [0.17, 0.68], [0.07, 1.02], [-0.05, 1.4]].map(([k, more]) => {
    const wide = outline(1);
    const half = plain.map(([d, a], i): Point => {
      const by = more * Math.min(tall[i] / 3.4, 1);
      return [d + (wide[i][0] - d) * by, a + (wide[i][1] - a) * by];
    });
    return ring(half, (d, i) => (k === 1 ? brim(plain[i][0]) : nose(d) + tall[i] * k));
  });
  kit.add(IRON, loft(rows, 0.7));
  // behind its two openings it is closed
  const mouth = outline(-0.32).map(([d, a]): Point => [Math.min(d, 12.2), a]);
  const level = (off: number) => (_d: number, i: number): number => brim(plain[i][0]) - off;
  kit.add(IRON, loft([ring(mouth, level(0.5)), ring(mouth, level(0)), rows[0]], 0.5));
  kit.add(DARK, slab(mirrored(mouth.map(([d, a]): Point => [a, at(d)])).map(([z, x]): Point => [x, z]), 26, 26.4));
  for (const side of SIDES) {
    for (const [d, a] of [[12.5, 1.47], [12.95, 1.37], [13.4, 1.24], [13.85, 1.11], [14.3, 0.99]]) {
      kit.add(DARK, stick([at(d), nose(d) + 0.45, side * a], [at(d), brim(d) - 0.3, side * a], 0.11, 6));
    }
  }
  // the whistle with its chime of five notes
  const whistle: Point[] = [[0.2, 21.8], [0.2, 22.5], [0.3, 22.55], [0.3, 22.95], [0.43, 23.05], [0.43, 23.25], [0.36, 23.3], [0.36, 23.45], [0.41, 23.5], [0.41, 24.55], [0.48, 24.58], [0.48, 24.7], [0.14, 24.76], [0.1, 25], [0, 25.04]];
  kit.add(GILT, lathed(whistle, at(3.45), 0, 16));
}

// ---------------------------------------------------------------------------
// What lies on the casing

function fittings(kit: Car): void {
  const rail: Point[] = [[2.4, 20.47], [3.5, 21.15], [4.7, 21.58], [6, 21.9], [8, 22], [14.3, 21.92], [25, 21.65], [34, 21.5], [43, 21.42], [51, 21.27], [61, 20.95]];
  const off = (d: number, h: number, by: number): number => Math.max(outAt(d, h) + by, 6.55);
  for (const side of SIDES) {
    kit.add(RAIL, ...pipe(0.24, ...along(side, [-0.9, 17.4, 6.5], ...rail.map(([d, h]): [number, number, number] => [d, h, off(d, h, 0.5)]), [65.6, 20.43, 8.07])));
    for (const [d, h] of [[14.3, 21.92], [25, 21.65], [34, 21.5], [43, 21.42], [51, 21.27], [61, 20.95]]) kit.add(RAIL, stick([at(d), h, side * (outAt(d, h) - 0.1)], [at(d), h, side * (outAt(d, h) + 0.62)], 0.16, 8));
    for (const [d, h, a] of [[-0.9, 17.4, 5.7], [65.5, 20.45, 7.5]]) kit.add(RAIL, stick([at(d), h, side * a], [at(d), h, side * (a + 0.95)], 0.2, 8));
    // the plate for a name, which stays empty, and the round one of the works
    const [d0, d1, h] = side > 0 ? [5.05, 13.85, 18.3] : [5.05, 13.65, 18];
    kit.add(GILT, box(d1 - d0, 1.3, 0.4, at((d0 + d1) / 2), h, side * 6.68)).add(paint(INK, 'bare', 0), box(d1 - d0 - 0.24, 1.06, 0.4, at((d0 + d1) / 2), h, side * 6.71));
    kit.add(GILT, rod(0.72, 0.34, 'z', 0, 0, 0, 20).scale(1, 1.45, 1).translate(at(side > 0 ? 41.7 : 39.2), 17.3, side * (outAt(40, 17.3) + 0.08)));
    kit.add(paint('#6d5a34', 'bare', 0), rod(0.5, 0.34, 'z', 0, 0, 0, 20).scale(1, 1.45, 1).translate(at(side > 0 ? 41.7 : 39.2), 17.3, side * (outAt(40, 17.3) + 0.11)));
    // plugs for washing the boiler out
    for (const [d, y] of [[54.7, 22.63], [56, 22.6], [58.7, 22.52], [62.4, 22.36], [65, 22.27], [62.9, 14.65], [66.4, 15.05]]) {
      const z = outAt(d, y);
      const tilt = Math.max(y - 19.2, 0) / 7.2;
      const out: Spot = [0, tilt, side * Math.sqrt(1 - tilt ** 2)];
      const [low, top] = [-0.1, 0.12].map((by): Spot => [at(d), y + out[1] * by, side * z + out[2] * by]);
      kit.add(COAT, stick(low, top, 0.5, 14));
    }
    // irons for lamps beside the nose
    kit.add(RAIL, box(0.14, 1.5, 0.36, at(-6.18), 10.5, side * 6.23), box(0.8, 0.14, 0.36, at(-5.85), 9.78, side * 6.23));
  }
  for (const [d, h] of [[-7.95, 10.5], [-0.25, 20.35]]) kit.add(RAIL, box(0.14, 1.5, 0.36, at(d), h, 0), box(0.6, 0.14, 0.36, at(d + 0.3), h - 0.72, 0));
  // on the left the pipe of the ejector for the brakes, and over the plate a thin one for the gauge of the exhaust
  const pipeAt = (d: number, h: number): [number, number, number] => [d, h, outAt(d, h) + 0.42];
  kit.add(COAT, ...pipe(0.74, ...along(-1, pipeAt(9.6, 20), pipeAt(20.7, 19.93), pipeAt(30, 19.76), pipeAt(43, 19.58), pipeAt(57, 19.42), [66.4, 19.35, 8.5])));
  kit.add(GILT, rod(0.8, 0.3, 'z', at(8.6), 19.95, -6.55, 18), stick([at(8.75), 19.98, -6.9], [at(9.9), 20, -6.98], 0.46, 14));
  for (const d of [17, 26, 35, 44, 53, 61]) kit.add(DARK, box(0.18, 0.95, 0.95, at(d), 19.7, -(outAt(d, 19.7) + 0.3)));
  kit.add(COPPER, ...pipe(0.16, ...along(-1, [2.6, 18.95, 6.62], [15, 18.85, 6.86]))).add(GILT, box(0.8, 0.7, 0.4, at(14.6), 19, -6.95));
}

// ---------------------------------------------------------------------------
// Front

function label(pen: FacePen, livery: Livery): void {
  figures(pen, 'N', -2.84, 8.59, 0.86, 1);
  figures(pen, 'o', -2.03, 8.84, 0.6, 1);
  figures(pen, `${livery.number}`, 1.04, 8.59, 0.88, 1.18);
  pen.text('CLASS', -2.6, 7.6, 0.52, WHITE, 1.3, 'gill');
  pen.text('A4', 2.2, 7.6, 0.52, WHITE, 0.7, 'gill');
}

function front(kit: Car): void {
  for (const side of SIDES) {
    buffer(kit, at(-9.85), at(-6.75), 7.02, side * 5.9, 1, 1.27, COAT);
    oilLamp(kit, at(-6.5), 10.75, side * 6.23);
    // under it two flaps, and pipes along the wheels
    kit.add(M.dark, box(0.3, 3.2, 2.5, at(-4.9), 3.4, side * 2.75));
    for (const [y, end] of [[2.15, 8.6], [2.4, 11.6]]) {
      kit.add(COPPER, ...pipe(0.22, ...along(side, [-4.3, y, 5.4], [-1.5, y, 6.3], [end - 2.8, y + 0.5, 6.6], [end - 0.4, y + 1.1, 6.6], [end, y + 2.1, 6.6])));
      kit.add(GILT, stick([at(end), y + 1.9, side * 6.6], [at(end), y + 2.6, side * 6.6], 0.24, 10));
    }
    // what is seen of the cylinders and of the bars that guide the crossheads
    kit.add(IRON, rod(1.75, 7, 'x', at(7.2), GEAR.bore, side * 7.1, 20));
    kit.add(M.bright, ...[-0.42, 0.42].map((by) => box(9.4, 0.26, 0.24, at(15.6), 7.84, side * (7.4 + by))));
    kit.add(IRON, slabUp(placed([[21, 12.3], [20.4, 12.3], [19.9, 8.6], [20.4, 7.6], [21, 7.6]]), 1.5, side * 5.7));
  }
  kit.add(paint('#a8402f'), rod(0.45, 3.4, 'z', at(-4.6), 3.5, 0, 14));
  screw(kit, at(-7.6), 7, 1);
  kit.add(M.bellows, ...pipe(0.52, [at(-7.5), 7, 2.6], [at(-8.05), 6.9, 2.8], [at(-8.2), 6, 3.35], [at(-8.1), 4.2, 3.5], [at(-7.7), 3, 3.2], [at(-7.2), 2.7, 2.9]));
  // running backwards, one of them has a red glass
  kit.lens('tail', rod(0.42, 0.35, 'x', at(-6.56), 10.7, 6.23, 18), true);
}

// ---------------------------------------------------------------------------
// Cab

const CAB = 9.3;
/** Its side, down to the board, with the opening behind it. */
const SHEET: Point[] = [
  [81.3, 8.42], [77, 8.5], [72.6, 9.14], [69.35, 9.55], [69.35, 22.3], [81.3, 22.3], [81.3, 21.8], [80, 21.75], [79.3, 21.5], [79, 21], [79, 20], [79.2, 19.3], [79.8, 18.85], [81.3, 18.75],
];
/** The upper edge of its front, which is also that of the roof: from the gutter to the middle. */
const BROW: Spot[] = [[69.35, 9.3, 22.2], [68.1, 9.12, 22.84], [67, 8.2, 23.5], [65.6, 6.9, 24.35], [65.25, 4.7, 25.25], [64.95, 3.2, 25.75], [64.6, 1.7, 26.2], [64.5, 0, 26.35]];

function cabSide(pen: SidePen, livery: Livery): void {
  const p = (d: number): number => 81.3 - d; // from its rear edge forwards
  pen.fill(0, pen.width, pen.low, pen.high, BLUE);
  for (const [d0, d1] of [[77.8, 74.25], [73.4, 70.3]]) {
    pen.pane(p(d0), p(d1), 17.6, 21.5, 0.6, '#a5603c', 0.3);
  }
  figures(pen, `${livery.number}`, p(74.8), 14.65, 2.08, 2.36, pen.far ? -1 : 1);
  pen.disc(p(73.2), 9.9, 0.4, INK);
}

/** What closes the space between the casing and the side of the cab, with a window in it that looks forwards. */
function cabFront(kit: Car): void {
  const [foot, ...rest] = casingEnd();
  const inner: Spot[] = [[foot[0], foot[1], foot[2] - 0.25], foot, ...rest];
  // as many places on the outer edge as there are on the end of the casing
  const outer = inner.map(([, , h], i): Spot => (i < 9 ? [69.35, CAB, h] : BROW[i - 8]));
  const pen = new FacePen(9.5, 8.2, 26.5, 20);
  pen.fill(-9.5, 9.5, 8.2, 26.5, BLUE);
  for (const s of SIDES) {
    const pane: Point[] = [[7.95, 20], [9, 20], [9.05, 21.95], [8.7, 22.45], [6.75, 23.85], [6.3, 23.85], [6.25, 23.4], [7.2, 21.6]].map(([a, h]) => [s * a, h]);
    pen.glazed(pane, GOLD, 0.24);
  }
  for (const side of SIDES) {
    const rows = inner.map(([d, a, h], i) => {
      const [far, near]: Spot[] = [[at(outer[i][0]), outer[i][2], side * outer[i][1]], [at(d), h, side * a]];
      return side > 0 ? [far, near] : [near, far];
    });
    kit.paste(pen.canvas, drawnOn(loft(rows.reverse(), 0.5), (_x, h, z) => [0.5 - z / 19, (h - 8.2) / 18.3]));
  }
}

function cab(kit: Car, livery: Livery): void {
  const sheet = placed(SHEET);
  bothSides(11.95, 8.42, 22.3, 26, (pen) => cabSide(pen, livery)).forEach((drawing, far) => papered(kit, drawing, sheet, [at(81.3), at(69.35), 8.42, 22.3], far ? -CAB : CAB));
  for (const side of SIDES) {
    kit.add(COAT, slabUp(sheet, 0.12, side * (CAB - 0.14)));
    kit.add(RAIL, ...pipe(0.24, ...along(side, [80.7, 18.45, 9.2], [80.7, 18.4, 9.75], [80.7, 9.4, 9.75], [80.7, 9.35, 9.2])), ...pipe(0.22, ...along(side, [77.6, 16.6, 9.7], [70, 16.6, 9.7])));
    for (const d of [77.4, 70.2]) kit.add(RAIL, stick([at(d), 16.6, side * 9.2], [at(d), 16.6, side * 9.78], 0.14, 8));
    kit.add(GILT, rod(0.75, 0.3, 'z', 0, 0, 0, 20).scale(1.25, 1, 1).translate(at(74.4), 11.75, side * 9.28));
    // the gutter
    kit.add(COAT, drawn([[9.02, 22.86], [9.12, 22.9], [9.52, 22.12], [9.4, 22.06]].map(([z, y]): Point => [side * z, y]), at(83.4), at(68.9)));
  }
  cabFront(kit);
  // the roof, which has its front edge drawn back at the sides
  const across = (spots: Spot[]): Spot[] => [...spots.map(([d, a, h]): Spot => [at(d), h, a]), ...spots.slice(0, -1).reverse().map(([d, a, h]): Spot => [at(d), h, -a])];
  const eaves = BROW.slice(1);
  kit.add(IRON, loft([across(eaves.map(([, a, h]) => [84, a, h - 0.02 * (9.12 - a)])), across(eaves)], 0.5));
  const section = mirrored(eaves.map(([, a, h]): Point => [a, h - 0.24]));
  kit.add(M.dark, drawn([...section, ...mirrored(eaves.map(([, a, h]): Point => [Math.max(a - 0.2, 0), h - 0.5])).reverse()], at(83.9), at(69.5)));
  kit.add(IRON, slabUp(placed([[81, 25.7], [71.5, 25.7], [71.5, 26.5], [81, 26.35]]), 2.2));
  footplate(kit);
}

// ---------------------------------------------------------------------------

function a4(livery: Livery): THREE.Group {
  const kit = new Car();
  frames(kit, M.bright);
  rearFrames(kit);
  casing(kit, (pen) => label(pen, livery));
  lining(kit);
  chimney(kit);
  fittings(kit);
  front(kit);
  cab(kit, livery);
  const engine = kit.body();
  fitRods(engine, WHEELS, true);
  return engine;
}

/** All of it is blue, and there is no way through it. */
const tender = (): Car => tenderOf({ coat: COAT, brow: COAT, foot: 8.75, arch: 24.5, draw: (pen) => pen.fill(0, pen.width, pen.low, pen.high, BLUE), corridor: false });

/** The engine by itself, with its tender. */
export const A4: Stock = {
  body: (kind, livery) => (kind === 'engine' ? a4(livery) : tender().body()),
  trucks: (kind) => (kind === 'engine' ? [null, null, bogie, pony] : [carrying, carrying]),
  ...driven(GEAR),
  // three cylinders give six beats to a turn of the wheels
  stacks: steam([at(8.5), 27, 0], (Math.PI / 3) * GEAR.wheel, [at(-2), 2.9, 7.2]),
};
