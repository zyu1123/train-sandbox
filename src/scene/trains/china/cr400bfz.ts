import * as THREE from 'three';
import { type Livery, plainModel } from '../../../data/trains';
import { bar, box, pipe, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { along, curve, cutaway, openAt, over, st } from '../bullet';
import { type Car, Hull, M, type SidePen, type Station, buildStreamliner, prism, singleArm, slab, slabUp, twin } from '../kit';
import { COATS, type Coat, FLOOR } from './coats';
import { FUXING_MIDDLE, crMark, railwayBadge, spaced } from './cr400bf';
import { SILICONE, folded, ring } from './crh';
import { FLAT, Pit, finer, holed } from './lamps';

/**
 * CR400BF-Z, and the C and the J that have the same nose. Its sections were found together with the cameras of eight
 * photographs of four trains; what is on its sides was measured on photographs of single cars unrolled on that shape.
 */

const HALF = 10.5;
const PANEL = '#30363d';
const SEAM = '#6b6963';
const RUBBER = '#24292d';
const RIM = '#5f666b';
const LETTERS = '#4c5053';

const FULL = st(68, 25.3, 1.4, HALF, 10.5, 3.5, 2.3);
const SHAPE: Station[] = [
  st(0, 6.35, 5.85, 0.9, 6.18, 2, 0.3),
  st(1, 7.49, 4.6, 2.85, 6.49, 1.82, 2.4),
  st(3, 9.1, 3.3, 4.61, 7.22, 1.78, 3),
  st(6, 10.47, 2.6, 5.67, 8.19, 2.06, 3.1),
  st(10, 12.53, 2, 6.55, 9.55, 2.05, 2.9),
  st(15, 14.41, 1.6, 7.5, 11.13, 2.02, 2.24),
  st(21, 16.82, 1.4, 8.21, 12.87, 2.08, 1.71),
  st(28, 19.22, 1.4, 8.96, 14.62, 2.03, 1.71),
  st(36, 21.5, 1.4, 9.66, 16.41, 1.95, 1.75),
  st(45, 23.46, 1.4, 10.04, 18.18, 1.87, 1.83),
  st(56, 24.64, 1.4, 10.04, 17.01, 2.68, 2.15),
  FULL,
];

const CAB = 177.8;
/** Heights of the lower edge round a bogie, at distances from its pivot, on the side of the nearer end of the car and on the other one. */
const WELL = [[-13.3, 1.4], [-13, 1.9], [-12.2, 2.8], [-10.8, 3.1], [-8.8, 3.15], [-8.1, 3.7], [-7.5, 4.1], [13.7, 4.1], [13.8, 1.4]] as const;
const well = (pivot: number, end: 1 | -1) => WELL.map(([d, y]) => [pivot + end * d, y] as const).sort((a, b) => a[0] - b[0]);
const NOSE = cutaway([...SHAPE, { ...FULL, d: 172 }], [
  [6, 2.6], [10, 2.5], [21, 2.2], [30.4, 2.05], [32.2, 2.5], [34.2, 3.1], [36.4, 3.55], [38.5, 3.75], [51.5, 3.75], [53.6, 3.45], [55.2, 2.8], [56.2, 2], [56.5, 1.4],
  ...well(CAB - 23, -1),
]);
const BODY = cutaway([{ ...FULL, d: 0 }, { ...FULL, d: FUXING_MIDDLE }], [...well(23, 1), ...well(FUXING_MIDDLE - 23, -1)]);

// ---------------------------------------------------------------------------
// Sides

/** The window beside the driver, from its front corner over the top to the rear one. */
const CAB_WINDOW = [
  ...curve([[28, 14.05], [31, 15], [33, 15.4], [35.2, 15.65], [36.7, 15.5], [38, 14.9], [39.5, 13.8], [41.1, 12.6]], 2),
  ...curve([[41.1, 12.6], [38, 12.35], [35, 12.05], [32.5, 11.85], [31, 12.1], [30, 12.65], [28, 14.05]], 2).slice(1, -1),
];

type Spans = readonly (readonly [from: number, to: number])[];

/** What is where on the side of a car, as distances from its front end. */
interface Plan {
  /** Doors, by the front edges of their frames. */
  doors: readonly number[];
  windows: Spans;
  displays: readonly number[];
  /** Where fresh air is let in, high on the shoulder. */
  outlet: number;
}

const row = (first: number, count: number, pitch: number, wide = 8.9): Spans => Array.from({ length: count }, (_, i) => [first + i * pitch, first + i * pitch + wide] as const);
const singly = (...from: number[]): Spans => from.map((d) => [d, d + 9] as const);

const CREW: Spans = [[55.4, 64.8], [67.7, 77.1]];
const MIDDLE: Plan = { doors: [2.4, 148.3], windows: row(34.2, 9, 12.15), displays: [36.2, 133.1], outlet: 19 };
const NOSED: Plan = { doors: [83.5], windows: [...CREW, ...row(103.3, 3, 12.6), [141, 150.2]], displays: [108.6], outlet: 160.5 };
const PLANS: Record<string, Plan> = {
  cab: NOSED,
  mid: MIDDLE,
  pan: MIDDLE,
  four: { ...MIDDLE, windows: row(23.4, 8, 12.2, 9), displays: [25, 98.3], outlet: 129.3 },
  // the bar has no doors at its own end
  bar: { ...MIDDLE, doors: [148.3], windows: [[8.9, 13.2], [25.4, 34.3], [37.5, 46.4], [55.3, 59.5], ...row(62.5, 6, 12.2)], displays: [125.8], outlet: 21.6 },
};
const CAB_LEFT: Spans = [...CREW, ...singly(103.2, 117.6, 132), [146, 150.2]];
/** The inspection train has windows where its desks and racks leave room for them, on its right side and on its left one, and fewer doors. */
const LABORATORY: Record<string, readonly [right: Partial<Plan>, left: Partial<Plan>]> = {
  cab: [{ windows: [...CREW, ...singly(108.2, 121, 133.8)], outlet: 157.7 }, { windows: [...CREW, ...singly(107.4, 120.5, 133.3)], outlet: 157.7 }],
  mid: [{ doors: [2.4], displays: [35.2] }, { doors: [2.4], windows: singly(32.7, 48.9, 67, 86.8, 101, 115.5, 129.7), displays: [34.4] }],
  pan: [{ doors: [2.4], windows: [[32, 36.3], ...row(46.35, 8, 12.15)], displays: [47.6] }, { doors: [2.4], windows: row(33.35, 8, 12.65), displays: [34.4] }],
  four: [{ doors: [2.4], windows: row(22.3, 9, 12.29), displays: [24.2] }, { doors: [148.3], windows: row(22.3, 9, 12.29), displays: [24.2] }],
  bar: [{ windows: [[9.2, 13.4], [55.3, 59.5], ...row(62.5, 6, 12.2)] }, { windows: [[9.2, 13.4], [55.3, 59.5], ...row(62.5, 6, 12.2)] }],
};

/** Gratings between the panels under the floor, and the seams of these panels. */
const NOSE_GRILLES: Spans = [[60.2, 64.2], [69, 73], [113.3, 118], [118.7, 123.3], [128, 132.4]];
const NOSE_PANELS = [26.5, 39.6, 51.6, 59.3, 70, 76, 83.5, 92, 98.8, 108.8, 118.6, 127.6, 133.2, 141.2];
const GRILLES: Spans = [[36.3, 41], [61, 64.5], [66, 69.8], [71.3, 75], [77.8, 81.5], [83.5, 87.5], [90, 94], [97.5, 101.5], [107.5, 111.5], [115.5, 119.5]];
const PANELS = [14, 18.2, 28.9, 42.2, 51.4, 60, 70.5, 80, 88.6, 96, 104.6, 114.6, 120.3, 128, 138.3, 142.5];

/** The letter for the kind of train that is in its number. */
const CLASS: Record<string, string> = { snow: 'C', inspection: 'J' };
const CAR: Record<string, number> = { cab: 1, mid: 2, pan: 3, four: 4, bar: 5 };

function side(pen: SidePen, livery: Livery, kind: string, coat: Coat): void {
  const L = pen.width;
  const at = (d: number): number => L - d;
  const cab = kind === 'cab';
  const laboratory = livery.id === 'inspection';
  const line = (points: Spans) => points.map(([d, y]) => [at(d), y] as const);
  coat.draw(pen, kind);

  const plan: Plan = { ...PLANS[kind], ...(laboratory ? LABORATORY[kind][pen.far ? 1 : 0] : cab && pen.far && { windows: CAB_LEFT }) };
  // the edge at the floor, and what is let into the skirts under it
  pen.line(cab ? line([[L, FLOOR], [12.65, FLOOR], [12.6, 4.5], [11.6, 3]]) : [[0, FLOOR], [L, FLOOR]], 0.12, SEAM);
  for (const d of cab ? NOSE_PANELS : PANELS) pen.line([[at(d), pen.low], [at(d), FLOOR]], 0.1, '#6f6c66');
  for (const [from, to] of cab ? NOSE_GRILLES : GRILLES) pen.louvre(at(to), at(from), 2, 4.2, 5, '#6a6459', '#9a9384');

  if (cab) {
    pen.glazed(line(CAB_WINDOW), RIM, 0.18);
    pen.seam(at(48), at(44.4), 8.1, 18.4, '#4a4f53', 0.14);
    pen.pane(at(47.1), at(45.3), 14.65, 17.4, 0.9, '#171b1f', 0.16);
    pen.fill(at(48.2), at(44.3), 18.72, 18.88, SEAM);
  }
  for (const [from, to] of plan.windows) pen.pane(at(to), at(from), 12.2, 16.6, 0.8, RIM, 0.16);
  for (const d of plan.doors) {
    const [from, to, mid] = [at(d + 6.4), at(d), at(d + 3.2)];
    if (coat.door) pen.fill(from, to, 7.2, 20.6, coat.door);
    pen.seam(from, to, 7.2, 20.6, RUBBER, 0.16);
    pen.pane(mid - 1.5, mid + 1.5, 13.7, 18.55, 1.5, RUBBER, 0.2);
    pen.disc(at(d + 5.7), 14.4, 0.24, '#c9cbc8');
    pen.fill(from - 0.6, to + 0.6, 21, 21.16, SEAM);
  }
  for (const d of plan.displays) pen.board(at(d + 5), at(d), 18.2, 19.85, 'G81 北京西→长沙南');
  pen.fill(at(plan.outlet + 6.3), at(plan.outlet), 21.4, 23.3, '#dedcd5');
  pen.louvre(at(plan.outlet + 5.8), at(plan.outlet + 0.5), 21.75, 22.95, 4, '#77797a', '#a9aaa6');
  coat.over?.(pen, kind);

  const code = `${livery.number}`.padStart(4, '0');
  const number = `${laboratory ? 'JC' : 'ZE'} ${code}0${CAR[kind]}`;
  if (!cab) return [22, 134.7].forEach((d) => pen.text(number, at(d), 8.55, 0.85, LETTERS, undefined, 'hei'));
  pen.text(`CR400BF-${CLASS[livery.id] ?? 'Z'}-${code}`, at(62.7), 8.6, 1.05, '#33383c', undefined, 'hei');
  pen.text(number, at(laboratory ? 154.2 : 153.5), 8.55, 0.85, LETTERS, undefined, 'hei');
  if (laboratory) {
    // the ribbons behind these words are drawn without ink, or it would be broken off at every one of them
    pen.quiet(at(146.5), at(102.5), 6.3, 11.3);
    [...'高速综合检测列车'].forEach((c, i) => pen.text(c, at(124.5) + (pen.far ? -1 : 1) * (i - 3.5) * 5.1, 8.65, 2.5, '#2f3437', undefined, 'xing'));
  }
  spaced(pen, '复兴号', at(laboratory ? 125.2 : 121.6), 19.7, 2.5, 5.1, '#8f692c');
  crMark(pen, at(laboratory ? 159.6 : 164), 12.65, '#eeeae0', 0.96);
}

// ---------------------------------------------------------------------------
// The nose

/** Seen from above, half of each: the edge of the black panel, the black round the windscreen, its glass, and the lamp above it. */
const BLACK = curve([
  [2.4, 0], [2.55, 1], [3, 1.8], [3.5, 2.4], [4, 2.85], [5, 3.5], [6.5, 4.15], [8, 4.65], [10, 5.18], [12.5, 5.6], [15, 5.97], [20, 6.6], [25, 7.03], [30, 7.3], [35, 7.4], [40, 7.36],
  [45, 7.2], [50, 6.95], [55, 6.5], [60, 5.8], [63, 5.2], [65, 4.5], [66.3, 3.5], [67, 1.9], [67.2, 0],
], 2);
const FRAME = [
  [15.2, 0], [15.35, 1.6], [15.9, 2.8], [16.6, 3.5], [18.3, 4.5], [21.3, 5.35], [24.3, 5.68], [29.4, 5.95], [30.4, 5.75], [31, 5], [31.25, 3], [31.3, 0],
] as const;
const GLASS = [[15.6, 0], [15.75, 1.8], [16.5, 3.05], [18, 4.05], [20, 4.75], [22.5, 5.15], [26, 5.45], [29.5, 5.6], [30.2, 5], [30.3, 3], [30.3, 0]] as const;
/** It is a triangle, one corner of which points backwards: all three are equally round, and its sides swell a little. */
const HIGH_LAMP = curve([[34.98, 0], [35.13, 1.02], [35.29, 1.35], [35.54, 1.61], [35.85, 1.79], [36.2, 1.88], [38.06, 1.62], [39.78, 1.1], [40.01, 0.96], [40.2, 0.76], [40.35, 0.53], [40.44, 0.27], [40.47, 0]], 4);
/** The seam of the sheet that the windscreen is let into. */
const SHEET = [[14.8, 0], [14.85, 1.9], [15.5, 4.6], [20, 5.6], [25, 6.05], [31.5, 6.2]] as const;
/** The lamp in front, from its tip along the outer edge and back along the inner one, and the blade above it that is red at the rear of a train. */
const LAMP = finer([
  ...curve([[5, 2.6], [5.8, 3.15], [6.6, 3.65], [7.6, 4.05], [9.1, 4.48], [10.8, 4.86]], 2),
  [10.2, 4.15], [9.5, 3.62], [7.9, 3.06], [6.4, 2.76],
]);
const BLADE = finer([
  [12.5, 4.62], [13.45, 5.3], [15, 5.74], [18, 6.22], [20, 6.46], [23.4, 6.72], [20.4, 6.23], [18, 5.78], [15.7, 5.27], [13.9, 4.93],
]);
/** The two long edges of it, outside and inside, between which its rows of tiny lights are. */
const BROWS = [[[12.5, 4.62], [13.45, 5.3], [15, 5.74], [18, 6.22], [20, 6.46], [23.4, 6.72]], [[12.5, 4.62], [13.9, 4.93], [15.7, 5.27], [18, 5.78], [20.4, 6.23], [23.4, 6.72]]] as const;
/** How far the floor of either is under its cover. */
const [SUNK, SHALLOW] = [0.5, 0.24];
/** The housings of the three small headlights, one behind the other, each round from its front corner next to the middle. */
const TRAYS = [
  [[6.1, 3.06], [6.55, 3.15], [6.55, 3.42], [6.1, 3.2]],
  [[6.65, 3.17], [7.35, 3.3], [7.35, 3.9], [6.65, 3.56]],
  [[7.5, 3.35], [8.2, 3.52], [8.2, 4.14], [7.5, 3.93]],
] as const;
/** Over them is an F: its stem along the inner edge, */
const STEM = [[5.22, 2.84], [6.02, 2.98], [6.78, 3.13], [7.85, 3.37], [8.87, 3.6], [9.34, 3.77]] as const;
/** and its two arms, which bend forwards on their way to the outer edge and are made of dashes. */
const ARMS = [
  [[8.33, 3.59], [8.75, 3.79], [9.01, 4.02], [9.16, 4.32]],
  [[9.39, 3.86], [9.69, 4.09], [9.85, 4.32], [9.94, 4.58]],
] as const;
/** The joint round the cover over the coupler, seen from in front: half of it, from the top down. */
const COVER = curve([[0, 9.12], [1.2, 9.1], [2.55, 9.02], [4, 8.6], [4.8, 8.2], [5.25, 7.85], [5.35, 7], [5.1, 6.2], [4.55, 5.2], [3.7, 4.35], [2.6, 3.75], [1.2, 3.55], [0, 3.52]], 3);

type Half = readonly (readonly [d: number, a: number])[];

/** An edge moved outwards. */
const wider = (half: Half, by: number): Half =>
  half.map(([d, a], i) => {
    const [p, q] = [half[Math.max(i - 1, 0)], half[Math.min(i + 1, half.length - 1)]];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [d - (by * (q[1] - p[1])) / long, a && Math.max(a + (by * (q[0] - p[0])) / long, 0)] as const;
  });

/** What lies between two edges round the middle of the nose, on either side of it. The two halves reach a hair's breadth under each other. */
const between = (outer: Half, inner: Half) => [1, -1].map((s) => [...outer, ...[...inner].reverse()].map(([d, a]) => [d, s * (a || -0.04)] as const));

/** The place in such a part of the way along a line. */
const on = (line: Half, part: number): readonly [number, number] => {
  const i = Math.min(Math.floor(part * (line.length - 1)), line.length - 2);
  const rest = part * (line.length - 1) - i;
  return [line[i][0] + (line[i + 1][0] - line[i][0]) * rest, line[i][1] + (line[i + 1][1] - line[i][1]) * rest];
};

/** What is in the lamps on one side: three small bulbs, and over them an F, all of which is white in front of a train and red behind one, and the blade, which is only ever red. */
function lampHouse(kit: Car, hull: Hull, s: 1 | -1): void {
  const pit = new Pit(kit, hull, LAMP, s, SUNK);
  pit.dig(paint('#8d979b', 'bare'), paint('#c9d0d1', 'bare'), paint('#dfe3e1'));
  for (const [i, corners] of TRAYS.entries()) kit.lens('head', pit.bulb(corners, 0.1 + i * 0.03, 0.3 - SUNK), false, i === 1 ? [pit.at(7, 3.3)] : []);
  kit.add(paint('#e6c8c4', 'bare'), pit.strip(STEM, 0.13, 0.22 - SUNK));
  kit.lens('head', pit.strip(STEM, 0.13, 0.25 - SUNK));
  kit.lens('tail', pit.strip(STEM, 0.13, 0.28 - SUNK), true, pit.places(STEM, 0.7, 0));
  const dashes = (by: number): THREE.BufferGeometry[] => ARMS.flatMap((arm) => Array.from({ length: 5 }, (_, i) => pit.strip([0.1, 0.5, 0.9].map((u) => on(arm, (i + u) / 5)), 0.15, by)));
  kit.add(paint('#eef1f0', 'bare'), ...dashes(0.16 - SUNK));
  for (const dash of dashes(0.21 - SUNK)) kit.lens('head', dash);
  for (const dash of dashes(0.24 - SUNK)) kit.lens('tail', dash, true);
  const blade = new Pit(kit, hull, BLADE, s, SHALLOW);
  blade.dig(paint('#17181b', 'bare'), paint('#17181b', 'bare'), paint('#5f2029'));
  const glow = finer(BLADE).map(([d, a]): readonly [number, number] => {
    const [low, high] = BROWS.map((line) => along(line, d)).sort((p, q) => p - q);
    return [18 + (d - 18) * 0.985, Math.min(Math.max(a, low + 0.05), Math.max(high - 0.05, low + 0.05))];
  });
  kit.add(paint('#a3202b', 'bare'), blade.flat(glow, 0.07 - SHALLOW));
  const specks: THREE.Vector3[][] = [];
  for (let d = 12.95, i = 0; d < 22.6; d += 0.19, i++) {
    const [low, high] = BROWS.map((line) => along(line, d)).sort((p, q) => p - q);
    // in every other row they stand between those of the one before
    for (let a = low + 0.1 + (i % 2) * 0.07; a < high - 0.07; a += 0.14) specks.push(([[-0.1, 0], [0, 0.048], [0.1, 0], [0, -0.048]] as const).map(([e, b]) => blade.at(d + e, a + b, 0.2 - SHALLOW)));
  }
  kit.lens('tail', blade.faces(specks), true, blade.places([[13.4, 4.98], [16, 5.6], [19, 6.18], [22, 6.57]], 0.4, 0));
}

function face(kit: Car, hull: Hull, rim: string, open = 0): void {
  const [seam, thin] = [paint('#33373a', 'bare'), paint('#6d7378', 'bare')];
  const kept = (half: Half): Half => half.map(([d, a]) => [Math.max(d, open), a] as const);
  for (const ring of between(kept(wider(BLACK, 0.42)), kept(wider(BLACK, -0.1)))) kit.add(paint(rim), hull.onTop(ring));
  for (const ring of between(kept(BLACK), FRAME)) kit.add(paint(PANEL), [LAMP, BLADE].reduce((solid, line) => holed(solid, CAB, line), over(hull.onTop(ring))));
  for (const ring of between(wider(FRAME, 0.1), wider(GLASS, -0.1))) kit.add(paint('#1f2529'), over(hull.onTop(ring), 0.1));
  kit.add(paint('#566a73'), over(hull.onTop(twin(GLASS)), 0.06));
  kit.add(paint('#8c999e'), over(hull.onTop(twin(HIGH_LAMP)), 0.1));
  kit.lens('head', over(hull.onTop(twin(HIGH_LAMP.map(([d, a]) => [37.7 + (d - 37.7) * 0.93, a * 0.91] as const))), 0.16), false, [hull.crown(36.9, 0, 0.3)]);
  railwayBadge(kit, hull, 6.65, 0.9, '#b28d4a');
  for (const s of [-1, 1] as const) {
    lampHouse(kit, hull, s);
    const above = (d: number, a: number): [number, number, number] => hull.crown(d, s * a, 0.16).toArray();
    kit.add(thin, ...pipe(SHEET.map(([d, a]) => above(d, a)), 0.07));
    if (!open) kit.add(seam, hull.seam(COVER.map(([a, y]) => [s * a, y] as const), 0.07));
    // the rails beside the door of the cab stand off the body
    for (const [d, top] of [[44.45, 15.7], [48.3, 14.5]]) {
      const [low, high] = [9.85, top].map((y) => hull.flank(d, y, s, 0.36).toArray() as [number, number, number]);
      kit.add(paint('#6c7174', 'bare'), bar(low, high, 0.1), ...[9.85, top].map((y) => bar(hull.flank(d, y, s).toArray(), hull.flank(d, y, s, 0.38).toArray(), 0.1)));
    }
  }
  // the cover opens down the middle
  if (!open) kit.add(paint('#77766f', 'bare'), hull.seam([[0, 9.1], [0, 8.6], [0, 8], [0, 7.4], [0, 6.8], [0, 6.35]], 0.05));
}

/** The plough under the skirts of the nose: its outline seen from above, as far out on either side. */
const plough = (inset: number): [number, number][] => {
  const half = [30.4 - inset, 27.2, 24, 20.5, 17, 14, 12, 10.6, 9.9].map((d): [number, number] => [CAB / 2 - d - inset * 0.7, Math.max(Math.sqrt(Math.max(d - 9.9, 0) / 0.256), 0) - inset]);
  half[0][1] = half[1][1];
  const right = half.filter(([, a]) => a >= 0);
  return [...right, ...right.filter(([, a]) => a > 0).map(([x, a]): [number, number] => [x, -a]).reverse()];
};

// ---------------------------------------------------------------------------
// Roofs

/** The body with what stands on the roof laid round it: a frame `high` above the crown. */
const lifted = (high: number): Station => ({ ...FULL, top: FULL.top + high });

function roof(kit: Car, kind: string, L: number, watched: boolean): void {
  const [dark, trough, plate, grey] = [paint('#474c50'), paint('#a4a5a2'), paint('#cfcec8'), paint('#b3b4b0')];
  const x = (d: number): number => L / 2 - d;
  const cab = kind === 'cab';
  /** Something flat laid on such a frame. Its middle is `a` from that of the roof. */
  const on = (high: number) => new Hull([{ ...lifted(high), d: 0 }, { ...lifted(high), d: L }], L);
  const patch = (hull: Hull, colour: typeof dark, from: number, to: number, a0: number, a1: number): void => {
    kit.add(colour, hull.onTop([[from, a0], [from, a1], [to, a1], [to, a0]]));
  };
  /** The air conditioning at the end of a car: a raised frame with grilles over the fans and beside them, and a plain part. `way` is where the plain part lies. */
  const unit = (from: number, to: number, way: 1 | -1): void => {
    kit.add(plate, prism(ring(lifted(0.22), 24.3, 25.52), x(to), x(from)));
    const hull = on(0.22);
    const [near, far] = way > 0 ? [from + 1, from + 10] : [to - 1, to - 10];
    const mid = (near + far) / 2;
    patch(hull, dark, Math.min(near, mid - way * 0.15), Math.max(near, mid - way * 0.15), -2.5, 2.5);
    patch(hull, dark, Math.min(far, mid + way * 0.15), Math.max(far, mid + way * 0.15), -2.5, 2.5);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) patch(hull, dark, Math.min(near, far) + 0.2 + i * 2.25, Math.min(near, far) + 2.05 + i * 2.25, s > 0 ? 3.4 : -5, s > 0 ? 5 : -3.4);
    for (const a of [-2.1, 2.1]) patch(hull, grey, Math.min(far + way * 1.2, far + way * 7.8), Math.max(far + way * 1.2, far + way * 7.8), a - 1.3, a + 1.3);
  };
  const troughs = (from: number, to: number): void => {
    for (const a of [-2, 2]) patch(on(0), trough, from, to, a - 0.9, a + 0.9);
  };
  const fins = (at: readonly number[]): void => {
    for (const d of at) kit.add(plate, slabUp([[x(d) - 0.9, 25], [x(d) + 0.8, 25], [x(d) + 0.1, 26], [x(d) - 0.6, 26]], 0.16));
  };
  if (cab) {
    troughs(91, 153.5);
    unit(154.6, 175.4, -1);
    fins([69.5, 76, 102, 112, 121, 135.6, 137.6, 151.2, 153]);
    kit.add(plate, prism(ring(lifted(0.16), 24.95, 25.46), x(89.6), x(80)));
    const hatch = on(0.16);
    patch(hatch, dark, 84.2, 87, -2.7, 0);
    for (const d of [84.2, 86.2]) patch(hatch, dark, d, d + 1.7, 1.3, 2.7);
    kit.add(dark, box(4.6, 1, 2.6, x(94), 25.7, 0));
    return;
  }
  if (kind === 'mid') {
    troughs(31, 155);
    return unit(9, 30, 1);
  }
  if (kind === 'pan' || kind === 'pan-down') {
    troughs(30, 114.5);
    unit(8.4, 29.4, 1);
    const seat = 135;
    kit.add(plate, box(40, 0.4, 13, x(seat), 24.75, 0));
    for (const z of [-7, 7]) kit.add(paint('#d6d5cf'), slabUp([[x(155), 23], [x(115), 23], [x(115), 25], [x(116.4), 25.75], [x(153.6), 25.75], [x(155), 25]], 0.2, z));
    // of the inspection train two cameras look at it
    if (watched) for (const z of [-2.2, 2.2]) kit.add(M.light, box(8.4, 0.5, 1.2, x(85.5), 25.45, z), box(2.4, 1.6, 1.8, x(82.9), 26.4, z), box(2.4, 1.6, 1.8, x(88.4), 26.4, z));
    // its insulators, a red one and white ones, and the cable to the next car
    kit.add(SILICONE, rod(0.7, 1.9, 'y', x(146.5), 25.9, 0, 12, 0.45));
    kit.add(M.insulator, ...[-2.1, 2.1].map((z) => rod(0.6, 1.7, 'y', x(146.5), 25.8, z, 12, 0.4)));
    kit.add(M.steel, bar([x(141), 26, 0], [x(146.5), 26.9, 0], 0.4), bar([x(146.5), 26.8, 0], [x(FUXING_MIDDLE + 0.6), 26.1, 0.9], 0.4));
    if (kind === 'pan') singleArm(kit, x(seat), 25, 1, 5.2);
    else folded(kit, x(seat), 25, 1);
    return;
  }
  // the cable of the pantographs crosses the two cars in the middle of the train
  troughs(10, 127);
  unit(127.6, 148.2, -1);
  for (const [d, end] of [[4, 1], [152.5, -1]] as const) {
    kit.add(dark, box(5, 0.9, 2.2, x(d), 25.6, 0));
    kit.add(M.steel, bar([x(d), 26.2, 0], [x(d) + end * 5.4, 26, 0.9], 0.4));
  }
  if (kind === 'bar') {
    for (const d of [108.7, 123.7]) kit.add(paint('#7d97a3'), rod(1.35, 1.1, 'y', x(d), 25.7, 0, 18, 0.9));
    fins([92.2]);
    for (const d of [78.7, 138.7]) kit.add(M.light, rod(0.2, 1.8, 'y', x(d), 26, 0, 8));
  }
}

export function cr400bfz(model: string, livery: Livery): Car {
  const kind = plainModel(model);
  const cab = kind === 'cab';
  const open = openAt('cr400bfz', model);
  const L = cab ? CAB : FUXING_MIDDLE;
  const coat = COATS[livery.id] ?? COATS.dragon;
  return buildStreamliner({
    length: L,
    stations: cab ? NOSE : BODY,
    wells: true,
    hood: '#e0ddd3',
    px: cab ? 15 : 12,
    open,
    ...(cab && { pits: { lines: [LAMP, BLADE], until: FLAT, above: 0 } }),
    side: (pen) => side(pen, livery, kind === 'pan-down' ? 'pan' : kind, coat),
    fit: (kit, hull) => {
      roof(kit, kind, L, livery.id === 'inspection');
      if (!cab) return;
      face(kit, hull, coat.rim, open);
      kit.add(paint('#8f8c85'), slab(plough(0), 0.95, 2.05));
      kit.add(M.dark, slab(plough(1.3), 1.9, 3.2));
    },
  });
}
