import { box, rod } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type Car, type FacePen, type Shape, type SidePen, buildCar, loft, prism, roofAt } from '../../../kit';
import { DARK, type Point, SIDES, type Spot } from '../../../china/engines';
import { SIX_WHEELS } from '../coaches/heavy-trucks';
import { ALUMINIUM, COAT, LIGHT, SEAM, band } from './j3a-look';
import { knuckle } from '../knuckle';
import { END, HALF, truck } from '../coaches/lightweight';

/**
 * The coaches of the grey train as they were new in 1938, all 85 feet over the couplers. Heights and stripes are those of the works' drawing, the
 * windows are measured on photographs of the works and of the railway. d is a distance from the end that leads, which is the one without a door on
 * the sleepers: so they stand in a photograph of the whole train.
 */

const BODY = 156.13;
export const SECTION: Shape = { half: HALF, bottom: 6.69, gutter: 21.36, rise: 4.5, flat: 2.2 };
export const ROOF = paint('#53575a');
const GLASS = { low: 12.88, high: 17.32, frame: '#4d555b' };
/** The bright line at the foot of the sides and the one under the eaves. */
const TRIM = 0.32;

/** A place along a coach. */
type Place = (d: number) => number;

// ---------------------------------------------------------------------------
// The sides

/** The colours of a side without its band. */
export function ground(pen: SidePen): void {
  const { width, low, high } = pen;
  pen.fill(0, width, low, high, LIGHT);
  pen.fill(0, width, low, low + TRIM, ALUMINIUM);
  pen.fill(0, width, high - TRIM, high, ALUMINIUM);
}

export const window = (pen: SidePen, x0: number, x1: number, low = GLASS.low, high = GLASS.high): void => pen.pane(x0, x1, low, high, 0.55, GLASS.frame, 0.16);

/** A rail to hold on to, on either side of a door from x0 to x1. */
const rails = (pen: SidePen, x0: number, x1: number): void => {
  for (const x of [x0 - 0.6, x1 + 0.6]) pen.line([[x, 8.9], [x, 13.6]], 0.17, ALUMINIUM);
};

/** A door for people, with the lid over its steps under it. The band stops on either side of it. */
export function door(pen: SidePen, x0: number, x1: number): void {
  pen.fill(x0 - 0.2, x1 + 0.2, pen.low + TRIM, pen.high - TRIM, LIGHT);
  pen.seam(x0, x1, 8.4, pen.high - 0.7, SEAM);
  pen.pane((x0 + x1) / 2 - 1.65, (x0 + x1) / 2 + 1.65, 15.1, 19.85, 0.45, GLASS.frame, 0.16);
  rails(pen, x0, x1);
}

/** The door of the kitchen: slats in its lower half. */
function hatch(pen: SidePen, x0: number, x1: number): void {
  pen.fill(x0 - 0.2, x1 + 0.2, pen.low + TRIM, pen.high - TRIM, LIGHT);
  pen.seam(x0, x1, 8.4, 20.5, SEAM);
  pen.pane(x0 + 0.9, x1 - 0.9, 14.7, 19.8, 0.3, GLASS.frame, 0.16);
  for (let y = 9.3; y < 13.6; y += 0.8) pen.fill(x0 + 0.4, x1 - 0.4, y, y + 0.22, SEAM);
}

/** A door that slides, for mail and luggage: so many panes side by side across its top. */
function slider(pen: SidePen, x0: number, x1: number, panes: number): void {
  pen.fill(x0 - 0.2, x1 + 0.2, pen.low + TRIM, 20.4, LIGHT);
  pen.seam(x0, x1, 8.4, 20.2, SEAM, 0.18);
  const step = (x1 - x0 - 0.8) / panes;
  for (let i = 0; i < panes; i++) pen.pane(x0 + 0.6 + i * step, x0 + 0.2 + (i + 1) * step, 15.5, 19, 0.2, GLASS.frame, 0.12);
  rails(pen, x0, x1);
}

/** Where a window begins and ends, and its heights if they are not those of the others. */
type Pane = readonly [from: number, to: number, low?: number, high?: number];

interface Plan {
  /** The windows on the left and on the right, in the direction in which the coach runs. */
  left: Pane[];
  right: Pane[];
  /** Its doors, on both sides unless it is said which. */
  doors: { from: number; to: number; kind: 'door' | 'hatch' | 'slider'; side?: 'left' | 'right'; panes?: number }[];
  /** Where its band ends, if that is not at the end of the side. */
  until?: number;
  /** It has trucks with six wheels. */
  heavy?: boolean;
}

/** The door at the rear of every sleeper. */
const VESTIBULE: Pick<Plan, 'doors' | 'until'> = { doors: [{ from: 149.1, to: 154.2, kind: 'door' }], until: 148.4 };
const row = (count: number, from: number, pitch: number, wide: number): Point[] => Array.from({ length: count }, (_, i) => [from + i * pitch, from + i * pitch + wide]);

const TABLES: Point[] = [[11, 17.8], [25.8, 32.5], [35, 41.9], [44.5, 51.4], [54, 60.8], [68.7, 75.4]];
const ROOMETTES: Point[] = [[10.1, 16.7], [23.9, 30.5], [37.7, 44.5], [51.8, 58.4], [66.9, 73.6], [80, 86.5], [93.9, 100.4], [108, 114.5], [121.9, 128.7], [138.4, 141.5]];
const MAIL: Point[] = [[57.2, 60.1], [66.8, 69.8], [76.3, 79.3], [85.2, 89.8]];

const PLANS = {
  /** Mail in front, sorted under way, and luggage behind it. Its right side is taken to be like the left one. */
  mail: {
    left: MAIL,
    right: MAIL,
    doors: [{ from: 16.1, to: 21.8, kind: 'slider', panes: 2 }, { from: 92.5, to: 98.3, kind: 'slider', panes: 2 }, { from: 134, to: 144.3, kind: 'slider', panes: 3 }],
    heavy: true,
  },
  /** Ten small rooms for one and five for two. */
  mixed: {
    left: [[6.9, 13.6], [24.6, 31.2], [44.5, 51.2], [66.1, 72.8], [80.1, 86.6], [94.2, 100.9], [108.3, 114.9], [122.3, 129.1], [138.3, 142.3]],
    right: [[13.5, 17.9], [20.7, 25.3], [33.7, 37.8], [40.6, 45], [53.7, 57.7], [67.3, 74.1], [81.1, 87.8], [94.8, 101.5], [108.6, 115.2], [122.4, 129.1], [138, 141.9]],
    ...VESTIBULE,
  },
  /** Thirteen rooms for two on the left, along whose doors a corridor runs on the right. */
  bedrooms: {
    left: [...row(6, 10.4, 19.92, 4), ...row(6, 23.2, 19.92, 4), [132.5, 136.5], [139.2, 143.2], [144.7, 147.6, 13.4, 16.6]],
    right: [[15, 21.3], [35, 41.2], [54.8, 61], [74.8, 81], [95, 101], [115.4, 121.4], [132.8, 138.9]],
    ...VESTIBULE,
  },
  /** Seventeen small rooms, on either side of a corridor along the middle. Its right side is taken to be like the left one. */
  roomettes: { left: ROOMETTES, right: ROOMETTES, ...VESTIBULE },
  /** Tables in front, and the kitchen on the right behind them. */
  diner: {
    left: [...TABLES, [101.6, 108.3], [118, 124.7], [134.3, 141]],
    right: [...TABLES, [94.8, 97.7], [106.2, 109.3], [114.1, 116.9], [121.2, 124.2], [127.1, 130], [133.1, 136.1]],
    doors: [{ from: 147.6, to: 152.7, kind: 'door', side: 'left' }, { from: 137.7, to: 142.1, kind: 'hatch', side: 'right' }],
    heavy: true,
  },
} satisfies Record<string, Plan>;

function side(pen: SidePen, { left, right, doors, until = BODY }: Plan): void {
  const x: Place = (d) => BODY - d;
  ground(pen);
  band(pen, x(until), BODY);
  for (const [d0, d1, low, high] of pen.far ? left : right) window(pen, x(d1), x(d0), low, high);
  for (const { from, to, kind, side: only, panes = 1 } of doors) {
    if (only && (only === 'left') !== pen.far) continue;
    if (kind === 'slider') slider(pen, x(to), x(from), panes);
    else (kind === 'hatch' ? hatch : door)(pen, x(to), x(from));
  }
  pen.line([[x(5.9), 9.6], [x(0.6), 9.6]], 0.17, ALUMINIUM);
}

// ---------------------------------------------------------------------------
// What hangs down from the sides, and the ends

/** The lower edge of a side seen from above, at a distance d from its front end and drawn in by `less`. */
export type Edge = (d: number, less: number) => Point;

/** One sheet on either side that bends in under the car, given by where it begins and ends at each height from its foot up to the side. */
export function skirt(kit: Car, edge: Edge, rows: readonly (readonly [h: number, from: number, to: number])[], steps = 1): void {
  for (const s of SIDES) {
    kit.add(COAT.light, loft(rows.map(([h, from, to]) => {
      const less = bent(h);
      const sheet = (more: number): Spot[] => Array.from({ length: steps + 1 }, (_, i): Spot => { const [x, z] = edge(from + ((to - from) * i) / steps, less + more); return [x, h, s * z]; });
      const round = [...sheet(0), ...sheet(0.25).reverse()];
      round.push(round[0]);
      return s > 0 ? round : round.reverse();
    })));
  }
}
/** How far it is drawn in at a height. */
const bent = (h: number): number => 0.02 + 1.3 * (Math.max(SECTION.bottom - h, 0) / 3.3) ** 2;

/** Half the opening over a truck at these heights, the last two of which are above it: it grows wider towards the foot. */
export const OPENING: Point[] = [[3.4, 13.4], [4.6, 12.55], [5.5, 11.7], [6.15, 10.3], [6.75, 10.3]];
/** How far the middle of a truck is from the end of the body. */
export const TRUCK = 21.39;

/** The skirts of a coach with their openings, wider ones for six wheels, and a dark slot at either end. */
function skirts(kit: Car, at: Place, heavy: boolean): void {
  const edge: Edge = (d, less) => [at(d), HALF - less];
  const half = (i: number): number => OPENING[i][1] + (heavy ? 2.1 : 0);
  skirt(kit, edge, OPENING.map(([h], i) => [h, 2, TRUCK - half(i)]));
  skirt(kit, edge, OPENING.map(([h], i) => [h, TRUCK + half(i), BODY - TRUCK - half(i)]));
  skirt(kit, edge, OPENING.map(([h], i) => [h, BODY - TRUCK + half(i), BODY - 2]));
  for (const d of [TRUCK, BODY - TRUCK]) skirt(kit, edge, OPENING.slice(3).map(([h]) => [h, d - half(3), d + half(3)]));
}

/** What can be seen under the skirts of the boxes for batteries, water and cooling, and the sill from end to end over the trucks. */
export function underneath(kit: Car, middle: number): void {
  kit.add(DARK, box(48, 4.4, 14.6, middle, 4.6, 0), box(BODY - 6, 1.3, 5, 0, 6.2, 0));
}

/** The end of a body beyond its side: a corner post as wide as the car on either side, in grey from top to bottom, and the dark cover between them. */
export function collar(kit: Car, x: number, way: 1 | -1): void {
  // the cover lies the same step below the roof all round, deep enough for an even line of ink
  const half = HALF - 0.5;
  const roof = Array.from({ length: 13 }, (_, i): Point => { const z = half * Math.cos((Math.PI * i) / 24); return [z, roofAt(SECTION, z) - 0.7]; });
  const outline: Point[] = [[half, 6.4], ...roof, ...roof.slice(0, -1).reverse().map(([z, y]): Point => [-z, y]), [-half, 6.4]];
  const [a, b] = [x - way * 0.1, x + way * (END - 0.05)];
  kit.add(ROOF, prism(outline, Math.min(a, b), Math.max(a, b)));
  // its corners are rounded, and there is a narrow joint between it and the side; drawn from its foremost point back along the outside
  const post: Point[] = [[1.95, 8.9], [1.5, 9.5], [0.2, 9.5], [0.2, 8.9], [1.95, 8.9]];
  for (const s of SIDES) {
    const rows = [[3.6, 0], [5, 0], [6.3, 0], [21.2, 0], [21.75, 0.85]].map(([h, more]) => post.map(([out, z]): Spot => [x + way * out, h, s * (z - bent(h) - Math.max(z - 8.9, 0) * more)]));
    kit.add(COAT.light, loft(s * way > 0 ? rows : rows.map((line) => line.reverse())));
  }
  knuckle(kit, x + way * END, way, SECTION.bottom);
}

/** A wire on posts along the crown of the roof: the aerial of the radio. */
export function aerial(kit: Car, at: Place, from: number, to: number): void {
  const crown = SECTION.gutter + SECTION.rise;
  const posts = Math.round((to - from) / 5.8);
  kit.add(COAT.under, rod(0.11, to - from + 0.4, 'x', at((from + to) / 2), crown + 0.78, 0, 4));
  for (let i = 0; i <= posts; i++) kit.add(COAT.under, box(0.3, 0.9, 0.8, at(from + ((to - from) * i) / posts), crown + 0.3, 0));
}

/** Low lids over the fans, on either side of the crown. */
export const lids = (kit: Car, at: Place, places: readonly number[]): void => {
  places.forEach((d, i) => kit.add(ROOF, box(3.2, 0.5, 1.6, at(d), 25.66, i % 2 ? 2.4 : -2.4)));
};

const plain = (pen: FacePen): void => pen.fill(-pen.width / 2, pen.width / 2, pen.low, pen.high, '#4d5154');

function car(name: keyof typeof PLANS): Car {
  const plan: Plan = PLANS[name];
  const at: Place = (d) => BODY / 2 - d;
  return buildCar({
    length: BODY,
    shape: SECTION,
    side: (pen) => side(pen, plan),
    end: plain,
    roof: ROOF,
    gangways: { front: false, rear: false },
    fit(kit) {
      collar(kit, BODY / 2, 1);
      collar(kit, -BODY / 2, -1);
      skirts(kit, at, plan.heavy ?? false);
      underneath(kit, at(74));
      if (name !== 'diner') {
        lids(kit, at, [16, 47, 102, 131]);
        return;
      }
      aerial(kit, at, 11.3, 116.5);
      // the vents over the kitchen: three like mushrooms on the crown, a box behind them, and hoods on either flank
      for (const d of [120.6, 126.4, 132.3]) kit.add(COAT.dark, rod(1.95, 0.45, 'y', at(d), 26.5, 0, 14), rod(0.9, 0.8, 'y', at(d), 26, 0, 8));
      kit.add(COAT.dark, box(3.4, 0.7, 2.4, at(141.3), 25.9, 0));
      for (const s of SIDES) for (const d of [118.3, 129.7]) kit.add(COAT.dark, box(2, 1.6, 1.3, at(d), 23.3, s * 8.6));
    },
  });
}

export const COACHES_J3A: Record<string, () => Car> = { mail: () => car('mail'), mixed: () => car('mixed'), bedrooms: () => car('bedrooms'), roomettes: () => car('roomettes'), diner: () => car('diner') };

const BLACK = truck(paint('#5b5f61'), paint('#484c4e'));
/** The truck of a coach: with six wheels under the heavy ones, with four under all others. */
export const truckJ3a = (kind: string) => (kind in PLANS && 'heavy' in PLANS[kind as keyof typeof PLANS] ? SIX_WHEELS : BLACK);
