import { box } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { type BogieStyle, type Car, M, type Outline, SASH, type SidePen, loft, prism } from '../../kit';
import { type Rib, buildShell } from '../kit/shell';
import { BAND, BELLOWS, DARK, DEEP, FAINT, FINE, GRILLE, MOTOR, ROOF, SEAM, SHARED, WHITE, at, bands, doorSeams, full, grille, open, placed, slant } from './tgvparts';

/**
 * The trailers of the first TGV. Eight of them hang between the power cars: the outer ones, which have a bogie of their
 * own at that end, and six that are shorter and rest on the bogies that they share with their neighbours. Where the
 * windows and doors are is from a drawing of the whole train, and what the outer ones look like from photographs of the sets 16 and 52.
 */

/** Lengths of an outer trailer and of one between them, and from its end to the middle of the gap, where the pivot is. */
const OUTER = 132.15;
const INNER = 112.775;
const JOINT = 2.05;
/** From the front end of an outer trailer, which is the one next to the power car, back to the pivot of its own bogie. */
const PIVOT = 17.34;

const HALF = 9.075;
const SECTION: Outline = [[HALF, 9], [HALF, 13.5], [8.87, 16.9], [7.9, 20.5], [5.3, 21.1], [2.6, 21.38], [0, 21.4]];
const CROWN = SECTION.slice(3).reverse();
/** The height of the roof at a distance from the middle. */
const roofAt = (a: number): number => {
  const i = CROWN.findIndex(([out]) => out >= Math.abs(a));
  const [[a0, y0], [a1, y1]] = [CROWN[i - 1], CROWN[i]];
  return y0 + ((y1 - y0) * (Math.abs(a) - a0)) / (a1 - a0);
};

/** Ribs from where the skirt is full to where it is open over a bogie, and the other way round. */
const opening = (d: number, way: 1 | -1): Rib[] => [at(d, full(HALF), SECTION), at(d + way * 2, slant(HALF), SECTION), at(d + way * 2.7, open(HALF), SECTION)];
const rear = (length: number): Rib[] => [...opening(length - 12.45, 1), at(length, open(HALF), SECTION)];
const closing = (d: number): Rib[] => opening(d, -1).reverse();
const INNER_RIBS: Rib[] = [at(0, open(HALF), SECTION), ...closing(12.45), ...rear(INNER)];
const OUTER_RIBS: Rib[] = [at(0, full(HALF), SECTION), ...opening(PIVOT - 13.6, 1), ...closing(PIVOT + 14.5), ...rear(OUTER)];

type Span = readonly [from: number, to: number];

/** What there is on one side of a trailer, as distances back from its front end. */
interface Side {
  wide: readonly Span[];
  narrow?: readonly Span[];
  /** Those of the wide ones whose upper part slides. */
  sliding?: readonly number[];
  /** The edge of the door that is nearer to the end of the car, and whether that is the front end. */
  door: number;
  way: 1 | -1;
  /** The louvres in the skirt. */
  slats: readonly Span[];
}

interface Plan {
  figure: string;
  right: Side;
  left?: Side;
}

const moved = (spans: readonly Span[], by: number): Span[] => spans.map(([from, to]) => [from + by, to + by]);
/** The same side on a trailer that stands the other way round. */
const reversed = ({ wide, narrow, sliding, door, slats }: Side, length: number): Side => {
  const back = (spans: readonly Span[]): Span[] => spans.map(([from, to]): Span => [length - to, length - from]);
  return { wide: back(wide), narrow: narrow && back(narrow), sliding, door: length - door, way: -1, slats: back(slats) };
};

const SALOON: Side = {
  wide: moved([[23.4, 32.9], [36.9, 46.8], [50.4, 60.2], [64.1, 74], [77.7, 87.4], [91.3, 101.1]], -JOINT),
  narrow: moved([[104.8, 110.2]], -JOINT),
  door: 13.6 - JOINT,
  way: 1,
  slats: moved([[29.5, 42.5]], -JOINT),
};

/** By the name of the model: the first and the last trailer, then those of first class, the one with the bar, and those of second class. */
const PLANS: Record<string, Plan> = {
  first: {
    figure: '1',
    right: { wide: moved([[35.7, 45.2], [48.4, 57.7], [60.9, 70.4], [73.5, 83], [86.1, 95.6], [98.8, 108.3]], PIVOT), sliding: [0], door: PIVOT + 13.9, way: 1, slats: moved([[35, 47.5]], PIVOT) },
    left: { wide: moved([[41.6, 50.8], [54.3, 63.5], [66.9, 76.3], [79.8, 89.3], [92.5, 102.1]], PIVOT), narrow: moved([[33.7, 37.4]], PIVOT), sliding: [4], door: PIVOT + 13.9, way: 1, slats: moved([[40, 46], [47.5, 53.5]], PIVOT) },
  },
  last: {
    figure: '2',
    right: { wide: moved([[24.2, 33.6], [37.5, 47.3], [50.7, 60.4], [64.2, 74], [77.6, 87.4], [91.2, 101]], PIVOT), sliding: [0], door: PIVOT + 13.8, way: 1, slats: moved([[30, 42.5]], PIVOT) },
  },
  one: { figure: '1', right: SALOON },
  bar: { figure: '2', right: { wide: moved([[26.1, 35.6], [39.4, 49.4], [53.3, 63.3]], -JOINT), narrow: moved([[67.3, 71.3]], -JOINT), door: 15.9 - JOINT, way: 1, slats: moved([[29.5, 42.5], [74, 87]], -JOINT) } },
  two: { figure: '2', right: reversed(SALOON, INNER) },
  six: { figure: '2', right: { ...reversed(SALOON, INNER), door: 102.8 - JOINT, narrow: moved([[105, 109.7]], -JOINT) } },
};

/** The door, and in one white frame its window and the figure of the class. */
function entrance(pen: SidePen, { door, way }: Side, figure: string): void {
  const [near, far] = [door, door + way * 7.05].sort((a, b) => a - b);
  doorSeams(pen, near, far, 4.85, 18.95);
  const box = (from: number, to: number): [number, number] => {
    const [a, b] = [from, to].map((by) => pen.width - door - way * by);
    return [Math.min(a, b), Math.max(a, b)];
  };
  pen.round(...box(1.4, 6.5), 11, 15.5, 1.1, WHITE);
  pen.round(...box(1.53, 6.37), 11.13, 15.37, 0.98, BAND);
  pen.pane(...box(1.95, 4.2), 11.4, 15.1, 0.85, DARK, 0.12);
  pen.text(figure, pen.width - door - way * 5.35, 13.2, 1.55, WHITE, 1.4, 'latin');
  pen.fill(...box(5.7, 6.35), 9.75, 10.7, '#c9cac4');
}

function window(pen: SidePen, [from, to]: Span, slides: boolean): void {
  const [x0, x1] = [pen.width - to, pen.width - from];
  pen.pane(x0, x1, 11.2, 15.2, 1, DARK, 0.17);
  if (!slides) return;
  // a frame of bright metal round its upper part
  pen.line([[x0 + 0.1, 13.6], [x0 + 0.1, 14.5], [x0 + 0.45, 15], [x0 + 1, 15.15], [x1 - 1, 15.15], [x1 - 0.45, 15], [x1 - 0.1, 14.5], [x1 - 0.1, 13.6]], 0.2, SASH);
  pen.fill(x0 + 0.1, x1 - 0.1, 13.45, 13.75, SASH);
}

/** Louvres in the skirt, four to a field, that slant like the edge of the opening next to them. */
function slats(pen: SidePen, [from, to]: Span, way: 1 | -1): void {
  const each = (to - from) / Math.round((to - from) / 3.1);
  for (let d = from; d < to - 1; d += each) {
    const [a, b] = [d + 0.3, d + each - 0.3];
    pen.poly(placed(pen, [[a, 5], [b, 5], [b + way * 2.2, 2.4], [a + way * 2.2, 2.4]]), '#573a2c');
  }
}

/** What only the outer trailers have, next to the power car: grilles, and on those of first class a door for the crew. */
function machinery(pen: SidePen, figure: string): void {
  const d = (by: number): number => PIVOT + by;
  const x = (by: number): number => pen.width - d(by);
  grille(pen, d(-14.4), d(-7.2), 9.75, 15.7);
  pen.fill(x(-7), x(-14.5), 17.1, 19.5, '#cf5418');
  pen.seam(x(-7), x(-14.5), 17.1, 19.5, SEAM, 0.16);
  for (let i = 1; i < 7; i++) pen.fill(x(-14.5) - i - 0.05, x(-14.5) - i + 0.05, 17.3, 19.3, SEAM);
  pen.quiet(x(-7.2), x(-14.3), 17.3, 19.3);
  if (figure === '1') {
    doorSeams(pen, d(-5), d(1.3), 7.8, 18.2);
    pen.pane(x(-0.5), x(-2.9), 11.4, 15.1, 0.9, DARK, 0.12);
    pen.round(x(-4), x(-4.6), 10.9, 13, 0.3, '#b9bdbb');
    pen.round(x(-4.13), x(-4.47), 11.05, 12.85, 0.17, DEEP);
    pen.pane(x(7.9), x(5.7), 14.3, 15.1, 0.1, SASH, 0.12);
  } else {
    pen.seam(x(7.4), x(4.5), 9.75, 13.4, DEEP, FINE);
    pen.pane(x(10.65), x(8.9), 13.1, 15.8, 0.1, DARK, 0.12);
  }
  // a slot, and a hatch by it
  pen.fill(x(26.6), x(22.2), 9.05, 9.55, DARK);
  pen.seam(x(28.2), x(27), 7, 8.2, FAINT, FINE);
}

function sideOf(pen: SidePen, kind: string): void {
  const { figure, right, left = right } = PLANS[kind];
  const side = pen.far ? left : right;
  const isOuter = pen.width > INNER + 1;
  bands(pen);
  // the plates of the skirt
  const [from, to] = [isOuter ? PIVOT + 14.5 : 12.4, pen.width - 12.4];
  pen.line(placed(pen, [[from - 2, 5.4], [to + 2, 5.4]]), FINE, SEAM);
  const count = Math.round((to - from) / 9.2);
  for (let i = 1; i < count; i++) pen.line(placed(pen, [[from + ((to - from) * i) / count, 5.4], [from + ((to - from) * i) / count + 0.3, 1.7]]), FINE, SEAM);
  for (const field of side.slats) slats(pen, field, side.way);
  if (isOuter) machinery(pen, figure);
  entrance(pen, side, figure);
  side.wide.forEach((span, i) => window(pen, span, !!side.sliding?.includes(i)));
  for (const span of side.narrow ?? []) window(pen, span, false);
  // holes for the jacks, a small lamp that tells of the doors, and a hatch
  for (const d of isOuter ? [pen.width - 2.5] : [2.5, pen.width - 2.5]) {
    pen.disc(pen.width - d, 6.45, 0.24, DARK);
    pen.round(pen.width - d - 0.55, pen.width - d + 0.55, 7.2, 7.7, 0.15, '#a4513c');
  }
}

// ---------------------------------------------------------------------------
// What is on the roof and between the bodies

/** The lead from one power car to the other runs a little to the left of the middle of the train. */
const LEAD = 3.2;

/** The lead in its clips, and where the next trailer begins the loop in which it goes over to that. */
function lead(kit: Car, from: number, length: number, z: number, hasLoop: boolean): void {
  const [x0, x1] = [length / 2 - from, -length / 2 + 0.9];
  const y = roofAt(z) + 0.5;
  kit.add(paint('#46423e', 'bare'), box(x0 - x1, 0.36, 0.36, (x0 + x1) / 2, y, z));
  const count = Math.round((x0 - x1) / 9.5);
  for (let i = 0; i < count; i++) kit.add(paint('#46423e'), box(0.75, 0.85, 0.7, x0 - ((x0 - x1) * (i + 0.5)) / count, y - 0.12, z));
  if (!hasLoop) return;
  const arch = (half: number, high: number): Outline => [[half, 20.9], [half, 22.6], [half * 0.86, high - 0.45], [half * 0.45, high], [-half * 0.45, high], [-half * 0.86, high - 0.45], [-half, 22.6], [-half, 20.9]].map(([a, up]) => [a + z, up] as const);
  kit.add(M.black, prism(arch(1.1, 24), x1 - 0.65, x1 + 0.65));
  kit.add(M.hood, prism(arch(0.62, 23.45), x1 - 0.73, x1 + 0.73));
}

/** The box over the machinery at the outer end, which carries on from the walls on the roof of the power car. */
function roofBox(kit: Car): void {
  const x = (d: number): number => OUTER / 2 - d;
  const row = (half: Outline, d: (i: number) => number): [number, number, number][] => [
    ...half.map(([a, y], i): [number, number, number] => [x(d(i)), y, a]),
    ...[...half].reverse().slice(1).map(([a, y], i): [number, number, number] => [x(d(half.length - 2 - i)), y, -a]),
  ];
  const top: Outline = [[7.8, 20.4], [7.1, 23.95], [4.7, 24.05], [0, 24.1]];
  const foot: Outline = [[7.8, 20.4], [7.79, 20.42], [4.8, 21.1], [0, 21.35]];
  kit.add(paint(ROOF), loft([
    row(foot, (i) => [18, 18, 17.2, 16.9][i]),
    row(top, (i) => [15.2, 14.9, 14.5, 14.3][i]),
    row(top, () => 0.3),
    row(top.map(([a]) => [a, 20.4] as const), () => 0.3),
  ], 0.3));
  for (const s of [1, -1]) kit.add(paint(GRILLE), box(6, 2.2, 0.14).rotateX(-s * 0.18).translate(x(5.6), 21.75, s * 7.58));
}

function dressed(kit: Car, kind: string, length: number): void {
  const isOuter = length === OUTER;
  const front = isOuter ? 18 : 0;
  for (const a of [0.8, 2.3, 4.1, 5.6, 7]) for (const s of [1, -1]) kit.add(paint('#7f8485', 'bare'), box(length - front, 0.12, 0.13, -front / 2, roofAt(a) + 0.02, a * s));
  if (isOuter) roofBox(kit);
  lead(kit, isOuter ? 16 : 0.2, length, kind === 'last' ? LEAD : -LEAD, kind !== 'last');
  // bellows, each up to the middle of the gap or a little further, with a core that still fills it where it opens in a curve
  if (isOuter) kit.add(BELLOWS, box(1.9, 17.4, 11.6, length / 2 + 0.95, 11.2, 0));
  else kit.add(BELLOWS, box(2.1, 14.4, 9.8, length / 2 + 1.05, 12.9, 0));
  kit.add(BELLOWS, box(2.1, 14.6, 10, -length / 2 - 1.05, 12.9, 0), box(3.6, 14, 7, -length / 2 - 1.8, 12.9, 0));
}

export function trailer(kind: string): Car {
  const isOuter = kind === 'first' || kind === 'last';
  const length = isOuter ? OUTER : INNER;
  return buildShell({
    length,
    ribs: isOuter ? OUTER_RIBS : INNER_RIBS,
    folds: [2],
    side: (pen) => sideOf(pen, kind),
    floor: '#5b5853',
    end: DARK,
    fit: (kit) => dressed(kit, kind, length),
  });
}

/** In the order of the train: a trailer brings the bogie behind it, and the first one that in front of it as well. */
export const trailerTrucks = (kind: string): (BogieStyle | null)[] => (kind === 'first' ? [MOTOR, SHARED] : kind === 'last' ? [null, MOTOR] : [null, SHARED]);
