import { type Livery, plainModel } from '../../../data/trains';
import { bar, box, pipe, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { along, curve, cutaway, openAt, over, st } from '../bullet';
import { type Car, Hull, M, type SidePen, type Station, buildStreamliner, loft, prism, singleArm, slab, slabUp, stationAt, twin } from '../kit';
import { DARK, EDGING, FLOOR, ruilong } from './cr400afz-ribbons';
import { FUXING_MIDDLE, crMark, railwayBadge, spaced } from './cr400bf';
import { SILICONE, folded, ring } from './crh';
import { FLAT, Pit, finer, holed } from './lamps';

/**
 * CR400AF-Z. The sections of its nose were found together with the cameras of eight photographs of six trains; what is
 * on its sides and on its roof was measured on photographs unrolled on that shape.
 */

const FULL = st(68, 25.3, 1.4, 10.5, 10.5, 3.3, 2.3);
/** With the walls leaning in from a sharp edge that rises along the nose to the shoulder. */
const SHAPE: Station[] = [
  ...(
    [
      [0, 6.7, 6, 1.3, 6.4, 2, 0.4, 0],
      [1, 7.62, 3.94, 2.6, 6.55, 1.88, 1.5, 1.5],
      [3, 8.84, 2.8, 4.1, 6.8, 1.64, 2.4, 2.9],
      [6, 10.37, 2.6, 5.05, 7.5, 1.58, 2.5, 2.2],
      [10, 11.6, 2, 6, 8.5, 1.46, 2.1, 2.2],
      [15, 13.5, 1.6, 6.6, 9.95, 1.43, 1.1, 3.4],
      [21, 15.35, 1.4, 7.2, 11.8, 1.46, -0.4, 6],
      [28, 18.09, 1.4, 7.85, 14, 1.44, -0.2, 8],
      [36, 21.12, 1.4, 8.8, 16.2, 1.39, 0.6, 9],
      [45, 23.7, 1.4, 9.25, 18.46, 1.46, 1.5, 10.5],
      [56, 25, 1.4, 9.8, 18, 2.3, 2, 8],
    ] as const
  ).map(([d, top, bottom, half, belt, e, tuck, swell]) => ({ ...st(d, top, bottom, half, belt, e, tuck), swell })),
  { ...FULL, swell: 0 },
];

const CAB = 170.8;
const past = (pivot: number) => [[pivot - 12.8, 1.4], [pivot - 11.9, 4.05], [pivot + 12.7, 4.05], [pivot + 13.3, 1.4]] as const;
/** What is left of a wall that is cut off at a new lower edge keeps its curve. */
function trimmed(whole: Station, bottom: number): Station {
  const t = (bottom - whole.bottom) / (whole.belt - whole.bottom);
  const swell = whole.swell ?? 0;
  return { ...whole, bottom, tuck: (1 - t) ** 2 * (whole.tuck - swell * t), swell: (1 - t) ** 3 * swell };
}
const NOSE = cutaway([...SHAPE, { ...FULL, swell: 0, d: 168 }], [[24.4, 1.5], [24.8, 2.2], [25.8, 3], [27.2, 3.5], [46.8, 3.5], [47.8, 2.8], [48.4, 1.4], ...past(CAB - 23)]).map((s) =>
  trimmed(stationAt(SHAPE, s.d), s.bottom),
);
const BODY = cutaway([{ ...FULL, d: 0 }, { ...FULL, d: FUXING_MIDDLE }], [...past(23), ...past(FUXING_MIDDLE - 23)]);

// ---------------------------------------------------------------------------
// Sides

const FRAME = '#767c80';
const SEAM = '#6d6c67';
const LETTERS = '#474b4f';
const CAB_WINDOW = [[34.6, 10.55], [36.4, 12.85], [38.6, 13.6], [41.3, 14.3], [41.7, 14.1], [41.2, 12.4], [40.6, 11], [40.2, 10.85], [37.5, 10.65]] as const;

type Spans = readonly (readonly [from: number, to: number])[];

/** What is where on the side of a car, as distances from its front end. */
interface Plan {
  doors: readonly number[];
  windows: Spans;
  displays: readonly number[];
  /** Where fresh air is let in, high on the shoulder. */
  outlet: number;
  /** Gratings between the panels under the floor. */
  grilles: Spans;
}

const row = (first: number, count: number, pitch: number, wide = 8.9): Spans => Array.from({ length: count }, (_, i) => [first + i * pitch, first + i * pitch + wide] as const);

const SALOON: Spans = [[57.2, 67.9], [70.8, 81.6]];
const MIDDLE: Plan = {
  doors: [2.3, 148.3],
  windows: row(32.7, 9, 12.2),
  displays: [32.4, 134.8],
  outlet: 16.4,
  grilles: [[38.8, 43.8], [46.4, 51.4], [66.3, 71.6], [74.2, 79.6], [82, 87.3], [89.6, 95], [106.4, 111.8], [117, 119.5]],
};
const WITH_PANTOGRAPH: Plan = { ...MIDDLE, grilles: [[45.9, 51.3], [56.4, 61.7], [81.4, 86], [87.4, 92], [97.8, 103], [107.9, 110.3]] };
const PLANS: Record<string, Plan> = {
  cab: { doors: [87], windows: [...SALOON, ...row(107.3, 4, 13.1, 9.1)], displays: [108.2], outlet: 150.9, grilles: [[71.2, 76.8], [89.4, 92.2], [97.4, 100.3], [118, 123]] },
  mid: MIDDLE,
  pan: WITH_PANTOGRAPH,
  four: {
    ...MIDDLE, windows: row(22, 8, 12.2), displays: [21.4, 111.3], outlet: 130.1,
    grilles: [[39.6, 41.9], [56.8, 62], [64.8, 70], [72.8, 78], [80.5, 85.9], [88.2, 93.4], [100.7, 106], [110, 112.4], [115, 117.5]],
  },
  // the bar has no door at its own end
  bar: {
    doors: [148.3], windows: [[5, 9.3], [23, 31.9], [35.7, 44.6], [52, 56.3], ...row(59.2, 6, 12.25)], displays: [125.1], outlet: 22,
    grilles: [[38.3, 43.5], [65, 70.2], [72.8, 78.2], [80.6, 85.8], [89, 94.3], [99.7, 104.9], [109.5, 111.9], [115.3, 117.8]],
  },
};
const CAB_LEFT: Spans = [...SALOON, [108.3, 117.4], [123.1, 132.2], [138, 147.1], [151.5, 155.8]];
/** Class and number of the cars, and what they are. */
const CARS: Record<string, readonly [code: string, place: number, name: string]> = {
  cab: ['ZYS', 1, '一等/商务座车'],
  mid: ['ZE', 2, '二等座车'],
  pan: ['ZE', 3, '二等座车'],
  four: ['ZE', 4, '二等座车'],
  bar: ['ZEC', 5, '二等座车/餐车'],
};

function side(pen: SidePen, livery: Livery, kind: string): void {
  const L = pen.width;
  const at = (d: number): number => L - d;
  const cab = kind === 'cab';
  ruilong(pen, kind);

  const plan = PLANS[kind];
  // the edge at the floor, the rivets under it, and the joints of the panels
  if (!cab) pen.fill(0, L, FLOOR - 0.06, FLOOR + 0.06, '#dcdad2');
  pen.line([[0, 4.2], [cab ? at(38) : L, 4.2]], 0.1, '#5f5b55');
  for (const d of cab ? [26, 53.6, 70, 78.4, 86.6, 95.6, 103, 110.4, 116.6, 124.6] : [15, 37, 45.2, 52.6, 64, 72.8, 80.8, 88.4, 96, 104, 113.6, 142]) pen.line([[at(d), pen.low], [at(d), 4.2]], 0.1, '#5f5b55');
  for (const [from, to] of plan.grilles) pen.louvre(at(to), at(from), 2.1, 3.9, 5, '#57534c', '#8f8a80');

  if (cab) {
    pen.glazed(CAB_WINDOW.map(([d, y]) => [at(d), y] as const), FRAME, 0.16);
    pen.seam(at(52), at(48.2), 8, 18.2, '#4a4f53', 0.14);
    pen.pane(at(51.25), at(49.5), 14.35, 16.25, 0.85, '#171b1f', 0.16);
    pen.fill(at(50.9), at(49.8), 12.6, 13.8, '#b9bdba');
    pen.fill(at(52.7), at(48.5), 18.36, 18.5, SEAM);
    pen.seam(at(21.6), at(20), 4.95, 6.85, SEAM, 0.12);
  }
  for (const [from, to] of cab && pen.far ? CAB_LEFT : plan.windows) pen.pane(at(to), at(from), 12.2, 16.6, 0.8, FRAME, 0.14);
  for (const d of plan.doors) {
    // the handle is on the side of the nearer end of the car
    const out = !cab && d > L / 2 ? 1 : -1;
    const [from, to, mid] = [at(d + 6.4), at(d), at(d + 3.2)];
    pen.seam(from, to, 7.25, 20.45, '#3d4246', 0.26);
    pen.pane(mid - 1.6, mid + 1.6, 13.75, 18.5, 1.6, '#23282c', 0.18);
    pen.disc(mid - out * 2.3, 14.5, 0.26, '#c9cbc8');
    pen.fill(from - 0.5, to + 1, 21.05, 21.2, SEAM);
  }
  for (const d of plan.displays) pen.fill(at(d + 4.6), at(d), 18.42, 19.8, '#2c3238');
  pen.fill(at(plan.outlet + 6.4), at(plan.outlet), 21.35, 22.9, '#dedcd5');
  pen.louvre(at(plan.outlet + 6.1), at(plan.outlet + 0.3), 21.7, 22.65, 4, '#77766f', '#b3afa2');
  for (const d of cab ? [146.4] : [22.1, L - 24.2]) pen.fill(at(d + 1.8), at(d), 5.5, 5.8, '#2f3337');

  const code = `${livery.number}`.padStart(4, '0');
  const [type, place, name] = CARS[kind];
  /** The number of the car, and beside it, on the side of the nearer end of the car, what it is. */
  const label = (d: number, out: 1 | -1): void => {
    pen.text(`${type} ${code}0${place}`, at(d), 8.55, 0.92, LETTERS, undefined, 'hei');
    pen.text(name, at(d + out * (cab ? 5 : type.length > 2 ? 4.5 : 3.7)), 8.75, 0.55, LETTERS, 3.6, 'hei');
  };
  if (!cab) {
    // drawn without ink, or the ribbons behind the words would lose theirs in pieces
    pen.quiet(at(139.5), at(130.5), 7.9, 9.2);
    label(23, -1);
    label(133.7, 1);
    return;
  }
  pen.quiet(at(148), at(136), 7.7, 9);
  label(139.4, 1);
  pen.text(`CR400AF-Z-${code}`, at(60.4), 7.75, 1, '#33383c', undefined, 'hei');
  spaced(pen, '复兴号', at(pen.far ? 126.8 : 124.4), 19.35, 2.5, 5.2, '#8f692c');
  crMark(pen, at(163), 13.4, '#eeeae0', 0.96);
}

// ---------------------------------------------------------------------------
// The nose

/** Seen from above, half of each: the outer edge of the lines round the dark hood, the windscreen, the windows behind it, and the lamp. */
const EDGE = [
  ...curve([[5.4, 0], [5.6, 1.5], [6.15, 2.4], [6.9, 3], [7.65, 3.3], [8.3, 3.7], [9.2, 4.3], [10.4, 4.82], [11.5, 5.15], [15, 5.8], [20, 6.4], [25, 6.9], [30, 7.35], [35, 7.72], [40, 7.96], [45, 8.03], [50.4, 8.1]], 2),
  [50.4, 0],
] as const;
const FRONT_PANE = curve([[16.2, 0], [16.5, 1.2], [17.1, 2.2], [18.5, 3.4], [20.8, 4.35], [23.8, 5], [26.9, 5.4], [29, 5.5], [30.6, 5.3], [32.3, 4.7], [33.8, 3.8], [34.7, 2.5], [35, 0]], 2);
const QUARTERS = [
  [[31.6, 6], [33.2, 6.45], [34.6, 6.65], [37.9, 6.78], [39.5, 6], [41.8, 4.1], [39, 3.65], [35.7, 3.7], [34.2, 4.6]],
  [[39.6, 6.6], [42.4, 7], [45.1, 7.12], [46.9, 6.05], [48.7, 4.2], [46, 3.95], [42.3, 4.1], [40.9, 5.3]],
] as const;
const LAMP = [
  ...curve([[9.3, 2.73], [10, 3.24], [11.75, 4.02], [14.56, 4.77], [17.2, 5.19], [20.55, 5.58], [23.6, 5.84]], 2),
  [21.45, 5.02], [19.3, 4.24], [17.45, 3.52], [14.5, 3.2], [11.9, 2.93],
] as const;
const LAMP_HOLE = finer(LAMP);
/** How far its floor is under the cover. */
const SUNK = 0.6;
/** The two reflectors on either side of the slanting bar. Each goes round from the front corner next to the middle. */
const TRAYS = [
  [[11.1, 3.18], [12.75, 3.4], [14.75, 4.55], [12.2, 3.98]],
  [[13.55, 3.46], [16.55, 3.72], [18.35, 5.08], [15.85, 4.78]],
] as const;
/** The line of light along its inner edge, the thin ones beside its rear corner, and the one across it, with their widths. */
const LINES = [
  [0.3, [[22.95, 5.72], [18.6, 4.12], [17.35, 3.66], [16.2, 3.5], [9.6, 2.9]]],
  [0.13, [[21.9, 5.6], [18.1, 4.16]]],
  [0.13, [[20.9, 5.47], [17.55, 4.08]]],
  [0.13, [[19.9, 5.34], [17.05, 4]]],
  [0.22, [[15.4, 4.72], [13.05, 3.4]]],
] as const;
/** The joint round the cover over the coupler, seen from in front: half of it, from the top down. */
const COVER = curve([[0, 8.53], [1.4, 8.5], [2.76, 8.33], [3.6, 7.84], [4.2, 7.14], [4.34, 6.5], [4.32, 5.8], [4.08, 4.59], [3.5, 3.69], [2.9, 3.22], [2.06, 2.97], [1, 2.86], [0, 2.84]], 3);

type Half = readonly (readonly [d: number, a: number])[];

/** An edge moved outwards by what is given for its place along the nose. */
const wider = (half: Half, by: (d: number) => number): Half =>
  half.map(([d, a], i) => {
    const [p, q] = [half[Math.max(i - 1, 0)], half[Math.min(i + 1, half.length - 1)]];
    const part = by(d) / Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [d - part * (q[1] - p[1]), a && Math.max(a + part * (q[0] - p[0]), 0)] as const;
  });
/** What lies between two edges round the middle of the nose, on either side of it. The two halves reach a hair's breadth under each other. */
const between = (outer: Half, inner: Half) => [1, -1].map((s) => [...outer, ...[...inner].reverse()].map(([d, a]) => [d, s * (a || -0.04)] as const));
const beside = (half: Half): Half => half.filter(([d]) => d < 45);

/** How wide the yellow line is, and the red one inside it. */
const gold = (d: number): number => along([[5, 0.36], [18, 0.33], [23, 0.23], [30, 0.13], [45, 0.05]], d);
const red = (d: number): number => gold(d) + along([[5, 0.46], [18, 0.5], [23, 0.4], [30, 0.24], [45, 0.1]], d);

/** What is in a lamp: two reflectors with four lights in each, and the tube round them, which is red behind a train. */
function lampHouse(kit: Car, hull: Hull, s: 1 | -1): void {
  const pit = new Pit(kit, hull, LAMP_HOLE, s, SUNK);
  pit.dig(paint('#3b4247', 'bare'), paint('#22272a', 'bare'), paint('#5a646b'));
  const lights = TRAYS.map((corners) => pit.tray(corners, [2, 2], 0.2 - SUNK));
  kit.lens('head', pit.faces(lights.flat()), false, [pit.at(14.6, 4.02)]);
  for (const [wide, line] of LINES) {
    kit.add(paint('#c3cac9', 'bare'), pit.strip(line, wide, -0.14));
    kit.lens('tail', pit.strip(line, wide, -0.09), true, pit.places(line, 0.9, 0));
  }
}

function face(kit: Car, hull: Hull, open: boolean): void {
  const [hood, pane, rubber, black] = [DARK, '#566a73', '#1f2529', '#171b1f'].map((colour) => paint(colour));
  const [seam, thin] = [paint('#3f4448', 'bare'), paint('#77766f', 'bare')];
  /** Something seen from above, on one of the layers that lie on each other here. */
  const layer = (n: number, outline: Half) => over(hull.onTop(outline), 0.03 + n * 0.05);
  for (const part of between(beside(EDGE), beside(wider(EDGE, (d) => -gold(d) - 0.05)))) kit.add(paint(EDGING.gold), layer(0, part));
  for (const part of between(beside(wider(EDGE, (d) => -gold(d))), beside(wider(EDGE, (d) => -red(d))))) kit.add(paint(EDGING.red), layer(1, part));
  for (const part of between(wider(EDGE, (d) => (d < 45 ? 0.05 - red(d) : 0)), wider(FRONT_PANE, () => -0.1))) kit.add(hood, holed(layer(0, part), CAB, LAMP_HOLE));
  for (const part of between(FRONT_PANE, wider(FRONT_PANE, () => -0.4))) kit.add(rubber, layer(1, part));
  kit.add(pane, layer(0, twin(wider(FRONT_PANE, () => -0.3))));
  railwayBadge(kit, hull, 10.3, 1, '#c79c3e');
  for (const s of [-1, 1] as const) {
    const on = (points: Half) => points.map(([d, a]) => [d, s * a] as const);
    for (const quarter of QUARTERS) {
      const rim = curve([...quarter, quarter[0]], 2);
      const [d0, a0] = [0, 1].map((k) => quarter.reduce((sum, p) => sum + p[k], 0) / quarter.length);
      const glass = rim.map(([d, a]) => [d0 + (d - d0) * 0.95, a0 + (a - a0) * 0.9] as const);
      const half = rim.length >> 1;
      for (const [from, to] of [[0, half + 1], [half, rim.length]]) kit.add(rubber, layer(2, on([...rim.slice(from, to), ...glass.slice(from, to).reverse()])));
      kit.add(pane, layer(2, on(glass.slice(1))));
    }
    lampHouse(kit, hull, s);
    if (!open) kit.add(seam, hull.seam(COVER.map(([a, y]) => [s * a, y] as const), 0.07));
    // the rails beside the door of the cab stand off the body
    for (const d of [47.8, 52.7]) {
      const [low, high] = [9.4, 15].map((y) => hull.flank(d, y, s, 0.42).toArray() as [number, number, number]);
      kit.add(M.bright, bar(low, high, 0.16), ...[9.4, 15].map((y) => bar(hull.flank(d, y, s).toArray(), hull.flank(d, y, s, 0.45).toArray(), 0.16)));
    }
  }
  // the cover opens down the middle
  if (!open) kit.add(thin, hull.seam([[0, 8.5], [0, 8.1], [0, 7.6], [0, 7.1], [0, 6.7], [0, 6.35], [0, 6], [0, 5], [0, 4], [0, 2.95]], 0.05));
  // two arms side by side hold the wiper's blade along the glass
  const above = (d: number, a: number, out: number): [number, number, number] => hull.crown(d, a, out).toArray();
  for (const a of [0.45, -0.1]) kit.add(black, box(0.55, 0.4, 0.4, ...above(16.3, a, 0.1)), ...pipe([above(16.3, a, 0.25), above(19.2, a - 1, 0.5), above(22.2, a - 2.75, 0.38)], 0.1));
  kit.add(black, ...pipe([above(19.4, -2.7, 0.22), above(23, -2.95, 0.38), above(26.4, -2.9, 0.22)], 0.14));
}

/** Half the plough seen from above: where it goes up into the nose, at its neck, and at its foot, where it reaches out again and runs on into the skirts. */
const PLOUGH = [
  [2.9, [[5, 0], [5.15, 0.9], [5.6, 1.6], [6.4, 2.25], [7.6, 2.95], [9.2, 3.75], [11.4, 4.75], [14, 5.75], [17.5, 6.75]]],
  [2.1, [[5.9, 0], [6, 0.9], [6.3, 1.5], [6.9, 2.1], [8, 2.9], [9.4, 3.75], [11.5, 4.7], [14, 5.6], [17.5, 6.55]]],
  [1.35, [[6.8, 0], [6.8, 1.4], [6.85, 2.4], [7.1, 2.95], [8.1, 3.6], [9.5, 4.3], [11.5, 5.07], [14, 5.85], [17.5, 6.7]]],
] as const;

function plough(kit: Car): void {
  const x = (d: number): number => CAB / 2 - d;
  const slice = (y: number): [number, number, number][] => {
    const parts = PLOUGH.map(([level], i) => PLOUGH.reduce((part, [other], j) => (i === j ? part : (part * (y - other)) / (level - other)), 1));
    const half = PLOUGH[0][1].map((_, i) => [0, 1].map((k) => PLOUGH.reduce((sum, [, line], j) => sum + line[i][k] * parts[j], 0)));
    return [...[...half].reverse().map(([d, a]): [number, number, number] => [x(d), y, a]), ...half.slice(1).map(([d, a]): [number, number, number] => [x(d), y, -a])];
  };
  kit.add(paint('#a3a099'), loft([2.9, 2.5, 2.1, 1.7, 1.35].map(slice), 0.9));
  const foot = PLOUGH[2][1].map(([d, a]) => [x(d + 0.6), Math.max(a - 0.6, 0)] as const);
  kit.add(M.dark, slab([...foot, ...[...foot].reverse().slice(0, -1).map(([px, a]) => [px, -a] as const)], 1.36, 1.5));
  kit.add(paint('#8d8a83'), box(0.3, 0.7, 5.4, x(6.7), 1.06, 0));
}

// ---------------------------------------------------------------------------
// Roofs

/** The body with what stands on the roof laid round it: a frame `high` above the crown. */
const lifted = (high: number): Station => ({ ...FULL, top: FULL.top + high });

function roof(kit: Car, kind: string, L: number): void {
  const [dark, trough, middle, plate, grey, yellow] = ['#474c51', '#85888b', '#b9bcbd', '#cdccc7', '#a3a6a6', '#d2ab4e'].map((colour) => paint(colour));
  const x = (d: number): number => L / 2 - d;
  const on = (high: number) => new Hull([{ ...lifted(high), d: 0 }, { ...lifted(high), d: L }], L);
  const skin = on(0.1);
  const patch = (hull: Hull, colour: typeof dark, from: number, to: number, a0: number, a1: number): void => {
    kit.add(colour, hull.onTop([[from, a0], [from, a1], [to, a1], [to, a0]]));
  };
  /** The air conditioning at one end of a car, whose fans are `way` of its plain part. */
  const unit = (from: number, to: number, way: 1 | -1): void => {
    kit.add(plate, prism(ring(lifted(0.22), 24.4, 25.52), x(to), x(from)));
    const hull = on(0.22);
    const fans = way < 0 ? from + 0.9 : to - 9.6;
    for (const d of [fans, fans + 4.45]) patch(hull, dark, d, d + 4.2, -1.95, 1.95);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) patch(hull, grey, fans + i * 1.75, fans + i * 1.75 + 1.35, s * 4.1 - 0.75, s * 4.1 + 0.75);
    for (const d of [from + 0.1, to - 0.5]) patch(hull, dark, d, d + 0.4, -4.95, 4.95);
  };
  /** Two troughs along the roof, joined at either end, and what lies between them. */
  const troughs = (from: number, to: number): void => {
    for (const s of [-1, 1]) patch(skin, trough, from, to, s * 3.95 - 0.95, s * 3.95 + 0.95);
    for (const d of [from, to - 1.8]) patch(skin, trough, d, d + 1.8, -3, 3);
    patch(skin, middle, from + 1.8, to - 1.8, -3, 3);
  };
  /** Aerials under little domes. */
  const domes = (at: readonly number[]): void => {
    for (const d of at) kit.add(dark, rod(0.6, 0.8, 'y', x(d), 25.5, 0, 8, 0.3));
  };
  // where men may step, by the ends of the car
  for (const d of kind === 'cab' ? [L - 1.9] : [0.5, L - 1.9]) for (const a of [-3.9, 3.9]) patch(skin, yellow, d, d + 1.4, a - 1, a + 1);
  // the dampers between the cars, low on both sides
  for (const end of kind === 'cab' ? [-1] : [-1, 1]) for (const z of [-9.5, 9.5]) kit.add(M.dark, rod(0.75, 2.6, 'x', end * (L / 2 + 0.2), 5.4, z, 12));

  if (kind === 'cab') {
    // behind the hood, a red line and where men may step
    patch(skin, paint(EDGING.red), 75.1, 75.8, -4.7, 4.7);
    patch(skin, yellow, 75.8, 78, -4.7, 4.7);
    patch(skin, trough, 78, 84, -6.55, 6.55);
    troughs(84, 147.6);
    kit.add(plate, slabUp([[x(94.2), 25], [x(90.1), 25], [x(90.7), 26.1], [x(93.6), 26.1]], 1.75));
    domes([72.6, 79.4, 101, 107, 113.5, 129.5, 142]);
    return unit(149.2, 168.2, 1);
  }
  if (kind === 'mid') {
    troughs(25.6, 146.4);
    return unit(5.8, 24.5, -1);
  }
  if (kind === 'four' || kind === 'bar') {
    const back = kind === 'four';
    if (back) unit(129.2, 147.9, 1);
    else unit(10.3, 29, -1);
    troughs(back ? 11 : 30.2, back ? 128 : 146.4);
    if (!back) for (const d of [84, 92]) kit.add(grey, rod(1.3, 1, 'y', x(d), 25.6, 0, 18, 1));
    return;
  }
  // the pantograph lies between two white covers, over a floor with its insulators
  unit(5.8, 24.5, -1);
  troughs(25.6, 107);
  const seat = 129;
  patch(skin, paint('#949da3'), 114, 144, -5.2, 5.2);
  for (const [foot, high] of [[107.6, 114.8], [150, 143.6]]) kit.add(paint('#dcdad3'), slabUp([[x(foot), 24.7], [x(high), 24.7], [x(high), 26.5], [x(high) + (high > foot ? 1 : -1), 26.5]], 4.8));
  kit.add(SILICONE, ...[-4.3, 4.3].map((z) => rod(0.7, 1.9, 'y', x(seat + 1), 25.7, z, 12, 0.45)));
  kit.add(M.insulator, ...[-3, 0, 3].map((z) => rod(0.55, 1.7, 'y', x(117.4), 25.9, z, 12, 0.4)));
  kit.add(M.steel, bar([x(117.4), 26.7, -3], [x(117.4), 26.7, 3], 0.35), bar([x(117.4), 26.7, 0], [x(seat - 3), 26.4, 0], 0.35));
  if (kind === 'pan') singleArm(kit, x(seat), 25.1, 1, 5.1);
  else folded(kit, x(seat), 25.1, 1);
}

export function cr400afz(model: string, livery: Livery): Car {
  const kind = plainModel(model);
  const cab = kind === 'cab';
  const open = openAt('cr400afz', model);
  const L = cab ? CAB : FUXING_MIDDLE;
  return buildStreamliner({
    length: L,
    stations: cab ? NOSE : BODY,
    wells: true,
    hood: '#d3cdbf',
    px: cab ? 15 : 12,
    open,
    ...(cab && { pits: { lines: [LAMP_HOLE], until: FLAT, above: 0 } }),
    side: (pen) => side(pen, livery, kind === 'pan-down' ? 'pan' : kind),
    fit: (kit, hull) => {
      roof(kit, kind, L);
      if (!cab) return;
      face(kit, hull, !!open);
      plough(kit);
    },
  });
}
