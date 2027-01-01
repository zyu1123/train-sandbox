import { type Livery, isOpen, plainModel } from '../../../data/trains';
import { bar, box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { curve, over, st } from '../bullet';
import { type Car, type Hull, M, RAISED, type SidePen, type Station, buildStreamliner, loft, oval, slabUp, stationAt, tapered, twin } from '../kit';
import { apron, joint, under } from './coach200';
import { DARK, INK, SECTION, SKIRT, coach, door, gap, intake, lettering, lid, plate, reach, sign, skirts, slot, window } from './coach200c';
import { LOOKS, type Look, SEAM, from } from './cr200jc-looks';
import { crest, insulator, post, rooted } from './crh';

/**
 * CR200J with bowed sides: an engine at one end, coaches, and at the other end a control car with the same face. The nose is where
 * photographs of eight engines and control cars agree that it is. Distances `d` are from its tip, `a` from the middle of the train.
 */

const ENGINE = 122.95;
const CONTROL = 174.6;
/** The deck of the engine between the shoulders of its roof, and where it begins and ends. */
const DECK = 25.42;
const [FORE, AFT] = [31.65, 121.9];

type Points = ReadonlyArray<readonly [number, number]>;
type Place = [x: number, y: number, z: number];
type Spot = readonly [d: number, a: number, y: number];

const SILVER = '#8d939b';

// ---------------------------------------------------------------------------
// The body

/** The nose, whose lower edge is that of the paint: a skirt hangs under it. Behind `d` = 13 that edge is lower on the control car. */
const nose = (lower: readonly number[]): Station[] => [
  st(0, 7.2, 5.7, 0.3, 6.4, 2.2, 0.15),
  st(0.06, 7.5, 5.35, 0.76, 6.42, 2.2, 0.2),
  st(0.15, 7.75, 4.95, 1.2, 6.45, 2.2, 0.26),
  st(0.3, 8.02, 4.55, 1.69, 6.52, 2.2, 0.28),
  st(0.45, 8.27, 4.55, 2.07, 6.6, 2.2, 0.28),
  st(0.9, 8.82, 4.6, 2.94, 6.8, 2.2, 0.24),
  st(1.6, 9.46, 4.71, 3.95, 7.24, 2.2, 0.2),
  st(2.4, 9.96, 4.82, 4.87, 7.74, 2.21, 0.16),
  st(3.5, 10.85, 4.98, 5.72, 8.37, 2.28, 0.12),
  st(5.5, 12.07, 5.27, 6.92, 9.32, 2.43, 0.08),
  st(8, 13.94, 5.6, 7.95, 10.3, 2.78, 0.06),
  st(11, 16.11, 5.95, 8.74, 11.12, 3.19, 0.05),
  st(15, 18.77, lower[0], 9.5, 11.62, 3.43, 0.05),
  st(19, 22.48, lower[1], 9.82, 11.55, 3.54, 0.05),
  st(23, 25.1, lower[2], 10.01, 11.09, 3.78, 0.05),
  st(27, 26.67, lower[3], 10.29, 10.43, 4.4, 0.06),
  st(FORE - 0.05, 27.71, lower[4], 10.38, 9.59, 4.6, 0.05),
];

const [WALL, LOW]: [Station, number] = [{ ...SECTION, bottom: 7.38, tuck: 0.09 }, 6.14];
const ENGINE_BODY: Station[] = [
  ...nose([6.42, 6.82, 7.24, 7.38, 7.38]),
  { ...st(FORE, 27.71, 7.38, 10.38, 9.59, 4.6, 0.05), cut: 27.71 - DECK },
  { ...WALL, d: 36, cut: WALL.top - DECK },
  { ...WALL, d: 116.6, cut: WALL.top - DECK },
  // the green reaches further down at the rear end
  { ...SECTION, d: 117.2, bottom: LOW, cut: WALL.top - DECK },
  { ...SECTION, d: AFT, bottom: LOW, cut: WALL.top - DECK },
  { ...SECTION, d: AFT + 0.05, bottom: LOW },
  { ...SECTION, d: ENGINE, bottom: LOW },
];
const CONTROL_BODY: Station[] = [...nose([5.99, 6.04, 6.08, 6.1, 6.1]), { ...SECTION, d: 36 }, { ...SECTION, d: CONTROL }];

// ---------------------------------------------------------------------------
// The face. Points seen from above are (d, a), those seen from in front (a, height).

/** The visor under the windscreen, from its middle to the side where it runs into the hood: its foot on the bonnet, and the edge from which a ledge leads back to the glass. */
const FOOT: Spot[] = [
  [8.3, 0, 14.15], [8.34, 0.87, 14.18], [8.47, 1.9, 14.31], [8.95, 3.1, 14.57], [9.56, 4.1, 14.92], [10.28, 4.95, 15.34], [11.2, 5.65, 15.82], [12.08, 6.05, 16.31], [13.05, 6.36, 16.85], [13.95, 6.55, 17.35],
  [15.5, 6.85, 0], [17, 7.2, 0],
];
const EDGE: Spot[] = [
  [8.35, 0, 16.08], [8.42, 1, 16.08], [8.6, 2.02, 16.09], [9.3, 3.2, 16.16], [9.75, 3.9, 16.25], [10.5, 4.75, 16.42], [11.35, 5.5, 16.78], [12.2, 5.87, 17.19], [13.6, 6.2, 17.88], [14.7, 6.35, 18.4],
  [16.2, 6.62, 0], [17.5, 6.85, 0],
];
const SILL: Points = [[11, 0], [11, 1], [11.05, 2], [11.1, 3.1], [11.35, 4.2], [11.7, 4.9], [12.3, 5.4], [12.9, 5.75], [13.8, 6.03], [15.2, 6.36], [16.5, 6.6], [17.6, 6.78]];
/** The outline of the grey hood from there to where the deck of the roof begins. */
const HOOD: Points = [...FOOT.slice(0, 10).map(([d, a]) => [d, a] as const), [14.72, 6.59], [16, 6.78], [17.53, 7.11], [19.05, 7.57], [21.4, 7.76], [24.2, 8.02], [25.8, 8.22], [28.4, 8.34], [FORE - 0.07, 8.38], [FORE - 0.07, 0]];
/** The rubber round the windscreen, and the glass in it. */
const RUBBER: Points = [
  ...curve([[11.05, 0], [11.05, 2], [11.1, 3.1], [11.3, 4.1], [11.57, 4.85], [12.1, 5.3], [12.65, 5.7], [13.81, 6.03], [16.25, 6.57], [18.8, 7.02]], 2),
  ...curve([[18.8, 7.02], [18.72, 5.9], [18.95, 3.4], [19.18, 1.6], [19.25, 0]], 3).slice(1),
];
const GLASS: Points = [...curve([[11.9, 0], [11.9, 2], [11.92, 3.9], [12.25, 4.95], [13.4, 5.3], [16.55, 5.97], [18.12, 6.08]], 2), ...curve([[18.12, 6.08], [18.4, 4.4], [18.6, 2.3], [18.65, 0]], 3).slice(1)];
/** The glass over a pair of lamps. */
const COVER: Points = [[7.71, 5.4], [11.46, 6.45], [11.42, 7.34], [11.03, 7.42], [7.98, 6.35]];
/** The joint across the bonnet, and half the outline of the cover over the coupler, which goes on over the skirt. */
const JOINT: Points = [[7.81, 11.58], [7.5, 12.01], [6.9, 12.41], [6.66, 12.5], [5.51, 12.8], [3.7, 13.16], [1.85, 13.38], [0, 13.44]];
const HATCH: Points = [[5.47, 4.97], [5.53, 6.93], ...curve([[5.52, 8.11], [5.42, 8.82], [5.11, 9.23], [4.53, 9.59], [3.81, 9.82], [2.66, 9.92], [0, 9.95]], 3)];
const LOWER: Points = curve([[5.47, 4.9], [5.27, 4.43], [4.89, 3.9], [4.39, 3.54], [3.65, 3.3], [2.67, 3.12], [0, 2.93]], 4);
/** The wiper on the left and the two arms that hold it, as (d, a). */
const WIPER: [Points, number][] = [
  [[[11.25, 2.3], [13.17, 2.87], [14.6, 3.64], [15.75, 4.8], [16.9, 6]], 0.17],
  [[[11.1, 0.9], [11.7, 1.62], [12.3, 2.4], [13, 3.14], [13.7, 3.8], [14.3, 3.97], [15.3, 3.15]], 0.2],
];

/** The skirt round the nose, from its middle to its rear end: where a line down it begins, and where it ends as (d, a). */
const APRON = [[0.28, 2.85, 0], [0.45, 3, 0.85], [1.6, 3.65, 1.85], [3.4, 4.6, 2.9], [5.8, 6, 3.85], [9.37, 9.8, 4.8], [13, 12, 5.4], [17, 14.2, 5.9], [21, 16.2, 6.3], [24.4, 17.8, 6.55]] as const;
/** Such a line bulges: how far it has gone inwards after so much of its height, at the front, and at the rear edge along the train and across it. */
const BULGE = [[0, 0, 0, 0], [0.12, 0.07, 0.2, 0.03], [0.28, 0.24, 0.42, 0.23], [0.5, 0.48, 0.64, 0.53], [0.72, 0.71, 0.8, 0.81], [0.87, 0.87, 0.91, 0.94], [1, 1, 1, 1]] as const;
const HEM = 2.1;
/** The lower edge of the plough, which flares out under that. */
const PLOUGH: Points = [[2, 0], [2.15, 0.95], [2.75, 2], [3.7, 3.1], [5.1, 4.1], [8.8, 5.35], [11.1, 5.9], [13.3, 6.35], [15.2, 6.7], [16.6, 6.95]];
/** Without its cover: the edge of the opening for the coupler from the side, from its flanks to its foremost point under the bonnet. */
const LIP: Points = [[3.3, 8.2], [3.18, 9.23], [3.07, 9.59], [2.94, 9.82], [2.68, 9.92], [2.45, 9.95], [2.25, 9.9]];

/** A row across the nose from half of it, which begins in the middle. */
const across = (half: readonly Place[]): Place[] => [...half.slice(1).reverse(), ...half.map(([x, y, z]): Place => [x, y, -z])];

/** A line of a table at a broken number. */
function between(rows: readonly (readonly number[])[], at: number): number[] {
  const r = Math.min(Math.floor(at), rows.length - 2);
  return rows[r].map((v, k) => v + (rows[r + 1][k] - v) * (at - r));
}

/** A point of the skirt under the nose, `t` of the way down the line `i` of its half. `by` is how far it is drawn in from its true outline. */
function hanging(stations: Station[], length: number, i: number, t: number, by: number): Place {
  const row = Math.max(BULGE.findIndex(([to]) => to >= t), 1);
  const [, front, back, side] = between(BULGE, row - 1 + (t - BULGE[row - 1][0]) / (BULGE[row][0] - BULGE[row - 1][0]));
  const [d, d1, a1] = between(APRON, i);
  const { half, tuck, bottom } = stationAt(stations, d);
  const [a, w] = [Math.min(i, 1) * (half - tuck - 0.03), i / (APRON.length - 1)];
  const [k, m] = [front + (back - front) * w, front + (side - front) * w];
  return [length / 2 - (d + (d1 - d) * k) - by * (1 - w), bottom + 0.03 + (HEM - bottom) * t, Math.max(a + (a1 - a) * m - by, 0)];
}

/** How high the opening for the coupler reaches down on the skirt, `a` from the middle. */
function opening(a: number): number {
  const i = LOWER.findIndex(([out]) => out <= a);
  if (i < 1) return i ? LOWER[LOWER.length - 1][1] : Infinity;
  const [[a0, y0], [a1, y1]] = [LOWER[i - 1], LOWER[i]];
  return y0 + ((y1 - y0) * (a - a0)) / (a1 - a0);
}

/** The skirt under the nose: rows from its upper edge down to its hem. Where the cover is off the coupler it begins at the edge of the opening, and juts out no further than the bonnet over it. */
function curtain(stations: Station[], length: number, by = 0, open = false): Place[][] {
  const lines = open ? [...Array.from({ length: 16 }, (_, i) => i / 4), 4, 5, 6, 7, 8, 9] : [...APRON.keys()];
  const starts = lines.map((i) => {
    for (let t = 0; open && t < 1; t += 0.01) {
      const [x, y, a] = hanging(stations, length, i, t, 0);
      if (y <= opening(a) && x <= length / 2 - LIP[LIP.length - 1][0]) return t;
    }
    return 0;
  });
  return BULGE.map(([t]) => across(lines.map((i, at) => hanging(stations, length, i, starts[at] + (1 - starts[at]) * t, by))));
}

/** How far forward such a surface is where one meets it from in front, at `z` across and at the height `y`. */
function met(rows: Place[][], z: number, y: number): number {
  let x = -Infinity;
  for (let r = 1; r < rows.length; r++) {
    for (let c = 1; c < rows[r].length; c++) {
      const [o, last] = [rows[r - 1][c - 1], rows[r][c]];
      for (const [p, q] of [[rows[r][c - 1], last], [last, rows[r - 1][c]]]) {
        const [py, pz, qy, qz] = [p[1] - o[1], p[2] - o[2], q[1] - o[1], q[2] - o[2]];
        const area = pz * qy - qz * py;
        const u = ((z - o[2]) * qy - qz * (y - o[1])) / area;
        const v = (pz * (y - o[1]) - (z - o[2]) * py) / area;
        if (Math.min(u, v, 1 - u - v) > -1e-6) x = Math.max(x, o[0] + u * (p[0] - o[0]) + v * (q[0] - o[0]));
      }
    }
  }
  return x;
}

/** The visor, and the ledge behind its edge. */
function visor(kit: Car, stations: Station[], length: number, colour: string): void {
  const on = (d: number, a: number, by: number): number => crest(stations, d, a) + by;
  const row = (half: readonly Spot[]): Place[] => across(half.map(([d, a, y]): Place => [length / 2 - d, y, a]));
  const foot = FOOT.map(([d, a, y]): Spot => [d, a, Math.max(y, on(d, a, 0.1))]);
  const edge = EDGE.map(([d, a, y]): Spot => [d, a, Math.max(y, on(d, a, 0.12))]);
  // its lower edge stands out over the bonnet, and there is a dark gap under it
  const lip = foot.map(([d, a, y], i): Spot => [d - 0.45 * Math.max(1 - (i / 9) ** 2, 0), a + 0.012 * i * Math.max(9 - i, 0), y + 0.02]);
  const belly = lip.map(([d, a, y], i): Spot => [d + (edge[i][0] - d) * 0.42 - 0.12 * Math.max(1 - i / 9, 0), a + (edge[i][1] - a) * 0.4, y + (edge[i][2] - y) * 0.45]);
  kit.add(paint(colour), loft([row(edge), row(belly), row(lip)], 0.5));
  kit.add(paint(colour), loft([row(SILL.map(([d, a]) => [d, a, on(d, a, 0.13)])), row(edge)], 0.5));
  kit.add(paint(INK, 'bare'), loft([row(lip), row(foot.map(([d, a]) => [d + 0.1, a * 0.99, on(d + 0.1, a * 0.99, 0.01)]))]));
  for (const s of [-1, 1]) {
    for (const [p, q] of [[edge[2], belly[2]], [belly[2], lip[2]]]) kit.add(paint(INK, 'bare'), bar([length / 2 - p[0] + 0.03, p[2], s * p[1]], [length / 2 - q[0] + 0.03, q[2], s * q[1]], 0.09));
  }
}

/** Everything on and under the nose. */
function face(kit: Car, hull: Hull, stations: Station[], length: number, look: Look, open: boolean): void {
  const at = (d: number): number => length / 2 - d;
  const both = (points: Points): Points[] => [-1, 1].map((s) => points.map(([p, q]) => [p, s * q] as const));
  const [ink, hood] = [paint(INK, 'bare'), paint(look.hood)];

  kit.add(hood, over(hull.onTop(twin(HOOD)), 0.04));
  look.nose(kit, hull, open);
  visor(kit, stations, length, look.visor);
  kit.add(paint('#2e343b'), over(hull.onTop(twin(RUBBER)), 0.11));
  kit.add(paint('#6f838d'), over(hull.onTop(twin(GLASS)), 0.18));
  for (const [line, thick] of WIPER) {
    line.slice(1).forEach(([d, a], i) => kit.add(ink, bar(hull.crown(line[i][0], -line[i][1], 0.32).toArray(), hull.crown(d, -a, 0.32).toArray(), thick)));
  }
  // the pair of lamps in the roof
  kit.add(paint('#3a4149'), over(hull.onTop([[20.34, -1.43], [20.34, 1.43], [22.85, 1.7], [22.85, -1.7]]), 0.11));
  kit.add(paint('#a9b7ba'), over(hull.onTop([[20.47, -1.29], [20.47, 1.29], [22.63, 1.48], [22.63, -1.48]]), 0.18));
  for (const a of [-0.7, 0.7]) kit.lens('head', over(hull.onTop(oval(21.25, a, 0.62, 0.48, 18)), 0.24));

  for (const cover of both(COVER)) kit.add(paint('#41474e'), over(hull.onTop(cover), 0.16));
  for (const s of [-1, 1]) {
    // the upper lamp burns red at the end of a train
    kit.lens('head', over(hull.onFront(oval(s * 6.76, 14.73, 0.52, 0.52, 20)), 0.22));
    kit.lens('tail', over(hull.onFront(oval(s * 6.76, 14.73, 0.52, 0.52, 20)), 0.25), true);
    kit.lens('head', over(hull.onFront(oval(s * 6.2, 13.67, 0.5, 0.5, 20)), 0.22));
    // they go on over the paint of the bonnet
    for (const line of [JOINT, ...(open ? [] : [HATCH])]) kit.add(ink, ...rooted(hull.seam(line.map(([a, y]) => [s * a, y] as const), 0.13), 0));
  }
  if (!open) kit.add(ink, over(hull.onFront([[-0.05, 4.6], [0.05, 4.6], [0.05, 9.95], [-0.05, 9.95]]), 0.12));

  const outline = curtain(stations, length, 0, open);
  kit.add(paint(SKIRT), loft(outline, 0.5));
  // the outline of the coupler's cover and the joint down its middle go on over the skirt
  const drawn = (line: Points): void => {
    const spots = line.map(([a, y]) => [met(outline, a, y) + 0.03, y, a] as const);
    spots.slice(1).forEach((to, i) => kit.add(ink, bar(spots[i], to, 0.09)));
  };
  if (open) {
    // what is behind the opening, from under the bonnet down to its edge
    const edge = outline[0].filter(([, , a]) => Math.abs(a) < 5.6).map(([x, y, a]): Place => [x - 0.25, y - 0.1, a]);
    kit.add(paint('#2e2c29', 'bare'), loft([edge.map(([, , a]): Place => [at(3.5), 5.2, a]), edge]));
  } else {
    for (const s of [-1, 1]) drawn(LOWER.map(([a, y]) => [s * a, Math.min(y, 4.5 + a * 0.08)]));
    drawn(Array.from({ length: 7 }, (_, i) => [0, 4.5 - i * 0.26]));
  }
  kit.add(M.black, loft(curtain(stations, length, 0.3, open).reverse(), 0.5), box(0.4, 4.6, 12, at(18.6), 4.6, 0));
  const plan = (half: Points): [number, number][] => [...half, ...half.slice(1).reverse().map(([d, a]) => [d, -a] as const)].map(([d, a]) => [at(d), a]);
  kit.add(paint('#8b9096'), tapered(plan(PLOUGH), plan(APRON.map(([, d, a]) => [d, a] as const)), 1.2, HEM + 0.02));
}

// ---------------------------------------------------------------------------
// The sides, as (d, height)

/** The two windows beside the driver: the outline of their thick frames, and the panes. */
const WINDOWS: [Points, Points][] = [
  [[[29.6, 21.23], [29.6, 18], [26.2, 17.2], [24.65, 19.55]], [[29.2, 20.67], [29.2, 18.32], [26.42, 17.66], [25.2, 19.31]]],
  [[[23.2, 18.8], [24.3, 17.2], [19.86, 16.06], [19.27, 16.98]], [[23.03, 18.33], [23.72, 17.42], [20.03, 16.47], [19.78, 16.83]]],
];
/** An outline with its corners rounded off by `r`. */
function soft(points: Points, r: number): [number, number][] {
  return points.flatMap((p, i) => {
    const towards = (q: readonly [number, number], by: number): [number, number] => {
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [p[0] + ((q[0] - p[0]) * by) / long, p[1] + ((q[1] - p[1]) * by) / long];
    };
    const [before, after] = [points[(i + points.length - 1) % points.length], points[(i + 1) % points.length]];
    const [a, b] = [towards(before, r), towards(after, r)];
    return [a, [(a[0] + b[0] + 2 * p[0]) / 4, (a[1] + b[1] + 2 * p[1]) / 4], b];
  });
}

/** What the sides of the engine and of the control car have in common in front. */
function prowSide(pen: SidePen): void {
  const [L, points] = [pen.width, from(pen)];
  for (const [frame, glass] of WINDOWS) {
    pen.poly(points(soft(frame, 0.55)), '#33393d');
    pen.glazed(points(soft(glass, 0.35)), DARK, 0.12);
  }
  pen.line(points(SEAM), 0.13, INK);
  // a hatch in the nose with its two screws
  pen.line(points([[5.84, 5.2], [5.68, 8.28], [8.64, 8.29], [8.72, 5.5]]), 0.1, '#4a4f53');
  for (const d of [6.1, 8.2]) pen.disc(L - d, 7.9, 0.16, '#6a6f72');
}

/** The opening for the sand by the edges of it. */
function sand(pen: SidePen, x0: number, x1: number, look: Look): void {
  pen.round(x0, x1, 8.25, 9.45, 0.3, look.shade);
  pen.disc((x0 + x1) / 2, 8.85, 0.34, '#59645f');
}

/** Where the small openings along the foot of the engine's shoulder are, and the joints up its shoulder. */
const VENTS = [32.85, 36.25, 39.55, 43, 46.4, 49.75, 53, 55.45, 59.39, 63.33, 67.31, 71.3, 75.3, 79.3, 83.26, 87.2, 89.68, 92.98, 96.3, 99.72, 103.2, 106.5, 109.85, 113.65, 117.5, 121.3];
const JOINTS = [54.06, 88.4, 122.3];
/** The gratings in it, each from its front end: on the right near the cab, on the left at the rear. */
const GRATINGS = { right: [33.35, 40.25, 47.1], left: [90.3, 97.15, 104.05] };

function engineSide(pen: SidePen, look: Look, number: number): void {
  const [L, at] = [ENGINE, (d: number): number => ENGINE - d];
  look.ground(pen, 'engine');
  // the shoulder of the roof over the gutter
  pen.fill(0, at(FORE), 22.52, 22.64, '#5b6063');
  for (const d of VENTS) pen.fill(at(d) - 0.17, at(d) + 0.17, 22.83, 23.32, '#4a4f53');
  for (const d of JOINTS) pen.line([[at(d), 22.6], [at(d), 25.3]], 0.1, '#7d8284');
  for (const d of pen.far ? GRATINGS.left : GRATINGS.right) {
    pen.fill(at(d + 5.75), at(d - 0.15), 23.15, 25.05, '#d9d7cf');
    for (let i = 0; i < 3; i++) {
      const x = at(d + 5.55) + i * 1.86;
      pen.louvre(x, x + 1.74, 23.35, 24.85, 5, '#33383c', '#5a5f63');
    }
    pen.quiet(at(d + 5.75), at(d), 23.2, 25);
  }
  pen.fill(0, at(FORE), 25.24, 25.38, INK);
  // the deck, and at its rear end the full section again
  pen.fill(0, at(FORE), 25.38, pen.high, '#b3b1aa');
  pen.fill(0, at(AFT + 0.1), 25.38, 25.95, look.body);
  pen.fill(0, at(AFT + 0.1), 25.95, pen.high, look.hood);

  // the door between its rails, with grips, a plate and a step
  pen.line([[at(49.65), 8], [at(49.65), 21.2], [at(49), 21.85], [at(46.65), 21.85], [at(46), 21.2], [at(46), 8]], 0.09, '#8d9294');
  pen.fill(at(51.35), at(44.6), 21.92, 22.1, '#8d9294');
  for (const d of [45.2, 50.42]) {
    pen.fill(at(d) - 0.27, at(d) + 0.27, 8.08, 20.43, '#2b2f32');
    pen.fill(at(d) - 0.11, at(d) + 0.11, 8.2, 19.8, '#b9b4a4');
  }
  for (const [y0, y1] of [[16.05, 18.15], [12.88, 14.83]]) {
    pen.round(at(47.5), at(46.3), y0, y1, 0.25, '#20272c');
    pen.fill(at(47.35), at(47.15), y0 + 0.9, y1 - 0.15, '#c8ccc9');
  }
  pen.fill(at(49.2), at(46.85), 10.92, 11.28, '#a9adab');
  pen.round(at(49.16), at(46.5), 8.18, 9.02, 0.4, '#8d9294');
  // a socket with its plate, round plates and an arrow along the foot
  pen.round(at(120.75), at(118.1), 8, 9.2, 0.35, '#b9bcb8');
  for (const [d, y] of [[115.85, 8.3], [96.35, 8.36]]) pen.disc(at(d), y, 0.3, '#b9bcb8');
  pen.poly([[at(117.6), 8.1], [at(117), 8.1], [at(117.1), 8.45]], '#26292c');
  pen.text(pen.far ? '5600 kW' : '160 km/h', at(28.1), 7.85, 0.5, '#e6e4da', 1.7, 'hei');
  sand(pen, at(19.5), at(17.1), look);
  for (const [d, y] of [[16, 8.45], [24, 8.3]]) pen.line(Array.from({ length: 13 }, (_, i) => [at(d) + 0.45 * Math.cos((i * Math.PI) / 6), y + 0.5 * Math.sin((i * Math.PI) / 6)]), 0.07, look.shade);
  for (const [d, y] of [[16.05, 7.3], [22.6, 7.95]]) pen.poly([[at(d - 0.35), y], [at(d + 0.35), y], [at(d + 0.3), y + 0.35]], '#e6e4da');
  prowSide(pen);
  look.words(pen, 'engine', number);
  pen.fill(0, L - 13, pen.low, pen.low + 0.1, '#33403a');
}

// ---------------------------------------------------------------------------
// The roof of the engine

const [RED, RUST] = [paint('#b3353a'), paint('#7c3731')];

/** One of the two pantographs over a pair of posts at `x`. The knee of either points to the rear end. */
function pantograph(kit: Car, x: number, up: boolean): void {
  kit.dear(RAISED, () => {
    const dark = paint('#3d3a37');
    for (const z of [-3.25, 3.25]) post(kit, x, DECK, z, 2.6, RUST);
    post(kit, x - 5.6, DECK, -0.3, 2.6, RUST);
    post(kit, x - 7.3, DECK, -4.65, 2.6, RUST);
    kit.add(RED, box(0.7, 0.45, 7.4, x, 28.5, 0), box(5.6, 0.5, 3.4, x - 2.8, 28.48, 0), box(1.5, 0.35, 3.4, x - 6.6, 28.42, -2.9));
    kit.add(dark, rod(0.75, 1.6, 'x', x - 1.4, 28.9, 0.8, 14), box(1.7, 0.6, 1.2, x - 1.3, 28.95, -0.9));
    const [knee, head] = [up ? [x - 11.8, 30.9] : [x - 12.1, 29.35], up ? [x - 0.1, 33.45] : [x, 29.35]];
    kit.add(RED, bar([x - 2.9, 28.8, 0], [knee[0], knee[1], 0], 0.62), box(0.45, 0.42, 2.7, knee[0], knee[1], 0));
    kit.add(dark, bar([x - 3.5, 28.6, 0.75], [knee[0] + 0.7, knee[1] - 0.3, 0.75], 0.2));
    for (const s of [-1, 1]) kit.add(RED, bar([knee[0], knee[1], s * 1.15], [head[0], head[1], s * 2.8], 0.28));
    kit.add(RED, box(0.26, 0.26, 5.9, head[0], head[1], 0));
    const horn = [[3.7, 0], [4.8, -0.28], [5.5, -0.85], [5.95, -1.6], [6.1, -2.3]];
    for (const dx of [-1.6, 1.6]) {
      kit.add(dark, box(0.5, 0.24, 7.5, head[0] + dx, head[1] + 0.43, 0));
      for (const s of [-1, 1]) {
        horn.slice(1).forEach(([z, y], i) => kit.add(dark, bar([head[0] + dx, head[1] + 0.43 + horn[i][1], s * horn[i][0]], [head[0] + dx, head[1] + 0.43 + y, s * z], 0.22)));
      }
    }
    for (const s of [-1, 1]) kit.add(dark, box(3.2, 0.16, 0.2, head[0], head[1] + 0.2, s * 3));
  });
}

/** The height of the full section `a` from its middle. */
const arched = (a: number): number => SECTION.belt + (SECTION.top - SECTION.belt) * (1 - (Math.abs(a) / SECTION.half) ** SECTION.e) ** (1 / SECTION.e);

/** The inner edge of a shoulder of the roof. It is scooped out beside the pantographs, and at the rear end both of them bend inwards. */
const INNER = [[37.8, 7.95], [41.6, 7.95], [42.2, 7.36], [96.8, 7.36], [97.4, 7.95], [104.2, 7.95], [104.9, 7.36], [117.6, 7.36], [119.3, 7.1], [120.9, 6.3], [121.65, 4.7], [AFT, 3]] as const;

function shoulders(kit: Car, look: Look): void {
  const at = (d: number): number => ENGINE / 2 - d;
  const back = [...INNER].reverse();
  for (const s of [1, -1]) {
    const lay = (colour: string, rows: Spot[][], crease?: number): void => {
      kit.add(paint(colour), loft(rows.map((row) => (s > 0 ? row : [...row].reverse()).map(([d, a, y]): Place => [at(d), y, s * a])), crease));
    };
    const ends = [AFT, FORE];
    lay(look.body, ends.map((d) => [[d, 8.78, 25.3], [d, 8.14, 25.95]]));
    lay(look.hood, back.map(([d, a]) => [[d, 8.14, 25.95], [d, (8.14 + a) / 2, arched((8.14 + a) / 2) + 0.02], [d, a, arched(a) + 0.03]]));
    lay('#3b434e', back.map(([d, a]) => [[d, a, arched(a) + 0.03], [d - (d > 118 ? 0.6 : 0), a - 0.14, DECK - 0.05]]));
    for (const d of [54.5, 72, 89, 100.7, 118]) kit.add(paint(INK, 'bare'), bar([at(d), 25.4, s * 8.7], [at(d), 25.95, s * 8.14], 0.08), bar([at(d), 25.95, s * 8.14], [at(d), arched(7.95), s * 7.95], 0.08));
    // stiffeners along the foot of the inner side
    for (let d = 47; d < 97; d += 7.1) kit.add(paint('#2b3036'), slabUp([[at(d) - 0.45, DECK - 0.05], [at(d) + 0.45, DECK - 0.05], [at(d), DECK + 0.85]], 0.2, s * 7.05));
  }
  // behind the cab the roof slopes down to the deck under slats
  const half = [8.1, 7.5, 6.6, 5.4, 3.8, 1.9, 0];
  const rim = (a: number): number => FORE + 1.65 * (1 - Math.min(a / 7.6, 1) ** 2);
  const slope = (t: number, by: number): Place[] =>
    [...half, ...half.slice(0, -1).reverse().map((a) => -a)].map((z) => {
      const a = Math.abs(z);
      const [d, y] = a > 8 ? [37.8, 26] : a > 7.4 ? [37.4, 25.75] : [36.8, DECK - 0.02];
      return [at(rim(a) + (d - rim(a)) * t), arched(a) + 0.14 * (1 - t) + (y - arched(a)) * t + by, z];
    });
  kit.add(paint(look.hood), loft([slope(0, 0), across(half.slice().reverse().map((a): Place => [at(FORE - 0.15), arched(a) + 0.14, a]))]));
  kit.add(paint('#30363c'), loft([slope(1, 0), slope(0, 0)]));
  for (let t = 0.1; t < 0.95; t += 0.15) kit.add(paint(SILVER), loft([slope(t + 0.07, 0.05), slope(t, 0.05)]));
}

function deck(kit: Car, look: Look): void {
  const at = (d: number): number => ENGINE / 2 - d;
  shoulders(kit, look);
  pantograph(kit, at(38.3), false);
  pantograph(kit, at(100.4), true);
  // the current goes in by an insulator that slants back from a red foot, and at the rear by an upright one
  kit.add(RED, box(5, 0.35, 0.8, at(48.1), DECK + 0.14, 4.5), box(1.3, 1, 0.8, at(47.5), DECK + 0.6, 4.5), box(2.2, 0.3, 0.8, at(109.6), DECK + 0.12, 4.1));
  insulator(kit, [at(47.2), DECK + 1, 4.5], [at(45.3), 28.8, 4.5], 0.5, RUST);
  post(kit, at(110.1), DECK, 4.4, 3.1, RUST);
  kit.add(paint('#33383c'), bar([at(110.1), 28.65, 4.4], [at(107.5), 28.5, 1.4], 0.18), bar([at(45.3), 28.8, 4.5], [at(43.8), 28.5, 1.4], 0.18));
  // a fin in the middle of the rear arch
  kit.add(paint('#33383c'), box(0.35, 1.7, 0.5, at(AFT - 0.4), DECK + 0.8, 0));

  // walks with a yellow line along them, and plates with ribs over the blowers
  const [walk, line, dark] = [paint('#918d85'), paint('#d6b548', 'bare'), paint('#3a4046')];
  for (const [d0, d1, a] of [[74.5, 84.7, 0.4], [55, 65, 0.4], [63, 74.4, -5.85]]) {
    kit.add(walk, box(d1 - d0, 0.12, 1, at((d0 + d1) / 2), DECK + 0.03, a));
    kit.add(line, box(d1 - d0, 0.05, 0.16, at((d0 + d1) / 2), DECK + 0.1, a));
  }
  const ribbed = paint('#6d655c');
  for (const [d0, d1, a0, a1] of [[75, 85.5, -6.7, -2.6], [56, 66, 1.6, 6.2]]) {
    kit.add(ribbed, box(d1 - d0, 0.5, a1 - a0, at((d0 + d1) / 2), DECK + 0.2, (a0 + a1) / 2));
    for (let d = d0 + 0.6; d < d1; d += 1.15) kit.add(paint('#4d4741', 'bare'), box(0.5, 0.24, a1 - a0 + 0.1, at(d), DECK + 0.52, (a0 + a1) / 2));
  }
  // between them a cooler, and a cowl on either side of it that opens outwards
  kit.add(dark, box(7, 1.2, 3.5, at(69), DECK + 0.55, -0.75), box(9, 0.55, 0.8, at(67.5), DECK + 0.23, 1.45));
  kit.add(paint('#c3c1ba'), box(7.3, 0.35, 3.7, at(69), DECK + 1.32, -0.75));
  for (const [d, a, high] of [[69, 2.35, 1.4], [74, -4.5, 1.8]]) {
    kit.add(paint('#566070'), loft([[2.5, 0.1], [2.2, 0.7], [1.3, 0.95], [0, 1], [-1.3, 0.95], [-2.2, 0.7], [-2.5, 0.1]].map(([x, h]) => [1.25, 1.15, 0.8, 0, -0.8, -1.15, -1.25].map((z, i): Place => [at(d) - x, DECK - 0.03 + high * h * [0, 0.55, 0.9, 1, 0.9, 0.55, 0][i], a + z])), 0.7));
  }
  for (const [d, a] of [[63.5, -3.1], [56.1, -3.1], [90.3, 1.06]]) kit.add(dark, rod(0.65, 0.8, 'y', at(d), DECK + 0.38, a, 10, 0.35));
  kit.add(M.light, rod(0.3, 1.1, 'y', at(90.1), DECK + 0.5, -6.1, 8));
}

function engine(livery: Livery, look: Look): Car {
  const L = ENGINE / 2;
  const at = (d: number): number => L - d;
  return buildStreamliner({
    length: ENGINE,
    px: 14,
    stations: ENGINE_BODY,
    wells: true,
    side: (pen) => engineSide(pen, look, livery.number!),
    endWall: DARK,
    fit: (kit, hull) => {
      face(kit, hull, ENGINE_BODY, ENGINE, look, false);
      deck(kit, look);
      gap(kit, -L, LOW, 1.3, look.body);
      kit.add(M.dark, box(ENGINE - 27, 1, 15.5, at(74), 8.3, 0));
      apron(kit, SKIRT, [at(80), at(59)], [4, 1.2], reach(7.4) - 0.05, 7.42, 2.85);
      for (const d of [74.2, 68.5, 63.4]) joint(kit, at(d), reach(7.4) - 0.05, 7.42, 2.85);
      apron(kit, SKIRT, [-L, at(117.2)], [0, 0.8], reach(LOW) - 0.03, LOW + 0.05, 4.4);
      for (const d of [38.05, ENGINE - 22.05]) under(kit, at(d), 27, 7.6);
      // steps up to the door
      for (const s of [-1, 1]) {
        for (const d of [46.6, 49.2]) kit.add(paint(DARK), box(0.25, 4.9, 0.3, at(d), 5.1, s * 9.6));
        for (const y of [6.38, 4.5, 2.75]) kit.add(paint('#4a4f53'), box(2.7, 0.22, 0.9, at(47.9), y, s * 9.55));
      }
    },
  });
}

// ---------------------------------------------------------------------------
// The control car

function controlSide(pen: SidePen, look: Look, number: number): void {
  const at = (d: number): number => CONTROL - d;
  look.ground(pen, 'cab');
  pen.fill(0, at(FORE), 25.8, pen.high, look.hood);
  pen.line([[at(FORE), 22.55], [at(FORE), pen.high]], 0.12, INK);
  // a lid in the shoulder of the roof behind the cab, and an opening over it
  pen.line([[at(40.85), pen.high], [at(40.85), 24.38], [at(34.12), 24.38], [at(34.12), pen.high]], 0.1, '#7d8284');
  for (const d of [40.2, 34.9]) {
    pen.poly([[at(d) - 0.35, 24.95], [at(d) + 0.25, 24.95], [at(d) + 0.35, 25.7]], '#b3a98f');
    pen.poly([[at(d) - 0.4, 26.1], [at(d) + 0.3, 26.1], [at(d) + 0.45, 26.5], [at(d) + 0.1, 26.5]], INK);
  }
  pen.fill(at(41.3), at(35.5), 27.03, 27.45, INK);
  slot(pen, at(62.4), at(48.1));
  lid(pen, (d) => d);

  door(pen, [at(63.35), at(57.55)], at(60.6));
  door(pen, [0.6, 7], 3.7);
  // the panes that can be opened are not the same on the trains of Laos
  const [plain, split] = look.over ? [[82.4, 93.6, 105, 116.6, 128], [71.1, 139.3]] : [[82.4, 93.6, 116.6, 128], [71.1, 105, 139.3]];
  for (const d of plain) window(pen, [at(d + 7.4), at(d)], look);
  for (const d of split) window(pen, [at(d + 7.35), at(d)], look, true);
  for (const d of look.over ? [73.4, 143.9] : [68.4, 160.7]) sign(pen, at(d), look);
  intake(pen, at(50.7), 21.6);
  for (const d of [51.75, 162.5]) plate(pen, at(d));
  lettering(pen, look.over ? ['一等座车', 'First Class Coach'] : ['商务/一等座车', 'Business/First Class Coach'], at(159.9), `KZ ${look.set}08`, at(look.over ? 156.2 : 155.4));
  sand(pen, at(22.5), at(21.3), look);
  prowSide(pen);
  look.words(pen, 'cab', number);
  pen.fill(0, at(13), pen.low, pen.low + 0.1, '#33403a');
}

function control(livery: Livery, look: Look, open: boolean): Car {
  const L = CONTROL / 2;
  const at = (d: number): number => L - d;
  return buildStreamliner({
    length: CONTROL,
    px: 14,
    stations: CONTROL_BODY,
    wells: true,
    side: (pen) => controlSide(pen, look, livery.number!),
    endWall: DARK,
    ...(open && { open: LIP[0][0], lip: LIP, deep: true }),
    fit: (kit, hull) => {
      face(kit, hull, CONTROL_BODY, CONTROL, look, open);
      gap(kit, -L, 6.1, 0.9, look.body);
      kit.add(M.dark, box(CONTROL - 27, 1, 15.5, at(100.5), 7, 0));
      for (const pivot of [at(38.65), 23.45 - L]) under(kit, pivot, 19, 6.6);
      skirts(kit, [-L], [at(135.2), at(55.5)], [3.6, 2.2], [127.1, 91.9, 77.4].map(at), [98.8, 60.8].map(at));
      const dark = paint('#33383c');
      for (const d of [49.2, 87.6]) kit.add(dark, rod(0.45, 0.7, 'y', at(d), 27.95, 0, 10), rod(0.85, 0.4, 'y', at(d), 28.45, 0, 12, 0.4));
    },
  });
}

/** The engine, the coaches, and the control car (`cab`) at the other end of a short train. */
export function cr200jc(kind: string, livery: Livery): Car {
  const look = LOOKS[livery.id];
  if (kind === 'engine') return engine(livery, look);
  return plainModel(kind) === 'cab' ? control(livery, look, isOpen(kind)) : coach(kind, look);
}
