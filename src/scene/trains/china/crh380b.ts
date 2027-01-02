import type * as THREE from 'three';
import { type Livery, isLong, plainModel } from '../../../data/trains';
import { bar, box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { along, curve, openAt, over, st } from '../bullet';
import { type Car, type Hull, M, type SidePen, type Station, buildStreamliner, loft, oval, prism, movingArm, tapered, twin } from '../kit';
import { cableEnd, drawnOut, emblem, fin, hood, insulator, post, railSign, ring, rooted, settled, welled } from './crh';

/**
 * CRH380B, a Velaro with a nose of its own. Everything on the nose is where four photographs taken from different
 * sides agree that it is; the rest of the train follows set 3741, seen along the whole of its right side.
 */

const CAB = 160;
const MIDDLE = 152.06;
const HALF = 10.2;
/** From the rear end of a car to its last pivot, and from the front end of a middle car to its first. */
const REAR = 21.73;
const FRONT = 29.7;

const [WHITE, BAND, SEAM] = ['#eeece4', '#23292e', '#6f7072'];

const FULL = st(52, 24.31, 1.9, HALF, 7.5, 4.3, 2.7);
const SHAPE: Station[] = [
  st(0, 7.71, 4.09, 2.23, 6.06, 2.16, 1.59),
  st(0.5, 8.48, 3.98, 3.4, 6.12, 2.24, 1.84),
  st(2, 9.93, 3.45, 4.44, 6.32, 2.28, 2.15),
  st(4, 11.34, 3.13, 5.38, 6.49, 2.25, 2.31),
  st(7, 13.99, 2.99, 6.48, 6.62, 2.27, 2.24),
  st(10, 15.84, 2.74, 7.44, 6.74, 2.58, 2.04),
  st(14, 17.74, 2.68, 8.14, 6.94, 2.93, 2.02),
  st(19, 19.83, 2.64, 9.04, 7.09, 3.11, 2.11),
  st(25, 22.04, 2.44, 9.68, 7.26, 3.34, 2.27),
  st(32, 23.56, 2.07, 9.98, 7.44, 3.72, 2.45),
  st(41, 24.25, 1.9, 10.13, 7.5, 4.12, 2.6),
  FULL,
];

/** The gap between two cars is wider than that between two models, so the last bit of each is drawn in and belongs to it. */
const NECK = 0.48;
const neck = (d: number): Station => ({ ...FULL, d, half: HALF - 0.6, top: FULL.top - 0.6 });

/** The gaps in the skirts for the bogies: from a pivot towards the end of the car that it is nearer to, and above the rail. */
const WELL = [[-13.9, 1.9], [-13.6, 4.55], [6.5, 4.55], [8.3, 4.25], [9.3, 3.8], [10.8, 2.9], [11.5, 1.9]] as const;
const toRear = (length: number) => WELL.map(([d, y]) => [length - REAR + d, y] as const);
const NOSE = welled([...SHAPE, { ...FULL, d: CAB - NECK }, neck(CAB - NECK + 0.02), neck(CAB)], [
  [14.7, 2.75], [17.2, 3.2], [18.5, 3.7], [21.2, 4.2], [24.2, 4.45], [38, 4.45], [40.4, 3.9], [41.8, 3.3], [43.3, 2.3], [44, 1.9],
  ...toRear(CAB),
]);
const BODY = welled(
  [neck(0), neck(NECK - 0.02), { ...FULL, d: NECK }, { ...FULL, d: MIDDLE - NECK }, neck(MIDDLE - NECK + 0.02), neck(MIDDLE)],
  [...[...WELL].reverse().map(([d, y]) => [REAR - d, y] as const), ...toRear(MIDDLE)],
);

// ---------------------------------------------------------------------------
// The sides

/** The blue line: its upper and its lower edge from the tip of the arrow back. */
const HIGH = curve([[6.75, 9], [8.8, 9.4], [10.9, 9.75], [13.2, 10.1], [16.5, 10.6], [20.2, 11.05], [26.9, 11.5], [32, 11.72], [37.5, 11.85], [44, 11.9]], 4);
const LOW = curve([[4.9, 8.35], [7.2, 8.7], [9.1, 9], [10.9, 9.3], [13, 9.58], [14.9, 9.82], [18.5, 10.28], [21, 10.52], [25, 10.83], [30.4, 11.08], [37.3, 11.22], [44, 11.25]], 4);
const ARROW = [[4.75, 8.35], [8.3, 10.95], [9.7, 11.85], [11.3, 12.75], [9.8, 11.55], [8.4, 10.4], [6.75, 9], [6.4, 8.55]] as const;

/** The window of the cab and of the seats behind it: from its foremost corner back along its upper edge, and along its lower one. */
const PEAK = curve([[12.45, 13.3], [14.4, 14.1], [16.5, 14.85], [18.6, 15.5], [21.8, 16.2], [23.6, 16.6], [27.1, 17.1], [31, 17.45], [36.7, 17.8], [42, 17.88], [55.2, 17.88]], 4);
const SILL = curve([[13.1, 12.2], [14.1, 10.75], [19.7, 11.5], [23.7, 11.9], [30.4, 12.2], [36.6, 12.35], [55.2, 12.35]], 4);

type At = (d: number) => number;

/** One of the panes in a band of dark glass, which shows as little more than its rim. */
function pane(pen: SidePen, a: number, b: number, y0 = 12.65, y1 = 17.6): void {
  const [x0, x1] = [Math.min(a, b), Math.max(a, b)];
  pen.round(x0, x1, y0, y1, 0.75, '#5a656b');
  pen.round(x0 + 0.12, x1 - 0.12, y0 + 0.12, y1 - 0.12, 0.65, '#37434a');
  pen.lit();
}

/** A door that slides along the outside, with its long window, and a gutter over it. */
function door(pen: SidePen, c: number, half: number): void {
  const [y0, y1, r] = [7.75, 22.3, 0.7];
  pen.line([[c - half + r, y0], [c - half, y0 + r], [c - half, y1], [c + half, y1], [c + half, y0 + r], [c + half - r, y0], [c - half + r, y0]], 0.13, '#5d5f61');
  pen.poly(oval(c, 15.3, 2.05, 2.95, 32), '#4f5a60');
  pen.poly(oval(c, 15.3, 1.88, 2.78, 32), '#37434a');
  pen.lit();
  pen.fill(c - half - 0.3, c + half + 0.3, 22.42, 22.66, '#a5a7a5');
  pen.fill(c - half, c + half, 3.5, 3.85, '#8b7c69'); // a step that folds out
}

/** A slit in the shoulder that air is drawn in through. */
function intake(pen: SidePen, x0: number, x1: number): void {
  pen.fill(x0, x1, 22.25, 23.1, '#fbf9f0');
  pen.fill(x0 + 0.35, x1 - 0.35, 22.4, 23, '#454a4d');
  pen.fill(x0 - 0.8, x1 + 0.8, 21.88, 22.02, '#8d8f8e');
}

/** Openings in the skirts, brown with brake dust. */
function vents(pen: SidePen, at: At, big: readonly number[], slits: number, box: number): void {
  for (const d of big) {
    const [x0, x1] = [at(d + 1.95), at(d - 1.95)].sort((a, b) => a - b);
    pen.fill(x0, x1, 2.35, 5.3, '#6b5c4c');
    pen.fill(x0, x1, 2.35, 3.7, '#4b433b');
  }
  for (const k of [-1, 0, 1]) pen.fill(...([at(slits + k * 2.35 + 0.8), at(slits + k * 2.35 - 0.8)].sort((a, b) => a - b) as [number, number]), 2.45, 3.65, '#4b433b');
  pen.fill(...([at(box + 0.8), at(box - 0.8)].sort((a, b) => a - b) as [number, number]), 4.8, 5.7, '#8d8a80');
}

/** What every car has along its lower half: the blue line, the ledge over the skirts, the joints between those and a coloured tag at each. */
function lower(pen: SidePen, at: At, from: number, joints: readonly number[], red: readonly number[]): void {
  const L = pen.width;
  pen.fill(0, at(from), 5.82, 6.12, '#f7f5ec');
  pen.line([[0, 6.28], [at(from), 6.28]], 0.14, '#57585a');
  pen.line([[0, 5.78], [at(from), 5.78]], 0.09, '#b7b5ac');
  for (const x of from ? [NECK] : [NECK, L - NECK]) pen.line([[x, 1.9], [x, FULL.top]], 0.24, '#8f8d86');
  for (const d of joints) {
    pen.line([[at(d), 6.1], [at(d), 1.9]], 0.09, '#96958f');
    pen.fill(Math.min(at(d - 0.3), at(d - 1)), Math.max(at(d - 0.3), at(d - 1)), 5.85, 6.1, red.includes(d) ? '#a4464c' : '#c6ae48');
  }
  for (let d = from + 5; d < L - 4; d += 9.7) for (const k of [-0.4, 0.4]) pen.disc(at(d + k), 5.35, 0.14, '#8f8e88');
}

function sideCab(pen: SidePen, livery: Livery, long: boolean): void {
  const at: At = (d) => CAB - d;
  const line = (points: ReadonlyArray<readonly [number, number]>) => points.map(([d, y]) => [at(d), y] as const);
  pen.fill(0, CAB, pen.low, pen.high, WHITE);
  pen.fill(0, at(44), 11.25, 11.9, livery.body);
  pen.poly([...line(HIGH), ...line(LOW).reverse()], livery.body);
  pen.poly(line(ARROW), livery.body);
  lower(pen, at, 7, [16.3, 23.1, 35, 43, 49.8, 57.5, 68.6, 77.3, 87.1, 96.9, 103.2, 109.8, 117.2, 122.5, 145.9], [16.3, 23.1, 35, 43, 68.6, 96.9, 122.5]);

  pen.poly([...line(PEAK), ...line(SILL).reverse()], BAND);
  for (const [d0, d1] of [[48.7, 53.9], [40.2, 45.7]]) pane(pen, at(d1), at(d0), 12.65, 17.55);
  const glass = (points: ReadonlyArray<readonly [number, number]>): void => {
    pen.poly(line(points), '#37434a');
    pen.line([...line(points), at2(points)], 0.12, '#5a656b');
  };
  const at2 = ([first]: ReadonlyArray<readonly [number, number]>) => [at(first[0]), first[1]] as const;
  glass([[36.4, 12.65], [36.4, 17.4], [31, 17.08], [27.6, 16.75], [26.9, 16.3], [28.2, 12.5]]);
  glass([[23.6, 12.2], [22.9, 16.1], [18.5, 15.05], [18.3, 14.7], [19.9, 11.85]]);
  glass([[18.9, 11.7], [17.3, 14.75], [15.2, 13.95], [13.4, 13.1], [14.6, 11.15]]);

  door(pen, at(62), 3.55);
  pen.fill(at(132.4), at(70.85), 12.4, 17.95, BAND);
  for (const [d0, d1] of [[71.4, 74.1], [76.1, 85.5], [88.8, 98], [101.6, 110.8], [114.3, 123.6], [126.8, 130.7]]) pane(pen, at(d1), at(d0));
  emblem(pen, [at(152.4), at(142.4), at(141.2), at(135.3)], 13.35, 3.3, 0.9, ['#2d3033', '#34508f']);
  // the name, whose sign is always the part that is nearest to the nose
  const [sign, ...name] = pen.far ? [92.2, 96.3, 101.3, 106.2] : [85.7, 99.6, 94.4, 89.4];
  railSign(pen, at(sign), 18.9, 2.35, 2.2, '#2f4378');
  [...'和谐号'].forEach((letter, i) => drawnOut(pen, letter, at(name[i]), 20.05, 2.75, 1.5, '#2b3038', 'xing'));

  pen.text(long ? `CRH380BL-${LONG}` : `CRH380B-${livery.number}`, at(42.45), 8.65, 1.3, '#34383b', long ? 7.3 : 6.8, 'hei');
  pen.text('一等座车', at(138), 9.02, 0.72, '#4c4f52', undefined, 'hei');
  pen.text('First Class Coach', at(138), 8.42, 0.36, '#6a6d70', 2.7, 'hei');
  pen.text(long ? `ZYG ${LONG}01` : `ZYS ${livery.number}01`, at(133.6), 8.75, 1, '#34383b', 4.4, 'hei');
  pen.text('250.85m', at(94.7), 6.95, 0.62, '#5a5d60', undefined, 'hei');
  pen.text('350km/h', at(87.2), 6.95, 0.62, '#5a5d60', undefined, 'hei');
  // the lifting points, and the hatches over the couplings for towing
  for (const d of [15.9, 143.5]) pen.poly([[at(d) - 0.24, 6.75], [at(d) + 0.24, 6.75], [at(d) + 0.14, 7.55], [at(d) - 0.14, 7.55]], '#3a3d40');
  for (const [d0, d1] of [[8.7, 9.8], [11.8, 13.1]]) pen.seam(at(d1), at(d0), 4.65, 5.95, SEAM, 0.1);
  pen.poly([[at(56.2), 4.75], [at(53.8), 4.75], [at(53.4), 2.75], [at(55.8), 2.75]], '#d3d1c8');
  pen.disc(at(6.4), 4.35, 0.2, '#55534e');
  intake(pen, at(139.2), at(134.4));
  vents(pen, at, [121.9, 95.6, 90.9], 115.9, 116);
}

/** The cars between, all of which have the same doors and windows in different places. `d` is from the front end. */
interface Layout {
  doors: number[];
  /** The narrow window beside a door, where the train's route is shown. */
  narrow?: number;
  band: [from: number, to: number];
  /** Where the first and the last of the wide panes begin, and the narrow ones at the ends of the band. */
  panes: { from: number; count: number; narrow: [number, number][] };
  text: number[];
  vents: { big: number[]; slits: number; box: number };
}

const PANTO: Layout = {
  doors: [13.7, 145.4],
  narrow: 6.2,
  band: [27.1, 135.7],
  panes: { from: 34.8, count: 8, narrow: [[28, 31.6]] },
  text: [25.3, 125.8],
  vents: { big: [91.8, 84.6, 80], slits: 101.3, box: 99.9 },
};
/** The other way round in the front half of the train. */
const flip = ({ doors, narrow, band, panes, text, vents: v }: Layout): Layout => ({
  doors: doors.map((d) => MIDDLE - d),
  narrow: narrow && MIDDLE - narrow,
  band: [MIDDLE - band[1], MIDDLE - band[0]],
  panes: { from: MIDDLE - panes.from - (panes.count - 1) * PITCH - WIDE, count: panes.count, narrow: panes.narrow.map(([a, b]) => [MIDDLE - b, MIDDLE - a]) },
  text: text.map((d) => MIDDLE - d),
  vents: v,
});
const [PITCH, WIDE] = [12.5, 9.4];
const LAYOUTS: Record<string, Layout> = {
  panto: PANTO,
  plain: { ...flip(PANTO), vents: { big: [69.3, 64.4, 114.7], slits: 77.2, box: 76.6 } },
  trailer: { doors: [136], narrow: 144.6, band: [18.1, 110.1], panes: { from: 24.6, count: 7, narrow: [[19, 22.2]] }, text: [14, 125.8], vents: { big: [69.3, 64.4], slits: 77.2, box: 76.6 } },
  buffet: { doors: [], band: [13.2, 145.6], panes: { from: 19.6, count: 10, narrow: [[14.2, 17.2], [141.8, 144.6]] }, text: [8, 144.2], vents: { big: [91.8, 84.6], slits: 101.3, box: 99.9 } },
};
/** What is written beside the doors: the class, its English name, and the letters and the last two figures of the car's number. */
const NAMES: Record<string, [string, string, string, string]> = {
  panto: ['二等座车', 'Second Class Coach', 'ZE', '02'],
  plain: ['二等座车', 'Second Class Coach', 'ZE', '03'],
  trailer: ['二等座车', 'Second Class Coach', 'ZE', '04'],
  buffet: ['二等座车/餐车', 'Second Class/Dining', 'ZEC', '05'],
};
/** The same in a CRH380BL, which has sixteen cars and in the ninth of them nothing but the kitchen and its tables. */
const NAMES_OF_16: typeof NAMES = {
  panto: ['二等座车', 'Second Class Coach', 'ZE', '10'],
  plain: ['二等座车', 'Second Class Coach', 'ZE', '06'],
  trailer: ['二等座车', 'Second Class Coach', 'ZE', '05'],
  buffet: ['餐车', 'Dining Car', 'CA', '09'],
};
const LONG = 3501;

function sideMiddle(pen: SidePen, livery: Livery, kind: string, long: boolean): void {
  const L = MIDDLE;
  const at: At = (d) => L - d;
  const { doors, narrow, band, panes, text, vents: v } = LAYOUTS[kind];
  const [title, english, letters, last2] = (long ? NAMES_OF_16 : NAMES)[kind];
  const code = long ? LONG : livery.number;
  pen.fill(0, L, pen.low, pen.high, WHITE);
  pen.fill(0, L, 11.25, 11.9, livery.body);
  lower(pen, at, 0, [38.5, 48.5, 58.5, 68.5, 78, 88.4, 98, 108, 117], [88.4]);
  for (const d of doors) door(pen, at(d), 3.45);
  pen.fill(at(band[1]), at(band[0]), 12.4, 17.95, BAND);
  for (let i = 0; i < panes.count; i++) pane(pen, at(panes.from + i * PITCH), at(panes.from + i * PITCH + WIDE));
  for (const [a, b] of panes.narrow) pane(pen, at(a), at(b));
  if (narrow) {
    pen.fill(at(narrow + 2.7), at(narrow - 2.7), 12.4, 17.95, BAND);
    pane(pen, at(narrow + 1.6), at(narrow - 1.6), 12.8, 17.5);
    intake(pen, at(narrow < 75 ? 25.9 : 131), at(narrow < 75 ? 21.1 : 126.2));
  }
  for (const d of text) {
    const out = d < L / 2 ? -1 : 1; // the class is on the side of the door
    pen.text(title, at(d + out * 2.1), 9.02, 0.72, '#4c4f52', 2.9, 'hei');
    pen.text(english, at(d + out * 2.1), 8.42, 0.36, '#6a6d70', 2.7, 'hei');
    pen.text(`${letters} ${code}${last2}`, at(d - out * 1.7), 8.75, 1, '#34383b', 4.2, 'hei');
  }
  vents(pen, at, v.big, v.slits, v.box);
}

// ---------------------------------------------------------------------------
// The nose. Points seen from above are (d, a), a to either side of the centre line.

const GLASS = [[7.5, 0], [7.6, 1.1], [8, 2.1], [8.6, 3.1], [9.5, 4], [10.3, 4.4], [11.8, 5.1], [13.6, 5.55], [15.6, 5.95], [17.7, 6.25], [19.2, 6.3], [20.3, 6.1], [21.1, 5.6], [21.8, 4.6], [22.2, 3.4], [22.5, 1.9], [22.7, 0]] as const;
/** The part of it that one can see through. */
const SCREEN = [[7.9, 0], [8, 1], [8.35, 1.95], [8.95, 2.85], [9.8, 3.65], [10.7, 4.05], [12, 4.6], [13.6, 5], [15.2, 5.3], [15.2, 4.3], [15, 3.4], [15.2, 1.8], [15.3, 0]] as const;
/** The grey cowl round its foot, and the pane in the middle of that with the third headlamp behind it. */
const COWL = [[4.9, 0], [4.9, 0.8], [5.3, 2.1], [6, 3.2], [7.3, 4.35], [9, 5.15], [10.2, 5.55], [12.3, 5.95], [14, 6.12], [14.35, 6.05], [14.45, 5.6], [12, 3], [11, 0]] as const;
const PANEL = [[4.98, -0.78], [4.98, 0.78], [7.45, 0.94], [7.45, -0.94]] as const;
/** The pane over the lamps, the lamps behind it, and the hatch that it is let into, seen from in front as (a, y). */
const LENS = [[4.55, 11.55], [3.27, 11.45], [2.13, 9.02], [3.48, 8.96]] as const;
const [HIGHER, LOWER] = [[3.85, 10.85], [3.3, 9.67]] as const;
const HATCH = [[4.45, 11.5], [2.55, 11.4], [2.25, 11.2], [1.3, 9.1], [1.4, 8.9], [3.4, 8.8], [3.6, 9], [4.62, 11.3], [4.45, 11.5]] as const;
/** Half the cover over the coupler and the joint behind the nose, seen the same way. */
const COVER = curve([[0, 8.72], [1.5, 8.72], [3, 8.7], [4.1, 8.5], [4.65, 8.15], [5, 7.75], [5.2, 7.2], [5.3, 6.5], [5.25, 5.8], [5, 5.1], [4.5, 4.5], [4, 4.12], [3.4, 3.95], [2.4, 3.85]], 3);
/**
 * Without the cover: how far back its two halves are when they have been drawn
 * in, the edge that the lip above them has, and what is seen of the outline of
 * the cover behind them.
 */
const MOUTH = 2.5;
const LIP = [[MOUTH, 8.45], [2.42, 8.5], [2.11, 8.58], [1.79, 8.65], [1.46, 8.7], [1.2, 8.72], [0.7, 8.72]] as const;
const DRAWN_IN = COVER.slice(10, 37);
const JOINT = curve([[4.2, 12.7], [5, 12.15], [5.7, 11.2], [6.2, 9.8], [6.5, 8.4], [6.5, 7.3], [6.45, 6.3], [6.3, 5.5], [6, 4.8], [5.7, 4.3], [5, 3.6], [4.4, 3.15]], 3);

/** The name between the lamps and the cowl, stroke by stroke as it is written there, seen from in front. */
const NAME = [
  // 和
  [[-3.29, 12.16], [-3.14, 12.13], [-2.77, 12.14]],
  [[-3.47, 12.01], [-3.3, 12.02], [-2.87, 11.98]],
  [[-3.02, 12.12], [-3.09, 11.97], [-3.24, 11.78], [-3.42, 11.61]],
  [[-3.16, 11.93], [-3.37, 11.82], [-3.72, 11.77]],
  [[-3.12, 11.94], [-3.05, 11.82]],
  [[-2.76, 12], [-2.28, 11.95], [-2.53, 11.7], [-2.93, 11.75], [-2.76, 12]],
  // 谐
  [[-0.58, 11.87], [-0.31, 11.82]],
  [[-0.8, 11.63], [-0.72, 11.68], [-0.42, 11.68], [-0.43, 11.42], [-0.52, 11.36], [-0.36, 11.39], [-0.18, 11.5]],
  [[-0.05, 11.9], [-0.12, 11.68], [0.02, 11.69], [0.18, 11.75]],
  [[-0.03, 11.85], [0.16, 11.86]],
  [[0.3, 11.92], [0.3, 11.78], [0.34, 11.7], [0.57, 11.67], [0.78, 11.73]],
  [[0.36, 11.83], [0.63, 11.87]],
  [[0.19, 11.67], [0.13, 11.59]],
  [[-0.05, 11.58], [0.55, 11.56], [0.51, 11.33], [0.01, 11.35], [-0.03, 11.58]],
  [[0.02, 11.46], [0.5, 11.46]],
  // 号
  [[2.45, 12.14], [2.65, 12.19], [3, 12.23], [3.1, 12.21], [3.17, 12.08], [2.87, 12.03], [2.65, 11.98], [2.45, 12.14]],
  [[2.42, 11.82], [2.58, 11.83], [2.81, 11.92], [3.22, 11.96], [3.62, 11.97]],
  [[2.89, 11.91], [2.95, 11.79], [3.12, 11.83], [3.38, 11.82], [3.47, 11.75], [3.44, 11.65], [3.3, 11.58], [3.02, 11.6], [2.8, 11.66]],
] as const;

/** The arm of the wiper and its blade, seen the same way, and the notch in the cowl from which it comes. */
const ARM = [[0.1, 14.1], [0.6, 14.5], [1.05, 14.62], [1.65, 14.8], [2.2, 15.02], [2.6, 15.28], [2.82, 15.63], [2.95, 16.1]] as const;
const BLADE = [[2.25, 14.5], [2.65, 15.1], [3.05, 15.87], [3.35, 16.6], [3.5, 17.1]] as const;
const NOTCH = [[-0.42, 13.98], [0.42, 13.98], [0.86, 14.35], [-0.86, 14.35]] as const;

/** Half the plough from above: its lower edge, the waist of its hollow front and its upper edge, all from the middle out. */
const PLOUGH = [
  { y: 1.5, edge: [[4.6, 0], [4.9, 1.1], [5.6, 2.3], [7.2, 3.4], [9.2, 4.3], [12, 5.1], [15, 6]] },
  { y: 2.2, edge: [[5.05, 0], [5.3, 1], [5.9, 2.05], [7.5, 3.1], [9.5, 4], [12.2, 4.75], [15, 5.7]] },
  { y: 3, edge: [[4.4, 0], [5, 2], [5.6, 2.7], [6.3, 3.3], [8, 4.2], [11, 5], [14.8, 6]] },
] as const;

function face(kit: Car, hull: Hull, open: boolean): void {
  const ink = paint('#2a2c30', 'bare');
  const black = paint('#22262a', 'bare');
  kit.add(paint('#a0a3a7'), hull.onTop(twin(COWL)));
  kit.add(paint('#262d34'), over(hull.onTop(twin(GLASS)), 0.06));
  kit.add(paint('#4a5f69'), over(hull.onTop(twin(SCREEN)), 0.1));
  kit.add(paint('#a3b3b6'), over(hull.onTop(PANEL), 0.06));
  kit.lens('head', over(hull.onTop(oval(5.65, 0, 0.55, 0.55, 20)), 0.12));
  for (const s of [-1, 1] as const) {
    kit.add(paint('#b9c6c5'), hull.onFront(LENS.map(([a, y]) => [s * a, y] as const)));
    const lamp = ([a, y]: typeof HIGHER | typeof LOWER, by: number) => over(hull.onFront(oval(s * a, y, 0.46, 0.46, 20)), by);
    kit.lens('head', lamp(HIGHER, 0.06)).lens('head', lamp(LOWER, 0.06)).lens('tail', lamp(LOWER, 0.12), true);
    for (const [line, wide, by] of [[HATCH, 0.09, 0.06], [open ? DRAWN_IN : COVER, 0.14, 0.09], [JOINT, 0.1, 0.09]] as const) {
      kit.add(ink, ...rooted(hull.seam(line.map(([a, y]) => [s * a, y] as const), wide), by));
    }
  }
  // the joint down the middle of the cover, with its lower part under the chin
  const joint = (y0: number, y1: number): THREE.BufferGeometry => hull.onFront([[-0.05, y0], [0.05, y0], [0.05, y1], [-0.05, y1]]);
  if (!open) kit.add(ink, hull.seam([[-2.4, 3.85], [2.4, 3.85]], 0.14), over(joint(5.5, 8.72), 0.04), joint(3.85, 5.75).translate(0.05, -0.05, 0));
  kit.add(ink, ...NAME.map((line) => settled(hull.seam(line, 0.1))));
  kit.add(black, over(hull.onFront(NOTCH), 0.12), over(hull.seam(ARM, 0.24), 0.16), over(hull.seam(BLADE, 0.14), 0.12), over(hull.seam([[2.35, 16.02], [2.95, 15.85]], 0.16), 0.14));
  // the plough, and the dampers beside the first bogie
  const at = (d: number): number => CAB / 2 - d;
  const levels = PLOUGH.map(({ y, edge }) => ({ y, line: twin([...edge, [15.6, edge[6][1]]]).map(([d, a]) => [at(d), a] as const) }));
  for (const i of [0, 1]) kit.add(paint('#e6e3da'), tapered(levels[i].line, levels[i + 1].line, levels[i].y, levels[i + 1].y));
  for (const z of [-8.6, 8.6]) kit.add(M.black, rod(0.34, 3.6, 'y', at(25.2), 3.2, z, 10), rod(0.42, 4.6, 'x', at(31), 3.55, z * 0.95, 12), box(0.5, 1.5, 0.5, at(33.1), 4.1, z * 0.95));
}

// ---------------------------------------------------------------------------
// The roof

const ROOF = 24.31;
const [SHELL, GRATE] = [paint('#e4e2d9'), paint('#6d675d')];

/** The air conditioning: a hood that begins in a point like a bow, or at the end of the car, and behind it the part with grilles in its slopes. */
function cooler(kit: Car, L: number, tip: number, panel: number, rear: number): void {
  const at = (d: number): number => L / 2 - d;
  const bow = panel - tip > 12;
  const slices = [
    { d: rear, half: 6, foot: 23.95, flat: 3.6, top: 26.1 },
    { d: panel, half: 6, foot: 23.95, flat: 3.6, top: 26.1 },
    ...(bow
      ? [
          { d: panel - 5.5, half: 5, foot: 24.1, flat: 3.5, top: 26.1 },
          { d: panel - 14.5, half: 3.9, foot: 24.2, flat: 2.7, top: 26 },
          { d: panel - 18.5, half: 2.9, foot: 24.2, flat: 1.7, top: 25.75 },
          { d: panel - 22, half: 1.8, foot: 24.25, flat: 0.8, top: 25.1 },
        ]
      : [{ d: tip + 1.6, half: 5, foot: 24.1, flat: 3.4, top: 26 }]),
    { d: tip, half: bow ? 0.6 : 4.6, foot: 24.2, flat: bow ? 0.2 : 3, top: 24.3 },
  ];
  kit.add(SHELL, hood(slices.map(({ d, ...s }) => ({ ...s, x: at(d) }))));
  const covers = bow ? [[tip + 12.5, panel + 4.8], [panel + 5.8, rear - 1.4]] : [[tip + 1.9, panel - 0.6], [panel + 0.6, rear - 2]];
  for (const [d0, d1] of covers) kit.add(SHELL, box(d1 - d0, 0.5, 4, at((d0 + d1) / 2), 26.2, 0));
  for (const z of [-1, 1]) {
    // grilles in the upper half of the slopes, and slits below them
    const slope = (d: number, a: number, out: number): [number, number, number] => [at(d), 23.95 + ((6 - a) / 2.4) * 2.15 * 1.03 + out, z * (a + out)];
    const grille: [number, number, number][][] = [rear - 1.4, panel + 6.4].map((d) => [slope(d, 4.55, 0.1), slope(d, 3.75, 0.1)]);
    kit.add(GRATE, loft(z > 0 ? grille : grille.map((row) => [...row].reverse())));
    for (let d = panel + 2; d < rear - 1; d += 1.9) kit.add(GRATE, bar(slope(d, 5.5, 0.06), slope(d + 0.3, 5.1, 0.06), 0.16));
    for (const d of bow ? [panel - 4.6, panel - 14.6] : []) kit.add(M.black, box(0.7, 0.3, 0.4, at(d), 24.5, z * (d > panel - 10 ? 4.9 : 3.8)));
  }
}

/** The fairing round the pantograph, on the last third of its car: how far it reaches to either side, how high it stands and how high its foot is. */
const FAIRING = [
  [59.9, 0.3, 24.35, 24.2], [61.4, 1.3, 24.75, 24.2], [64, 2.2, 25.15, 24.25], [70, 3.5, 25.7, 24.25], [77, 4.5, 26.2, 24.25], [87, 5.4, 26.62, 24.2],
  [95, 6.3, 26.8, 24], [101, 7.4, 26.75, 23.3], [108, 8, 26.35, 22.8], [117, 8, 25.85, 22.8], [124, 8, 25.45, 22.85], [137, 8, 25.25, 22.9], [151.55, 8, 25.2, 22.95],
] as const;
/** Where it opens above the pantograph. */
const OPEN = 98;

function pantograph(kit: Car, raised: boolean): void {
  const L = MIDDLE;
  const at = (d: number): number => L / 2 - d;
  const line = (k: 1 | 2 | 3) => FAIRING.map((row) => [row[0], row[k]] as const);
  const section = (d: number, open: boolean): [number, number, number][] => {
    const [half, top, foot] = [along(line(1), d), along(line(2), d), along(line(3), d)];
    const out = (t: number): [number, number] => [half * Math.cos(t) ** 0.8, foot + (top - foot) * Math.sin(t) ** 0.8];
    const rim = Math.PI * 0.27;
    const wall = Array.from({ length: 7 }, (_, i) => out((rim * i) / 6));
    const inside: [number, number][] = open
      ? [[wall[6][0] - 0.45, wall[6][1]], [wall[6][0] - 0.6, 24.2], [2, 24.36], [0, 24.38]]
      : [0.38, 0.42, 0.46, 0.5].map((t) => out(Math.PI * t));
    const right = [...wall, ...inside];
    return [...right, ...right.slice(0, -1).reverse().map(([z, y]): [number, number] => [-z, y])].map(([z, y]) => [at(d), y, z]);
  };
  const cuts = [...FAIRING.map(([d]) => d), 66.5, 73, 82, 91, OPEN - 0.05].sort((a, b) => b - a);
  const rows = cuts.map((d) => section(d, d > OPEN));
  rows.splice(cuts.findIndex((d) => d < OPEN), 0, section(OPEN + 0.05, true));
  // its rear end is closed by a rim
  rows.unshift(section(151.55, true).map(([x, y, z]) => [x, Math.min(y, 23), z] as [number, number, number]));
  kit.add(SHELL, loft(rows, 0.9));
  const spot = paint('#3b3c3b', 'bare');
  /** A dark spot on both flanks between two edges, the upper one first, each from one distance to another at its height. */
  const dark = (upper: readonly [number, number, number], lower: readonly [number, number, number]): void => {
    const edges = [0, 0.25, 0.5, 0.75, 1].map((t) => upper.map((v, i) => v + (lower[i] - v) * t));
    for (const z of [-1, 1]) {
      const rows = edges.map(([d0, d1, y]) =>
        (z > 0 ? [d1, d0] : [d0, d1]).map((d): [number, number, number] => {
          const [half, top, foot] = [along(line(1), d), along(line(2), d), along(line(3), d)];
          return [at(d), y, z * (half * (1 - ((y - foot) / (top - foot)) ** 2.5) ** 0.4 + 0.04)];
        }),
      );
      kit.add(spot, loft(rows));
    }
  };
  // small openings, joints, and the gap in front of the rear part of the wall
  for (const z of [-1, 1]) kit.add(spot, box(0.8, 0.16, 0.34, at(63.8), 25.06, z));
  for (const [d, y] of [[75.5, 25.1], [94.2, 24.95]]) dark([d - 0.9, d + 0.9, y + 0.14], [d - 1.1, d + 1.1, y - 0.14]);
  for (const [d, y0, y1, wide] of [[103.6, 24.42, 24.08, 0.3], [110, 24.25, 23.6, 0.14], [113.7, 24.25, 23.6, 0.14]]) dark([d - wide / 2, d + wide / 2, y0], [d - wide / 2, d + wide / 2, y1]);
  dark([134.9, 136.5, 24.77], [129.1, 129.8, 23.95]);
  const x = at(124.6);
  movingArm(kit, raised ? 'ahead' : 'back', x, 24.35, 1, 7.6);
  post(kit, at(134.6), 24.2, 2.2, 2);
  post(kit, at(139.6), 24.2, -1.4, 2);
  kit.add(M.grille, bar([at(134.6), 26.3, 2.2], [at(139.6), 26.3, -1.4], 0.26), bar([at(134.6), 26.3, 2.2], [at(128.4), 25.6, 0.4], 0.26), bar([at(139.6), 26.3, -1.4], [at(142.7), 26.42, -1.05], 0.26));
  insulator(kit, [at(142.4), 26.5, -1.2], [at(145.6), 25.5, 0.6], 0.5);
  kit.add(M.grille, bar([at(145.6), 25.5, 0.6], [at(150.4), 25, 1.6], 0.4), bar([at(150.4), 25, 1.6], [at(L + 1.5), 24.5, 1.8], 0.4));
}

function roof(kit: Car, kind: string): void {
  const L = MIDDLE;
  if (kind !== 'plain') cooler(kit, L, 0.6, 8.9, 28.4);
  if (kind === 'panto' || kind === 'panto-down') return pantograph(kit, kind === 'panto');
  cooler(kit, L, 100, 125, 144);
  cableEnd(kit, L / 2 - 147, ROOF, -1, 5);
}

/**
 * Half the gap to the next car, round the neck at the end `end`: smooth rubber from the ledge up to a slit in the shoulder, a
 * cover over the roof, and what is dark between the skirts.
 */
function gangway(kit: Car, end: number): void {
  const out = Math.sign(end);
  const [x0, x1] = [end - out * NECK, end + out * 1.6].sort((a, b) => a - b);
  const part = (colour: string, by: number, y0: number, y1 = FULL.top - by): void => {
    kit.add(paint(colour), prism(ring({ ...FULL, half: HALF - by, top: FULL.top - by }, y0, y1), x0, x1));
  };
  part('#35312c', 0.5, 1.9, 6.5);
  part('#dbd0b2', 0.12, 6.5, 21.55);
  part('#2b2c2c', 0.4, 21.55, 22.9);
  part('#dedacd', 0.12, 22.9);
}

export function crh380b(model: string, livery: Livery): Car {
  const [kind, long] = [plainModel(model), isLong(model)];
  const cab = kind === 'cab';
  const open = openAt('crh380b', model) !== undefined;
  const L = cab ? CAB : MIDDLE;
  return buildStreamliner({
    length: L,
    stations: cab ? NOSE : BODY,
    ...(open && { open: MOUTH, lip: LIP }),
    side: (pen) => (cab ? sideCab(pen, livery, long) : sideMiddle(pen, livery, kind.split('-')[0], long)),
    fit: (kit, hull) => {
      gangway(kit, -L / 2);
      if (!cab) gangway(kit, L / 2);
      // dark gear in the middle of the wells, which one would otherwise look through
      const pivots = [REAR - L / 2, L / 2 - (cab ? FRONT : REAR)];
      for (const x of pivots) kit.add(M.black, box(20, 3, 0.8, x, 3.3, 0));
      for (const x of cab ? [pivots[0]] : pivots) {
        const s = Math.sign(x);
        for (const z of [-8.4, 8.4]) kit.add(M.black, rod(0.34, 3, 'y', x + s * 1.2, 3.3, z, 10));
      }
      if (!cab) return roof(kit, kind);
      face(kit, hull, open);
      cooler(kit, L, 108.5, 133.5, 152);
      for (const [d, z] of [[74.3, 0], [91.5, 0], [107.3, 0], [104, 4.6], [104, -4.6]]) fin(kit, L / 2 - d, z ? ROOF - 0.13 : ROOF, z);
      for (const z of [-0.22, 0.22]) kit.add(M.grille, box(1.1, 0.5, 0.3, L / 2 - 42, ROOF + 0.15, z));
    },
  });
}
