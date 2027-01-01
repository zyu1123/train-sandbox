import type { Lit } from '../../../../data/trains/kinds';
import { type Assembly, bar, box, rod, shade } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { type Point, type Spot, drawn } from '../../china/engines';
import { atEnd, onFace, onSide, papered } from '../../china/modern';
import { type BogieStyle, Car, FacePen, M, loft, mirrored, oval, prism, slab, slabUp } from '../../kit';
import { DEEP, EAVES, EDGE, FOOT, LINING, LONG, SIDES_OF, TEAK, drawSide } from './teak-sides';

/**
 * The teak coaches that Nigel Gresley had built for the east coast of Britain: one with a room for the guard, an open
 * one and a buffet car, all on one shell with bowed ends, over which the roof comes down a little.
 */

const SIDES = [1, -1] as const;
/** Half its width at a height: drawn in towards the foot, and a little towards the roof as well. */
const WALL: Point[] = [[8.76, FOOT], [9, 9.2], [9.2, 10.5], [9.34, 11.8], [9.46, 14.05], [9.31, EAVES]];
/** How far the corners are set back from the middle of an end, and how far any other part of it is: `k` runs from -1 at one corner to 1 at the other. */
const BOW = 1.65;
const bowed = (k: number): number => LONG / 2 - BOW * k * k;
/** The corners. */
const END = LONG / 2 - BOW;

/** Half the width of the roof and the height of its edge. At an end it rises less than elsewhere and is more pointed, and it has its full height so far from there. */
const [REACH, EDGE_OF_ROOF] = [9.62, 21.64];
const DOME = 8.8;
/** Places across the roof and the ends, nearer to one another where it bends most. */
const ACROSS = Array.from({ length: 13 }, (_, i) => Math.cos((Math.PI * i) / 12));

/** How high the roof is, `a` from its middle and `d` from an end. */
function roofAt(a: number, d: number): number {
  const full = Math.sqrt(1 - (1 - Math.min(d / DOME, 1)) ** 2);
  const n = 1.8 + 0.5 * full;
  return EDGE_OF_ROOF + (2.65 + 1.91 * full) * (1 - Math.min(Math.abs(a) / REACH, 1) ** n) ** (1 / n);
}

/** How each of them is roofed: the paint, and where the ventilators stand along the ridge. */
const ROOFS: Record<string, readonly [colour: string, ventilators: readonly number[]]> = {
  open: ['#aeaca3', [8.2, 14.9, 28.96, 41.81, 67.65, 93.44, 106.39]],
  brake: ['#a19f97', [9.41, 21.17, 37.05, 52.56, 67.64, 81.02, 94.34, 107.49, 121.43].map((x) => LONG - x)],
  buffet: ['#c6c3b8', [9.1, 24.49, 55.8, 68.52, 81.51, 94.43, 107.14]],
};

/** Clips on the edge of the roof for a long board with the name of a train. The board has none on it. */
const CLIPS = [36.95, 53.4, 70.4, 87].map((x) => x - LONG / 2);

function roof(kit: Car, kind: string): void {
  const [colour, ventilators] = ROOFS[kind];
  /** The section `d` from an end, which juts out over the wall by so much and hangs down so far. */
  const row = (end: number) => ([d, out = 0, drop = 0]: number[]): Spot[] =>
    ACROSS.map((k) => {
      const a = k * REACH;
      return [end * (bowed((a / REACH) * Math.sqrt(Math.max(1 - d / DOME, 0))) - d + out), roofAt(a, d) - drop, a];
    });
  const near = [[0, -0.05, 0.3], [0, 0.22, 0.3], [0, 0.22], [1], [2.6], [5], [DOME]];
  kit.add(paint(colour), loft([...near.map(row(-1)), ...near.map(row(1)).reverse()], 0.9));
  for (const side of SIDES) {
    // a strip that leads the rain to the ends, highest in the middle
    const strip = [[1.5, 9.5], [4.5, 9.45], [8.5, 9.38], [14, 9.27], [26, 9.04], [44, 8.76]].flatMap(([d, out]) => [[d, d, out], [LONG - d, d, out]]).sort(([a], [b]) => a - b);
    kit.add(paint(shade(colour, 0.86), 'bare'), loft(strip.map(([x, d, out]): Spot[] => {
      const across = [0.1, 0.1, -0.16].map((off, i): Spot => [x - LONG / 2, roofAt(out + off, d) + [-0.06, 0.2, 0.02][i], side * (out + off)]);
      return side > 0 ? across : across.reverse();
    })));
    // the moulding under its edge
    kit.add(paint('#925437'), loft([[REACH, EDGE_OF_ROOF + 0.02], [REACH, EAVES + 0.03], [9.2, EAVES - 0.12]].map(([a, y]): Spot[] => [[-side * END, y, side * a], [side * END, y, side * a]])));
    for (const x of CLIPS) kit.add(M.steel, bar([x, 21.75, side * 9.6], [x, 22.75, side * 9.32], 0.24));
    kit.add(paint('#ded5bd'), slabUp([[CLIPS[1] - 0.4, 21.95], [CLIPS[2] + 0.4, 21.95], [CLIPS[2] + 0.4, 22.6], [CLIPS[1] - 0.4, 22.6]], 0.1, side * 9.62));
  }
  for (const x of ventilators) kit.add(M.dark, rod(0.62, 1.7, 'x', x - LONG / 2, 26.4, 0, 7));
}

/** Half the breadth of an end, and the heights between which it is drawn. */
const FACE = [9.46, FOOT, 24.3] as const;

/** An end: panels on either side of a door. */
function face(wood: string): HTMLCanvasElement {
  const [half, low, high] = FACE;
  const pen = new FacePen(half, low, high, 14);
  pen.fill(-half, half, low, high, wood);
  for (const side of SIDES) {
    pen.fill(side * 4.3, side * 6.1, low, 24, shade(wood, 0.92));
    pen.fill(side * 7.6, side * 9, low, 24, shade(wood, 0.95));
    for (const a of [4.35, 6.1, 7.62, 8.98]) {
      pen.fill(side * a + 0.05, side * a + 0.23, low + 0.4, 24, EDGE);
      pen.fill(side * a - 0.1, side * a + 0.1, low + 0.4, 24, LINING);
    }
  }
  pen.fill(-half, half, low + 0.35, low + 0.52, LINING);
  pen.quiet(-half, half, low, high);
  // the arch of wood under the roof
  const arch = Array.from({ length: 33 }, (_, i): Point => {
    const a = half * (i / 16 - 1);
    return [a, roofAt(a, 0) - 0.2];
  });
  pen.line(arch, 0.62, '#8a5236');
  pen.fill(-4.1, 4.1, low, 23.4, shade(wood, 0.84));
  pen.fill(-2.5, 2.5, 8.5, 21.6, shade(wood, 1.06));
  for (const [x0, x1] of [[-2.1, -0.15], [0.15, 2.1]]) for (const [y0, y1] of [[9.4, 13.6], [14.5, 21.1]]) pen.seam(x0, x1, y0, y1, DEEP, 0.14);
  pen.disc(1.9, 14.05, 0.2, LINING);
  return pen.canvas;
}

/** The way through to the next coach: a frame that is held against that of its neighbour. */
const GATE = mirrored([[1.7, 7.65], [2.1, 6.95], [3.9, 6.95], [4.25, 7.6], [4.25, 22.4], [3.9, 23.3], [2, 23.7], [0, 23.8]]);
const HOLE = mirrored([[3.3, 8.6], [3.3, 21.4], [2.7, 22.05], [0, 22.15]]);
const RUBBER = paint('#5a5550');
/** Its buffers are flattened above and below. */
const PAD = oval(0, 6.9, 1.55, 1.55, 14).map(([z, y]): Point => [z, Math.min(Math.max(y, 5.6), 8.2)]);

function ends(kit: Car, wood: string): void {
  const sheet = face(wood);
  const rows = [
    // up to the roof
    ...[1, 0.5].map((part) => ACROSS.map((k): Spot => [bowed(k), EDGE_OF_ROOF + (roofAt(k * REACH, 0) - 0.1 - EDGE_OF_ROOF) * part, k * REACH])),
    ...[...WALL, [REACH, EAVES + 0.03] as Point, [REACH, EDGE_OF_ROOF - 0.1] as Point].reverse().map(([half, y]) => ACROSS.map((k): Spot => [bowed(k), y, k * half])),
  ];
  const beam = [...ACROSS.map((k): Point => [bowed(k) - 0.12, k * 8.3]), [LONG / 2 - 3, -8.3] as Point, [LONG / 2 - 3, 8.3] as Point];
  for (const end of SIDES) {
    kit.paste(sheet, papered(atEnd(end, loft(rows, 1.2)), onFace(...FACE, end)));
    kit.add(M.dark, atEnd(end, slab(beam, 5.9, 8.12)));
    for (const side of SIDES) kit.add(paint('#96705a', 'bare'), atEnd(end, rod(0.5, 0.36, 'x', bowed(0.65), 13, side * 6.1, 8)));
    coupling(kit, end, LONG / 2);
  }
}

/** What an end at `x` meets that of the next coach with: the way through, the coupler and, unless both of them rest on one bogie, two buffers. */
export function coupling(kit: Car, end: 1 | -1, x: number, buffers = true): void {
  kit.add(RUBBER, atEnd(end, drawn(GATE, x - 0.5, x + 1.15, [HOLE])));
  kit.add(M.dark, atEnd(end, box(1.6, 1.2, 1.3, x + 0.1, 6.6, 0)));
  for (const side of buffers ? SIDES : []) {
    const pad = prism(PAD.map(([z, y]): Point => [z + side * 5.88, y]), x + 0.45, x + 0.8);
    kit.add(M.dark, atEnd(end, rod(0.72, 1.5, 'x', x - 0.2, 6.9, side * 5.88, 9)), atEnd(end, pad));
  }
}

/** What is under the floor: sole bars, trusses that keep it from sagging, boxes for batteries, and a cylinder. */
export function underframe(kit: Car, end: number, reach = 28.2): void {
  kit.add(M.dark, box(end * 2, 0.5, 17.4, 0, 7.86, 0));
  for (const side of SIDES) {
    kit.add(paint('#80604d'), box(end * 2, 1.4, 0.5, 0, 6.94, side * 8.4));
    const z = side * 7.9;
    kit.add(M.dark, bar([-reach, 6.5, z], [-10.3, 1.5, z], 0.5), bar([-10.5, 1.5, z], [10.5, 1.5, z], 0.5), bar([10.3, 1.5, z], [reach, 6.5, z], 0.5));
    for (const x of [-10.3, 10.3]) kit.add(M.dark, box(0.6, 6.2, 0.44, x, 4.55, z));
  }
  kit.add(M.black, box(16.2, 4.9, 2.6, 0.9, 5.25, 5.6), box(9.4, 4.9, 2.6, -4, 5.25, -5.6), rod(0.85, 7, 'x', -15, 5.15, 5.4, 10), rod(1.35, 2.4, 'z', 26.4, 3.2, -5.2, 12));
  kit.add(M.dark, box(4, 2.2, 0.6, -15, 6.7, 5.4), box(0.5, 4, 0.7, 26.4, 5.8, -5.2));
}

/** Boards along the foot of a coach to step on, each `long` about an `x`. */
const step = (kit: Car, side: number, x: number, long: number): unknown => kit.add(M.steel, box(long, 0.24, 1, x, 6.5, side * 9.05));

/** From this box beside his room the guard can look along the train. */
function lookout(kit: Car): void {
  const [x0, x1] = [55.9, 61.2];
  const section: Point[] = [[9.3, 14.75], [10.02, 15.5], [10.02, 18.1], [9.3, 19.3]];
  kit.add(paint(shade(TEAK, 0.96)), drawn(section, x0, x1));
  kit.add(M.grille, box(0.06, 2, 0.4, x0 - 0.02, 16.9, 9.68));
}

// ---------------------------------------------------------------------------
// The coaches

/** The wood of the buffet car is darker than that of the others. */
const woodOf = (kind: string): string => (kind === 'buffet' ? shade(TEAK, 0.82) : TEAK);

/** One of the three. */
export function teak(kind: string, lit: Lit): Car {
  const kit = new Car();
  SIDES_OF[kind].forEach((look, i) => {
    const side = SIDES[i];
    const wall = loft([...WALL].reverse().map(([a, y]): Spot[] => [[-side * END, y, side * a], [side * END, y, side * a]]), 1.2);
    kit.paste(drawSide(look).canvas, papered(wall, onSide(LONG, FOOT, EAVES, side)));
    for (const [x0] of look.doors) step(kit, side, side * (x0 + 2 - LONG / 2), 5.4);
  });
  ends(kit, woodOf(kind));
  roof(kit, kind);
  underframe(kit, END);
  if (kind === 'brake') lookout(kit);
  if (lit) tailLamp(kit, bowed(0.65), lit);
  return kit;
}

/** An oil lamp with a red glass, which hangs from an iron on the last wall, `x` from the middle. */
export function tailLamp(kit: Car, x: number, end: 1 | -1, y = 11): void {
  const z = 6.1;
  const top = y + 1.7;
  const add = (...[coating, ...solids]: Parameters<Car['add']>): unknown => kit.add(coating, ...solids.map((solid) => atEnd(end, solid)));
  add(paint('#f1eee5', 'bare'), box(1, 1.4, 1.4, x + 0.75, y, z), rod(0.42, 0.5, 'y', x + 0.75, y + 0.9, z, 10));
  add(M.steel, bar([x + 0.75, y + 0.7, z - 0.6], [x + 0.75, top, z - 0.35], 0.12), bar([x + 0.75, y + 0.7, z + 0.6], [x + 0.75, top, z + 0.35], 0.12), bar([x + 0.75, top, z - 0.4], [x + 0.75, top, z + 0.4], 0.12), box(0.6, 0.4, 0.9, x + 0.15, y - 0.3, z));
  kit.lamp(end > 0 ? 'tail' : 'rear-tail', 0.42, end * (x + 1.25), y, end * z);
}

/** Half of the plate that is the side of his bogie, from the middle outwards along its upper edge and back again. */
const PLATE: Point[] = [[0, 4.98], [5.5, 4.98], [7.05, 5.8], [9.2, 5.9], [14.1, 5.55], [14.7, 4.5], [14.4, 4.22], [11.9, 4.1], [10.9, 3.2], [10.3, 1.75], [7.2, 1.75], [6.6, 3.2], [5.8, 3.42], [0, 3.42]];

function truck(kit: Assembly): void {
  for (const side of SIDES) {
    const z = side * 7;
    kit.add(M.bogie, slabUp(mirrored(PLATE).reverse(), 0.17, z), box(11.4, 0.26, 0.7, 0, 3.5, z + side * 0.1), box(11.4, 0.26, 0.7, 0, 4.9, z + side * 0.1));
    for (const x of [-8.755, 8.755]) {
      kit.add(M.dark, box(1.6, 1.6, 1.5, x, 3.65, side * 6.2), box(2.1, 2.4, 0.6, x, 3.7, z + side * 0.3)).add(M.bogie, box(1.3, 1.5, 0.26, x, 3.6, z + side * 0.65));
    }
    kit.add(M.dark, box(6, 0.7, 0.9, 0, 2.6, side * 6.6), box(7.4, 0.42, 1.4, 0, 2.05, side * 6.6), box(0.6, 1.6, 0.6, -2.4, 2.9, side * 6.7), box(0.6, 1.6, 0.6, 2.4, 2.9, side * 6.7));
  }
  kit.add(M.dark, box(4.4, 1.5, 13.7, 0, 4, 0));
  for (const x of [-13.7, 13.7]) kit.add(M.bogie, box(0.6, 0.6, 13.8, x, 5, 0));
}

/** The bogie with two bolsters, eight and a half feet long, under all the coaches of these two trains. */
export const TRUCK_GRESLEY: BogieStyle = { base: 17.51, wheel: 3.65, frame: 'none', wheels: ['#98938a', '#5d5750', '#46413c'], own: truck };
