import { shade } from '../../../../drawing/build';
import { FacePen, SidePen } from '../../../kit';
import { type Point, type Spot, smooth } from '../../kit/papered';
import { GUTTER, REAR, above, ahead, snapped } from './acela-shape';

/**
 * What is painted on the power car of an Acela: silver, with blue that runs back from the lamps and up to the roof, a dark cab, and a red line over
 * the skirts. Every edge is where two or more photographs see it. The names and the leaf that stood on it are left out.
 */

export const SILVER = '#b7bec2';
export const BLUE = '#2f6aa6';
export const RED = '#c0403c';
export const SKIRT = '#46535b';
const CAB = '#3f5160';
const GLOSS = '#2b3338';
const BLACK = '#262d32';
const GUTTER_RAIL = '#d6dadb';
const FRAME = '#97a2a8';
const [SEAM, FINE] = ['rgba(38, 42, 46, 0.55)', 'rgba(38, 42, 46, 0.32)'];

/** How far the drawings reach: the nose from the middle to either side and up its slope, and a side backwards from before the tip and up. */
export const NOSE = { broad: 9.95, low: 1, high: 38 };
export const FLANK = { front: -2.2, low: 1.6, high: 26 };

// ---------------------------------------------------------------------------
// Lines on the skin as (d, a, height), those of the right half from the middle on

/** The silver ends here, and the blue at the frame of the windscreen and at the cab. */
const LOW: Spot[] = [[1.98, 0, 12.22], [2.05, 1.2, 12.28], [2.25, 2.3, 12.38], [2.6, 3.4, 12.62], [3.05, 4.4, 12.92], [3.7, 5.2, 13.25], [4.5, 5.95, 13.6], [5.3, 6.5, 13.9], [6.5, 7.05, 14.25], [8.2, 7.65, 14.9], [9.6, 7.93, 15.4], [11.5, 8.2, 16], [13.7, 8.42, 16.9], [15.6, 8.58, 17.5], [17.8, 8.8, 18.3], [20.3, 9.05, 19.4], [22.2, 9.18, 20.3], [24.2, 9.23, 20.95], [26.2, 9.15, 21.3], [28.3, 8.9, 22]];
const DARK: Spot[] = [[7.05, 0, 16.7], [7.2, 3, 16.7], [7.7, 5.55, 16.7], [8.1, 6.2, 16.77], [9, 6.95, 16.9], [10.2, 7.5, 17.05], [11.2, 7.85, 17.15], [12.7, 8.08, 17.4], [14.1, 8.35, 17.6], [16.2, 8.6, 18.2], [18.4, 8.83, 18.85], [20.4, 9.02, 19.75], [22.2, 9.11, 20.65], [24.3, 8.95, 21.5], [26.2, 8.6, 22.1]];
/** The joint at which the cab ends, from there up. */
const JOINT: Spot[] = [[26.65, 8.84, 22.1], [27.35, 8.05, 23.7], [28.1, 6.2, 25.7]];
/** The upper edge of the glossy patch round the windows of the cab, which lies on the dark line. */
const PATCH: Spot[] = [[9.5, 6.75, 17.1], [11.7, 6.75, 18.4], [13.9, 6.8, 19.9], [15.6, 6.95, 21.1], [17.5, 7, 22], [19.8, 7.2, 22.85], [22, 7.4, 23.5], [24, 7.5, 23.85], [25.6, 7.55, 23.8], [26.4, 7.75, 23.3], [26.2, 8.1, 22.6]];
const RED_LINE: Spot[] = [[-1.55, 0, 4.64], [-1.5, 1, 4.65], [-1.2, 3.85, 4.74], [-0.15, 5.2, 4.9], [0.95, 5.8, 4.99], [2.7, 6.4, 5.2], [4.2, 6.8, 5.42], [5.9, 7.3, 5.7], [7.3, 7.65, 5.85], [9.7, 8.27, 6.2], [11.1, 8.5, 6.33], [13.2, 8.86, 6.54], [15.4, 9, 6.68], [18, 9.07, 6.78], [20.5, 9.12, 6.82]];

/** Joints between the panels: under the windscreen, down the sides of the front and under its lamps, round the hood over the coupler, and behind the crease beside that. */
const UNDER_SCREEN: Spot[] = [[6.3, 0, 16.16], [6.3, 1.5, 16.12], [6.5, 4.4, 16.15], [7.05, 5.7, 16.2], [7.77, 6.6, 16.3], [8.9, 7.15, 16.5], [10.3, 7.58, 16.95], [11.3, 7.8, 17.2]];
const PANEL: Spot[] = [[7.05, 5.6, 16.2], [6, 5.5, 15.2], [4.7, 5.37, 14.05], [3, 5.32, 12.5], [1.36, 5.29, 10.95]];
const UNDER_LAMPS: Spot[] = [[3.7, 0, 13.83], [3.95, 3, 13.92], [4.64, 5.36, 13.95]];
const HOOD: Spot[] = [[0.7, 0, 11.18], [0.75, 1.4, 11.18], [1.1, 3.8, 11.15], [1.42, 4.9, 11.15], [1.36, 5.29, 10.95]];
const HOOD_SIDE: Spot[] = [[1.36, 5.29, 10.95], [1.2, 5.78, 10.25], [1.12, 6.1, 9.4], [1.15, 6.28, 8.5], [1.15, 6.36, 7.8], [1.12, 6.4, 7.16], [1, 6.25, 6.05], [0.95, 5.85, 4.99], [1, 5.17, 3.5], [0.85, 4.5, 2.4]];
const CREASE: Spot[] = [[1.36, 5.29, 10.95], [1.5, 5.75, 10.7], [1.66, 6.2, 10.1], [1.73, 6.47, 9.3], [1.7, 6.57, 8.55], [1.5, 6.55, 7.8], [1.12, 6.4, 7.16]];

/** The four lamps, as (a, height) seen from ahead: those outside are red, those inside white. */
export const LAMPS = { tail: [3.64, 14.74], head: [1.245, 14.73], ring: 0.8, glass: 0.6 } as const;

const turned = (line: readonly Spot[], s: number): Spot[] => line.map(([d, a, h]) => [d, s * a, h]);
const across = (line: readonly Spot[]): Spot[] => [...turned(line.slice(1), -1).reverse(), ...line];

/** A drawing on which such lines come out: the nose as it is seen from ahead and from above at once, or a side seen square on. */
interface Sheet {
  pen: FacePen | SidePen;
  at(spot: Spot): Point;
  isNose: boolean;
}

/** Everything over a line that crosses the nose from the one side to the other, or under it. */
function part({ pen, at, isNose }: Sheet, line: readonly Spot[], color: string, under = false, rest: readonly Spot[] = []): void {
  const right = smooth(line.map(at)).concat(rest.map(at));
  const points = isNose ? [...right.slice(1).map(([a, v]): Point => [-a, v]).reverse(), ...right] : right;
  const [first, last] = [points[0], points[points.length - 1]];
  // on to the edge of the sheet: on a side the line ends at the cab, or runs on to the rear
  const [from, to] = isNose ? [NOSE.broad, -NOSE.broad] : [REAR - FLANK.front, under ? 0 : last[0]];
  const end = under ? pen.low : pen.high;
  pen.poly([[from, end], [from, first[1]], ...points, [to, last[1]], [to, end]], color);
}

function trace({ pen, at, isNose }: Sheet, line: readonly Spot[], width: number, color: string, cross = false): void {
  if (isNose && cross) pen.line(smooth(across(line).map(at)), width, color);
  else for (const s of isNose ? [1, -1] : [1]) pen.line(smooth(turned(line, s).map(at)), width, color);
}

/** All that both the nose and the sides show. */
function coats(sheet: Sheet): void {
  const { pen, at, isNose } = sheet;
  const reach = isNose ? NOSE.broad : 0;
  pen.fill(-reach, isNose ? reach : pen.width, pen.low, pen.high, SILVER);
  part(sheet, LOW, BLUE);
  part(sheet, DARK, CAB, false, JOINT);
  for (const s of isNose ? [1, -1] : [1]) pen.poly([...smooth(turned(PATCH, s).map(at)), ...smooth(turned(DARK.slice(4), s).map(at)).reverse()], GLOSS);
  part(sheet, RED_LINE, SKIRT, true);
  // the line is as thick wherever the skin turns
  const edge = (by: number): Point[] => (isNose ? across(RED_LINE) : [...RED_LINE, [REAR - 2, 9.3, 6.82] as Spot]).map(([d, a, h]) => at([d, a, h + by]));
  pen.poly([...smooth(edge(0.16)), ...smooth(edge(-0.16)).reverse()], RED);
  for (const line of [UNDER_SCREEN, UNDER_LAMPS]) trace(sheet, line, 0.08, SEAM, true);
  trace(sheet, PANEL, 0.09, SEAM);
  trace(sheet, CREASE, 0.07, FINE);
  trace(sheet, HOOD, 0.13, SEAM, true);
  trace(sheet, HOOD_SIDE, 0.13, SEAM);
}

/** The nose with the windscreen, seen along a line half way between ahead and above: up the sheet runs what lies further back or higher. */
export function face(number: string): HTMLCanvasElement {
  const pen = new FacePen(NOSE.broad, NOSE.low, NOSE.high, 20);
  const at = (spot: Spot): Point => {
    const [d, a, h] = snapped(spot);
    return [-a, 0.6 * d + 0.8 * h];
  };
  coats({ pen, at, isNose: true });
  const level = (h: number, a0: number, a1: number): Point[] => Array.from({ length: 9 }, (_, i) => at(ahead(a0 + ((a1 - a0) * i) / 8, h)));
  // the frame of the windscreen, and the pane on either side of its post
  pen.poly([...level(16.72, -5.55, 5.55), ...level(21.62, 6.02, -6.02)], BLACK);
  for (const s of [1, -1]) {
    pen.glazed([...level(16.95, s * 0.5, s * 5.1), ...level(21.25, s * 5.55, s * 0.5)], FRAME, 0.09);
    for (const [a, h] of [LAMPS.head, LAMPS.tail]) {
      const [x, y] = at(ahead(s * a, h));
      pen.disc(x, y, LAMPS.ring, shade(BLUE, 0.62));
      pen.disc(x, y, LAMPS.glass, '#87939a');
    }
  }
  // a hatch in the roof of the cab, and the number before it
  pen.line([at(above(24.6, 2.2)), at(above(20.1, 2.2)), at(above(20.1, 0)), at(above(20.1, -2.2)), at(above(24.6, -2.2))], 0.08, SEAM);
  pen.text(number, 0.2, 28.35, 3.45, '#e6e4da', 3.6, 'gill');
  return pen.canvas;
}

/** Slats that stand upright, behind which the electrical gear is cooled. */
function slats(pen: SidePen, d0: number, d1: number, h0: number, h1: number): void {
  pen.fill(REAR - d1, REAR - d0, h0, h1, '#4a5257');
  for (let d = d0 + 0.3; d < d1 - 0.2; d += 0.62) pen.fill(REAR - d - 0.32, REAR - d, h0 + 0.12, h1 - 0.12, '#788085');
  pen.quiet(REAR - d1 + 0.15, REAR - d0 - 0.15, h0 + 0.15, h1 - 0.15);
}

/** One side, whose drawing begins at the rear end. */
export function flank(pen: SidePen, number: string): void {
  const x = (d: number): number => REAR - d;
  const line = (points: readonly Point[], width = 0.1, color = SEAM): void => pen.line(points.map(([d, h]) => [x(d), h]), width, color);
  const area = (d0: number, d1: number, h0: number, h1: number, color: string, r = 0): void => pen.round(x(d1), x(d0), h0, h1, r, color);
  coats({ pen, at: (spot) => { const [d, , h] = snapped(spot); return [x(d), h]; }, isNose: false });

  // the hatch on the nose, the joint before it, and one lock
  line([[9.72, 12.62], [14.1, 13.62], [14.26, 13.48], [14.24, 8.98], [14, 8.84], [9.78, 8.56]]);
  line([[10.95, 17.15], [9.86, 15.28], [9.72, 12.6], [9.75, 8.54], [9.79, 6.4]]);
  pen.disc(x(10.46), 10.66, 0.27, shade(SILVER, 0.6));
  for (const d of [7.6, 10.5]) line([[d, 5.8], [d, 2.4]], 0.09);
  area(21.05, 21.5, 15.45, 15.95, shade(SILVER, 0.72));

  // the windows of the cab
  for (const pane of [[[17.68, 21.4], [20.5, 21.42], [20.45, 19.85], [16.42, 18.33], [16.3, 20.36]], [[15.9, 19.4], [13.68, 18.66], [12.75, 17.6], [15.95, 18.2]]] as Point[][]) {
    pen.glazed(pane.map(([d, h]) => [x(d), h]), FRAME, 0.14);
  }
  line([[26.25, 6.9], [26.25, GUTTER]], 0.12);

  // the door in its recess: a gutter over it, the slots with the rails on either side, holes for the feet
  area(29.95, 33.45, 7.4, 20, shade(SILVER, 0.94));
  line([[30.1, 7.4], [30.1, 19.6], [30.45, 19.95], [32.95, 19.95], [33.3, 19.6], [33.3, 7.4]], 0.13);
  line([[28.5, 20.45], [34.6, 20.45]], 0.18, shade(SILVER, 0.62));
  for (const d of [29.07, 34.22]) {
    area(d - 0.58, d + 0.58, 9.7, 17.2, shade(SILVER, 0.55), 0.4);
    line([[d, 10.3], [d, 16.6]], 0.34, '#dcdfdd');
    pen.quiet(x(d + 0.5), x(d - 0.5), 10, 16.9);
  }
  for (const [h0, h1] of [[14.6, 16.1], [9.85, 11.1]]) area(30.7, 31.9, h0, h1, shade(SILVER, 0.66), 0.3);
  area(30, 32.4, 5.75, 6.6, '#2f3a41');
  line([[30.1, 9], [33.3, 9]], 0.1, FINE);

  // the long grating, and the joints of the panels below it and behind
  slats(pen, 36.2, 94.5, 12.1, 20.4);
  pen.seam(x(94.6), x(36.1), 12, 20.5, SEAM, 0.12);
  for (const d of [35.6, 55.6, 75.5, 94.9]) line([[d, 6.95], [d, 12]], 0.09, FINE);
  for (const d of [113.4, 125]) line([[d, 6.95], [d, GUTTER - 0.4]], 0.09, FINE);
  pen.seam(x(123.2), x(121.8), 14.1, 16, FINE, 0.09);
  area(100.5, 106.7, 7.05, 8.3, shade(SILVER, 0.8), 0.2);
  pen.text(number, x(44.45), 9.55, 3.95, '#3b464e', 8.6, 'gill');
  pen.text('F', x(38.7), 8.8, 1.95, '#3b464e', undefined, 'gill');

  // the rail in which the roof ends, and slots in the skirt between the trucks
  area(26.35, 126.5, 20.78, GUTTER, GUTTER_RAIL);
  pen.quiet(x(126.4), x(26.4), 20.6, GUTTER);
  for (const d of [49, 56.5, 64, 71.5, 79]) line([[d, 6.6], [d, 2.9]], 0.09, FINE);
}

// ---------------------------------------------------------------------------
// The slopes of the roof, as (d, height)

/** They begin behind the cab. */
export const SLOPE = { front: 28, high: 25.4 };
/** The blue of the cab runs back over them in a long wave, and lies above this line. */
const WAVE: Point[] = [[26.4, 21.5], [28.3, 22], [30.5, 22.77], [32.6, 23.53], [34.8, 24.12], [38, 24.39], [42, 24.38], [57, 24.38], [64, 24.47], [70.8, 24.67], [77, 24.65], [82.4, 24.55], [85.9, 24.2], [89.4, 23.8], [93, 23.5], [97, 23.3], [101, 23.1], [105, 23.08], [109, 23.25], [112, 23.65], [115, 24], [117.8, 24.7], [121, 25.4]];

/** The left slope has a large grating beside the raised cover of the roof, the right one four small ones. */
export function slope(pen: SidePen): void {
  const x = (d: number): number => REAR - d;
  pen.fill(0, pen.width, pen.low, pen.high, '#a3aeb5');
  pen.poly([...smooth(WAVE).map(([d, h]): Point => [x(d), h]), [x(SLOPE.front - 2), pen.high]], BLUE);
  const joint = (d: number, h0 = pen.low, h1 = pen.high): void => pen.line([[x(d), h0], [x(d), h1]], 0.09, FINE);
  for (const d of [40.6, 113.2]) joint(d);
  for (const d of [48.65, 59.6, 70.8, 82, 99.3]) joint(d, pen.low, pen.far ? 22.9 : pen.high);
  pen.line([[0, 21.75], [pen.width, 21.75]], 0.08, FINE);
  if (pen.far) {
    pen.poly([[x(48), 25.4], [x(81.5), 25.4], [x(82.4), 22.9], [x(48.8), 22.9]], '#2f373c');
    for (let d = 49.4; d < 82; d += 1.1) pen.line([[x(d), 22.95], [x(d - 0.4), 25.4]], 0.14, '#66727a');
    for (const h of [23.5, 24.1, 24.7]) pen.line([[x(82.1), h], [x(48.5), h]], 0.1, '#66727a');
    pen.quiet(x(82), x(48.6), 23, 25.3);
    pen.fill(x(30.4), x(28.3), 22.8, 24.25, '#2f373c');
  } else {
    for (const [d0, d1] of [[42.2, 44], [45, 46.7], [50.2, 53.1], [54.6, 57.5]]) pen.fill(x(d1), x(d0), 23.47, 24.3, '#38454d');
  }
}
