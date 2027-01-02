import * as THREE from 'three';
import { type Livery, plainModel } from '../../../data/trains';
import { bar, box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { curve, openAt, over, st } from '../bullet';
import { type Car, type Hull, M, type SidePen, type Station, buildStreamliner, halfSection, loft, oval, prism, singleArm, twin } from '../kit';
import { crest, drawnOut, emblem, folded, mirror, post, railSign, ribbon, ring, rooted, settled, slice, welled } from './crh';

/**
 * CRH5A, built after the Pendolino of Italy but without its tilting. The nose is where five photographs agree that
 * it is; the sides and what stands on the roofs follow whole trains seen from the ground and from high above.
 */

const CAB = 173.15;
const MIDDLE = 158.75;
const CROWN = 26.62;

const [WHITE, SEAM, DARK] = ['#eeece4', '#6f7072', '#2f373c'];
/** The colours in which the first train arrived from Italy. */
const [ORANGE, SILVER, SLATE] = ['#e79c34', '#ccd0d1', '#5a6067'];
const isFirst = (livery: Livery): boolean => livery.id === 'first';

// ---------------------------------------------------------------------------
// The bodies

const FULL = st(63.4, CROWN, 2.4, 9.95, 7, 5.4, 2.45);
/** In front the lower edge is that of the body, under which the skirt with the plough hangs. The middle follows the bonnet and the windscreen. */
const SHAPE: Station[] = [
  st(0, 6.79, 5.87, 0.68, 6.18, 1.99, 0.68),
  st(0.2, 7.08, 5.56, 1.03, 6.25, 2.03, 1.03),
  st(0.6, 7.55, 4.85, 1.76, 6.38, 2.1, 1.76),
  st(1.4, 8.15, 4.17, 3.11, 6.66, 2.26, 2.08),
  st(2.6, 8.88, 3.72, 4.43, 7.02, 2.47, 2.28),
  st(4.4, 9.93, 3.6, 5.61, 7.4, 2.78, 2.22),
  st(6.9, 10.92, 3.97, 6.88, 7.64, 3.11, 1.86),
  st(10.4, 12.53, 4.6, 7.89, 7.82, 3.59, 1.21),
  st(13.9, 14.02, 5.19, 8.46, 7.94, 4.09, 0.68),
  st(17.4, 15.02, 5.7, 9.09, 8.1, 4.53, 0.32),
  st(19.9, 15.58, 5.95, 9.39, 8.19, 4.71, 0.15),
  st(21.9, 16.36, 6.1, 9.7, 8.25, 4.68, 0.14),
  st(24.4, 18.04, 6.24, 9.96, 8.29, 4.45, 0.18),
  st(27.4, 20.38, 6.33, 10.08, 8.31, 4.06, 0.24),
  st(30.4, 22.7, 6.35, 10.05, 8.29, 3.74, 0.28),
  st(34.4, 24.81, 6.35, 10, 8.22, 3.59, 0.26),
  st(39.4, 26.39, 2.4, 9.85, 8.08, 3.71, 2.16),
  st(45.4, 26.7, 2.4, 9.93, 7.78, 4.19, 2.12),
  st(53.4, 26.58, 2.4, 9.94, 7.29, 4.84, 2.4),
  FULL,
];

/** The floor of a trough in the roof, and half its width. */
const [FLOOR, INNER] = [23.6, 6.2];
/** The gap between two cars is wider than that between two models, so the last bit of each is drawn in and belongs to it. */
const NECK = 1.2;
const neck = (d: number): Station => ({ ...FULL, d, half: FULL.half - 0.4, top: FLOOR - 0.2 });

/** The skirts reach down to 2.4 except round the bogies. */
const END = [[NECK - 0.02, 4.6], [NECK, 2.4], [5.05, 2.4], [8.45, 6.2]] as const;
const toRear = (length: number) => [...END].reverse().map(([d, y]) => [length - d, y] as const);
const NOSE = welled([...SHAPE, { ...FULL, d: CAB - NECK }, neck(CAB - NECK + 0.02), neck(CAB)], [
  [24.4, 2.4], [24.6, 6.3], [47.4, 6.25], [48.9, 4.8], [50.9, 2.4], [141.6, 2.4], [142.2, 6.2], ...toRear(CAB),
]);

/** Where the roof is cut away at the ends of a car for the gear of the pantographs and the cables: as far as this from the front end, and from there on. */
const TROUGHS: Record<string, { front?: number; rear?: number }> = {
  panto: { rear: 121.4 },
  feeder: { front: 7.9, rear: 149.2 },
  trailer: { front: 7.7, rear: 149.7 },
  bar: { front: 35.9 },
};

function bodyOf(kind: string): Station[] {
  const { front, rear } = TROUGHS[kind] ?? {};
  const full = (d: number): Station => ({ ...FULL, d });
  const sunk = (d: number): Station => ({ ...FULL, d, top: FLOOR });
  return welled(
    [
      neck(0), neck(NECK - 0.02),
      ...(front ? [sunk(NECK), sunk(front), full(front + 0.05)] : [full(NECK)]),
      ...(rear ? [full(rear - 0.05), sunk(rear), sunk(MIDDLE - NECK)] : [full(MIDDLE - NECK)]),
      neck(MIDDLE - NECK + 0.02), neck(MIDDLE),
    ],
    [...END, [33.4, 6.2], [34.9, 2.4], [MIDDLE - 29.4, 2.4], [MIDDLE - 29.1, 6.2], ...toRear(MIDDLE)],
  );
}

// ---------------------------------------------------------------------------
// The sides

type At = (d: number) => number;
type Points = ReadonlyArray<readonly [number, number]>;

/** The window of the cab, round all its edge. */
const PEEP = curve([[39.1, 20.6], [37.6, 20.88], [35.6, 20.82], [34, 20.45], [29.5, 18.7], [26.1, 17.35], [23.5, 16.1], [21.9, 15.3], [21.2, 14.95], [20.85, 14.6], [20.85, 14.3], [21.8, 14.45], [24.6, 15.1], [27.9, 15.8], [32.5, 16.75], [34.2, 17.1], [36.3, 18.1], [38, 19.2], [39, 20.3], [39.1, 20.6]], 3);
/** The blue line towards its slanted tip, along its upper and its lower edge. */
const LINE = [
  [31, 12.15], [25.2, 11.9], [21.4, 11.52], [17.9, 11.1], [14.5, 10.66], [13.8, 10.25], [15.3, 10.35], [17.9, 10.6], [21.4, 10.9], [25.1, 11.2], [31, 11.32],
] as const;
/** On the first train the blue reaches forward below the cab window, and an orange line under it as far as its tip. */
const BLUE = [
  [45.2, 21.05], [41.8, 20.9], [39.1, 20.7], [38, 19.2], [34.2, 17.1], [20.85, 14.6], [19.6, 14.5], [17, 13.62], [13.7, 12.23], [10.5, 10.81], [8.4, 9.7], [7.2, 8.9],
  [10.2, 9.13], [13.3, 9.44], [16.9, 9.98], [19.8, 10.47], [22.7, 10.7], [27.6, 11.05], [32.5, 11.18], [38.4, 11.24],
] as const;
const AMBER = [
  [38.4, 11.24], [32.5, 11.18], [27.6, 11.05], [22.7, 10.7], [19.8, 10.47], [16.9, 9.98], [13.3, 9.44], [10.2, 9.13], [7.2, 8.9],
  [10.8, 9.05], [14.2, 9.26], [19.5, 9.68], [24.4, 10], [31.8, 10.27], [38.4, 10.32],
] as const;
/** The joint behind the nose, leaning back over the side and the roof. */
const JOINT = [[27, 6.4], [28.3, 8], [30.6, 9.6], [32.85, 11.9], [35.6, 15], [38.7, 17.8], [42.7, 21.35], [43.7, 22.35], [45.6, 24.1], [47.1, 25.2], [47.7, 25.9]] as const;

const WINDOW = 4.2; // half its width
const [SILL, HEAD] = [12.5, 16.85];

/** A window whose rubber is as dark as the glass. */
function pane(pen: SidePen, x: number, half: number, band: boolean, y0 = SILL, y1 = HEAD): void {
  pen.round(x - half, x + half, y0, y1, Math.min(half * 0.5, 0.95), band ? '#56626a' : '#262c31');
  pen.round(x - half + 0.16, x + half - 0.16, y0 + 0.16, y1 - 0.16, Math.min(half * 0.42, 0.8), '#3a464d');
  pen.lit();
  if (band) return;
  const sky = [[x - half + 0.3, y0 + 1.5], [x + half - 0.3, y0 + 1.5], [x + half - 0.35, y0 + 0.35], [x - half + 0.35, y0 + 0.35]] as const;
  pen.poly(sky, '#4d5a61');
  pen.shineThrough(sky);
}

/** The door at an end of a car: its long window, the joint of the panel that it sits in, and the step below it. `out` leads to the end of the car. */
function endDoor(pen: SidePen, x: number, out: 1 | -1): void {
  const [near, far] = [x - out * 3.4, x + out * 3.45];
  pen.line([[near, 4.5], [near, 20.45], [far, 20.45]], 0.13, '#77787a');
  pen.fill(Math.min(near, far), Math.max(near, far), 20.32, 20.58, '#5d5f61');
  pen.fill(Math.min(x - out * 5.4, x + out * 1.5), Math.max(x - out * 5.4, x + out * 1.5), 20.95, 21.1, '#b9b7af');
  pen.fill(Math.min(near, far), Math.max(near, far), 4.42, 4.6, '#5d5f61');
  pen.round(x - 1.42, x + 1.42, 12.38, 16.83, 1.4, '#262c31');
  pen.round(x - 1.24, x + 1.24, 12.56, 16.65, 1.22, '#3f4b52');
  pen.lit();
  for (const [d, y] of [[-1.9, 9.6], [1.4, 9.7], [-1.7, 3.6], [1.2, 3.5]]) pen.disc(x + out * d, y, 0.13, '#9a9891');
}

/** What is written at the ends of a car: its class beside a small red mark, and its number. `from` is where the lettering begins, from the rear on. */
function lettering(pen: SidePen, x: number, title: string, number: string): void {
  pen.fill(x - 0.65, x + 0.65, 9.62, 10.15, '#a04a48');
  pen.text(title, x - 1.6, 8.95, 0.62, '#565a5d', 2.6, 'hei');
  pen.text('Second Class Coach', x - 1.6, 8.42, 0.34, '#76797c', 2.4, 'hei');
  pen.text(number, x + 2.4, 8.68, 0.86, '#454a4e', 3.6, 'hei');
}

/** What every car has along its side, from the gutter to the edge of the skirts. `skirts` are the stretches between the bogies. */
function common(pen: SidePen, first: boolean, from: number, ribs: readonly number[], louvres: readonly number[], skirts: readonly [number, number]): void {
  const L = pen.width;
  // on the nose the white reaches down to the lower edge
  if (first) pen.fill(0, L - Math.min(from, 24.4), 2.4, 6.15, SLATE);
  else pen.fill(...skirts, 2.4, 6.15, '#e9e5da');
  pen.line([[0, 22.35], [L - from, 22.35]], 0.12, '#a9a79f');
  pen.line([[0, 20.1], [L - from, 20.1]], 0.07, '#d6d3ca');
  pen.line([[skirts[0], 6.15], [skirts[1], 6.15]], 0.12, first ? '#454a50' : '#9d998e');
  // the rubber round the end walls
  for (const x of from ? [NECK] : [NECK, L - NECK]) pen.line([[x, 2.4], [x, 22.35]], 0.3, '#6b6c6e');
  for (const x of ribs) pen.line([[x, 22.45], [x, 25.7]], 0.09, first ? '#aeb2b4' : '#c6c3ba');
  for (const x of louvres) grating(pen, x, 1.98);
}

/** A grating in the shoulder of the roof. */
function grating(pen: SidePen, x: number, half: number): void {
  pen.fill(x - half, x + half, 23.72, 25.95, '#8a8479');
  for (let y = 23.86; y < 25.85; y += 0.3) pen.fill(x - half + 0.12, x + half - 0.12, y, y + 0.17, '#cbc6ba');
}

/** The openings in the skirts, brown with dust, between `x0` and `x1`. */
function vents(pen: SidePen, x0: number, x1: number, count: number, first: boolean): void {
  const each = (x1 - x0) / count;
  for (let i = 0; i < count; i++) {
    const x = x0 + i * each;
    pen.fill(x, x + each * 0.8, 3.05, 5.4, first ? '#4a4f55' : '#bdae97');
    for (let y = 3.2; y < 5.2; y += 0.42) pen.fill(x + 0.1, x + each * 0.8 - 0.1, y, y + 0.2, first ? '#666c73' : '#a8977f');
  }
  pen.quiet(x0, x1, 3.05, 5.4);
}

/** Dark glass from end to end, as on the first train, with the panes in it. */
const band = (pen: SidePen, x0: number, x1: number): void => pen.round(x0, x1, 12.4, 19.05, 1.1, DARK);

function sideCab(pen: SidePen, livery: Livery): void {
  const first = isFirst(livery);
  const at: At = (d) => CAB - d;
  const line = (points: Points) => points.map(([d, y]) => [at(d), y] as const);
  pen.fill(0, CAB, pen.low, pen.high, WHITE);
  if (first) {
    pen.poly([...line(JOINT.slice(7)), [at(48.6), 27], [0, 27], [0, 22.35]], SILVER);
    pen.fill(at(163.5), at(38.4), 11.2, 21.05, livery.body);
    pen.poly(line(BLUE), livery.body);
    pen.fill(at(163.5), at(38.4), 10.32, 11.24, ORANGE);
    pen.poly(line(AMBER), ORANGE);
  } else {
    pen.fill(at(163.3), at(31), 11.3, 12.15, livery.body);
    pen.poly(line(LINE), livery.body);
  }
  common(pen, first, 43.7, [53.5, 62.2, 70.9, 79.6, 88.4, 97.2, 117.6, 124.1, 130.6, 137].map(at), [147.4, 152.6, 158.1, 163.1, 51.2, ...(pen.far ? [68.2] : [])].map(at), [at(142), at(48)]);
  pen.line(line(JOINT), 0.13, first ? '#26343c' : SEAM);
  pen.line(line([[22.5, 16.1], [21.8, 15.6], [20.2, 14.1], [19.5, 12.1], [20.2, 6]]), 0.09, '#a5a49d');

  pen.poly(line(PEEP), '#262c31');
  pen.poly(line(PEEP.map(([d, y]) => [d + (30 - d) * 0.045, y + (17.4 - y) * 0.09] as const)), '#3a464d');
  for (const hatch of [[[19.45, 9.67], [13.8, 9.3], [14.05, 6.07], [19.5, 6.1]], [[12.5, 9.16], [9.05, 8.94], [9.4, 5.44], [12.7, 5.44]]] as Points[]) {
    pen.line(line([...hatch, hatch[0]]), 0.12, '#8c8b85');
    for (const k of [0.12, 0.88]) pen.disc(at(hatch[2][0] + (hatch[3][0] - hatch[2][0]) * k), hatch[2][1] + 0.35, 0.1, '#8a8983');
  }

  // the door of the driver between two rails, the steps under it, and the housing of the camera before it
  pen.seam(at(53.3), at(47.8), 7.85, 19.48, first ? '#2b6493' : '#b3b1a8', 0.08);
  pen.line([[at(52.4), 8.7], [at(52.4), 18.4], [at(51.9), 19.2], [at(51.2), 19.4], [at(49.9), 19.4], [at(49.2), 19.2], [at(48.8), 18.4], [at(48.8), 8.7]], 0.13, first ? '#22506f' : '#7c7d7c');
  pen.fill(at(53.9), at(46.5), 21.08, 21.22, '#77787a');
  for (const y of [13.6, 10.4]) pen.fill(at(52), at(51), y - 0.42, y + 0.42, '#6a675f');
  pen.fill(at(53.8), at(51), 5.05, 5.75, '#6d685d');
  for (const [d0, d1, y] of [[54.5, 49.5, 4.9], [55, 50, 3]]) pen.fill(at(d0), at(d1), y, y + 0.2, '#8d8779');

  const middles = [67.6, 79.5, 91.5, 103.5, 115.5, 127.5, 139.6];
  if (first) band(pen, at(144.7), at(55.4));
  pane(pen, at(58), 1.85, first);
  for (const d of middles) pane(pen, at(d), WINDOW, first);
  pen.fill(at(158.6), at(155.9), 15.05, 16.3, '#30383d');
  endDoor(pen, at(168.2), -1);

  if (first) emblem(pen, [at(47), at(40.75), at(40.2), at(35.95)], 12, 2.04, 0.5, ['#262a2e', '#f1eee5']);
  else emblem(pen, [at(47.2), at(41.8), at(41.1), at(37.85)], 13.05, 1.74, 0.46, ['#3b3f43', livery.body]);
  // on the left-hand side the first letter is the one nearest to the nose
  const name = pen.far ? [85.9, 91, 96.5] : [96.5, 91.2, 86];
  [...'和谐号'].forEach((letter, i) => drawnOut(pen, letter, at(name[i]), first ? 20.05 : 19.05, first ? 1.95 : 2.35, 1.55, first ? '#f1eee5' : '#3a3f45', 'wei', 0.03));
  if (!first && !pen.far) railSign(pen, at(81.7), 17.85, 2.45, 2.3, '#3c4a80');
  pen.text(first ? 'CRH5-001A' : `CRH5A-${livery.number}`, at(43.4), 8.86, 0.95, '#454a4e', 4.7, 'hei');
  lettering(pen, at(158.8), '二等座车', first ? 'ZE 500101' : `ZE ${livery.number}01`);
  for (const d of [25.05, 43.8, 145.6, 161.2]) pen.fill(at(d) - 0.13, at(d) + 0.13, 6.4, 7.05, '#5f6163');
  for (const d of [57.9, 65.8, 78.2, 90.3, 106.8, 130.5]) pen.line([[at(d), 6.1], [at(d), 2.4]], 0.09, '#a49f92');
  for (const [d0, d1, count] of [[56.6, 54.6, 1], [65.5, 58.5, 2], [77.5, 66.7, 3], [89.7, 79, 3], [105.6, 90.7, 4], [125.2, 106.3, 5]]) vents(pen, at(d0), at(d1), count, first);
}

/** One side of a car between: its wide windows, from the front one back, and what else is there. x is from the middle of the car. */
interface Side {
  wide: number;
  narrow: number;
  /** The first wide window next to it is at 48 to this end. */
  way: 1 | -1;
  doors: number[];
  hatch?: boolean;
}
const [NEAR, FAR]: [Side, Side] = [{ wide: 9, narrow: 58, way: 1, doors: [74.4, -74.4] }, { wide: 8, narrow: 58, way: 1, doors: [74.4, -74.4] }];
const turned = (side: Side): Side => ({ ...side, narrow: -side.narrow, way: -1 });
/** The bar has a hatch for its supplies instead of a door at the end with the pantograph. */
const BAR: Side = { wide: 8, narrow: -58.3, way: -1, doors: [-74.4], hatch: true };
const SIDES: Record<string, [right: Side, left: Side]> = {
  plain: [NEAR, FAR],
  panto: [NEAR, FAR],
  feeder: [turned(NEAR), turned(FAR)],
  trailer: [NEAR, FAR],
  bar: [BAR, BAR],
};
/** The letters and the last two figures of each car's number, and what is written above them. */
const NAMES: Record<string, [string, string]> = { plain: ['二等座车', '02'], panto: ['二等座车', '03'], feeder: ['二等座车', '04'], trailer: ['二等座车', '05'], bar: ['二等座车/餐车', '06'] };
/** Which way round the gear stands on the roof. */
const REVERSED = ['feeder', 'bar'];

function sideMiddle(pen: SidePen, livery: Livery, kind: string): void {
  const first = isFirst(livery);
  const [L, at] = [MIDDLE, (x: number): number => MIDDLE / 2 + x];
  const { wide, narrow, way, doors, hatch } = SIDES[kind][pen.far ? 1 : 0];
  const [title, last2] = NAMES[kind];
  const mirror = REVERSED.includes(kind) ? -1 : 1;
  pen.fill(0, L, pen.low, pen.high, WHITE);
  const reach = [doors.includes(-74.4) ? -70 : -77.2, doors.includes(74.4) ? 68 : 77.2];
  if (first) {
    pen.fill(0, L, 22.35, 27, SILVER);
    pen.fill(at(reach[0]), at(reach[1]), 11.2, 21.05, livery.body);
    pen.fill(at(reach[0]), at(reach[1]), 10.32, 11.24, ORANGE);
  } else pen.fill(at(reach[0]), at(reach[1]), 11.3, 12.15, livery.body);
  const ribs = [59.9, 50.1, 40.2, 30.1, 22.9, 16.4, 9.7, 3.4, -29.6, -39.5, -49.5, -60].map((x) => at(x * mirror));
  common(pen, first, 0, ribs, [-22.7, -17.4, -11.8, -6.5].map((x) => at(x * mirror)), [at(-50.3), at(45.9)]);

  const middles = Array.from({ length: wide }, (_, i) => way * (48 - 12 * i));
  if (first) band(pen, at(Math.min(...middles, narrow) - (narrow < 0 ? 3 : 5.4)), at(Math.max(...middles, narrow) + (narrow > 0 ? 3 : 5.4)));
  pane(pen, at(narrow), 1.9, first);
  for (const x of middles) pane(pen, at(x), WINDOW, first);
  for (const x of doors) {
    const out = x > 0 ? 1 : -1;
    endDoor(pen, at(x), out);
    pen.fill(at(out * 63.4) - 1.35, at(out * 63.4) + 1.35, 15.05, 16.25, '#30383d');
    lettering(pen, at(out * (out > 0 ? 62 : 64.5)), title, `${kind === 'bar' ? 'ZEC' : 'ZE'} ${first ? '5001' : livery.number}${last2}`);
  }
  if (hatch) {
    pen.seam(at(44.5), at(50.3), 7.8, 19.4, '#9a9992', 0.1);
    pen.fill(at(43), at(52), 21, 21.16, '#8d8e8c');
    pen.fill(at(46.8), at(48), 13, 13.7, '#6a675f');
  }
  for (const x of [-60.6, -52, 52, 60.6]) pen.fill(at(x) - 0.13, at(x) + 0.13, 6.4, 7, '#5f6163');
  for (const x of [-37, 41]) pen.line([[at(x), 6.1], [at(x), 2.4]], 0.09, '#a49f92');
  vents(pen, at(-34.9), at(39.5), 16, first);
}

// ---------------------------------------------------------------------------
// The nose. Points seen from above are (d, a), a to either side of the centre line; those seen from in front are (a, y).

/** Half the dark hood that the windscreen is let into, from the bonnet to the roof. */
const HOOD = [
  [10.9, 0], [11.05, 0.9], [11.3, 1.7], [12.2, 3.2], [13.4, 4.1], [14.8, 5.1], [17.5, 6.51], [22, 7.4], [27.25, 7.41], [32.8, 7.36], [38.3, 6.8], [43.4, 6.2], [43.9, 6.05], [44.7, 5.4], [45, 3.8], [45.2, 1.5], [45.2, 0],
] as const;
const FRAME = [[20.3, 0], [20.4, 2], [21.3, 5.65], [28.3, 5.05], [28.45, 2.5], [28.6, 0]] as const;
const SCREEN = [[20.95, 0], [21, 1.8], [21.75, 5.15], [27.4, 4.35], [27.75, 1.9], [27.8, 0]] as const;
/** The pane near the top with two lamps behind it. */
const PEAK = [[30.5, 0], [30.5, 0.85], [30.8, 1.46], [33.8, 2.37], [34.3, 1.8], [34.35, 0]] as const;

/**
 * On either side the body rises to a shoulder beside the windscreen: how far back, how far from the centre line its edge
 * is, how high it stands above the rest there, and where the fold at the foot of its inner slope runs.
 */
const SHOULDER = [
  [13.4, 4.1, 0, 3.9], [14.8, 5.1, 0.2, 4.75], [16, 5.85, 0.35, 5.3], [17.5, 6.51, 0.65, 5.65], [19, 6.9, 1.25, 5.85], [20.5, 7.2, 1.4, 5.95], [22, 7.4, 1.55, 5.98], [24, 7.42, 1, 6.04], [25.5, 7.42, 0.65, 6.1], [27.3, 7.41, 0.1, 6.3], [28, 7.41, 0, 6.6],
] as const;

/** The rim of a lamp, as wide as it is on the nose. */
const RIM = curve([[6.82, 12.78], [6.45, 12.95], [5.75, 12.85], [5.2, 12.68], [4.88, 12.46], [4.65, 12.18], [4.53, 11.75], [4.55, 11.24], [4.62, 10.5], [4.72, 9.9], [4.85, 9.66], [5.05, 9.56], [5.3, 9.6], [5.68, 9.85], [6.1, 10.5], [6.38, 11.2], [6.7, 12.1], [6.82, 12.78]], 3).slice(0, -1);
/** Half the cover over the coupler, and the hole in it for the hook, which is on one side only. */
const COVER = curve([[0, 9.55], [1.7, 9.54], [3.45, 9.33], [5.1, 8.9], [5.6, 8.5], [5.87, 7.95], [5.94, 7.3], [5.85, 6.5], [5.5, 5.5], [5, 4.7], [4.35, 4.12], [3.5, 3.76]], 3);
const HOLE = [[-0.1, 5.5], [0.26, 5.58], [0.82, 5.19], [0.78, 4.96], [0.38, 4.84], [0.15, 5], [-0.1, 4.97]] as const;

/** The name between the lamps, stroke by stroke as it is written there. */
const NAME = [
  // 和
  [[-2.78, 11.66], [-2.93, 11.64], [-3.1, 11.58], [-3.28, 11.54], [-3.51, 11.52], [-3.7, 11.51]],
  [[-2.76, 11.47], [-3, 11.45], [-3.3, 11.39], [-3.62, 11.35], [-3.79, 11.3]],
  [[-3.05, 11.6], [-3.11, 11.47], [-3.16, 11.35], [-3.19, 11.2], [-3.19, 11.06], [-3.19, 10.98]],
  [[-3.26, 11.29], [-3.49, 11.17], [-3.73, 11.06], [-4.03, 10.97]],
  [[-3.15, 11.36], [-2.97, 11.33], [-2.75, 11.28]],
  [[-2.58, 11.55], [-2.29, 11.58], [-1.95, 11.61], [-1.67, 11.63], [-1.66, 11.51], [-1.7, 11.34], [-1.87, 11.35], [-2.21, 11.32], [-2.46, 11.28], [-2.5, 11.42], [-2.58, 11.55]],
  // 谐
  [[-0.49, 11.83], [-0.33, 11.8], [-0.06, 11.76]],
  [[-0.83, 11.59], [-0.59, 11.61], [-0.27, 11.64], [-0.28, 11.53], [-0.35, 11.37], [-0.35, 11.27], [-0.19, 11.28], [0.04, 11.38]],
  [[0.26, 11.88], [0.26, 11.77], [0.17, 11.65], [0.29, 11.64], [0.62, 11.69]],
  [[0.42, 11.8], [0.63, 11.8]],
  [[0.84, 11.88], [0.82, 11.76], [0.85, 11.67], [1.05, 11.62], [1.28, 11.61], [1.5, 11.63]],
  [[0.91, 11.77], [1.11, 11.82], [1.26, 11.81]],
  [[0.65, 11.62], [0.56, 11.52]],
  [[0.26, 11.52], [0.53, 11.51], [0.85, 11.51], [1.18, 11.49], [1.15, 11.35], [1.14, 11.23], [0.76, 11.25], [0.32, 11.24], [0.3, 11.37], [0.26, 11.52]],
  [[0.35, 11.4], [0.66, 11.39], [1.07, 11.4]],
  // 号
  [[2.65, 11.75], [2.89, 11.71], [3.19, 11.66], [3.62, 11.62], [3.72, 11.55], [3.69, 11.45], [3.44, 11.48], [3.14, 11.53], [2.79, 11.56], [2.72, 11.65], [2.65, 11.75]],
  [[2.22, 11.49], [2.64, 11.47], [3.04, 11.44], [3.41, 11.37], [3.77, 11.29], [4.22, 11.2]],
  [[3.05, 11.41], [2.97, 11.33], [3.11, 11.3], [3.36, 11.25], [3.6, 11.18], [3.72, 11.11], [3.65, 11.04], [3.37, 11.02], [3.04, 11.04], [2.77, 11.11], [2.65, 11.19], [2.57, 11.26]],
] as const;

/** Half the skirt round the first bogie as (d, a, y), from the side to the front: its upper edge under the body, the crease above its lip, and the lip. */
const SKIRT = [
  [[24.4, 9.75, 6.24], [21.9, 9.5, 6.1], [19.9, 9.18, 5.95], [17.4, 8.7, 5.7], [13.9, 7.72, 5.19], [10.4, 6.62, 4.6], [6.9, 4.95, 3.97], [5.4, 4.2, 3.92], [4.2, 3.2, 3.9], [3.4, 1.7, 3.9], [3.2, 0, 3.9]],
  [[21, 7.7, 2.1], [18.9, 7.35, 2.17], [16.9, 7.07, 2.25], [14.9, 6.9, 2.35], [12, 6.5, 2.55], [9, 5.8, 2.75], [6.6, 4.96, 2.93], [4.8, 4.15, 3], [3.7, 3.1, 3], [3.15, 1.6, 3], [3.05, 0, 3]],
  [[20.9, 8.35, 2], [18.5, 8.1, 2], [16.2, 7.87, 2], [14, 7.6, 2], [11.4, 7.15, 2], [8.4, 6.45, 2], [6.2, 5.35, 2], [4.8, 4.5, 2], [3.8, 3.5, 2], [3.2, 2, 2], [2.9, 0, 2]],
] as const;

function face(kit: Car, hull: Hull, first: boolean, open: boolean): void {
  const at = (d: number): number => CAB / 2 - d;
  const ink = paint('#2a2c30', 'bare');
  const [grey, black] = [paint(first ? '#5b5c67' : '#4c4f57'), paint('#22262a', 'bare')];
  kit.add(grey, hull.onTop(twin(HOOD)));
  kit.add(paint('#2b3036'), over(hull.onTop(twin(FRAME)), 0.06));
  kit.add(paint('#5b727b'), over(hull.onTop(twin(SCREEN)), 0.1));
  kit.add(paint('#a9b7ba'), over(hull.onTop(twin(PEAK)), 0.06));
  for (const a of [-0.95, 0.95]) kit.lens('head', over(hull.onTop(oval(32.5, a, 0.62, 0.5, 18)), 0.12));

  const white = paint(WHITE);
  const high = (d: number, a: number): number => crest(NOSE, d, a);
  for (const s of [-1, 1]) {
    const row = (points: Points, d: number): [number, number, number][] => {
      const out = points.map(([a, y]): [number, number, number] => [at(d), y, s * a]);
      return s > 0 ? out : out.reverse();
    };
    const rows = [...SHOULDER].reverse().map(([d, a, rise, fold]) => {
      const edge = high(d, a) + rise + 0.09;
      // it leaves the flank without a fold, in a curve that starts along the body
      const foot = a + 0.16 + 0.52 * rise;
      const [low, slope] = [high(d, foot), (high(d, foot - 0.05) - high(d, foot + 0.05)) / 0.1];
      const reach = (foot - a) * 0.45;
      const out = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t): [number, number] => [
        (1 - t) ** 2 * foot + 2 * t * (1 - t) * (foot - reach) + t * t * a,
        (1 - t) ** 2 * low + 2 * t * (1 - t) * (low + reach * slope) + t * t * edge,
      ]);
      return { out: row([[foot + 0.15, high(d, foot + 0.15) - 0.04], ...out], d), inn: row([[a, edge], [fold, high(d, fold) + 0.06]], d) };
    });
    kit.add(white, loft(rows.map(({ out }) => out)));
    kit.add(grey, loft(rows.map(({ inn }) => inn)));

    kit.add(black, hull.onFront(RIM.map(([a, y]) => [s * a, y] as const)));
    const glass = RIM.map(([a, y]) => [s * (a + (5.62 - a) * 0.2 - 0.02), y + (11.35 - y) * 0.13] as const);
    kit.add(paint(first ? '#b7b9b6' : '#868c8c'), over(hull.onFront(glass), 0.05));
    kit.lens('head', over(hull.onFront(oval(s * 5.95, 11.6, 0.4, 0.46, 20)), 0.1));
    kit.lens('tail', over(hull.onFront(oval(s * 5.22, 10.62, 0.27, 0.32, 16)), 0.1));
    if (!open) kit.add(ink, ...rooted(hull.seam(COVER.map(([a, y]) => [s * a, y] as const), 0.14)));
    // the crease above the windscreen, where the hood turns towards the sides
    kit.add(paint('#7d818a', 'bare'), over(hull.onTop(ribbon([[28.6, s * 6.1], [31.5, s * 5.95], [35, s * 5.6], [38.8, s * 5]], 0.12)), 0.03));
  }
  kit.add(ink, ...NAME.map((line) => settled(hull.seam(line, 0.11))));
  if (!open) {
    kit.add(ink, hull.seam([[-3.5, 3.76], [3.5, 3.76]], 0.14), over(hull.onFront([[-0.05, 5.6], [0.05, 5.6], [0.05, 9.55], [-0.05, 9.55]]), 0.04));
    kit.add(black, over(hull.onFront(HOLE), 0.04));
    kit.add(M.steel, bar([at(3), 4.95, -0.5], [at(0.75), 4.56, -1.38], 0.3));
  }
  // the grille in the bonnet, and the wiper, which lies on the left
  for (let i = 0; i < 6; i++) kit.add(black, over(hull.onTop([[13.7 + i * 0.22, -1.65], [13.7 + i * 0.22, 1.65], [13.8 + i * 0.22, 1.65], [13.8 + i * 0.22, -1.65]]), 0.05));
  for (const [line, wide] of [[[[18.7, -0.5], [24.7, 4.04]], 0.2], [[[18.7, 0.04], [24.7, 4.04]], 0.2], [[[21, 3.17], [26.5, 3.7]], 0.16]] as [Points, number][]) {
    kit.add(black, over(hull.onTop(ribbon(line, wide)), 0.16));
  }
  // the joint behind the nose, where it crosses the roof
  kit.add(paint(first ? '#26343c' : SEAM, 'bare'), over(hull.onTop(ribbon([[47.4, -7], [47.9, -6], [48.2, -5.2], [48.7, 0], [48.2, 5.2], [47.9, 6], [47.4, 7]], 0.13)), 0.02));

  const skirt = SKIRT.map((half) => {
    const right = half.map(([d, a, y]): [number, number, number] => [at(d), y, a]);
    return [...right, ...right.slice(0, -1).reverse().map(([x, y, z]): [number, number, number] => [x, y, -z])];
  });
  if (first) kit.add(paint('#454b52'), loft(skirt.slice(0, 2), 0.5));
  if (first) kit.add(paint('#7d868d'), loft(skirt.slice(1), 0.5));
  else kit.add(paint('#e6e3da'), loft(skirt, 0.5));
  kit.add(M.black, prism([[5.4, 2.2], [5.4, 2.5], [-5.4, 2.5], [-5.4, 2.2]], at(20.5), at(9.6)), prism([[2.8, 2.2], [2.8, 2.5], [-2.8, 2.5], [-2.8, 2.2]], at(9.6), at(4.6)));
  for (const s of [-1, 1]) {
    kit.add(ink, bar([at(6.25), 3.85, s * 4.72], [at(6.15), 2.97, s * 4.9], 0.09), bar([at(6.15), 2.97, s * 4.9], [at(5.5), 2, s * 4.9], 0.09));
    // the rails beside the driver's door, and the housing of a camera that looks back along the train
    for (const d of [48, 52.9]) kit.add(paint(first ? '#7b8288' : '#a8a194', 'bare'), bar([at(d), 7.8, s * 10.3], [at(d), 16.35, s * 10.3], 0.24));
    if (first) {
      const ring = (d: number, low: number, high: number, out: number): [number, number, number][] => {
        const line = [[low, 0], [low + 0.1, out], [high - 0.15, out], [high, 0]].map(([y, z]): [number, number, number] => [at(d), y, hull.flank(d, y, s as 1 | -1).z + s * (z - 0.03)]);
        return s > 0 ? line : line.reverse();
      };
      kit.add(paint('#3a78ab'), loft([ring(46.2, 17.3, 18.55, 0), ring(46.15, 17.3, 18.55, 0.65), ring(44.8, 17.4, 18.3, 0.5), ring(43.75, 17.6, 17.95, 0.06)], 0.3));
    }
  }
}

// ---------------------------------------------------------------------------
// The roof

/** A vehicle's roof: what is put on it, the body to lay plates on, how long that is, and whether it is of the first train. */
interface Top {
  kit: Car;
  hull: Hull;
  length: number;
  first: boolean;
}

/** A plate that lies on the crown from `x0` to `x1`, `half` wide to either side. */
const plate = ({ hull, length }: Top, x0: number, x1: number, half: number): THREE.BufferGeometry =>
  hull.onTop([[length / 2 - x1, -half], [length / 2 - x1, half], [length / 2 - x0, half], [length / 2 - x0, -half]]);

/** The recess with the air conditioning from `x0` to `x1`: a dark unit under a lattice, nearer to its forward end if `way` is 1. */
function cooler(on: Top, x0: number, x1: number, way: 1 | -1): void {
  const { kit, first } = on;
  const unit = (x0 + x1) / 2 + way * 2.9;
  kit.add(paint(first ? '#b9bdbd' : '#d3cec1'), plate(on, x0, x1, 5.7));
  kit.add(paint('#77736a', 'bare'), over(plate(on, x0, x0 + 0.3, 5.7), 0.03), over(plate(on, x1 - 0.3, x1, 5.7), 0.03));
  kit.add(paint('#5f5d58'), box(12.4, 0.7, 7.8, unit, CROWN + 0.02, 0));
  for (const z of [-3.7, 0, 3.7]) kit.add(M.light, box(12.4, 0.14, 0.34, unit, CROWN + 0.42, z));
  for (const x of [-6, -3, 0, 3, 6]) kit.add(M.light, box(0.34, 0.14, 7.6, unit + x, CROWN + 0.41, 0));
}

/** The plate over the converter from `x0` to `x1`, with its fan at `fan`. */
function converter(on: Top, x0: number, x1: number, fan: number): void {
  const { kit, hull, length } = on;
  const pane = fan + Math.sign((x0 + x1) / 2 - fan) * 9;
  const round = (r: number): THREE.BufferGeometry => hull.onTop(oval(length / 2 - fan, 0, r, r, 24));
  kit.add(paint('#a9b2b6'), plate(on, x0, x1, 4.05));
  kit.add(paint('#c6cdce', 'plain', 0.5), over(plate(on, pane - 3.6, pane + 3.6, 2.9), 0.03));
  kit.add(paint('#74483f'), over(round(2.35), 0.04));
  kit.add(paint('#a07a70', 'bare', 0.4), ...[0, 1, 2].map((i) => over(blade(hull, length / 2 - fan, (i * Math.PI) / 3), 0.08)), over(round(0.6), 0.1));
}

/** Two opposite blades of a fan at `d`, turned by `angle`. */
const blade = (hull: Hull, d: number, angle: number): THREE.BufferGeometry => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return hull.onTop([[-2.1, -0.14], [2.1, -0.14], [2.1, 0.14], [-2.1, 0.14]].map(([u, v]) => [d + u * c - v * s, u * s + v * c] as const));
};

/**
 * What is left of the roof on either side of a trough from `x0` to `x1`, and its floor. Seen from outside the car goes on
 * there as if nothing were missing: a skin of the full section, on which the drawing of that side goes on as well.
 */
function trough({ kit, length, first }: Top, x0: number, x1: number, drawings: readonly HTMLCanvasElement[], floor: string): void {
  const edge = 26.32;
  const skin: [number, number][] = [...halfSection(FULL).filter(([z, y]) => y >= FULL.belt && z > INNER), [INNER, edge]];
  const wall: [number, number][] = [
    ...skin.filter(([, y]) => y > 17 && y < edge).map(([z, y]): [number, number] => [z - 0.05, y - 0.02]),
    [INNER, edge - 0.02], [INNER, 22.9], [8, 21.8], [9, 20], [9.3, 17.3],
  ];
  const inside = paint(first ? SILVER : WHITE);
  kit.add(inside, prism(wall, x0, x1), prism(mirror(wall), x0, x1));
  ([1, -1] as const).forEach((side, i) => {
    const rows = [x0, x1].map((x) => skin.map(([z, y]): [number, number, number] => [x, y, side * z]));
    const shell = loft(side > 0 ? rows : rows.map((row) => row.reverse()));
    const p = shell.attributes.position;
    const uv = Array.from({ length: p.count }, (_, k) => [0.5 + (side * p.getX(k)) / length, (p.getY(k) - FULL.bottom) / (CROWN - FULL.bottom)]);
    shell.setAttribute('uv', new THREE.Float32BufferAttribute(uv.flat(), 2));
    kit.paste(drawings[i], shell);
  });
  kit.add(paint(floor), box(x1 - x0 - 0.1, 0.16, INNER * 2, (x0 + x1) / 2, FLOOR + 0.06, 0));
}

function roof(on: Top, kind: string, drawings: readonly HTMLCanvasElement[]): void {
  const { kit } = on;
  const L = MIDDLE / 2;
  const { front, rear } = TROUGHS[kind] ?? {};
  const way = REVERSED.includes(kind) ? -1 : 1;
  converter(on, ...((way > 0 ? [-26.6, -5.6] : [5.6, 26.6]) as [number, number]), way * -20.9);
  const dusty = kind === 'panto' || kind === 'bar' ? '#8f877a' : '#bdb8ab';
  // a hair further than the body is cut away, so that there is no slit between them
  if (front) trough(on, L - front - 0.15, L - NECK, drawings, dusty);
  if (rear) trough(on, NECK - L, L - rear + 0.15, drawings, dusty);
  if (kind === 'plain') cooler(on, -52.2, -33, 1);
  if (kind === 'feeder') cooler(on, 33, 52.2, -1);

  const cable = (points: [number, number, number][]): void => {
    points.slice(1).forEach((to, i) => kit.add(M.grille, bar(points[i], to, 0.3)));
  };
  if (kind === 'panto') {
    singleArm(kit, -57.5, FLOOR, 1, 8.8);
    post(kit, -70.6, FLOOR, 1.8, 2);
    post(kit, -76.6, FLOOR, -1, 2.4);
    cable([[-62.4, FLOOR + 1.4, 1], [-70.6, FLOOR + 2.3, 1.8], [-76.6, FLOOR + 2.8, -1], [-L - 1.5, FLOOR + 1.7, -1.2]]);
    kit.add(M.insulator, box(3.4, 1.1, 1.4, -51, FLOOR + 0.6, -4.2));
  }
  if (kind === 'feeder') {
    post(kit, 76.4, FLOOR, 0, 2.3);
    cable([[73, FLOOR + 0.6, 0.6], [76.4, FLOOR + 2.6, 0], [L + 1.5, FLOOR + 1.7, -1.2]]);
    post(kit, -77, FLOOR, 0.6, 2.2);
    cable([[-71.6, FLOOR + 0.5, 0.6], [-77, FLOOR + 2.5, 0.6], [-L - 1.5, FLOOR + 1.6, 0.6]]);
    // the camera that watches the pantograph on the car in front: a box shut at both ends, with a window in its sloping face
    const arch = (x: number, h: number, lean = 0): [number, number, number][] => [[x + lean, CROWN - 0.2, 0.1], [x - lean, CROWN + h, -0.5], [x - lean, CROWN + h, -3.1], [x + lean, CROWN - 0.2, -3.7]];
    const shut = (x: number): [number, number, number][] => Array.from({ length: 4 }, () => [x, CROWN - 0.2, -1.8]);
    kit.add(paint('#e9e7df'), loft([shut(62), arch(62, 2.1), arch(65.2, 2.1), arch(67, 1.5, 0.6), shut(67.6)], 0.4));
    kit.add(paint('#56707c'), loft([0.3, 0.88].map((t) => [-1, 1].map((side): [number, number, number] => [67.66 - 1.2 * t, CROWN - 0.16 + 1.7 * t, side * (1.45 - 0.6 * t) - 1.8]))));
  }
  if (kind === 'trailer') {
    post(kit, 77, FLOOR, 0.6, 2.2);
    cable([[73, FLOOR + 0.6, 0], [77, FLOOR + 2.5, 0.6], [L + 1.5, FLOOR + 1.6, 0.6]]);
    kit.add(paint('#e9e7df'), rod(1.35, 1.5, 'y', -66.6, CROWN + 0.55, 1.8, 20), rod(1.3, 0.6, 'y', -66.6, CROWN + 1.55, 1.8, 20, 0.55));
    cable([[-71.6, FLOOR + 0.4, -1], [-76, FLOOR + 1.4, -1], [-L - 1.5, FLOOR + 1.6, 1]]);
  }
  if (kind === 'bar') {
    folded(kit, 55, FLOOR, -1);
    for (const [x, z, high] of [[65.8, 1.6, 2.9], [72.4, 2.2, 3.4]]) {
      kit.add(M.insulator, rod(1.05, high, 'y', x, FLOOR + 0.1 + high / 2, z, 16), rod(1.25, 0.35, 'y', x, FLOOR + high, z, 16));
    }
    post(kit, 71, FLOOR, -1.8, 2.1);
    cable([[59.8, FLOOR + 1.4, 0], [65.8, FLOOR + 3.1, 1.6], [72.4, FLOOR + 3.6, 2.2], [L + 1.5, FLOOR + 1.6, 1]]);
  }
}

/**
 * Half the gap to the next car, round the neck at the end `end`: a pale frame on either side, brown folds in the slit between it
 * and that of the other car, and above the gutter a cover, which a trough runs through if it is `open`.
 */
function gangway(kit: Car, end: number, open: boolean, first: boolean): void {
  const out = Math.sign(end);
  const add = (colour: string, outline: [number, number][], from = -NECK, to = 1.6): void => {
    const [a, b] = [end + out * from, end + out * to];
    kit.add(paint(colour), prism(outline, Math.min(a, b), Math.max(a, b)));
  };
  const drawnIn = (by: number): Station => ({ ...FULL, half: FULL.half - by, top: CROWN - by });
  add('#7b6e5f', ring(drawnIn(0.3), 2.4, 22.2));
  const frame = [...slice(drawnIn(0.1), 2.4, 22.2), ...slice(drawnIn(0.9), 2.4, 22.2).reverse()];
  for (const side of [frame, mirror(frame)]) add(WHITE, side, 0.2 - NECK, 1.6 - NECK);

  const cover = first ? '#a4a6a7' : '#a8a297';
  if (!open) return add(cover, ring(drawnIn(0.25), 22.25, CROWN - 0.25));
  const rest: [number, number][] = [...slice(drawnIn(0.25), 22.25, 26.04), [INNER, 22.25]];
  for (const side of [rest, mirror(rest)]) add(cover, side);
  add('#45413d', [[INNER, 22.2], [INNER, FLOOR - 0.1], [-INNER, FLOOR - 0.1], [-INNER, 22.2]]);
}

/** White brackets on the edge over a bogie, `out` towards the end of the car. */
const brackets = (kit: Car, pivot: number, out: 1 | -1): void => {
  for (const [from, to] of [[-5.2, -1.8], [3.3, 6.7]]) for (const z of [-10, 10]) kit.add(paint('#f1eee5'), box(to - from, 1.35, 0.3, pivot + (out * (from + to)) / 2, 6.3, z));
};

export function crh5a(model: string, livery: Livery): Car {
  const kind = plainModel(model);
  const cab = kind === 'cab';
  const open = openAt('crh5a', model);
  const first = isFirst(livery);
  const L = cab ? CAB : MIDDLE;
  const drawings: HTMLCanvasElement[] = [];
  return buildStreamliner({
    length: L,
    stations: cab ? NOSE : bodyOf(kind),
    open,
    side: (pen) => {
      drawings.push(pen.canvas);
      if (cab) sideCab(pen, livery);
      else sideMiddle(pen, livery, kind);
    },
    fit: (kit, hull) => {
      const { front, rear } = TROUGHS[kind] ?? {};
      gangway(kit, -L / 2, !!rear, first);
      if (!cab) gangway(kit, L / 2, !!front, first);
      const pivots = [20 - L / 2, L / 2 - (cab ? 34.4 : 20)];
      for (const x of pivots) {
        const out = Math.sign(x) as 1 | -1;
        kit.add(M.black, box(20, 4.7, 0.8, x, 4.15, 0));
        brackets(kit, x, out);
        // the damper that keeps the bogie from weaving, on its forward side, and the bracket under the floor that it pushes against
        for (const z of [-8.3, 8.3]) kit.add(M.dark, rod(0.42, 5.4, 'x', x - out * 1.6, 4.5, z, 12), rod(0.3, 3, 'x', x + out * 2.4, 4.5, z, 10), box(0.6, 2.3, 0.6, x - out * 4.2, 5.3, z));
      }
      const on: Top = { kit, hull, length: L, first };
      if (!cab) return roof(on, kind, drawings);
      face(kit, hull, first, !!open);
      cooler(on, -32, -13, 1);
      converter(on, -79.8, -59, -74.4);
      for (const d of [120.8, 141.7]) kit.add(M.steel, rod(0.12, 1.9, 'y', L / 2 - d, CROWN + 0.9, 0, 8));
    },
  });
}
