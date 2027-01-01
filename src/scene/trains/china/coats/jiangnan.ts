import { curve } from '../../bullet';
import { BAND, type Brush, EDGE, FLOOR, type Line, fold, silver, skirts } from './brush';
import { FIGURES, figure } from './figures';

/** 润泽江南: waves in the purple that belongs to the poetry of the land south of the river, with sportsmen in pink. */

const PURPLE = '#7d4cb6';
const PINK = '#d8479c';
const LIGHT = '#ee8fd0';
const WHITE = '#ece8e8';

/** Along the nose the purple ends at the edge of its side, and this is how that goes on behind it. */
const CREASE: Line = [...EDGE, [15, 11.2], [20, 12.75], [25, 14], [30, 15.2], [35, 16.35], [40, 17.35], [45, 18.2], [50, 18.85], [55, 19.3], [60, 19.6], [65, 19.8], [70.5, 20.05]];
const EYE = { upper: [[38.7, 15.6], [45, 16.6], [50, 17.3], [55, 17.7], [60, BAND.high]], lower: [[38.7, 15.6], [41, 13.6], [43, 12.4], [45, 11.8], [48, BAND.low]] } as const;
const SWOOSH = { upper: [[31.5, 7], [36, 8.3], [40, 9.6], [44, 10.7], [48, 11.45]], lower: [[31.5, 7], [36, 7.9], [40, 8.8], [44, 9.7], [51.5, 11.45]] } as const;
const SECOND: Line = [[69.5, 17.8], [75, 20.2], [80, 21.3], [86, 21.8], [90, 21.5], [93, 20.5], [97, 17.8]];
const FALL = { upper: [[128, BAND.low], [126, 10.6], [122, 8.8], [118, 7.2], [113.5, FLOOR]], lower: [[135.2, BAND.low], [132, 9.3], [128, 7.2], [125, FLOOR]] } as const;
const FIELD: Line = [[129.5, FLOOR], [134, 8.7], [137.8, 11.5]];
const BOWS = {
  pink: { upper: [[139.3, 17.8], [142, 19.2], [146, 20.3], [149.5, 20.5]], lower: [[142.4, 17.8], [146, 19.7], [149.5, 20.5]] },
  purple: [[143.6, 17.8], [146, 19.4], [150, 20.5], [152, 20.3], [154, 19.4], [155.5, 17.8]],
} as const;

function head(brush: Brush): void {
  const { pen, length: L } = brush;
  const lilac = brush.fading([0, '#7446a4'], [12, '#8d5cc0'], [40, '#9d72c9'], [56, '#c3abd6'], [70, '#d3cbd9']);
  brush.shape([...curve(CREASE, 3), [66, 17.8], [30, 9], [0, pen.low]], lilac);
  brush.shape([[0, pen.low], ...curve(EDGE, 2), [40, 12], [104, 12], [104, pen.low]], brush.fading([0, '#7446a4'], [12, '#8d5cc0'], [42, '#9464c5'], [49, '#7d4cb6'], [62, '#9266c1'], [76, '#ad93cb'], [90, '#c2b5cf'], [104, '#c8c7c1']));
  brush.ribbon(SWOOSH.upper, SWOOSH.lower, brush.fading([31, '#dedbe2'], [51, '#bcbabb']));
  brush.shape(curve(SECOND, 3), brush.fading([69, '#b88fd4'], [84, '#d0c0dc'], [97, '#d6d3d4']));
  brush.ribbon(FALL.upper, FALL.lower, PINK);
  brush.shape([...curve(FIELD, 3), [L, 11.5], [L, FLOOR]], PURPLE);
  brush.ribbon(BOWS.pink.upper, BOWS.pink.lower, PINK);
  brush.shape(curve(BOWS.purple, 3), PURPLE);
  brush.shape([...curve(EYE.upper, 3), [L, BAND.high], [L, BAND.low], ...curve(EYE.lower, 3).reverse()], BAND.colour);
  fold(brush, brush.fading([25, '#9868c9'], [40, '#a37bce'], [52, '#7d4cb6'], [63, '#9266c1']));
  skirts(brush, true);
}

/** Below the windows of the other cars, front first: a wave, a splinter, a broad field and a smaller one. */
const WAVES = {
  pink: [[23.8, FLOOR], [26, 7.4], [28, 8.64], [30, 9.36], [32, 9.32], [34, 8.68], [36, 7.44], [38, 6.76], [40, 6.92], [42, 7.4], [44, 8.36], [46, 9.92], [48, 11.12], [49.3, 11.42], [52, 10.48], [53, 9], [53.6, FLOOR]],
  splinter: { upper: [[51.3, 10.9], [54, 9.92], [56, 8.32], [57.6, FLOOR]], lower: [[51.3, 10.9], [53, 9.7], [54, 8.04], [54.6, FLOOR]] },
  field: { upper: [[56.5, 7.75], [60, 8.12], [64, 9.32], [68, 11.04], [69, 11.5]], end: [[103.7, 11.5], [106, 9.2], [108, 6.92], [109, FLOOR]], lower: [[56.5, 7.75], [58, 7.08], [60.3, FLOOR]] },
  last: {
    front: [[109.8, FLOOR], [108.7, 11.5]],
    upper: [[110.9, 11.5], [112, 9.92], [115, 8.5], [118, 9.48], [120.6, 11.5]],
    rear: [[130, 11.5], [132, 9.48], [134, 8.84], [136, 9.44], [138, 10.08], [140, 10.04], [142.2, 9.5]],
    lower: [[142.2, 9.5], [140, 9.48], [138, 8.56], [136, 7.16], [133.5, 6.45], [130, 7.8], [127, 8.6], [124, 7.84], [121, FLOOR]],
  },
  over: [[83, 17.8], [86, 18.84], [90, 19.72], [94, 20], [98, 19.24], [100.6, 17.8]],
} as const;

function waves(brush: Brush): void {
  const { pen, length: L } = brush;
  brush.shape(curve(WAVES.pink, 2), PINK);
  brush.ribbon(WAVES.splinter.upper, WAVES.splinter.lower, PURPLE);
  brush.shape([...curve(WAVES.field.upper, 2), ...curve(WAVES.field.end, 2), ...curve(WAVES.field.lower, 2).reverse()], PURPLE);
  brush.shape([...WAVES.last.front, ...curve(WAVES.last.upper, 2), ...curve(WAVES.last.rear, 2), ...curve(WAVES.last.lower, 2)], PURPLE);
  brush.shape(curve(WAVES.over, 3), PURPLE);
  pen.fill(0, L, BAND.low, BAND.high, BAND.colour);
  skirts(brush, false);
}

/** Who stands behind the first door of each car, where, and who is on the purple of it. */
const TEAM = {
  cab: { who: FIGURES.racket, d: 97.6, y: 10.7, small: FIGURES.boat, at: 164.8 },
  mid: { who: FIGURES.runner, d: 20.6, y: 6.25, small: FIGURES.desk, at: 82.4 },
  pan: { who: FIGURES.hoop, d: 19.6, y: 18.8, small: FIGURES.boat, at: 83.9 },
  four: { who: FIGURES.two, d: 17.4, y: 18.8, small: FIGURES.desk, at: 82.9 },
  bar: { who: FIGURES.jumper, d: 12.4, y: 22.7, small: FIGURES.desk, at: 82.9 },
} as const;

export function jiangnan(brush: Brush, kind: string): void {
  silver(brush);
  if (kind === 'cab') head(brush);
  else waves(brush);
}

/** The figures go over the windows as well. */
export function sportsmen({ pen, length: L }: Brush, kind: string): void {
  const { who, d, y, small, at } = TEAM[kind as keyof typeof TEAM];
  figure(pen, who, L - d, y, LIGHT, 0.42);
  pen.quiet(L - d - 13.5, L - d + 13.5, 6.2, 21.8);
  figure(pen, small, L - at, 11.25, WHITE, 0.17);
  pen.quiet(L - at - 4, L - at + 4, 6.8, 11.4);
}
