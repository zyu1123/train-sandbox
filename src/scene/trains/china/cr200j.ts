import { type Livery, isOpen, plainModel } from '../../../data/trains';
import { bar, box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { curve, over, st } from '../bullet';
import { type Car, type Hull, M, RAISED, type SidePen, type Way, downOf, type Station, buildStreamliner, loft, oval, slab, slabUp, twin } from '../kit';
import { BAND, DARK, ROOF, SECTION, SKIRT, WALL, WING, YELLOW, apron, bands, coach, cooler, door, ends, gap, joint, lettering, pane, shut, sign, skirts, split, under } from './coach200';
import { crest, insulator, post, rooted } from './crh';

/**
 * CR200J: an engine at one end, coaches, and at the other end a control car with the same face. The nose is where six photographs of
 * the engine and one of the control car agree that it is. Distances `d` are from its tip, `a` from the middle of the train.
 */

const ENGINE = 123.45;
const CONTROL = 173.15;
/** The engine's own end wall, and the flat top of its roof. */
const REAR = 122.2;
const DECK = 25.65;

const [MASK, GLASS, SKY, TIN, RED] = ['#50545d', '#8498a0', '#b4c0c2', '#8a8c8e', '#ad3b35'];

type Points = ReadonlyArray<readonly [number, number]>;

// ---------------------------------------------------------------------------
// The bodies

/** The nose as far as the windscreen. Its lower edge is that of the paint, and the skirt hangs under it. */
const NOSE: Station[] = [
  st(0, 8.12, 5.2, 1.5, 6.94, 1.98, 0.62),
  st(0.4, 8.5, 4.8, 2.44, 7.16, 1.98, 0.56),
  st(1, 9.04, 4.7, 3.64, 7.5, 1.98, 0.48),
  st(2, 9.91, 4.87, 4.76, 8.05, 1.98, 0.35),
  st(3.5, 11.11, 5.1, 5.95, 8.82, 1.96, 0.2),
  st(5.5, 12.82, 5.38, 6.95, 9.74, 1.91, 0.08),
  st(8.5, 14.85, 5.72, 8, 10.99, 2.26, 0.02),
  st(12, 16.96, 6.12, 8.7, 12.18, 3.06, 0.05),
  st(16, 19.65, 6.56, 9.16, 13.03, 3.81, 0.05),
];
const ENGINE_BODY = shut(
  [
    ...NOSE,
    st(20, 22.21, 6.93, 9.48, 13.59, 4.5, 0.05),
    st(24, 24.19, 7.03, 9.63, 14.09, 5.24, 0.06),
    st(28, 25.22, 7.13, 9.7, 14.53, 6.04, 0.05),
    st(32, 25.6, 7.13, 9.76, 14.9, 6.84, 0.05),
    st(36, DECK, 7.13, 9.78, 15, 7.35, 0.05),
    st(46, DECK, 7.13, 9.78, 15, 7.7, 0.05),
    st(REAR, DECK, 7.13, 9.78, 15, 7.7, 0.05),
  ],
  ENGINE,
);
/** The roof of the control car goes on to rise behind the windscreen until it is as high as those of the coaches. */
const CONTROL_BODY = shut(
  [
    ...NOSE,
    st(20, 22.2, 6.93, 9.48, 13.6, 4.5, 0.05),
    st(24, 24.1, 7.03, 9.64, 14.6, 4.45, 0.06),
    st(28, 26.1, 6.9, 9.7, 16.5, 3.65, 0.05),
    st(32, 27.7, 6.6, 9.71, 19.5, 2.65, 0.02),
    st(35, 27.85, 6.4, 9.71, 21.8, 2.25, 0),
    st(40, 27.95, 6.3, 9.71, 22.95, 2, 0),
    { ...SECTION, d: CONTROL - WALL },
  ],
  CONTROL,
);

// ---------------------------------------------------------------------------
// The face. Points seen from above are (d, a), those seen from in front (a, height).

/**
 * The hood round the windscreen stands out from the bonnet. From the middle to the side as (d, a, height): its foot, and the edge over
 * its steep front from which a ledge leads back to the glass. Then the lower edge of the glass, which lies on the body, as (d, a).
 */
const FOOT = [
  [8.1, 0, 14.72], [8.22, 1, 14.77], [8.59, 2.04, 14.93], [9.2, 3, 15.18], [10.06, 4, 15.57], [11.12, 5, 16.09], [12.03, 5.7, 16.6], [13.04, 6.22, 17.1], [14.3, 6.72, 17.7], [16.3, 6.4, 19.3],
] as const;
const BROW = [
  [8.98, 0, 16.7], [9.1, 1, 16.72], [9.49, 2.04, 16.78], [10.08, 3, 16.88], [10.95, 4, 17.08], [11.95, 4.8, 17.4], [13.2, 5.5, 17.97], [14.42, 5.92, 18.6], [16, 6.15, 19.38], [18.2, 6.6, 20.68],
] as const;
const SILL: Points = [[12.28, 0], [12.3, 1], [12.41, 2], [12.74, 3], [13.43, 3.78], [14.42, 4.28], [15.6, 4.68], [17.21, 5.24], [18.42, 5.5], [19.44, 5.66]];
const FRONT: Points = FOOT.map(([d, a]) => [d, a]);
/** The rest of the hood's outline, back to the roof. */
const HOOD: Points = [...FRONT, [18.05, 6.72], [19.84, 6.89], [21.6, 7.4], [22.5, 7.65], [24.9, 7.83]];
const BONNET: Points = [
  ...curve([[0.6, 0], [0.71, 0.9], [1.13, 2], [1.66, 2.9], [2.24, 3.3], [2.77, 3.52], [4.42, 3.9], [6.54, 4.29], [8.84, 4.68], [11.25, 5.14]], 3), ...FRONT.slice(0, 6).reverse(),
];
const SURROUND: Points = [
  ...curve([[11.71, 0], [11.85, 1.95], [12.45, 3.6], [13.3, 4.75], [14.39, 5.5], [16, 6.1], [18.2, 6.6], [19.91, 6.9]], 3), ...curve([[19.98, 5.5], [20.45, 3.9], [20.89, 2], [21.06, 0]], 3),
];
const SCREEN: Points = [...curve([[12.37, 0], [12.39, 1.7], [12.89, 2.9], [13.73, 3.8], [15.01, 4.45], [17.21, 5.18], [19.44, 5.61]], 3), ...curve([[19.44, 5.61], [19.54, 4.04], [19.77, 0]], 4).slice(1)];
/** What is seen of the blind at the top of the windscreen. */
const BLIND: Points = [...curve([[17.93, 0], [17.72, 3.1], [17.61, 5.24]], 4), ...curve([[19.44, 5.61], [19.54, 4.04], [19.77, 0]], 4)];
/** The dark field round a pair of lamps, and the glass over them. */
const FIELD: Points = [
  [4.66, 4.45], [6.9, 4.92], [9.42, 5.4], [11.7, 5.8], [12.88, 6.5], [14.03, 6.98], [13.1, 7.5], ...curve([[12.21, 8.03], [9.68, 7.3], [7.73, 6.62], [6.21, 6.05], [5.15, 5.5], [4.03, 4.78], [3.26, 4.16]], 3),
];
const COVER: Points = [[12.11, 6.33], [7.54, 5.22], [7.92, 6.53], [11.53, 7.73], [12.08, 7.58]];
/** The joint across the bonnet behind which the nose does not open, and half the outline of the cover over the coupler. */
const JOINT: Points = curve([[7.85, 11.78], [7.55, 12.25], [6.8, 12.68], [5.55, 13.05], [4, 13.36], [2.6, 13.57], [1.2, 13.71], [0, 13.75]], 3);
const HATCH: Points = [[5.51, 5.13], [5.53, 7.4], ...curve([[5.55, 8.5], [5.52, 9], [5.3, 9.37], [4.9, 9.66], [4.2, 9.87], [3.2, 10], [2.05, 10.05], [0, 10.04]], 3)];
/** The same outline further down on the skirt. */
const LOWER: Points = curve([[5.5, 5.12], [5, 4.42], [4.7, 4.1], [4.2, 3.75], [3.1, 3.29], [1.6, 3.09], [0, 3.07]], 5);

/** The wiper on the left, its arm, a second rod and the blade, as (d, a, height). */
const WIPER: [ReadonlyArray<readonly [number, number, number]>, number][] = [
  [[[9.3, 1.5, 16.95], [10.2, 2.7, 17.3], [11.4, 3.45, 17.65], [12.2, 4.1, 17.9], [12.8, 4.65, 18.2], [13.4, 4.85, 18.5], [14, 4.8, 18.8], [14.9, 4.45, 19.2]], 0.2],
  [[[9.1, 0.9, 16.9], [10.4, 2.1, 17.25], [12.1, 3.1, 17.9]], 0.14],
  [[[9.9, 2.1, 17.05], [11.8, 2.85, 17.5], [13.2, 3.45, 18.1], [14.7, 4.3, 19], [15.9, 5.1, 19.8], [17.3, 5.9, 20.55]], 0.16],
];

/** Half the skirt round the nose, from the middle to the rear: where a line down it begins as (d, a, height), and where it ends as (d, a). */
const APRON = [
  [0.25, 0, 4.85, 4.1, 0], [0.6, 2.2, 4.85, 4.3, 0.9], [1.6, 3.8, 4.9, 4.9, 1.8], [3.4, 5.6, 5.15, 6, 2.8], [6, 6.95, 5.5, 7.6, 3.85],
  [9.5, 8.05, 5.9, 9.4, 5], [13.5, 8.75, 6.35, 11.8, 5.55], [18, 9.25, 6.8, 14, 6.05], [22.6, 9.45, 7.05, 15.8, 6.45], [27.4, 9.6, 7.15, 17.3, 6.75],
] as const;
/** Such a line bulges: how far it has gone inwards after so much of its height, at the front, and at the rear edge along the train and across it. */
const BULGE = [[0, 0, 0, 0], [0.2, 0.24, 0.3, 0.075], [0.46, 0.55, 0.59, 0.3], [0.69, 0.83, 0.78, 0.63], [0.87, 0.97, 0.9, 0.89], [1, 1, 1, 1]] as const;
const HEM = 2.13;
/** Half the plough under it as (d, a), flush with its lower rim. */
const PLOUGH: Points = APRON.map(([, , , d, a]) => [d, a]);

type Place = [x: number, y: number, z: number];

/** A point of the skirt, `t` of the way down the line `i` of its half; lines between those of the table have broken numbers. `by` is how far it is drawn in from the true outline. */
function hanging(length: number, i: number, t: number, by: number): Place {
  const between = <T extends readonly number[]>(rows: readonly T[], at: number, k: number): number => {
    const r = Math.min(Math.floor(at), rows.length - 2);
    return rows[r][k] + (rows[r + 1][k] - rows[r][k]) * (at - r);
  };
  const row = Math.max(BULGE.findIndex(([to]) => to >= t), 1);
  const step = row - 1 + (t - BULGE[row - 1][0]) / (BULGE[row][0] - BULGE[row - 1][0]);
  const [front, back, across] = [1, 2, 3].map((k) => between(BULGE, step, k));
  const [d, a, y, d1, a1] = [0, 1, 2, 3, 4].map((k) => between(APRON, i, k));
  const w = i / (APRON.length - 1);
  const [k, m] = [front + (back - front) * w, front + (across - front) * w];
  return [length / 2 - (d + (d1 - d) * k) - by * (1 - w), y + (HEM - y) * t, Math.max(a + (a1 - a) * m - by, 0)];
}

/** How high the opening for the coupler reaches down on the skirt, `a` from the middle. */
const opening = (a: number): number => {
  const i = LOWER.findIndex(([out]) => out <= a);
  const [[a0, y0], [a1, y1]] = [LOWER[Math.max(i - 1, 0)], LOWER[Math.max(i, 1)]];
  return a >= LOWER[0][0] ? Infinity : y0 + ((y1 - y0) * (a - a0)) / (a1 - a0);
};

/** What hangs under the nose, drawn in by `by` from its true outline. Where the cover is off the coupler it begins at the edge of the opening. */
function skirt(length: number, by = 0, open = false): Place[][] {
  const lines = open ? [...Array.from({ length: 16 }, (_, i) => i / 4), ...APRON.keys()].filter((i, at) => at < 16 || i > 3) : [...APRON.keys()];
  const from = lines.map((i) => {
    for (let t = 0; open && t < 1; t += 0.01) {
      const [, y, z] = hanging(length, i, t, 0);
      if (y <= opening(z)) return t;
    }
    return 0;
  });
  return BULGE.map(([t]) => {
    const half = lines.map((i, at) => hanging(length, i, from[at] + (1 - from[at]) * t, by));
    return [...half.slice(1).reverse(), ...half.map(([x, y, z]): Place => [x, y, -z])];
  });
}

/** How far forward a surface made by `loft` is where one meets it from in front, at `z` across and at the height `y`. */
function met(rows: [number, number, number][][], z: number, y: number): number {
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

/** The edge of the opening for the coupler from the side, from its flanks to its foremost point under the grey tongue on the bonnet, and that tongue without what goes off with the cover. */
const RIM: Points = [[3, 9.45], [2.9, 9.87], [2.64, 10], [2.39, 10.05], [2.16, 10.04]];
const SHORT: Points = [[2.22, 0], [2.32, 1.4], [2.46, 2.2], [2.72, 3.2], [3, 3.6], ...BONNET.filter(([d]) => d > 3.1)];

/** Everything on and under the nose. `reach` is how far from the middle the hood ends on either side at the roof. */
function face(kit: Car, hull: Hull, stations: Station[], length: number, reach: Points, open = false): void {
  const at = (d: number): number => length / 2 - d;
  const mask = paint(MASK);
  const [ink, black] = [paint('#23282c', 'bare'), paint('#272c30', 'bare')];
  const both = (points: Points): Points[] => [-1, 1].map((s) => points.map(([p, q]) => [p, s * q] as const));

  kit.add(mask, hull.onTop(twin([...HOOD, ...reach])), hull.onTop(twin(open ? SHORT : BONNET)));
  type Spot = readonly [d: number, a: number, y: number];
  /** A row across the nose from half of it, which begins in the middle. */
  const row = (half: Spot[]): [number, number, number][] => [...half.slice(1).reverse(), ...half.map(([d, a, y]): Spot => [d, -a, y])].map(([d, a, y]) => [at(d), y, a]);
  const on = (d: number, a: number, by: number): number => crest(stations, d, a) + by;
  const foot = FOOT.map(([d, a, y]): Spot => [d, a, Math.max(y, on(d, a, 0.1))]);
  const brow = BROW.map(([d, a, y]): Spot => [d, a, Math.max(y, on(d, a, 0.12))]);
  const bulge = foot.map(([d, a, y], i): Spot => [d + (brow[i][0] - d) * 0.33 - 0.09 * (1 - i / 9), a + (brow[i][1] - a) * 0.33, y + (brow[i][2] - y) * 0.33]);
  kit.add(mask, loft([row(brow), row(bulge), row(foot), row(foot.map(([d, a]) => [d + 0.12, a * 0.995, on(d + 0.12, a * 0.995, 0.01)]))], 0.5));
  kit.add(paint('#2b3036'), loft([row(SILL.map(([d, a]) => [d, a, on(d, a, 0.13)])), row(brow)], 0.5));
  // the joints down its front, and the gap at its foot that closes towards the sides
  for (const s of [-1, 1]) for (const [p, q] of [[brow[2], bulge[2]], [bulge[2], foot[2]]]) kit.add(ink, bar([at(p[0]) + 0.03, p[2], s * p[1]], [at(q[0]) + 0.03, q[2], s * q[1]], 0.09));
  const gash = FRONT.slice(0, 6);
  kit.add(ink, over(hull.onTop(twin([...gash.map(([d, a], i) => [d - 0.17 + 0.022 * i, a] as const), ...gash.map(([d, a]) => [d + 0.06, a] as const).reverse()])), 0.04));

  kit.add(paint('#2b3036'), over(hull.onTop(twin(SURROUND)), 0.05));
  kit.add(paint(GLASS), over(hull.onTop(twin(SCREEN)), 0.09));
  kit.add(paint(SKY, 'plain', 0.4), over(hull.onTop(twin(BLIND)), 0.12));
  for (const [line, thick] of WIPER) {
    line.slice(1).forEach(([d, a, y], i) => kit.add(black, bar([at(line[i][0]), line[i][2] + 0.1, -line[i][1]], [at(d), y + 0.1, -a], thick)));
  }
  // the lamp in the roof
  kit.add(paint('#a9b7ba'), over(hull.onTop([[22.02, -1.43], [22.02, 1.43], [25.48, 1.43], [25.48, -1.43]]), 0.05));
  for (const a of [-0.68, 0.68]) kit.lens('head', over(hull.onTop(oval(23.78, a, 1.2, 0.58, 20)), 0.1));

  for (const field of both(FIELD)) kit.add(mask, hull.onTop(field));
  for (const cover of both(COVER)) kit.add(paint('#2c3136'), over(hull.onTop(cover), 0.05));
  for (const s of [-1, 1]) {
    // the upper lamp burns red at the end of a train
    kit.lens('head', over(hull.onFront(oval(s * 6.72, 14.95, 0.56, 0.56, 22)), 0.1));
    kit.lens('tail', over(hull.onFront(oval(s * 6.72, 14.95, 0.56, 0.56, 22)), 0.13), true);
    kit.lens('head', over(hull.onFront(oval(s * 6.2, 13.82, 0.5, 0.5, 22)), 0.1));
    // on the grey they have to lie over its paint
    for (const [line, by] of [[JOINT, 0.04], ...(open ? [] : [[HATCH.slice(0, 12), 0.09], [HATCH.slice(11), 0.04]] as const)] as const) kit.add(ink, ...rooted(hull.seam(line.map(([a, y]) => [s * a, y] as const), 0.13), by));
  }
  if (!open) kit.add(ink, over(hull.onFront([[-0.05, 5.22], [0.05, 5.22], [0.05, 10.04], [-0.05, 10.04]]), 0.04), bar([at(-0.04), 5.27, 0], [at(0.29), 4.86, 0], 0.1));
  // the emblem on the bonnet, a rail under an arch
  const rise = (a: number): readonly [number, number] => [0.92 * Math.cos(a), 11.36 + 1.4 * (0.6 + 0.38 * Math.sin(a))];
  const gold = paint('#b4653f', 'bare');
  kit.add(gold, hull.seam(Array.from({ length: 17 }, (_, i) => rise(-0.95 + ((Math.PI + 1.9) * i) / 16)), 0.26));
  kit.add(gold, hull.seam([[0, 11.45], [0, 12.3]], 0.26), hull.seam([[-0.34, 12.2], [0.34, 12.2]], 0.34), hull.seam([[-0.72, 11.38], [0.72, 11.38]], 0.2));

  const outline = skirt(length, 0, open);
  // its rim is as dark as a line
  const rim = outline[5].map((p, c) => p.map((v, k) => v + (outline[4][c][k] - v) * 0.35) as [number, number, number]);
  kit.add(paint('#474d53'), loft([...outline.slice(0, 5), rim], 0.5));
  kit.add(ink, loft([rim, outline[5]], 0.5));
  // the outline of the coupler's cover and the joint down its middle go on over the skirt
  const drawn = (line: Points): void => {
    const spots = line.map(([a, y]) => [met(outline, a, y) + 0.04, y, a] as const);
    spots.slice(1).forEach((to, i) => kit.add(ink, bar(spots[i], to, 0.09)));
  };
  if (open) {
    // what is behind the opening, from under the bonnet down to its edge
    const edge = outline[0].filter(([, , a]) => Math.abs(a) < 5.7).map(([x, y, a]): Place => [x - 0.25, y - 0.1, a]);
    kit.add(paint('#2e2c29', 'bare'), loft([edge.map(([, , a]): Place => [at(3.2), 5.2, a]), edge]));
  } else {
    for (const s of [-1, 1]) drawn(LOWER.map(([a, y]) => [s * a, y]));
    drawn(Array.from({ length: 13 }, (_, i) => [0, 4.84 - i * 0.1475]));
  }
  const prow = [...PLOUGH, ...PLOUGH.slice(1).reverse().map(([d, a]) => [d, -a] as const)].map(([d, a]) => [at(d), a] as const);
  kit.add(M.black, loft(skirt(length, 0.3, open).reverse(), 0.5), slab(prow.map(([x, a]) => [x - 0.5, a * 0.9] as const), 2.25, 2.55), box(0.4, 4.4, 12, at(17.4), 4.4, 0));
  kit.add(paint('#7d8891'), slab(prow, 1.18, HEM + 0.02));
}

/** The hood where it runs into the roof: on the engine as wide as the flat top, on the control car as the grey of its round roof. */
const [ON_ENGINE, ON_CONTROL]: [Points, Points] = [
  [[28, 7.95], [32.3, 8.05], [32.3, 0]],
  [[29, 8.4], [32.3, 8.9], [32.3, 0]],
];

// ---------------------------------------------------------------------------
// The sides, as (d, height)

/** The yellow arrow round the front end of the band. */
const ARROW: Points = [
  [46, 10.97], [36.9, 10.68], [15.9, 9.9], [19.1, 11.52], [22.5, 13.06], [27.75, 15.14], [31.4, 16.35], [35, 17.25], [38.8, 18.02], [43.1, 18.68], [38.8, 17.69], [35, 16.46], [31.4, 15.1], [27.75, 13.49], [24.5, 11.97], [46, 11.97],
];
const TIP: Points = [[53, 19.25], [49.2, 18.9], [46.3, 18.59], [42.5, 18.02], [38.8, 17.04], [35, 15.73], [31.4, 14.17], [28.1, 12.6], [53, 12.6]];
const WINDOWS: Points = [
  [31.7, 22.05], [31.2, 22.14], [29.6, 21.92], [26.1, 20.89], [22.6, 19.37], [19.2, 17.57], [14.4, 13.97], [19.1, 15.14], [22.5, 15.96], [26.8, 17.05], [30.2, 18], [31, 18.3], [31.4, 18.7], [31.6, 19.84],
];
const PANES: Points[] = [
  [[30.47, 21.29], [25.2, 19.69], [26.76, 17.19], [30.19, 18.38]],
  [[23.44, 19.04], [19.65, 17.14], [20.13, 16.2], [24.8, 17.24]],
];
/** The joint between the cab and the body, down to where the nose opens. */
const SEAM: Points = [
  [32.3, 22.6], [29.6, 22.2], [26.2, 21.12], [22.6, 19.66], [19.2, 18], [15.9, 16.12], [12.7, 14.22], [9.7, 12.52], [8.43, 11.75], [9.74, 9.7], [9.74, 5.6],
];

/** The letters CR in one stroke, as parts of their breadth and of their height. */
const LETTERS: Points = (
  [
    [120, 348], [100, 335], [102, 315], [230, 225], [330, 155], [400, 115], [470, 99], [945, 108], [953, 118], [920, 135], [680, 133], [620, 145], [560, 175], [365, 302], [358, 312], [372, 331], [650, 336], [720, 315], [790, 275], [960, 155], [1030, 122], [1090, 114],
    [1770, 125], [1787, 135], [1785, 152], [1700, 213], [1640, 248], [1590, 263], [1408, 262], [1560, 322], [1705, 350], [1713, 368], [1400, 363], [1350, 350], [1230, 290], [1080, 257], [1075, 248], [1100, 235], [1380, 238], [1440, 222], [1530, 170], [1528, 152], [1515, 143], [1240, 141], [1180, 155], [1100, 205], [950, 305], [865, 350],
  ] as const
).map(([x, y]) => [(x - 100) / 1690, (348 + (x - 110) * 0.0125 - y) / 250]);

/** The mark of the railways, whose letters lean the same way on both sides of the train. */
function mark(pen: SidePen, x0: number, x1: number, foot: number, high: number): void {
  pen.poly(LETTERS.map(([u, v]) => [pen.far ? x1 - u * (x1 - x0) : x0 + u * (x1 - x0), foot + v * high]), '#ece9e0');
  pen.quiet(x0 - 0.2, x1 + 0.2, foot - 0.2, foot + high + 0.2);
}

/** The name from its middle, its first letter where one begins to read. */
function name(pen: SidePen, x: number, y: number, step: number): void {
  [...'复兴号'].forEach((letter, i) => pen.text(letter, x + (pen.far ? 1 - i : i - 1) * step, y, 2.65, '#2a2e31', undefined, 'wei'));
}

/** The dark lower edge of the paint, from which the underside has its colour. */
function edge(pen: SidePen, stations: Station[]): void {
  // the last two belong to the gangway
  const line = stations.slice(0, -2).filter(({ d }) => d > 4);
  const along = (by: number): [number, number][] => line.map(({ d, bottom }) => [pen.width - d, bottom + by]);
  pen.poly([...along(0.14), ...along(-0.3).reverse()], '#33403a');
}

/** The front part of a side, which the engine and the control car have in common. */
function prowSide(pen: SidePen, livery: Livery, gutter: number): void {
  const at = (points: Points): [number, number][] => points.map(([d, y]) => [pen.width - d, y]);
  const L = pen.width;
  bands(pen, 0, L - 45);
  pen.fill(L - 53, L - 24, 12, 19.4, livery.body);
  pen.fill(L - 46, L - 24, 10.6, 12, livery.body);
  pen.poly(at(TIP), BAND);
  pen.poly(at(ARROW), YELLOW);
  pen.poly(at(WINDOWS), MASK);
  for (const glass of PANES) {
    const [cx, cy] = [0, 1].map((k) => glass.reduce((sum, p) => sum + p[k], 0) / glass.length);
    pen.poly(at(glass), DARK);
    pen.poly(at(glass.map(([d, y]) => [cx + (d - cx) * 0.86, cy + (y - cy) * 0.8])), '#4f5d64');
    pen.poly(at(glass.map(([d, y], i) => [cx + (d - cx) * 0.84, cy + (y - cy) * (i < 2 ? 0.76 : 0.05)])), '#64747b');
  }
  pen.line([...at([[32.3, gutter]]), ...at(SEAM)], 0.15, '#1f3a2b');
  pen.line(at([[9, 5.6], [9, 8.43], [5.77, 8.1], [5.77, 5.2]]), 0.11, '#1f4a33');
  for (const [d, y] of [[8.6, 7.95], [6.15, 7.75]]) pen.disc(L - d, y, 0.13, '#1f4a33');
  // openings with their handles, round plates, and what is written under them
  for (const [d0, d1] of [[23.6, 22.4], [19.7, 17.5]]) {
    pen.round(L - d0, L - d1, 8.4, 9.5, 0.3, '#24563b');
    pen.disc(L - (d0 + d1) / 2, 8.9, 0.32, '#59645f');
    pen.fill(L - d0 + 0.1, L - d1 - 0.1, 7.75, 7.9, '#c9d6c6');
  }
  for (const d of [34.3, 16.1]) pen.line(Array.from({ length: 13 }, (_, i) => [L - d + 0.5 * Math.cos((i * Math.PI) / 6), 8.75 + 0.5 * Math.sin((i * Math.PI) / 6)]), 0.07, '#2a7b48');
  pen.poly(at([[16.5, 7.65], [15.6, 7.65], [15.9, 8]]), '#ece9e0');
}

/** The gratings in the shoulder of the engine's roof, each from its rear end to its front end. */
const GRATINGS = [[113.6, 107], [102.2, 96.5], [96.4, 90], [52.1, 46.5], [45.6, 39.5], [39.3, 33.7]] as const;

function engineSide(pen: SidePen, livery: Livery): void {
  const [L, body] = [ENGINE, livery.body];
  const at = (d: number): number => L - d;
  pen.fill(0, L, pen.low, pen.high, body);
  prowSide(pen, livery, 22.6);
  // the shoulder of the roof over the gutter: gratings between ribs, and small openings along its foot
  pen.fill(0, at(32.3), 22.5, 22.72, '#2a7b48');
  for (const [d0, d1] of GRATINGS) {
    pen.fill(at(d0) - 0.12, at(d1) + 0.12, 23.42, 25.32, '#74bd8f');
    const each = (d0 - d1) / 3;
    for (let i = 0; i < 3; i++) {
      const [x0, x1] = [at(d0) + i * each + 0.14, at(d0) + (i + 1) * each - 0.14];
      pen.fill(x0, x1, 23.56, 25.2, '#4c9c6a');
      for (const y of [23.6, 23.88, 24.16, 24.42, 24.66, 24.87, 25.05]) pen.fill(x0, x1, y, y + 0.13 - (y - 23.6) * 0.03, '#1f5f3a');
    }
    pen.quiet(at(d0), at(d1), 23.5, 25.25);
  }
  for (let d = 118; d > 33; d -= 3.31) pen.fill(at(d) - 0.45, at(d) + 0.45, 22.95, 23.35, '#2a3a33');
  for (const d of [119.4, 89.2, 58.2, 32.3]) pen.line([[at(d), 22.6], [at(d), DECK]], 0.12, '#1f4a33');

  // the door between its rails
  pen.seam(at(51.5), at(47.9), 9.8, 21.7, '#2a7b48', 0.08);
  for (const y of [15.9, 12.5]) {
    pen.fill(at(49.2), at(47.8), y, y + 2.1, '#22262a');
    pen.line([[at(48.25), y + 0.2], [at(48.05), y + 1.9]], 0.18, '#c5c8c6');
  }
  pen.fill(at(53.3), at(46.3), 22.08, 22.3, '#6cbd89');
  pen.fill(at(50.75), at(48.3), 10.74, 11.05, '#b9bcb8');
  pen.round(at(50.9), at(48.15), 8.4, 9.3, 0.4, '#24563b');

  mark(pen, at(113.4), at(104.3), 14, 1.33);
  name(pen, at(75.27), 20.85, 5.05);
  pen.text(`FXD1-J00${livery.number}`, at(57.7), 9.6, 1.28, YELLOW, 6.2, 'hei');
  pen.text('160 km/h', at(28.8), 7.62, 0.6, '#ece9e0', 2.6, 'hei');
  pen.round(at(117.9), at(115.6), 8.45, 9.6, 0.35, '#24563b');
  pen.disc(at(116.7), 9.02, 0.36, '#59645f');
  for (const [d, wide] of [[116.7, 1], [112.6, 0.5], [92.5, 0.35], [44, 0.4]]) pen.fill(at(d) - wide / 2, at(d) + wide / 2, 7.55, 7.85, '#ece9e0');

  pen.fill(0, at(32.3), 25.36, pen.high, TIN);
  edge(pen, ENGINE_BODY);
  ends(pen, body, L - REAR, false);
}

function controlSide(pen: SidePen, livery: Livery): void {
  const [L, body] = [CONTROL, livery.body];
  const at = (d: number): number => L - d;
  pen.fill(0, L, pen.low, pen.high, body);
  prowSide(pen, livery, 25);
  mark(pen, at(52.96), at(44.05), 14.1, 1.33);
  pen.round(at(54), at(53), 10.1, 11.35, 0.15, '#2a7b48');
  for (const y of [10.45, 11]) pen.disc(at(53.5), y, 0.2, '#c5c8c6');
  door(pen, at(62.7), 1, body);
  door(pen, at(CONTROL - 6.3), -1, body);
  sign(pen, at(70.9), 8);
  split(pen, at(76.8), 3.7);
  for (const d of [88.1, 99.3, 110.5, 121.3, 132, 142.6]) pane(pen, at(d), 3.65, 13.4, 18.35);
  pane(pen, at(155.65), 1.9, 13.4, 18.35);
  name(pen, at(100.05), 20.85, 4.85);
  lettering(pen, -1, 'KZ 600308', '一等座车', 'First Class Coach');
  // slits under a lid in the shoulder behind the cab
  pen.fill(at(44.4), at(35.4), 24.5, 25.5, '#777d82');
  for (let i = 0; i < 3; i++) pen.fill(at(44) + i * 3, at(44) + i * 3 + 2.5, 24.85, 25.05, '#3d4448');
  pen.fill(0, at(32.3), 24.8, pen.high, ROOF);
  for (let i = 0; i < 3; i++) pen.fill(at(44) + i * 3, at(44) + i * 3 + 2.5, 25.1, 25.3, '#4a5054');
  pen.line([[at(32.3), 24.9], [at(32.3), pen.high]], 0.15, '#1f3a2b');
  edge(pen, CONTROL_BODY);
  ends(pen, body, WALL, false);
}

// ---------------------------------------------------------------------------
// The roof of the engine

const RUST = paint('#7c3731');
const RAIL = paint('#c2c5c1', 'bare');

/** One of the two red pantographs, its head over the pair of posts at `x`. Its knee points to the rear end. */
function pantograph(kit: Car, way: Way, x: number): void {
  const [red, dark] = [paint(RED), paint('#3d3a37')];
  kit.dear(RAISED, () => {
    for (const z of [-3.5, 3.5]) post(kit, x, DECK, z, 2.3, RUST);
    post(kit, x - 5.2, DECK, 0, 2.3, RUST);
    post(kit, x - 9.9, DECK, -4.3, 2.3, RUST);
    kit.add(red, box(0.6, 0.4, 7.6, x, 28.4, 0), box(4.6, 0.55, 3.7, x - 2.4, 28.35, 0), box(1.6, 0.35, 1.3, x - 5.3, 28.25, 0));
    kit.add(dark, rod(0.8, 1.6, 'x', x - 1.3, 28.72, 0.6, 16), box(1.7, 0.6, 1.2, x - 1.2, 28.75, -0.9));
    // two pale cables in a loop down to the roof
    for (const long of [2.9, 6.6]) {
      const cable = [[x - 5.6, 28, 1.5], [x - 4.4 - long, 27.8, 1.7], [x - 5.4 - long, 27.2, 1.7], [x - 5.7 - long, DECK, 1.7]] as [number, number, number][];
      cable.slice(1).forEach((to, i) => kit.add(paint('#d3d0c5', 'bare'), bar(cable[i], to, 0.18)));
    }
  });
  const own = { shaft: [x - 2.9, 28.75], knee: [x - 11.1, 30.9], tip: [x - 0.2, 33.45] } as const;
  const { shaft, knee, tip: [hx, hy] } = own;
  kit.arm(way, { ...own, down: downOf(own, 3, 29.4), rod: { foot: [x - 3.5, 28.5, 0.75], holds: [knee[0] + 0.7, knee[1] - 0.35, 0.75], thick: 0.2 } }, dark, {
    lower: (one) => void one.add(red, bar([...shaft, 0], [...knee, 0], 0.62), box(0.45, 0.42, 2.7, ...knee, 0)),
    upper: (one) => void one.add(red, ...[-1, 1].map((s) => bar([...knee, s * 1.15], [hx, hy, s * 2.8], 0.28))),
    head: (one) => {
      one.add(red, box(0.26, 0.26, 5.9, hx, hy, 0));
      const horn = [[3.7, 0], [4.8, -0.28], [5.5, -0.85], [5.95, -1.6], [6.1, -2.3]];
      for (const dx of [-1.15, 1.15]) {
        one.add(dark, box(0.5, 0.24, 7.5, hx + dx, hy + 0.43, 0));
        for (const s of [-1, 1]) horn.slice(1).forEach(([z, y], i) => one.add(dark, bar([hx + dx, hy + 0.43 + horn[i][1], s * horn[i][0]], [hx + dx, hy + 0.43 + y, s * z], 0.22)));
      }
      for (const s of [-1, 1]) one.add(dark, box(2.3, 0.16, 0.2, hx, hy + 0.2, s * 3));
    },
  });
}

/** Two narrow housings on the left of the roof from the side, as (d, height). */
const HOUSINGS: Points[] = [
  [[82.9, 25.5], [82.7, 26.6], [82.3, 27.7], [81.7, 28.3], [80.3, 28.5], [78.2, 28.4], [76.2, 27.9], [74.7, 27.4], [74.5, 25.5]],
  [[74.4, 25.5], [74.4, 27.1], [73.2, 27.6], [71.8, 28.15], [70.2, 28.15], [69.5, 27.7], [69, 26.8], [68.7, 25.5]],
];

function deck(kit: Car, livery: Livery): void {
  const L = ENGINE / 2;
  const at = (d: number): number => L - d;
  for (const d of [119.4, 89.2, 58.2, 32.3]) kit.add(paint('#54595b', 'bare'), box(0.12, 0.05, 14.6, at(d), DECK + 0.01, 0));
  for (const [d, way] of [[40.2, 'back'], [98.1, 'ahead']] as const) pantograph(kit, way, at(d));
  // the current goes in by an insulator that slants back from a red foot, and at the rear by a thick upright one
  kit.add(paint(RED), slabUp([[at(48.6), DECK - 0.1], [at(45.6), DECK - 0.1], [at(45.6), DECK + 0.95], [at(46.6), DECK + 0.95]], 0.5, 2.7));
  insulator(kit, [at(46.6), DECK + 0.7, 2.7], [at(48.4), DECK + 2.9, 2.55], 0.5, RUST);
  post(kit, at(106.1), DECK, 2.6, 2.7, RUST);
  const [grey, loop] = [paint('#6d7275'), [[102.8, 28.2], [103.4, 28.75], [105, 28.9], [107, 28.7], [107.9, 28]]];
  kit.add(grey, rod(0.5, 2.4, 'y', at(102.8), DECK + 1.2, -4.4, 12), rod(0.75, 0.25, 'y', at(102.8), DECK + 0.3, -4.4, 12));
  loop.slice(1).forEach(([d, y], i) => kit.add(paint('#33383c'), bar([at(loop[i][0]), loop[i][1], -4.4], [at(d), y, -4.35], 0.18)));
  // on the left two narrow black housings that slope towards each other, on the right a long one with ribs
  const black = paint('#3b4044');
  for (const line of HOUSINGS) kit.add(black, slabUp(line.map(([d, y]) => [at(d), y] as const), 0.6, -4.9));
  for (const d of [78.9, 78.4, 69.9, 69.5]) kit.add(paint('#23272a', 'bare'), box(0.2, 1, 1.24, at(d), 27.3, -4.9));
  kit.add(paint('#4c5256'), box(14.5, 0.9, 1.5, at(80.35), DECK + 0.35, 6.1));
  for (let i = 0; i < 10; i++) kit.add(black, box(0.32, 1.02, 1.64, at(80.2 + i * 0.8), DECK + 0.36, 6.1));
  for (const [d, a, high] of [[84.6, -3.4, 2.2], [64.5, -5.6, 1.6], [60.6, -4.4, 1.6]]) {
    kit.add(paint('#5b5f61'), rod(0.3, high, 'y', at(d), DECK + high / 2, a, 10), rod(0.75, 0.35, 'y', at(d), DECK + high * 0.72, a, 12), rod(0.6, 0.3, 'y', at(d), DECK + high, a, 12));
  }
  kit.add(paint('#33383c'), box(4.2, 0.75, 2.1, at(35.2), DECK + 0.4, -4.6));

  // the housing over the machine room's rear end, steep behind and drawn out forwards
  const rows = [[122.1, 0], [121.9, 1.1], [121.4, 2], [120.4, 2.6], [118.8, 2.75], [116.5, 2.45], [113.6, 1.75], [110.6, 0.95], [108, 0.42], [106.4, 0.25], [106.1, -0.3]].map(([d, high]) =>
    Array.from({ length: 15 }, (_, i): [number, number, number] => {
      const a = (Math.PI * i) / 14;
      return [at(d), DECK - 0.35 + (high + 0.36) * Math.sin(a) ** 0.75, 7.6 * Math.cos(a)];
    }),
  );
  kit.add(paint('#a2a5a4'), loft(rows, 0.7));
  kit.add(paint(livery.body), box(1.2, 0.5, 8, at(REAR - 0.9), DECK - 0.4, 0));
}

function engine(livery: Livery): Car {
  const L = ENGINE / 2;
  const at = (d: number): number => L - d;
  return buildStreamliner({
    length: ENGINE,
    px: 14,
    stations: ENGINE_BODY,
    side: (pen) => engineSide(pen, livery),
    endWall: DARK,
    fit: (kit, hull) => {
      face(kit, hull, ENGINE_BODY, ENGINE, ON_ENGINE);
      deck(kit, livery);
      gap(kit, -L, livery.body, { from: -0.1, to: ENGINE - REAR + 0.06, high: 22.5, half: 9.81 });
      apron(kit, SKIRT, [at(79.6), at(56.4)], [4.4, 3.6], 9.6, 7.15, 2.75);
      for (const d of [74.2, 71, 64]) joint(kit, at(d), 9.6, 7.15, 2.75);
      apron(kit, SKIRT, [at(REAR), at(115.7)], [0, 2.6], 9.6, 7.15, 3.5);
      for (const d of [43.9, ENGINE - 22.65]) under(kit, at(d), 27, 7.4);
      for (const s of [-1, 1]) for (const d of [52.1, 46.7]) kit.add(RAIL, bar([at(d), 8.2, s * 9.93], [at(d), 20.1, s * 9.93], 0.18));
    },
  });
}

function control(livery: Livery, open: boolean): Car {
  const L = CONTROL / 2;
  const at = (d: number): number => L - d;
  return buildStreamliner({
    length: CONTROL,
    px: 14,
    stations: CONTROL_BODY,
    side: (pen) => controlSide(pen, livery),
    endWall: DARK,
    ...(open && { open: RIM[0][0], lip: RIM, deep: true }),
    fit: (kit, hull) => {
      face(kit, hull, CONTROL_BODY, CONTROL, ON_CONTROL, open);
      gap(kit, -L, livery.body, WING);
      cooler(kit, -L, livery.body);
      for (const pivot of [at(35.4), 25.25 - L]) under(kit, pivot, 19);
      skirts(kit, CONTROL, { rear: true }, 53);
      const black = paint('#33383c');
      for (const [d, high] of [[53.6, 2.1], [75.4, 1.9], [92.8, 1.9], [107.5, 1.3]]) {
        kit.add(black, rod(0.5, high, 'y', at(d), 27.5 + high / 2, -3, 12), rod(0.95, 0.45, 'y', at(d), 27.45 + high, -3, 14, 0.5));
      }
      kit.add(black, box(27, 0.2, 0.24, at(70.5), 28.35, 0), box(27, 0.2, 0.24, at(70.5), 29.15, 0));
      for (let i = 0; i < 14; i++) kit.add(black, box(0.28, 1.3, 0.28, at(57.5 + i * 2), 28.6, 0));
    },
  });
}

/** An engine, a coach, the coach with the bar, or the control car (`cab`) at the other end. */
export function cr200j(kind: string, livery: Livery): Car {
  if (kind === 'engine') return engine(livery);
  return plainModel(kind) === 'cab' ? control(livery, isOpen(kind)) : coach(kind, livery);
}

export const ENGINE_BOGIE = { base: 17.5, wheel: 3.9, frame: 'cast' } as const;
export const COACH_BOGIE = { base: 15.6, wheel: 2.86, frame: 'slim' } as const;
