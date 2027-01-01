import { box } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type Point, SIDES } from '../../../china/engines';
import { type Car, type FacePen, type Shape, type SidePen, buildCar, prism, roofAt, slabUp } from '../../../kit';
import { DARK, END, truck } from '../coaches/lightweight';
import { knuckle } from '../knuckle';
import { BLACK, COAT, LINE, ORANGE, RED, SILVER } from './gs4-look';

/**
 * The coaches of the red and orange train as they were in 1941, smooth from end to end: covers as wide as the cars between them, and skirts between
 * the trucks. The bands are measured on a photograph of a coach of 1956, the windows of the articulated pair on two of the pair that runs in Niles
 * Canyon: 132 feet over the couplers. How the windows of the longer cars were placed is not measured but put together from photographs of whole
 * trains from afar. d is a distance from the front end of a body.
 */

export const SECTION: Shape = { half: 9.53, bottom: 6.55, gutter: 21.35, rise: 4.35, flat: 2.2 };
/** Edges of the bands, a little lower than on the tender where they begin and where they end. */
const EDGE = { sill: 13.05, head: 18.4 };
export const ROOF = paint('#5a5853');
const [GROOVE, RIDGE] = ['#94301f', '#c04f3c'];
const FRAME = '#3a3936';
const SEAM = 'rgba(60, 22, 12, 0.6)';

/** How long the bodies are: of the cars of 79 feet and of one half of the pair. */
export const SINGLE = 145;
const TWIN = 120.9;
/** How far apart the two halves are. */
const JOINT = 3.8;

/** Thin flutes pressed along the side. */
function flutes(pen: SidePen, y0: number, y1: number, count: number): void {
  const step = (y1 - y0) / count;
  for (let i = 0; i < count; i++) {
    pen.fill(0, pen.width, y0 + i * step, y0 + (i + 0.3) * step, GROOVE);
    pen.fill(0, pen.width, y0 + (i + 0.55) * step, y0 + (i + 0.8) * step, RIDGE);
  }
  pen.quiet(0, pen.width, y0, y1);
}

/** The three bands with their silver lines. */
export function bands(pen: SidePen): void {
  const { width, low, high } = pen;
  pen.fill(0, width, low, high, RED);
  flutes(pen, low + LINE, EDGE.sill - LINE / 2, 14);
  flutes(pen, EDGE.head + LINE / 2, EDGE.head + 1.3, 3);
  pen.fill(0, width, EDGE.sill, EDGE.head, ORANGE);
  for (const h of [low + LINE / 2, EDGE.sill, EDGE.head, high - LINE / 2]) pen.fill(0, width, h - LINE / 2, h + LINE / 2, SILVER);
}

/** A window between two places along the side, which nearly fills the orange band. */
export const window = (pen: SidePen, x0: number, x1: number): void => pen.pane(x0, x1, EDGE.sill + 0.42, EDGE.head - 0.42, 0.55, FRAME, 0.2);

/** Large windows for two rows of seats each, so far apart. */
const PITCH = 11.43;
const large = (from: number, count: number): Point[] => Array.from({ length: count }, (_, i) => [from + i * PITCH, from + i * PITCH + 9.3]);
const small = (...at: number[]): Point[] => at.map((d) => [d, d + 3.6]);

interface Plan {
  length: number;
  windows: Point[];
  /** Where the doors for people begin, and where the wide one for luggage does. */
  doors: number[];
  luggage?: number;
}

const PLANS = {
  /** One half of the pair, whose rear end rests on the truck that it shares with the other. */
  twin: { length: TWIN, windows: [[19.8, 26.4], ...large(28.3, 6), ...small(98.7, 106.8, 114.7)], doors: [1.8] },
  chair: { length: SINGLE, windows: [...small(12.5, 20.5), ...large(29, 6), [99.5, 106.2], [109, 115.7], ...small(121.5, 130.5)], doors: [1.8] },
  /** Luggage in front, and seats behind it. */
  combine: { length: SINGLE, windows: [...small(34.5, 42), ...large(52, 6), ...small(123.5, 130)], doors: [137.7], luggage: 12.5 },
  /** A bar in the middle, with tables on either side of it. */
  tavern: { length: SINGLE, windows: [...large(12, 4), ...small(61, 68.5, 76), ...large(85, 4)], doors: [137.7] },
  parlor: { length: SINGLE, windows: [...small(12.5), ...Array.from({ length: 11 }, (_, i): Point => [21.5 + i * 9.4, 28.2 + i * 9.4]), ...small(128.5)], doors: [1.8] },
} satisfies Record<string, Plan>;

/** A door in the colours of the side, with a rail on either side of it. */
export function door(pen: SidePen, x: number): void {
  pen.seam(x, x + 5.5, SECTION.bottom, 20.6, SEAM, 0.14);
  pen.pane(x + 1.3, x + 4.2, 14.1, 18, 0.5, FRAME, 0.18);
  for (const at of [x - 0.65, x + 6.15]) pen.line([[at, 8.6], [at, 13.6]], 0.16, SILVER);
}

function side(pen: SidePen, { length, windows, doors, luggage }: Plan): void {
  bands(pen);
  for (const [d0, d1] of windows) window(pen, length - d1, length - d0);
  for (const d of doors) door(pen, length - d - 5.5);
  if (luggage) {
    pen.seam(length - luggage - 13, length - luggage, SECTION.bottom, 20.6, SEAM, 0.16);
    for (const d of [2.6, 7.6]) pen.pane(length - luggage - d - 2.8, length - luggage - d, 14.6, 17.6, 0.35, FRAME, 0.18);
  }
}

const plain = (pen: FacePen): void => pen.fill(-pen.width / 2, pen.width / 2, pen.low, pen.high, BLACK);

/** The cover between two cars, as wide as they are, from one end of a body outwards. */
export function cover(kit: Car, x: number, way: 1 | -1, deep: number): void {
  const right = Array.from({ length: 9 }, (_, i): Point => { const z = 9.1 * Math.cos((Math.PI * i) / 16); return [z, roofAt(SECTION, z) - 0.4]; });
  const outline: Point[] = [[9.1, SECTION.bottom + 0.4], ...right, ...right.slice(0, -1).reverse().map(([z, y]): Point => [-z, y]), [-9.1, SECTION.bottom + 0.4]];
  const [a, b] = [x - way * 0.1, x + way * deep];
  kit.add(COAT.black, prism(outline, Math.min(a, b), Math.max(a, b)));
}

/** What hangs under the floor: a skirt between the trucks, and one that comes down round the steps at a door. `at` tells where a distance d is. */
export function skirts(kit: Car, at: (d: number) => number, from: number, to: number, doors: { d: number; way: 1 | -1 }[]): void {
  const floor = SECTION.bottom + 0.1;
  for (const s of SIDES) {
    kit.add(COAT.black, box(to - from, floor - 3.1, 0.3, at((from + to) / 2), (floor + 3.1) / 2, s * 9.2));
    for (const { d, way } of doors) {
      const line: Point[] = [[0.3, floor], [0.3, 2.8], [8.2, 2.8], [10.2, 3.7], [13, 5.4], [15.6, floor]].map(([along, h]) => [at(d + way * along), h]);
      kit.add(COAT.black, slabUp(way > 0 ? line : [...line].reverse(), 0.15, s * 9.2));
      for (const h of [3, 4.3, 5.6]) kit.add(COAT.grey, box(5.2, 0.2, 0.5, at(d + way * 4.6), h, s * 9.35));
    }
  }
  kit.add(DARK, box(to - from - 1, floor - 3.5, 15.6, at((from + to) / 2), (floor + 3.5) / 2, 0));
}

function car(name: keyof typeof PLANS): Car {
  const plan: Plan = PLANS[name];
  const { length } = plan;
  const isTwin = name === 'twin';
  const at = (d: number): number => length / 2 - d;
  const kit = buildCar({
    length,
    shape: SECTION,
    side: (pen) => side(pen, plan),
    end: plain,
    roof: ROOF,
    gangways: { front: false, rear: false },
    fit(one) {
      cover(one, length / 2, 1, END - 0.1);
      knuckle(one, length / 2 + END, 1, SECTION.bottom);
      cover(one, -length / 2, -1, isTwin ? JOINT / 2 - 0.03 : END - 0.1);
      if (!isTwin) knuckle(one, -length / 2 - END, -1, SECTION.bottom);
      skirts(one, at, 36, length - (isTwin ? 15 : 36), plan.doors.map((d) => (d < length / 2 ? { d: 0, way: 1 } : { d: length, way: -1 })));
      for (const d of [0.16, 0.36, 0.62, 0.85]) one.add(ROOF, box(3.4, 0.5, 1.5, at(d * length), 25.55, d < 0.5 ? 2.4 : -2.4));
    },
  });
  // the body of a half reaches to the end of its place in the train where the other one follows, and stays back from the other end for the coupler
  if (isTwin) kit.ahead = -(END - 1.5) / 2;
  return kit;
}

export const COACHES: Record<string, () => Car> = { twin: () => car('twin'), chair: () => car('chair'), combine: () => car('combine'), tavern: () => car('tavern'), parlor: () => car('parlor') };

export const TRUCK_COAST = truck(paint('#68645d'), DARK);
