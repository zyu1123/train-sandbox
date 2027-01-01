import type { Livery } from '../../../../data/trains';
import { bar, box, facePolygon } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { onSide, papered, wallOf } from '../../china/modern';
import { Car, M, type SidePen, bothSides, prism, slabUp } from '../../kit';
import { cutUp } from './hst-skin';

/**
 * The Mark 3 coaches of an HST, which all have the same shell: second and
 * first class, and the restaurant car with a buffet. Sizes are those of
 * British Rail's diagram books, checked on photographs of one from the side;
 * distances `d` are from the end that leads.
 */

const LENGTH = 152.5;
const FOOT = 7;
const GUTTER = 23.3;
/** Half the width at a height, from the foot of the body up to the crown. */
const SECTION: [number, number][] = [
  [7.9, FOOT], [8.4, 7.85], [8.9, 9], [9.2, 10.7], [9.26, 12.2], [9.14, 13.8], [8.82, 21.17], [8.55, 21.9], [8.13, 22.6], [7.68, GUTTER],
  [6.99, 23.88], [5.92, 24.51], [4.34, 25.14], [2.3, 25.65], [0, 25.91],
];
/** Where the skin is drawn in a little at the doors, and where the corners of the end begin. */
const DOOR = 7.5;
const CORNER = 1.7;

const GLASS = [15.05, 19.5] as const;
const DARK = '#2f3335';
const SEAM = 'rgba(24, 30, 32, 0.5)';

/** What a coach is for, and so where it has windows: from and to along either side, and their lower and upper edges. */
interface Kind {
  number: string;
  /** The colour of the stripe along the edge of the roof, which tells what is inside, and how far it reaches. */
  stripe?: readonly [colour: 'first' | 'food', d0: number, d1: number];
  windows(far: boolean): (readonly [d0: number, d1: number, y0?: number, y1?: number])[];
  /** The windows of the washrooms, with a flap of white glass above a bar. */
  white(far: boolean): number[];
}

/** The eight wide windows, which are 2180 mm apart. */
const wide = (first: number, count: number): (readonly [number, number])[] => Array.from({ length: count }, (_, i) => [first + i * 14.73, first + 12.1 + i * 14.73]);
const saloon = () => wide(18.64, 8);
const washrooms = (far: boolean): number[] => (far ? [] : [12.4, 136.3]);
/** Above the counters of the kitchen the windows begin higher up, and those on the left are no more than slits. */
const HIGH = 16.4;
const SLIT = 17.75;

const KINDS: Record<string, Kind> = {
  second: { number: '42003', windows: saloon, white: washrooms },
  first: { number: '41003', stripe: ['first', 0, LENGTH], windows: saloon, white: washrooms },
  buffet: {
    number: '40001',
    stripe: ['food', 0, 73],
    windows: (far) => [
      ...wide(77.5, 4),
      ...(far
        ? [[18.46, 30.1, SLIT], [34, 45.7, SLIT], [54.5, 60.1, HIGH], [71.1, 75]] as const
        : [[11.2, 15, HIGH], [18.46, 30.1, HIGH], [34, 45.7, HIGH], [48.5, 60.1, HIGH], [63, 68.2, HIGH]] as const),
    ],
    white: (far) => (far ? [] : [137.1]),
  },
};

/** How a livery is painted, in which colours the stripes are, and where the number stands. */
interface Look {
  body(pen: SidePen): void;
  stripes: Record<'first' | 'food', string>;
  letters: readonly [y: number, colour: string];
}

const BLUE = '#1f5068';
const GREY = '#c4c9c5';
const WHITE = '#ecebe3';
const CREAM = '#d2cbb8';
const ROOF = '#707473';
const END = '#33393c';
/** The grey panel goes on behind that of the power car, and the roof begins where it does there. */
const PANEL = [14.08, 20.55] as const;
const BROW = 21.92;

const LOOKS: Record<string, Look> = {
  blue: {
    body(pen) {
      pen.fill(0, LENGTH, FOOT, GUTTER, BLUE);
      pen.fill(0, LENGTH, ...PANEL, GREY);
      for (const y of PANEL) pen.fill(0, LENGTH, y - 0.08, y + 0.08, WHITE);
      pen.quiet(0, LENGTH, PANEL[0] - 0.3, PANEL[0] + 0.3);
      pen.quiet(0, LENGTH, PANEL[1] - 0.3, PANEL[1] + 0.3);
    },
    stripes: { first: '#e2b23c', food: '#c4543c' },
    letters: [12.2, WHITE],
  },
  exec: {
    body(pen) {
      pen.fill(0, LENGTH, FOOT, GUTTER, CREAM);
      pen.fill(0, LENGTH, 14.05, PANEL[1], '#585b60');
      pen.fill(0, LENGTH, 13.2, 14.05, WHITE);
      pen.fill(0, LENGTH, 12, 13.2, '#b23a31');
    },
    stripes: { first: '#e2b23c', food: '#b23a31' },
    letters: [10.7, '#4a4c4e'],
  },
};

function side(pen: SidePen, kind: Kind, look: Look): void {
  const at = (d: number): number => LENGTH - d;
  look.body(pen);
  if (kind.stripe) {
    const [colour, d0, d1] = kind.stripe;
    pen.fill(at(d1), at(d0), PANEL[1] + 0.08, BROW, look.stripes[colour]);
  }
  pen.fill(0, LENGTH, BROW, GUTTER, ROOF);
  for (const [d0, d1, y0 = GLASS[0], y1 = GLASS[1]] of kind.windows(pen.far)) pen.pane(at(d1), at(d0), y0, y1, Math.min(0.95, (y1 - y0) / 2), DARK, 0.12);
  for (const d of kind.white(pen.far)) {
    pen.pane(at(d + 3.8), at(d), ...GLASS, 0.75, DARK, 0.12);
    pen.round(at(d + 3.7), at(d + 0.1), 17.3, GLASS[1] - 0.1, 0.6, '#b9c4bf');
    pen.fill(at(d + 3.8), at(d), 17.1, 17.35, DARK);
  }
  // a door at either end, with a window that is let down, and the panel that is pressed into it
  for (const [d, way] of [[0, 1], [LENGTH, -1]]) {
    const x = (from: number): number => at(d + way * from);
    pen.seam(Math.min(x(2.4), x(7.6)), Math.max(x(2.4), x(7.6)), 8.45, 21.3, SEAM, 0.12);
    pen.line([[x(6.9), 20.4], [x(6.9), 12.9], [x(3.2), 12.9]], 0.1, 'rgba(24, 30, 32, 0.28)');
    pen.pane(Math.min(x(2.7), x(5.7)), Math.max(x(2.7), x(5.7)), 14.95, 19.35, 0.12, DARK, 0.16);
    pen.fill(Math.min(x(2.7), x(5.7)), Math.max(x(2.7), x(5.7)), 19.1, 19.35, '#c9cdcb');
    pen.fill(x(6.5) - 0.45, x(6.5) + 0.45, 13.98, 14.2, '#c9cdcb');
  }
  pen.text(`W${kind.number}`, 14.5, look.letters[0], 0.8, look.letters[1], undefined, 'narrow');
}

type Spot = [number, number, number];

/** The shell: a section that is the same from end to end but for the doors, where it is a little narrower, and for the corners. */
function shell(kit: Car, kind: Kind, look: Look): void {
  const gutter = SECTION.findIndex(([, y]) => y === GUTTER);
  /** The section so far from an end of the car: beyond the corners the wall runs in to the gangway, and the roof bends down a little. */
  const ring = (x: number, narrow: number, isEnd: boolean): Spot[] => {
    const half = SECTION.map(([z, y], i): Spot => {
      if (i < gutter) return isEnd ? [x, y, 4.7] : [x, y, z - narrow];
      return isEnd ? [x, y - 0.35 - (y - GUTTER) * 0.13, z * 0.93] : [x, y, z ? z - narrow : 0];
    });
    return [...half, ...half.slice(0, -1).reverse().map(([at, y, z]): Spot => [at, y, -z])];
  };
  const L = LENGTH / 2;
  const rows = [ring(-L, 0, true), ring(CORNER - L, 0.34, false), ring(DOOR - L, 0, false), ring(L - DOOR, 0, false), ring(L - CORNER, 0.34, false), ring(L, 0, true)];
  const last = rows[0].length - 1;
  const ends = [[0, 1], [4, 5]] as const;
  const [right, left, roof, ...corners] = cutUp(rows, [
    [1, 4, 0, gutter],
    [1, 4, last - gutter, last],
    [0, 5, gutter, last - gutter],
    ...ends.flatMap(([from, to]) => [[from, to, 0, gutter], [from, to, last - gutter, last]] as const),
  ], 0.45);
  const [near, far] = bothSides(LENGTH, FOOT, GUTTER, 14, (pen) => side(pen, kind, look));
  kit.paste(near, papered(right, onSide(LENGTH, FOOT, GUTTER, 1))).paste(far, papered(left, onSide(LENGTH, FOOT, GUTTER, -1)));
  kit.add(paint(ROOF), roof).add(paint(END), ...corners);
  // what closes the ends: the wall behind the gangway, and the end of the roof above it
  const top = rows[5].filter(([, , z], i) => i >= gutter && i <= last - gutter && Math.abs(z) < 9);
  for (const end of [1, -1]) {
    const wall = facePolygon([[-4.7, FOOT], [4.7, FOOT], [4.7, top[0][1]], ...top.map(([, y, z]) => [z, y] as const), [-4.7, top[0][1]]], L);
    kit.add(paint(END), end > 0 ? wall : wall.rotateY(Math.PI));
  }
}

/** Ribs along the roof, at either end a flat box in the middle of it, and over a kitchen the ventilators. */
function roof(kit: Car, hasKitchen: boolean): void {
  const [plain, rib] = [paint(ROOF), paint('#5b5f5d', 'bare', 0)];
  for (const s of [1, -1]) for (const [z, y] of [[0.85, 25.84], [2.55, 25.62], [4.2, 25.2], [5.75, 24.6], [7, 23.9]]) kit.add(rib, box(144, 0.14, 0.2, 0, y, s * z));
  for (const x of [-1, 1]) kit.add(plain, box(5.4, 0.9, 7.6, x * (LENGTH / 2 - 3.7), 25.95, 0));
  if (!hasKitchen) return;
  const [vent, x] = [paint('#5b5f5e'), (d: number): number => LENGTH / 2 - d];
  for (const [d0, d1, a, b] of [[47.9, 51, 0.3, 3.9], [47.9, 51, -3.9, -0.3], [54, 57.2, -4.7, -2.3]]) {
    const top = (z: number): number => 26.5 - 0.043 * z * z;
    kit.add(vent, prism([[b, 25], [b, top(b)], [a, top(a)], [a, 25]], x(d1), x(d0)));
  }
  kit.add(vent, box(2.8, 0.5, 1.3, x(59.2), 26, 0), box(3.1, 0.5, 1.3, x(67.3), 26, 0));
}

const DUST = '#7f786a';
/** The outline of the skirt between the bogies, behind which everything hangs that a coach needs. */
const SKIRT = [[-39.3, FOOT + 0.05], [-37.5, 1.85], [37.5, 1.85], [39.3, FOOT + 0.05]] as const;
const SKIRT_HALF = 7.85;

function skirt(pen: SidePen): void {
  const [slot, lit, edge] = ['#4c4840', '#8f8878', 'rgba(40, 36, 30, 0.55)'];
  pen.fill(0, pen.width, pen.low, pen.high, DUST);
  // from the front backwards: lids with their catches, slats before the fans, and a lamp
  for (const [x0, x1, y0, y1] of [[67.4, 74.4, 2.3, 6.4], [58.3, 65.6, 3.5, 6.4], [50.6, 57.6, 3.5, 6.4], [23.4, 31.2, 2.1, 6.5], [15.6, 22.8, 2.1, 6.5], [6.4, 9.6, 2.6, 6.2]]) {
    pen.seam(x0, x1, y0, y1, edge, 0.1);
    for (const x of [x0 + 1.4, x1 - 1.4]) pen.fill(x - 0.35, x + 0.35, y0 + 0.5, y0 + 0.65, slot);
  }
  for (const [x0, x1, y0, y1, slats] of [[43.6, 48.8, 2.3, 6.3, 10], [37, 42.8, 4.6, 6.3, 4], [30.6 + 1.6, 36.2, 4.6, 6.3, 4], [10.8, 15, 3, 6.3, 8]]) pen.louvre(x0, x1, y0, y1, slats, slot, lit);
}

/** What hangs under the floor, and the steps and the rails beside the doors. */
function under(kit: Car): void {
  const L = LENGTH / 2;
  kit.add(M.dark, box(LENGTH - 2 * CORNER - 0.3, 0.3, 15.6, 0, FOOT + 0.17, 0));
  kit.add(paint(DUST), slabUp(SKIRT, SKIRT_HALF));
  const [near, far] = bothSides(78.6, 1.85, FOOT + 0.05, 12, skirt);
  ([[1, near], [-1, far]] as const).forEach(([s, drawing]) => kit.paste(drawing, papered(wallOf(SKIRT, SKIRT_HALF + 0.06, s), onSide(78.6, 1.85, FOOT + 0.05, s))));
  const [step, rail] = [paint('#b3b3aa'), paint(WHITE)];
  for (const end of [1, -1]) {
    for (const s of [1, -1]) {
      kit.add(step, box(6, 0.24, 1.3, end * (L - 5.1), 7.72, s * 8.6));
      kit.add(rail, bar([end * (L - 8.6), 8.9, s * 9.02], [end * (L - 8.6), 13.6, s * 9.3], 0.3));
      // the buffers are drawn back while coaches are coupled for good
      kit.add(M.dark, box(3.4, 1.3, 1.5, end * (L - 3.8), 5.5, s * 5.6), box(0.6, 2, 0.5, end * (L - 4.3), 6.4, s * 5.6));
    }
    kit.add(M.dark, box(4.2, 1.2, 1.7, end * (L - 0.5), 5.4, 0), box(3, 2, 2.4, end * (L - 3), 6, 0));
    // hoses and boxes fill the room behind the coupler
    kit.add(M.dark, box(4.4, 2.3, 10.4, end * (L - 6), 6, 0), box(0.5, 3.8, 0.4, end * (L - 2.3), 5.25, 2.2), box(0.5, 3.8, 0.4, end * (L - 2.3), 5.25, -2.6));
    // the gangway to the next coach
    kit.add(paint('#454a4b'), box(1.6, 14.9, 1.1, end * (L + 0.65), 15.8, 4), box(1.6, 14.9, 1.1, end * (L + 0.65), 15.8, -4), box(1.6, 1.1, 6.9, end * (L + 0.65), 22.7, 0));
  }
}

export function mark3(kind: string, livery: Livery): Car {
  const kit = new Car();
  const look = LOOKS[livery.id];
  shell(kit, KINDS[kind], look);
  roof(kit, kind === 'buffet');
  under(kit);
  return kit;
}
