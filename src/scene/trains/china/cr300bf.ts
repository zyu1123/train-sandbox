import { type Livery, plainModel } from '../../../data/trains';
import { bar, box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { curve, cutaway, openAt, over, ring, st } from '../bullet';
import { type Car, type Hull, type SidePen, type Station, buildStreamliner, oval, singleArm, slab, slabUp, tapered, twin } from '../kit';
import { type Line, between, joint, roofing } from './cr300af';
import { FUXING_MIDDLE, crMark, railwayBadge, spaced } from './cr400bf';

/**
 * CR300BF. Its nose and everything on it is where nine photographs agree that
 * it is, taken from both sides, from platforms and from above; the train is as
 * in the clearest of them, the first that was built in Changchun.
 */

const HALF = 10.5;
const BLUE = '#9ac2ee';
const GOLD = '#c08139';
const SKIRT = '#565c5e';
/** The upper edge of the skirt looks up a little. */
const LEDGE = '#6c7374';
const BAND = '#30363c';
const HOOD = '#2e343a';
const FRAME = '#5b6268';
const SEAM = '#6f89a6';
const INK = '#2a2e32';

const FULL = st(66, 25.3, 1.4, HALF, 10.5, 3.5, 2.3);
/** The first of them are drawn in far below and swell out above that: the nose is as round there as an egg. */
const SHAPE: Station[] = [
  st(0, 7.3, 5.8, 0.7, 6.8, 2.7, 0.7),
  { ...st(0.8, 8.4, 4.75, 2.1, 6.7, 3, 1.6), swell: 0.9 },
  { ...st(2.5, 9.7, 3.57, 3.9, 6.5, 3.3, 2.6), swell: 1.8 },
  { ...st(5, 11.55, 3.02, 5.28, 6.4, 3.6, 3.3), swell: 2 },
  { ...st(9, 13.95, 2.38, 6.55, 6.5, 3.85, 3.2), swell: 0.7 },
  st(14, 16.4, 2.1, 7.65, 7.5, 4, 2.9),
  st(20, 19.05, 1.5, 8.6, 8.8, 3.9, 2.4),
  st(27, 21.5, 1.5, 9.77, 9.8, 3.6, 2.3),
  st(35, 23.5, 1.4, 10.35, 10.25, 3.55, 2.3),
  st(44, 24.75, 1.4, 10.48, 10.4, 3.6, 2.3),
  st(54, 25.2, 1.4, HALF, 10.45, 3.6, 2.3),
  FULL,
];

const CAB = 171.6;
/** The skirt is cut away over the bogies: heights at distances from the pivot of the first, and of any other. */
const FIRST = [[-11, 1.4], [-10.4, 2.1], [-9.2, 2.8], [-7, 3.25], [-5.3, 3.4], [10.2, 3.4], [11.3, 3.05], [12.1, 2.5], [12.3, 1.4]] as const;
const COVER = [[-15.4, 1.4], [-13.2, 2.6], [-10.8, 3.5], [10.6, 3.5], [11.9, 3], [12.5, 2], [12.6, 1.4]] as const;
const past = (pivot: number, line: Line) => line.map(([d, y]) => [pivot + d, y] as const);
const NOSE = cutaway([...SHAPE, { ...FULL, d: 168 }], [...past(37.3, FIRST), ...past(148.6, COVER)]);
const BODY = cutaway([{ ...FULL, d: 0 }, { ...FULL, d: FUXING_MIDDLE }], [...past(23, COVER), ...past(FUXING_MIDDLE - 23, COVER)]);

/** On the flank, as distances from the tip and heights, from the front to the rear: the leaf of gold round the driver's window, and the window. */
const LEAF_TOP = curve([
  [8.1, 10.6], [9.8, 11.55], [12.35, 12.93], [15, 14.1], [17.6, 15.3], [20.35, 16.3], [23.1, 17.2], [26.2, 18.15], [29.5, 19], [33.5, 19.75], [37.4, 20.4], [41.2, 20.95],
], 3);
const LEAF_FOOT = curve([
  [8.1, 10.6], [9.7, 10.94], [11.9, 11.23], [14.3, 11.42], [19.6, 11.55], [23.7, 11.6], [25.1, 11.7], [26.1, 11.8], [27.2, 12.05], [28.1, 12.5], [28.9, 13.26], [29.8, 14.23], [31.8, 16.1],
  [34, 17.65], [36.4, 19.05], [39, 20.2], [41.2, 20.95],
], 3);
const WINDOW_TOP = curve([[17.4, 14.1], [18, 15], [19.4, 15.85], [21.7, 16.7], [24.3, 17.5], [27, 18.2], [29.6, 18.85], [32.2, 19.35], [33, 19.45], [33.35, 19.25]], 3);
const WINDOW_FOOT = curve([[17.4, 14.1], [17.6, 13.75], [18.7, 13.25], [20.4, 12.95], [23.1, 12.95], [25.7, 13.25], [27.7, 14], [29.1, 14.8], [30.3, 15.9], [31.6, 17.15], [33, 18.55], [33.35, 19.25]], 3);
/** The leaf is cut in two from the window forwards to its upper edge and back to its lower one. */
const LEAF = [
  [...LEAF_TOP.slice(9), ...LEAF_FOOT.slice(39, -1).reverse(), ...[...WINDOW_TOP].reverse()],
  [...LEAF_TOP.slice(0, 10), ...WINDOW_FOOT, ...LEAF_FOOT.slice(1, 40).reverse()],
];
const PANE = ring([[19.4, 15.2], [20.4, 15.8], [23.1, 16.6], [25.7, 17.45], [28.3, 18.2], [29.8, 18.5], [29.9, 17.95], [28.6, 15.7], [27.5, 14.6], [25.4, 13.95], [23.3, 13.4], [21.8, 13.9], [20.4, 14.6]]);
/** The front ends of the black band, of the gold under it, of the thin line below, and of the skirt. */
const BAND_FRONT = [[30.9, 11.72], [31.6, 12.35], [32.3, 12.9], [33.5, 14.05], [34.65, 15.1], [35.8, 16.2], [36.7, 16.85], [37.8, 17.28], [39, 17.47], [41, 17.55], [41, 11.72]] as const;
const GOLD_FRONT = [[30.15, 11.1], [30.9, 11.72], [41, 11.72], [41, 11.17]] as const;
const THIN_TOP = [[7.2, 9.4], [8.6, 9.58], [10.5, 9.74], [12.3, 9.86], [14.3, 9.97], [16.4, 10.07], [18.5, 10.16], [20.8, 10.25], [23, 10.33], [25.1, 10.4], [28.2, 10.47], [31, 10.49], [41, 10.49]] as const;
const THIN_FOOT = [[7.2, 9.4], [8.6, 9.5], [10.5, 9.6], [12.3, 9.65], [14.3, 9.7], [16.4, 9.73], [18.5, 9.76], [20.8, 9.82], [23, 9.87], [25.1, 9.92], [28.2, 10], [31, 10.03], [41, 10.03]] as const;
const SKIRT_TOP = [[7, 2.9], [8.5, 3.4], [9.9, 3.85], [12, 4.25], [14.5, 4.65], [18.1, 5.2], [20.6, 5.5], [23.6, 5.75], [27.9, 6.15], [35, 6.4], [41, 6.45]] as const;
const LEDGE_FOOT = [[16.5, 4.95], [17.9, 4.6], [20.9, 5.05], [23.9, 5.25], [28.2, 5.55], [33.1, 5.75], [41, 5.8]] as const;

function side(pen: SidePen, livery: Livery, kind: string): void {
  const L = pen.width;
  const cab = kind === 'cab';
  const at = (d: number): number => L - d;
  const line = (points: Line) => points.map(([d, y]) => [at(d), y] as const);
  pen.fill(0, L, pen.low, pen.high, BLUE);
  pen.modelling(0.2);

  // what runs along the whole train, and how it begins at the front
  const front = cab ? at(41) : L;
  pen.fill(0, front, pen.low, 5.8, SKIRT);
  pen.fill(0, front, 5.8, 6.45, LEDGE);
  pen.fill(0, front, 11.72, 17.55, BAND);
  pen.fill(0, front, 11.17, 11.72, GOLD);
  pen.stripe(0, front, 10.03, 10.49, GOLD);
  if (cab) {
    pen.poly([...line(SKIRT_TOP), [front, pen.low], [at(7), pen.low]], SKIRT);
    pen.poly(line(between(SKIRT_TOP.slice(5), LEDGE_FOOT)), LEDGE);
    pen.poly(line(BAND_FRONT), BAND);
    pen.poly(line(GOLD_FRONT), GOLD);
    pen.poly(line(between(THIN_TOP, THIN_FOOT)), GOLD);
    for (let i = 1; i < THIN_TOP.length; i++) pen.quiet(at(THIN_TOP[i][0]), at(THIN_TOP[i - 1][0]), THIN_FOOT[i - 1][1] - 0.2, THIN_TOP[i][1] + 0.2);
    pen.line(line(SKIRT_TOP), 0.12, '#46525a');
    pen.line(line(LEDGE_FOOT.slice(1)), 0.12, '#a2a79f');
  }
  pen.stripe(0, front, 5.74, 5.86, '#a2a79f');
  const marks = cab ? [60.9, 70.9, 80.7, 92.1, 103, 114.6, 126.2, 136.3] : [12, 33, 45, 56.5, 68, 79.5, 91, 102.5, 114, 125.5, 146];
  for (const d of marks) pen.stripe(at(d + 0.45), at(d - 0.45), 6.05, 6.3, '#c9ad45');

  const windows = (d0: number, count: number, pitch: number, wide: number): void => {
    for (let i = 0; i < count; i++) pen.pane(at(d0 + i * pitch + wide), at(d0 + i * pitch), 12.5, 17.1, 0.8, FRAME, 0.14);
  };
  const entry = (d0: number, d1: number): void => {
    const mid = at((d0 + d1) / 2);
    pen.seam(at(d1), at(d0), 7.55, 20.7, INK, 0.2);
    pen.line([[at(d0 + 0.12), 7.55], [at(d0 + 0.12), 20.6], [at(d1), 20.6]], 0.4, INK);
    pen.pane(mid - 1.65, mid + 1.65, 14, 19, 1.65, '#22272b', 0.12);
    pen.disc(at(d1 - 0.75), 14.6, 0.2, '#b9bcb8');
    pen.fill(at(d1 + 0.9), at(d0 - 0.9), 21.22, 21.42, SEAM);
  };
  const display = (d: number): void => pen.fill(at(d + 4.65), at(d), 18.95, 20.3, '#34393b');
  const outlet = (d0: number): void => pen.louvre(at(d0 + 6.2), at(d0), 22.4, 23.4, 4, '#3c4349', '#8a929a');
  /** The number of a car stands nearer to its front than its class does, on both sides. */
  const label = (d: number, number: string): void => {
    pen.text(pen.far ? `${number}  二等座车` : `二等座车  ${number}`, at(d), 8.9, 0.85, '#45505c', undefined, 'hei');
  };
  /** Three slanting slots in the skirt, through which the gear under the floor gets its air. */
  const slots = (d0: number, wide: number): void => {
    for (let i = 0; i < 3; i++) {
      const d = d0 + (i * wide) / 3;
      pen.poly(line([[d, 4.8], [d + wide / 3 - 0.45, 4.8], [d + wide / 3 - 0.05, 2.5], [d + 0.4, 2.5]]), '#4a3a34');
    }
  };
  const panels = (seams: number[]): void => seams.forEach((d) => pen.line([[at(d), pen.low], [at(d), 5.7]], 0.1, '#3f4446'));
  const code = `${livery.number}`;

  if (cab) {
    pen.poly(line(between(LEAF_TOP, LEAF_FOOT)), GOLD);
    pen.poly(line(between(WINDOW_TOP, WINDOW_FOOT)), HOOD);
    pen.glazed(line(PANE), INK, 0.16);
    // the front is one piece as far as here, and the lower part of the wall another from there on
    pen.line(line([[10.15, 13.4], [10.15, 5.9], [10.5, 5.2], [10.9, 4.4], [11.2, 3.9]]), 0.12, SEAM);
    pen.line(line([[10.15, 6.13], [27.9, 6.13]]), 0.1, '#4d637c');
    entry(56.3, 62.85);
    display(68.1);
    spaced(pen, '复兴号', at(109.5), 19.8, 2.5, 4.95, INK);
    windows(68.1, 6, 13.7, 9.1);
    crMark(pen, at(158.65), 13.4, '#eeeae0');
    outlet(152.2);
    pen.text(`CR300BF-${code}`, at(25.95), 8.75, 1.2, INK, 6.5, 'hei');
    label(149.15, `ZE ${code}01`);
    pen.text('250km/h  209m', at(94.3), 7, 0.6, '#55616d', undefined, 'hei');
    for (const d of [23, 31.7, 42.2, 50.1]) pen.stripe(at(d + 0.33), at(d - 0.33), 5.9, 6.12, '#b3403c');
    pen.fill(at(15.6), at(14.3), 3.5, 4, '#464c4e');
    pen.seam(at(20.6), at(18.7), 3.55, 4.6, '#3f4446', 0.1);
    pen.fill(at(79.6), at(78.2), 3.6, 4.6, '#3a3f42');
    for (const [d, wide] of [[83.5, 4], [88.4, 4.6], [94.2, 5.1], [99.5, 4.8], [117.2, 5.9], [123.3, 5.3]] as const) slots(d, wide);
    panels([51.5, 62, 73, 82, 105.5, 116, 130]);
    return;
  }
  // a door at either end, and a window to every two rows of seats between them
  entry(2.45, 8.85);
  entry(L - 8.85, L - 2.45);
  windows(33.55, 9, 12.22, 8.6);
  display(35.45);
  display(L - 23.75);
  outlet(20.15);
  const number = `ZE ${code}0${kind === 'pan' ? 3 : 2}`;
  label(21.7, number);
  label(L - 24.85, number);
  slots(48.5, 4.6);
  slots(54, 4.8);
  slots(72.5, 5.2);
  slots(93, 4.6);
  slots(98.5, 4.8);
  panels([44, 60.5, 71, 82, 92, 105, 115]);
}

/** Seen from above, half of each: the gold round the black of the front, which thins out to nothing at its rear corners, and the black. */
const EDGE = [
  [0.45, 0], [0.5, 0.5], [0.6, 1.1], [0.95, 1.8], [1.4, 2.3], [2.05, 2.9], [2.75, 3.35], [3.4, 3.7], [3.9, 3.9], [4.7, 4.2], [5.6, 4.5], [6.55, 4.8], [7.6, 5.05], [8.6, 5.25], [10.2, 5.6], [12, 6.05],
  [14.4, 6.5], [17, 6.95], [20.2, 7.35], [23, 7.7], [25.8, 8], [30.6, 8.35], [34.6, 8.45], [38.9, 8.35], [41.4, 8.25], [44.7, 7.8], [47.9, 7], [49.5, 6.1], [51, 4.7], [51.75, 3.2],
] as const;
const BLACK = [
  [0.62, 0], [0.62, 0.5], [0.75, 1.1], [1.1, 1.7], [1.55, 2.3], [2.1, 2.8], [2.8, 3.25], [3.2, 3.5], [4, 3.75], [4.8, 4.1], [5.8, 4.4], [6.7, 4.7], [8.8, 5.2], [9.7, 5.45], [13.4, 6.15], [15.9, 6.55],
  [18.7, 6.9], [21.6, 7.25], [24.8, 7.5], [28.4, 7.6], [34.3, 7.6], [36.7, 7.5], [39.1, 7.35], [41.6, 7.1], [44.8, 6.75], [46.9, 6.2], [48.5, 5.6], [50.3, 4.6], [51.4, 3.3], [52.05, 1.6],
] as const;
/** The dark hollow under the windscreen, and the lip over it. */
const HOLLOW = [[8.2, 0], [8.2, 1.9], [8.4, 2.6], [8.8, 3.55], [9.7, 4.6], [10.2, 5.05], [11, 5.4]] as const;
const LIP = [[10.45, 0], [10.4, 2.2], [10.35, 3.1], [10.4, 4], [10.65, 4.85]] as const;
/** The panel with the windscreen in it, the clear part of that, and the panel with the lamps above it. */
const SCREEN = [[10.9, 0], [11, 4.6], [11.4, 5.3], [13.9, 5.85], [16.5, 6.25], [19.3, 6.55], [20.6, 6.6], [21.5, 6.3], [21.9, 5.3], [22.2, 3.5], [22.5, 1.5], [22.6, 0]] as const;
const GLASS = [[11.2, 0], [11.3, 4.4], [11.6, 4.75], [14.5, 5.2], [17.6, 5.6], [18.4, 5.6], [18.7, 5], [18.9, 3.2], [19.1, 1.5], [19.2, 0]] as const;
const HIGH_LAMP = [[24.6, 0], [24.55, 2.2], [27.3, 3.4], [27.75, 2.3], [28, 0]] as const;
const HIGH_GLASS = [[24.95, 0], [24.9, 2], [26.95, 2.9], [27.3, 2.1], [27.55, 0]] as const;
/** A lamp low on the front, and its red line, which follows the inner edge, crosses over and follows the outer one. */
const LAMP = between(
  [[3.74, 2.6], [3.92, 3], [4.25, 3.38], [4.7, 3.64], [5.3, 3.88], [6.1, 4.15], [7, 4.42], [8.1, 4.75], [8.58, 4.86]],
  [[3.7, 2.35], [4.3, 2.6], [5.15, 2.95], [6.05, 3.25], [6.65, 3.38], [7.2, 3.55], [7.65, 3.82], [8.05, 4.22], [8.4, 4.65]],
);
const RED = between(
  [[3.74, 2.4], [4.3, 2.62], [5.15, 2.97], [6.05, 3.27], [6.55, 3.37], [7.12, 4.16], [8.46, 4.67]],
  [[3.82, 2.74], [4.2, 2.94], [5.04, 3.27], [5.94, 3.56], [6.27, 3.63], [6.8, 4.35], [8.3, 4.8]],
);
/** What is white in it: two rows of small lamps across its rear part, and two large ones in front of them. */
const WHITE = [
  [[7.78, 4.4], [7.28, 3.63], [7.12, 3.65], [7.62, 4.42]],
  [[7.43, 4.32], [6.88, 3.43], [6.72, 3.45], [7.27, 4.34]],
  [[6.62, 4.13], [6.3, 3.58], [5.2, 3.24], [5.66, 3.9]],
  [[5.25, 3.76], [4.9, 3.14], [4.12, 2.8], [4.3, 3.2], [4.72, 3.55]],
] as const;

/** Half the cover over the coupler, seen from in front, from the top down: its joint in the black, and below that. */
const JOINT = [[0, 9.9], [1.6, 9.88], [3.1, 9.8], [3.62, 9.71]] as const;
const LOWER = curve([
  [3.62, 9.71], [4.1, 9.45], [4.32, 9.05], [4.47, 8.4], [4.55, 7.5], [4.52, 6.5], [4.45, 5.9], [4.3, 5.2], [4.05, 4.7], [3.6, 4.2], [3, 3.87], [2.4, 3.68], [1.6, 3.55], [0.6, 3.48], [0, 3.46],
], 2);

/** What is left of a line where the nose ends at `d0`. */
function behind(line: Line, d0: number): Line {
  const i = line.findIndex(([d]) => d >= d0);
  if (i < 1) return line;
  const [[d, a], [e, b]] = [line[i - 1], line[i]];
  return [[d0, a + ((b - a) * (d0 - d)) / (e - d)], ...line.slice(i)];
}

function face(kit: Car, hull: Hull, open?: number): void {
  const up = (points: Line, by: number) => over(hull.onTop(points), by);
  const [edge, black] = [EDGE, BLACK].map((line) => behind(line, open ? open + 0.06 : 0));
  railwayBadge(kit, hull, 5.32, 0.84, '#c07a3e');
  // what meets along a line has the same points there, so that nothing lies over anything else
  const parts: ReadonlyArray<readonly [colour: string, line: Line]> = [
    [GOLD, between(edge, black)],
    [HOOD, between([[black[0][0], 0], ...black.slice(open ? 0 : 1), [52.2, 0]], [...HOLLOW, ...SCREEN.slice(2), ...HIGH_LAMP])],
    ['#434a4f', between(HOLLOW, LIP)],
    ['#666e73', between([...LIP, [11, 5.4]], SCREEN.slice(0, 3))],
    ['#22282d', between(SCREEN, GLASS)],
    ['#53666f', GLASS],
    ['#b6bdbd', between(HIGH_LAMP, HIGH_GLASS)],
    ['#8b979b', HIGH_GLASS],
  ];
  const [bolt, rubber, pale, light] = [paint('#1d2226', 'bare'), paint('#2a2d30', 'bare'), paint('#8d9290', 'bare'), paint('#6f777b', 'bare')];
  for (const s of [1, -1] as const) {
    const on = (half: Line): Line => half.map(([d, a]) => [d, s * a] as const);
    for (const [colour, line] of parts) kit.add(paint(colour), up(on(line), 0.05));
    kit.add(paint('#b2babb'), up(on(LAMP), 0.1));
    for (const lamp of WHITE) kit.lens('head', up(on(lamp), 0.16));
    for (const a of [0.22, 1.23, 1.67]) kit.lens('head', up(oval(25.6, s * a, 0.3, 0.17, 12), 0.12));
    kit.lens('tail', up(on(RED), 0.21), true);
    for (const [d, a] of [[9.35, 0.65], [9.35, 1.95], [9.5, 3.1], [9.95, 4.15]]) kit.add(bolt, up(oval(d, s * a, 0.16, 0.13, 8), 0.1));
    for (const part of LEAF) kit.add(paint(GOLD), hull.onSide(part, s));
    // the joint behind the front crosses the leaf, and goes on as a strip of rubber over the black
    kit.add(pale, hull.onSide([[10.09, 10.9], [10.21, 10.9], [10.21, 11.85], [10.09, 11.8]], s).translate(0, 0, s * 0.05));
    kit.add(pale, up(on([[10.12, 5.7], [9.72, 4.78], [9.86, 4.76], [10.26, 5.68]]), 0.1));
    if (open) continue;
    kit.add(light, hull.seam(JOINT.map(([a, y]) => [s * a, y] as const), 0.12));
    kit.add(rubber, joint(hull, LOWER.map(([a, y]) => [s * a, y] as const), 0.12));
  }
  // the cover over the coupler opens down the middle
  if (!open) {
    kit.add(light, hull.seam([[0, 9.8], [0, 9.2], [0, 8.6], [0, 7.94]], 0.09));
    kit.add(paint('#5b6f86', 'bare'), joint(hull, [[0, 7.95], [0, 7], [0, 6], [0, 5], [0, 4.2], [0, 3.52]], 0.09));
  }
  // two arms side by side, whose feet are in the middle, hold the wiper's blade along the edge of the glass
  const above = (d: number, a: number, by: number): [number, number, number] => hull.crown(d, a, by).toArray();
  const ink = paint('#171b1f');
  const thin = (points: ReadonlyArray<readonly [number, number, number]>, wide: number): void => {
    points.slice(1).forEach((q, i) => kit.add(ink, bar(above(...points[i]), above(...q), wide)));
  };
  thin([[11.1, 0, 0.2], [13, -1.85, 0.5], [14.7, -3.35, 0.45]], 0.13);
  thin([[11.1, -0.35, 0.2], [12.8, -2, 0.5], [14.2, -3.3, 0.45]], 0.13);
  thin([[11.3, -3.45, 0.25], [14.6, -3.4, 0.4], [17.9, -3.3, 0.25]], 0.18);
  kit.add(ink, rod(0.4, 0.5, 'y', ...above(11, -0.15, 0.08), 12));
  // the skirt goes on down to the plough under the nose
  const plan = (half: Line) => twin(half).map(([d, a]) => [CAB / 2 - d, a] as const);
  kit.add(paint('#8f9490'), slab(plan(curve([[23.3, 7.86], [20, 7.55], [17, 7.05], [13.5, 6.1], [10.8, 4.9], [9, 3.4], [7.8, 1.7], [7.4, 0]], 2)), 0.95, 1.56));
  const [foot, brim]: Line[] = [
    [[23.8, 7.75], [22, 7.6], [20, 7.42], [17, 6.92], [15, 6.42], [13.5, 5.97], [12.2, 5.46], [10.9, 4.77], [9.15, 3.3], [8, 1.65], [7.6, 0]],
    [[24.2, 8.03], [22, 7.66], [20, 7.32], [17, 6.73], [15, 6.29], [13.5, 5.99], [12.2, 5.76], [10.9, 5.5], [9.4, 4.8], [8.6, 3], [8.3, 0]],
  ];
  kit.add(paint('#4e5456'), tapered(plan(foot), plan(brim), 1.5, 3.6));
}

export function cr300bf(model: string, livery: Livery): Car {
  const kind = plainModel(model);
  const cab = kind === 'cab';
  const open = openAt('cr300bf', model);
  const L = cab ? CAB : FUXING_MIDDLE;
  return buildStreamliner({
    length: L,
    stations: cab ? NOSE : BODY,
    wells: true,
    hood: '#adbac4',
    px: cab ? 16 : 12,
    open,
    side: (pen) => side(pen, livery, kind),
    fit: (kit, hull) => {
      const x = (d: number): number => L / 2 - d;
      const [laid, both] = roofing(kit, hull, L);
      const [dark, pale, white] = [paint('#40474d'), paint('#b4d0f0'), paint('#cddcec')];
      /** Dark strips run along the roof in two pairs. */
      const strips = (from: number, to: number): void => {
        for (const [a, wide] of [[0.94, 0.74], [1.98, 0.84]]) for (const z of [a, -a]) kit.add(dark, box(to - from, 0.4, wide, x((from + to) / 2), 25.2, z));
      };
      /** The air conditioning, from the edge that is nearer to the end of the car. */
      const cooler = (edge: number, back: 1 | -1): void => {
        const span = (from: number, to: number): [number, number] => (back > 0 ? [edge + from, edge + to] : [edge - to, edge - from]);
        laid(...span(0, 20.4), -5.6, 5.6, 0.08, pale);
        laid(...span(1.4, 9.4), -2.4, 2.4, 0.2, paint('#48607c'));
        both(...span(0.6, 10.6), 3.4, 5.4, 0.16, paint('#7f9fca'));
        both(...span(12.8, 19), 2.4, 4.3, 0.16, paint('#8f8d84'));
        laid(...span(12.8, 19), -2.2, 2.2, 0.16, white);
        laid(...span(20.4, 23.4), -3.2, 3.2, 0.16, white);
      };
      if (cab) {
        laid(54.5, 63, -3.7, 3.7, 0.12, pale);
        laid(55.8, 61.8, -2.9, 2.9, 0.2, white);
        laid(59.2, 62.6, -2.7, -1.3, 0.3, dark);
        kit.add(dark, rod(1, 0.3, 'y', x(60.6), 25.45, 1, 18));
        strips(65.8, 145.4);
        cooler(169, -1);
        for (const d of [67.1, 79.9, 92.3, 104.8, 117.3, 130.6, 140]) kit.add(dark, slabUp([[x(d) - 0.9, 25.2], [x(d) + 0.8, 25.2], [x(d) - 0.35, 26]], 0.14));
        face(kit, hull, open);
        return;
      }
      strips(3.4, 7.2);
      cooler(9.35, 1);
      if (kind !== 'pan') {
        strips(33, 154);
        return;
      }
      strips(33, 86.2);
      strips(114.8, 154);
      // the pantograph stands between two walls in the middle of the car, on a floor a little above the roof
      const [seat, top] = [99, 25.42];
      for (const s of [1, -1] as const) {
        const rim: Line = between([[88, 0], [88, 2.7], [92.4, 6.2], [108.6, 6.2], [113, 2.7], [113, 0]], [[88.8, 0], [88.8, 2.3], [92.8, 5.5], [108.2, 5.5], [112.2, 2.3], [112.2, 0]]);
        kit.add(pale, slab(rim.map(([d, a]) => [x(d), s * a] as const), 24.2, 25.9));
      }
      kit.add(paint('#5b646a'), slab(twin([[112.6, 0], [112.6, 2.5], [108.4, 5.85], [92.6, 5.85], [88.4, 2.5], [88.4, 0]]).map(([d, a]) => [x(d), a] as const), 24.3, top));
      singleArm(kit, x(seat), top, 1, 4.9);
      const [brown, cable] = [paint('#7d4238'), paint('#2f3336')];
      kit.add(white, box(3.6, 1.3, 7, x(108.8), top + 0.6, 0));
      for (const z of [-3, 0, 3]) kit.add(brown, rod(0.4, 1.4, 'y', x(91.8), top + 0.6, z, 8));
      const loop = [[104.9, 0.5, 4.6], [106.2, 1.9, 4.6], [108.8, 2, 3.2], [109.6, 1.1, 3]] as const;
      loop.slice(1).forEach(([d, y, z], i) => kit.add(cable, bar([x(loop[i][0]), top + loop[i][1], loop[i][2]], [x(d), top + y, z], 0.4)));
    },
  });
}
