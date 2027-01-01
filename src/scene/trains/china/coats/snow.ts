import { curve } from '../../bullet';
import { BAND, type Brush, EDGE, FLOOR, type Line, fold, silver, skirts } from './brush';

/** 瑞雪迎春: snow over the blue nose, twelve flakes on either side of it, and skiers and skaters along the cars. */

const [DEEP, BLUE, PALE, ICE] = ['#2a58b8', '#3a82d0', '#9cc3d8', '#8cbaf0'];
const WHITE = '#eceae6';

const CREASE: Line = [...EDGE, [15, 11.1], [20, 12.65], [25, 14.05], [30, 15.25], [35, 16.4], [40, 17.4], [45, 18.2], [50, 18.75], [55, 19.2], [60, 19.5], [65, 19.7], [72, 19.95], [80, 20.15], [104, 20.3]];
const EYE = { upper: [[41.1, 15.7], [45, 16.35], [50, 16.9], [56, 17.35], [62, 17.65], [70, BAND.high]], lower: [[41.1, 15.7], [44.7, 12.5], [47, 11.8], [50, BAND.low]] } as const;
/** What the wind blows over it. */
const DRIFTS: Line[] = [
  [[20.5, 9.3], [25, 8.9], [29.5, 8.8], [34, 9.4], [40, 10], [46, 10.4], [52, 10.7], [60, 11], [84, 11.05]],
  [[15.5, 5.1], [20, 6], [25, 7.4], [30, 9], [35, 10], [40, 11], [45, 11.6], [48, 11.55], [52, 10.8], [56, 9.4], [60, 7.9], [64, 6.95], [68, 6.7], [74, 6.55], [83, 6.5]],
  [[20.5, 9.4], [26, 9.9], [31, 10.7], [36, 11.4], [42, 11.75], [47, 11.55], [52, 10.6], [56, 9.1], [60, 7.6], [63, 7], [68, 7.05], [74, 7.6]],
];
/** The flakes: where, how large, how far turned and in which colour. */
const FLAKES: readonly (readonly [d: number, y: number, r: number, turn: number, colour: string])[] = [
  [17.3, 8.6, 3.6, 8, '#dfe6ec'], [28, 9.7, 3.5, 20, '#86ade0'], [23.1, 6.9, 2.5, 10, WHITE], [7.9, 6.9, 2.3, 5, '#5f92d6'], [22, 11.8, 1.9, 18, WHITE], [39.8, 14.5, 1.9, 25, WHITE],
  [32.1, 10, 1.4, 0, WHITE], [12, 6.5, 1.15, 12, '#5f92d6'], [38.1, 9.8, 1.1, 5, WHITE], [12.2, 9.8, 1, 0, '#c3d3e8'], [15.2, 4.2, 0.9, 10, '#c3d3e8'], [35.2, 8.3, 0.5, 0, '#a9c2e4'],
];

function flake({ pen, length: L }: Brush, [d, y, r, turn, colour]: (typeof FLAKES)[number]): void {
  const on = (from: number, way: number): [number, number] => [L - d + r * from * Math.cos(way), y + r * from * Math.sin(way)];
  const wide = Math.max(0.12 * r, 0.13);
  const ring: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const way = ((turn + 60 * i) * Math.PI) / 180;
    pen.line([on(0, way), on(1, way)], wide, colour);
    // two pairs of twigs on every arm; the inner ones meet those of the next arm
    const twig = (at: number, long: number): void => {
      const [x, h] = on(at, way);
      const ends = [-1, 1].map((s): [number, number] => [x + r * long * Math.cos(way + (s * Math.PI) / 3.2), h + r * long * Math.sin(way + (s * Math.PI) / 3.2)]);
      pen.line([ends[0], [x, h], ends[1]], wide * 0.85, colour);
    };
    twig(0.62, 0.32);
    if (r > 1) twig(0.8, 0.2);
    ring.push(on(0.36, way + Math.PI / 6));
  }
  pen.line([...ring, ring[0], ring[1]], wide * 0.85, colour);
}

/** Below the windows of the cars: the edge of the blue, and three tracks through it. */
const SLOPE: Line = [[12.2, 11.5], [12.6, 10.1], [14, 8.5], [16, 7.1], [18.8, FLOOR]];
const TRACKS: Line[] = [
  [[13, 10.5], [16, 10.7], [19.2, 10.7], [21.6, 10.2], [24, 9.5], [26.8, 8.4], [30, 7.2], [33.2, 6.1]],
  [[15.6, 8.1], [19.2, 9], [24, 9.8], [28, 10.4], [32, 10.9], [36.8, 11.2], [42.4, 11.2], [46.4, 10.8], [52, 10], [60, 8.8], [68, 7.5], [75.6, 6.1]],
  [[25.4, 11.4], [27.2, 10.5], [29.6, 9.1], [32.8, 7.7], [36, 6.6], [38, 6.1]],
];
/** Two skiers, a skater, a stick and the player who holds it, and what of them is above the windows. */
const SPORTS: Line[] = [
  [[80.9, 10.13], [81.65, 10.9], [82.65, 11.2], [84.6, 11.45], [84.6, 10.57], [83.7, 10.1], [84.4, 9.6], [83.7, 8.83], [83.1, 8.26], [81.9, 8.2], [80.6, 8.75], [82, 9.1]],
  [[88.1, 10.65], [89.2, 11.2], [90.5, 10.9], [91.1, 10.04], [90.5, 9.26], [90.3, 8.4], [90.8, 7.4], [89.6, 8.4], [88.5, 9.6]],
  [[93.6, 9.43], [95.7, 9.17], [98.1, 9.48], [99.8, 9.6], [100.3, 10.2], [102, 10.9], [104, 11.5], [111.3, 11.5], [110.7, 10.8], [109.4, 10.13], [108.1, 9.35], [108.7, 8.6], [109.8, 8.1], [113.7, 7.65], [117.2, 7.65], [118.2, 7.2], [117.65, 6.65], [113.7, 6.8], [110.3, 7.2], [108.1, 7.4], [108, 6.74], [106.3, 6.74], [102.4, 7.5], [98.5, 8.4]],
  [[112.9, 10.35], [113.1, 11.5], [114.8, 11.5], [114.7, 10.35], [113.7, 9.9]],
  [[126.6, 11.5], [129, 11.5], [128.9, 10.57], [128.1, 10.2], [126.9, 10.2]],
  [[130, 11.5], [130, 10.1], [131.1, 9.04], [132.9, 8.48], [134.2, 7.96], [135.9, 7.3], [138.1, 7.17], [140.5, 6.5], [140.6, 7.5], [143.3, 7.43], [146.8, 6.5], [147.1, 7.96], [145.5, 8.17], [144.4, 8.4], [143.3, 9.26], [141.6, 10.2], [139.8, 10.57], [138.1, 11.5]],
  [[107.65, 17.8], [109.8, 18.5], [111.8, 19.04], [113.7, 20.2], [115.5, 20.5], [116.35, 20.1], [114.8, 17.8]],
  [[128.9, 17.8], [129.5, 19.04], [130.6, 20.1], [132.3, 20.8], [133.5, 20.57], [133.2, 19.5], [134.1, 19.2], [137.1, 19.2], [139.1, 19.3], [139.7, 18.8], [139.1, 17.8]],
];
const STICKS: readonly (readonly [Line, number])[] = [
  [[[78.3, 9.35], [81.35, 9.78]], 0.16],
  [[[79.7, 9], [85.9, 6.1]], 0.24],
  [[[83.2, 8.1], [86.3, 7.2]], 0.24],
  [[[91.1, 9.9], [93.1, 10.1]], 0.16],
  [[[87.2, 6.57], [93.96, 7.87]], 0.24],
  [[[109, 10], [113.1, 10.57]], 0.45],
  [[[120.3, 7.5], [126.8, 10.35]], 0.36],
];
const SLIT: Line = [[102, 8.96], [104.2, 10.1], [106.8, 10.8], [107.7, 11.1], [107.4, 10.35], [105, 9.6]];

/** They are the same on every car, on the one with the nose a little further back. */
function sports(brush: Brush, back = 0): void {
  const on = (points: Line): Line => points.map(([d, y]) => [d + back, y] as const);
  for (const one of SPORTS) brush.shape(on(one), ICE);
  for (const [stick, wide] of STICKS) brush.line(on(stick), wide, ICE);
  brush.shape(on(SLIT), '#c8c7c1');
}

export function snow(brush: Brush, kind: string): void {
  const { pen, length: L } = brush;
  silver(brush);
  if (kind !== 'cab') {
    brush.shape([...curve(SLOPE, 3), [70, FLOOR], [70, 11.5]], brush.fading([12, DEEP], [25, '#2f68c2'], [40, '#5b9ad4'], [55, '#a5c1ce'], [70, '#c8c7c1']));
    for (const track of TRACKS) brush.line(curve(track, 3), 0.32, WHITE);
    pen.quiet(L - 76, L - 12.8, 6.2, 11.4);
    sports(brush);
    pen.fill(0, L, BAND.low, BAND.high, BAND.colour);
    return skirts(brush, false);
  }
  brush.shape([...curve(CREASE, 3), [104, pen.low], [0, pen.low]], brush.fading([0, '#274ba4'], [18, DEEP], [40, BLUE], [54, '#4590d4'], [70, '#6eaeda'], [84, PALE], [104, '#cbccc8']));
  sports(brush, 26.1);
  brush.shape([...curve(EYE.upper, 3), [L, BAND.high], [L, BAND.low], ...curve(EYE.lower, 3).reverse()], BAND.colour);
  fold(brush, brush.fading([25, DEEP], [38, '#4a92de'], [63, '#5da2d8']));
  for (const one of FLAKES) flake(brush, one);
  for (const drift of DRIFTS) brush.line(curve(drift, 3), 0.28, WHITE);
  pen.quiet(L - 43, L - 4, 3, 17);
  pen.quiet(L - 85, L - 43, 6.2, 12);
  skirts(brush, true);
}
