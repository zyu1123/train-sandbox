import { paint } from '../../drawing/ink';
import { curve, over } from '../bullet';
import { type Car, type Hull, type SidePen, loft, twin } from '../kit';
import { crMark, spaced } from './cr400bf';

/**
 * The colours of the CR200J with bowed sides. Their waves were read off photographs whose camera was worked out from the
 * windows, lamps and joints of the nose, so that every point of the paint lies on the body where it belongs.
 */

type Line = ReadonlyArray<readonly [d: number, y: number]>;

/** Farther back than any vehicle reaches: where a band ends that runs along the whole of it. */
const END = 180;

/** What is painted: the engine, the control car, or a coach. */
export type Part = 'engine' | 'cab' | 'coach';

export interface Look {
  /** What the sides look like under their windows, doors and joints. */
  ground(pen: SidePen, part: Part): void;
  /** What is laid on the nose from above, in front of the windscreen and beside it. */
  nose(kit: Car, hull: Hull, open: boolean): void;
  /** What is written on an engine or a control car. */
  words(pen: SidePen, part: Part, number: number): void;
  body: string;
  /** The grey round the windscreen and along the roof, and the visor under the glass. */
  hood: string;
  visor: string;
  /** The band with the windows, the raised rims round them, and what is darker than the paint along the foot of an engine. */
  band: string;
  rim: string;
  shade: string;
  /** The signs that tell where a train goes stand over the band, not in it. */
  over?: true;
  /** Its coaches are full of instruments, and one of them carries more of them in an open part of its roof. */
  survey?: true;
  /** What the numbers of its coaches begin with. */
  set: string;
}

const [WHITE, GREEN, GREY, GOLD, INK] = ['#eeece4', '#1f7149', '#586274', '#c39a45', '#26292c'];

/** Points at distances from the front end of a car, for a pen that measures from its rear end. */
export const from = (pen: SidePen) => (points: Line): [number, number][] => points.map(([d, y]) => [pen.width - d, y]);

/** The joint between the cab and the body, down to where the nose opens. On the trains of Laos the colours end at it. */
export const SEAM: Line = [
  [31.65, 22.55], [31.29, 22.41], [29.78, 22.37], [28.52, 22.15], [27.26, 21.77], [25.87, 21.24], [23.96, 20.32], [20.56, 18.53], [16.74, 16.51], [12.73, 14.28], [8.03, 11.59], [9.55, 9.65], [9.45, 5.6],
];

/** The upper edge of the green along the foot of the nose, which rises in a wave and runs out in a thin strip. */
const SWELL = curve(
  [
    [0, 5.4], [0.5, 5.42], [1.5, 5.6], [3.3, 6], [5.65, 6.57], [8.6, 7.31], [11.7, 8.22], [13, 8.6], [15.3, 9.15], [18.8, 9.88], [21.7, 10.22], [24, 10.3], [25.7, 10.15], [28.9, 9.6], [31.6, 9.1],
    [34.8, 8.53], [38.5, 8.06], [41.5, 7.8], [46, 7.74],
  ],
  3,
);
/** The field with the windows of the cab, and the band behind the slanting stroke of white. */
const FRONT = [
  ...curve([[15.12, 14.55], [15.12, 14.85], [15.4, 15.2], [19.8, 17.66], [23.8, 19.45], [26.1, 20.49], [27.7, 21.15], [29.2, 21.69], [30.5, 21.89], [31.6, 21.95], [32.9, 21.91], [35.3, 21.59], [39.48, 20.64]], 3),
  ...curve([[31.1, 16.86], [30.46, 16.95], [28.97, 17.01], [27.5, 16.95], [26, 16.77], [23.46, 16.23], [19.56, 15.33], [15.83, 14.31], [15.4, 14.27], [15.12, 14.55]], 3),
];
const BAND = [
  ...curve([[40.53, 20.39], [42.46, 20.05], [44.37, 19.68], [47.47, 19.28], [51.93, 18.93], [57, 18.81]], 3),
  [END, 18.81], [END, 12.38],
  ...curve([[54, 12.38], [50.6, 12.48], [47.3, 12.88], [44.75, 13.28], [41.5, 14.01], [38.1, 15], [34.8, 15.98], [32.2, 16.68]], 3),
] as const;
/** The line under the band goes on along the nose in two waves. */
const WAVES = [
  [
    ...curve([[12.9, 11.8], [14.07, 12.58], [15.8, 13.26], [19.55, 14.45], [21.9, 14.96], [24.4, 15.36], [26, 15.52], [27.3, 15.55], [29.4, 15.48], [31.5, 15.21], [33.7, 14.77], [36.8, 13.9]], 3),
    ...curve([[36.8, 13.9], [34.3, 14.37], [31.5, 14.75], [29.4, 14.91], [27.3, 14.94], [25.35, 14.87], [22.5, 14.47], [19.5, 13.89], [15.8, 12.83], [14.4, 12.4], [12.9, 11.8]], 3),
  ],
  [
    ...curve([[23.2, 13.73], [24.4, 13.97], [26, 14.22], [27.3, 14.33], [28.75, 14.37], [30.9, 14.26], [32.8, 13.94], [35, 13.45], [38.1, 12.9], [41.5, 12.43], [44.8, 12.11], [47.8, 11.91], [51.8, 11.76], [58, 11.68]], 3),
    [END, 11.68], [END, 10.88],
    ...curve([[56, 10.88], [51.8, 10.9], [47.8, 11], [44.8, 11.23], [41.5, 11.53], [38.1, 12], [35, 12.7], [32.8, 13.25], [30.9, 13.56], [28.8, 13.74], [26, 13.84], [23.2, 13.73]], 3),
  ],
] as const;

/** Half the front edge of the green on the bonnet, seen from above, and the same where the cover is off the coupler. */
const BONNET = curve([[1.2, 0], [1.22, 0.5], [1.3, 1], [1.52, 1.54], [1.82, 2.04], [2.23, 2.6], [2.7, 3.14], [3.42, 3.88], [4.25, 4.52], [5.55, 5.35], [6.71, 6.02], [7.68, 6.46], [10.74, 7.53], [12.65, 7.97]], 3);
const SHORT: Line = [[2.55, 0], [2.62, 1.4], [2.76, 2.66], [2.95, 3.3], ...BONNET.filter(([d]) => d > 3.2)];
/** The corner of it beyond a white stroke beside the windscreen. */
const CORNER = [[14.15, 6.58], [13.05, 8.02], [19.05, 7.57], [17.53, 7.11], [16, 6.78], [14.72, 6.59]] as const;
/** The grey field of a pair of lamps. */
const FIELD = [[7.55, 5.1], [11.73, 6.27], [11.63, 7.5], [11.12, 7.62], [7.8, 6.42]] as const;

/** Half of something that is on both sides of the nose, seen from above. */
const both = (points: Line): Line[] => [-1, 1].map((s) => points.map(([d, a]) => [d, s * a] as const));

/** A line in `n` steps of the same length. */
function evenly(line: Line, n: number): Line {
  const far = [0];
  line.slice(1).forEach(([d, a], i) => far.push(far[i] + Math.hypot(d - line[i][0], a - line[i][1])));
  return Array.from({ length: n + 1 }, (_, k) => {
    const at = (far[far.length - 1] * k) / n;
    const i = Math.max(far.findIndex((v) => v > at - 1e-9), 1);
    const t = (at - far[i - 1]) / (far[i] - far[i - 1]);
    const [[d, a], [d1, a1]] = [line[i - 1], line[i]];
    return [d + (d1 - d) * t, a + (a1 - a) * t] as const;
  });
}

/** Where the paint of the bonnet ends at the foot of the visor. */
const VISOR = evenly([[8.3, 0], [8.34, 0.87], [8.47, 1.9], [8.95, 3.1], [9.56, 4.1], [10.28, 4.95], [11.2, 5.65], [12.08, 6.05], [13.05, 6.36], [13.83, 6.45]], 24);

/** The paint on the bonnet from half its front edge back to the visor, in rows across the nose: joints and a badge lie on it. */
function bonnet(kit: Car, hull: Hull, colour: string, edge: Line): void {
  const front = evenly(edge, VISOR.length - 1);
  const rows = Array.from({ length: 11 }, (_, r) => {
    const half = front.map(([d, a], i) => [d + ((VISOR[i][0] - d) * (10 - r)) / 10, a + ((VISOR[i][1] - a) * (10 - r)) / 10] as const);
    return [...half.slice(1).reverse(), ...half.map(([d, a]) => [d, -a] as const)].map(([d, a]) => hull.crown(d, a, 0.11).toArray());
  });
  kit.add(paint(colour), loft(rows));
}

/** Half the badge of the railway from its middle outwards, as (up, across): an arch like the front of an engine, and the section of a rail. */
const BADGE: Line[] = [
  [
    [0.94, 0], [0.9, 0.29], [0.78, 0.53], [0.6, 0.71], [0.35, 0.82], [0.1, 0.84], [-0.17, 0.78], [-0.4, 0.66], [-0.63, 0.42],
    [-0.85, 0.53], [-0.7, 0.71], [-0.47, 0.88], [-0.22, 1], [0.08, 1.07], [0.35, 1.07], [0.6, 0.98], [0.81, 0.85], [0.97, 0.68], [1.07, 0.49], [1.13, 0.24], [1.24, 0.18], [1.24, 0],
  ],
  [[0.38, 0], [0.38, 0.33], [0.29, 0.38], [0.06, 0.38], [-0.05, 0.12], [-0.17, 0.09], [-0.65, 0.09], [-0.88, 0.11], [-0.98, 0.2], [-1.1, 0.69], [-1.23, 0.69], [-1.23, 0]],
];

/** White with a green band, and a line under it that is red on trains for passengers. */
const green = (line: string, set: string, extra: Partial<Look> = {}): Look => ({
  ground(pen, part) {
    const [L, points] = [pen.width, from(pen)];
    pen.fill(0, L, pen.low, pen.high, WHITE);
    if (part === 'coach') {
      pen.fill(0, L, 12.38, 18.81, GREEN);
      pen.fill(0, L, 10.88, 11.68, line);
      pen.fill(0, L, pen.low, 7.37, GREEN);
      return;
    }
    pen.poly([...points(SWELL), ...(part === 'cab' ? [] : points([[108.5, 7.7]])), [0, part === 'cab' ? 7.37 : 7.4], [0, pen.low], [L, pen.low]], GREEN);
    for (const field of [FRONT, BAND]) pen.poly(points(field), GREEN);
    for (const wave of WAVES) pen.poly(points(wave), line);
  },
  nose(kit, hull, open) {
    bonnet(kit, hull, GREEN, open ? SHORT : BONNET);
    kit.add(paint(GREEN), ...both(CORNER).map((corner) => hull.onTop(corner)));
    kit.add(paint('#77808a'), ...both(FIELD).map((field) => over(hull.onTop(field), 0.1)));
    kit.add(paint(GOLD, 'bare', 0), ...BADGE.map((half) => over(hull.onTop(twin(half.map(([up, a]) => [5.1 + up, a] as const))), 0.1)));
  },
  words(pen, part, number) {
    const at = (d: number): number => pen.width - d;
    if (part === 'cab') {
      crMark(pen, at(51.3), 15.35, '#eeeae0', 0.85);
      return;
    }
    spaced(pen, '复兴号', at(75.2), 20.65, 2.55, 4.9, GOLD);
    crMark(pen, at(109.85), 13.75, '#eeeae0', 0.93);
    pen.text(`FXD3-J${`${number}`.padStart(4, '0')}`, at(55.9), 9.35, 0.95, INK, undefined, 'hei');
    if (number > 9000) spaced(pen, '综合检测列车', at(77.5), 9.6, 1.9, 4.4, INK);
  },
  body: WHITE,
  hood: GREY,
  visor: '#4f5968',
  band: GREEN,
  rim: '#2f8259',
  shade: '#17402c',
  set,
  ...extra,
});

// ---------------------------------------------------------------------------
// The trains of Laos

const [RED, BLUE, BLACK, PALE, NIGHT] = ['#c5413a', '#2b478a', '#2b2f34', '#c3c8ca', '#454b57'];

/** The upper wave from front to rear: the edge of the red under the roof, where it meets the blue, and the foot of the blue. */
const RED_TOP = curve([[31.6, 22.6], [33.7, 23.2], [36.4, 23.65], [39.1, 23.98], [43.3, 24.3], [47.4, 24.47], [51.7, 24.58], [56.1, 24.62], [60, 24.56], [65, 24.48]], 3);
const RED_BLUE = curve(
  [
    [10.1, 12.72], [13.5, 13.47], [17, 14.22], [20.9, 15.08], [23.7, 15.7], [26, 16.23], [28.3, 16.77], [30.8, 17.46], [33.3, 18.38], [35.9, 19.44], [38.6, 20.52], [41.3, 21.48], [44.1, 22.32], [47, 22.97],
    [50, 23.49], [52.9, 23.85], [55.9, 24.02], [59.7, 24.07], [65, 24.06],
  ],
  3,
);
const BLUE_FOOT = curve(
  [
    [0, 5.4], [0.4, 5.5], [1.05, 5.68], [2, 6], [3.2, 6.37], [4.4, 6.73], [5.7, 7.18], [7, 7.6], [9.45, 8.6], [11.85, 9.47], [15.2, 10.62], [18.1, 11.55], [21.2, 12.55], [24.7, 13.72], [28.3, 14.76], [30.8, 15.56],
    [33.3, 16.44], [35.8, 17.4], [38.5, 18.4], [41.2, 19.5], [43.9, 20.5], [46.8, 21.34], [48.8, 21.83], [51.1, 22.22], [52.6, 22.37], [55.5, 22.48], [59.3, 22.53],
  ],
  3,
);
/** In front of the joint the blue goes on round the nose. */
const BLUE_NOSE = curve([[8.03, 11.59], [6.8, 10.62], [5.44, 9.76], [4.35, 9.07], [3.12, 8.33], [2.1, 7.66], [1.4, 7.27], [1, 7.02], [0.6, 6.84], [0.17, 6.63], [0, 6.6]], 2);

/** Under a stripe of white the lower wave: pale grey, a thin blue line, and red down to the foot. */
const PALE_TOP = curve(
  [
    [5.1, 5.36], [9.64, 6.68], [13.56, 7.8], [17.1, 8.86], [19.3, 9.42], [21.5, 10.04], [23.8, 10.66], [26, 11.28], [28.4, 11.94], [30.8, 12.64], [33.3, 13.42], [35.9, 14.25], [38.5, 15.12], [41.1, 15.94], [43.8, 16.75],
    [46.6, 17.58], [49.4, 18.24], [52.2, 18.8], [55.2, 19.14], [59, 19.36], [64, 19.5],
  ],
  3,
);
const PALE_FOOT = curve(
  [
    [5.1, 5.32], [6.8, 5.76], [9.64, 6.53], [13.56, 7.62], [17.1, 8.72], [19.3, 9.27], [21.5, 9.85], [24.9, 10.84], [27.2, 11.47], [29.6, 12.08], [32.1, 12.67], [34.6, 13.18], [37.2, 13.53], [39.8, 13.61], [41.1, 13.58],
    [43.8, 13.34], [46.6, 12.82], [49.4, 12.1], [52.3, 11.28], [55.2, 10.42], [58.1, 9.56], [61.2, 8.7], [64.3, 7.96], [66.5, 7.42],
  ],
  3,
);
const RED_CREST = curve(
  [
    [4, 4.9], [7.2, 5.84], [9.65, 6.37], [13.6, 7.09], [17.1, 8.01], [19.3, 8.42], [21.5, 8.84], [24.9, 9.43], [27.2, 9.95], [29.6, 10.49], [32.1, 11.08], [34.6, 11.64], [37.2, 12.02], [39.8, 12.13], [41.1, 12.12],
    [43.9, 11.97], [46.6, 11.6], [49.4, 11], [52.3, 10.36], [55.2, 9.77], [58.1, 9.06], [61.2, 8.43], [64.3, 7.85], [66.5, 7.42], [72.7, 6.1],
  ],
  3,
);
/** The black band begins in a round point, and the red line under it runs out along its edge. */
const POINT = curve([[64.2, 18.7], [61.1, 18.65], [59, 18.44], [56.6, 18.05], [54.5, 17.42], [52.8, 16.6], [51.95, 16.17], [51.76, 15.8], [52.05, 15.4], [53.1, 14.74], [55.1, 13.97], [57.5, 13.3], [59.6, 13], [61.7, 12.84], [64.2, 12.76]], 3);
const THREAD = curve([[64.2, 12.76], [61.7, 12.84], [59.6, 13], [57.5, 13.3], [56.3, 13.55], [57.2, 13.19], [58.9, 12.8], [60.5, 12.43], [62.3, 12.08], [64.2, 11.96]], 3);

/** The front edge of the dark tongue on the bonnet, and the blade beside it that the lamps are in. */
const TONGUE = curve([[2.55, 0], [2.57, 0.5], [2.75, 1.3], [3.13, 2.12], [3.88, 2.93], [4.95, 3.62], [6.2, 4.17], [7.25, 4.65], [8.85, 5.3], [10.3, 5.79], [12, 6.24], [13.87, 6.55]], 2);
const BLADE = [[14.2, 6.65], [11.83, 7.87], [10.69, 7.56], [9.4, 7.2], [7.5, 6.5], [6.4, 5.88], [5.6, 5.28], [5.1, 4.82], [4.55, 4.25], [5.85, 4.6], [7.27, 5], [9.05, 5.55], [10.9, 6.02], [12.17, 6.3]] as const;

/** An L before the mark of the Chinese trains makes it that of the Laotian ones. */
function lcrMark(pen: SidePen, x: number, y: number, size: number): void {
  const way = pen.far ? -size : size;
  pen.poly([[-7.3, 0.12], [-5.95, 1.6], [-5.25, 1.6], [-6.4, 0.36], [-6.35, 0.22], [-4.9, 0.22], [-5.1, 0], [-7.2, 0]].map(([a, h]) => [x + (a + 1.42) * way, y + h * size] as const), WHITE);
  crMark(pen, x + 1.42 * way, y, WHITE, size);
}

const LAOS: Look = {
  ground(pen, part) {
    const [L, points] = [pen.width, from(pen)];
    pen.fill(0, L, pen.low, pen.high, WHITE);
    if (part === 'coach') {
      for (const [y0, y1, colour] of [[24.06, 24.48, RED], [22.53, 24.06, BLUE], [18.7, 19.5, PALE], [12.76, 18.7, BLACK], [11.96, 12.76, RED]] as const) pen.fill(0, L, y0, y1, colour);
      return;
    }
    pen.poly(points([...SEAM.slice(1, 10).reverse(), ...RED_TOP, [END, 24.48], [END, 24.06], ...[...RED_BLUE].reverse()]), RED);
    pen.poly(points([...RED_BLUE, [END, 24.06], [END, 22.53], ...[...BLUE_FOOT].reverse(), ...[...BLUE_NOSE].reverse()]), BLUE);
    pen.poly(points([...PALE_TOP, [END, 19.5], [END, 12.9], [58.4, 12.95], [62.3, 11.97], [64.2, 11.46], [76.65, 8.88], [90, 6.19], [90, 0], [66.5, 0], ...[...PALE_FOOT].reverse()]), PALE);
    pen.poly(points([...PALE_FOOT, ...RED_CREST.filter(([d]) => d < 66.5).reverse()]), BLUE);
    pen.poly(points([...RED_CREST, [72.7, 0], [4, 0]]), RED);
    pen.poly(points([[END, 18.7], ...POINT, [END, 12.76]]), BLACK);
    pen.poly(points([[END, 12.76], ...THREAD, [END, 11.96]]), RED);
  },
  nose(kit, hull) {
    bonnet(kit, hull, NIGHT, TONGUE);
    kit.add(paint(NIGHT), ...both(BLADE).map((blade) => over(hull.onTop(blade), 0.04)));
  },
  words(pen, part) {
    const at = (d: number): number => pen.width - d;
    // the name in both languages, the Laotian one in front
    const [lao, chinese, mark, y] = part === 'engine' ? [61, 78.2, 108.1, 21.1] : [103.3, 120.3, 151.05, 20.95];
    pen.text('ຂະບວນລ້ານຊ້າງ', at(lao), y, 1.6, BLUE, 12.3, 'latin');
    spaced(pen, '澜沧号', at(chinese), y, 1.75, 2.15, BLUE);
    lcrMark(pen, at(mark), 15, 0.6);
  },
  body: WHITE,
  hood: NIGHT,
  visor: '#383e47',
  band: BLACK,
  rim: '#464c52',
  shade: '#8a2d2a',
  over: true,
  set: '6401',
};

/** By the names of the liveries. */
export const LOOKS: Record<string, Look> = { white: green('#a93840', '1111'), lancang: LAOS, inspection: green('#d9b23f', '9101', { survey: true }) };
