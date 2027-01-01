import { shade } from '../../../../drawing/build';
import { FacePen, GASKET, SidePen, rounded } from '../../../kit';
import { type Point, smooth } from '../../kit/papered';

/**
 * What is painted on an F7: a red head whose colour is drawn out along the silver sides, between lines of yellow and black, and an oval of yellow
 * on the nose. All edges are measured on 347C, those on the roof on 300 as it looked in 1967. Of the names there are only the numbers.
 */

export const RED = '#c4332e';
export const YELLOW = '#e8b73c';
export const BLACK = '#23262a';
export const SILVER = '#c2c5c2';
/** The stainless steel between the stripes, which is not painted. */
const STEEL = '#cbcdc8';
const [SEAM, SHADOW] = ['rgba(38, 42, 46, 0.55)', 'rgba(38, 42, 46, 0.3)'];

/** The drawings reach this far from the middle to either side, from the foot of the skin to the top of the front, and that high up the sides. */
export const REACH = { broad: 9.8, low: 7.4, high: 27, side: 24.8 };

/** A line that is the same on both sides, given from the middle to the right, or to it. */
const across = (right: readonly Point[]): Point[] => {
  const left = right.map(([a, h]): Point => [-a, h]).reverse();
  return right[0][0] ? [...right, ...left.slice(1)] : [...left, ...right.slice(1)];
};
const twice = (draw: (s: 1 | -1) => void): void => { draw(1); draw(-1); };
const turned = (points: readonly Point[], s: number): Point[] => points.map(([a, h]) => [s * a, h]);

// ---------------------------------------------------------------------------
// The nose, as (a, height) from its middle to the side

/** Half the width of the yellow band up the middle, which is as wide as the door in it. */
export const BAND = 2.29;
/** The oval: the outer and the inner edge of the black line round it, above and below. */
const OVAL = {
  over: [[0, 15.27], [2.32, 15.25], [2.87, 15.22], [3.68, 15.11], [4.39, 14.96], [5.02, 14.8], [5.44, 14.62], [5.98, 14.33], [6.3, 14.1], [6.55, 13.9], [6.83, 13.68], [7.07, 13.55], [7.8, 13.53], [9.8, 13.53]],
  above: [[0, 14.97], [2.31, 14.95], [2.86, 14.92], [3.87, 14.82], [4.74, 14.61], [5.43, 14.36], [5.9, 14.1], [6.25, 13.88], [6.55, 13.62], [6.82, 13.38], [6.97, 13.26], [7.79, 13.24], [9.8, 13.24]],
  below: [[9.8, 11.8], [7.71, 11.82], [6.96, 11.81], [6.66, 11.52], [6.4, 11.21], [6.04, 10.97], [5.35, 10.71], [4.6, 10.51], [3.89, 10.38], [3.2, 10.29], [2.33, 10.21], [0, 10.18]],
  under: [[9.8, 11.53], [7.68, 11.55], [7.09, 11.54], [6.9, 11.42], [6.69, 11.14], [6.43, 10.88], [6, 10.62], [5.22, 10.34], [4.54, 10.16], [3.68, 10.02], [2.95, 9.96], [2.3, 9.93], [0, 9.9]],
} satisfies Record<string, Point[]>;
/** The red eyes in it, above and below where the name stood: the outer edges of their black lines, and what is red. */
const EYES: { line: Point[]; red: Point[] }[] = [
  {
    line: [[3.29, 14.06], [3.27, 13.57], [3.42, 13.34], [4.33, 13.31], [5.72, 13.3], [5.94, 13.4], [5.84, 13.52], [5.4, 13.71], [4.87, 13.87], [3.84, 14.09], [3.44, 14.18]],
    red: [[3.48, 13.93], [3.47, 13.6], [3.54, 13.49], [4.4, 13.47], [5.5, 13.45], [5.3, 13.55], [4.8, 13.7], [3.8, 13.94], [3.58, 13.99]],
  },
  {
    line: [[6, 11.78], [5.88, 11.87], [4.79, 11.86], [3.46, 11.85], [3.31, 11.74], [3.3, 11.06], [3.42, 10.94], [3.67, 10.94], [4.38, 11.08], [5.29, 11.35], [5.74, 11.57]],
    red: [[5.6, 11.69], [4.79, 11.69], [3.56, 11.69], [3.47, 11.6], [3.47, 11.18], [3.55, 11.1], [3.7, 11.1], [4.38, 11.25], [5.1, 11.46]],
  },
];
/** Two thin lines along its ends, each of which begins with a dot. */
export const LINES = [12.78, 12.28];

/** The windscreens, between the post in the middle and the corner of the cab. */
const SCREEN: Point[] = [[0.92, 25.05], [1.25, 25.3], [2.4, 25.38], [4.4, 25.1], [6.27, 24.62], [7.35, 24.22], [7.85, 23.95], [8.08, 23.7], [8.05, 22.5], [7.9, 22], [7.4, 21.84], [6.88, 21.92], [5.95, 22.17], [4.64, 22.52], [3.81, 22.74], [2.62, 22.98], [1.32, 23.24], [0.98, 23.42]];
/** The hatch in the top of the nose over the sand for the front wheels, on the right side only. */
const HATCH: Point[] = [[5.53, 18.67], [5.6, 19.4], [5.37, 19.98], [4.95, 20.18], [3.09, 20.12], [2.91, 19.93], [3, 19.32], [3.15, 18.63], [3.47, 18.27], [3.75, 18.07], [5.2, 18.1]];

/** The front as it is seen from ahead: its viewer's right is the left side of the engine. */
export function face(letter: string): HTMLCanvasElement {
  const { broad, low, high } = REACH;
  const pen = new FacePen(broad, low, high, 26);
  pen.fill(-broad, broad, low, high, RED);
  pen.fill(-BAND, BAND, 9, 22.6, YELLOW);
  pen.poly([...across(OVAL.over), ...across(OVAL.under)], BLACK);
  pen.poly([...across(OVAL.above), ...across(OVAL.below)], YELLOW);
  twice((s) => {
    for (const { line, red } of EYES) {
      pen.poly(turned(line, s), BLACK);
      pen.poly(turned(red, s), RED);
    }
    LINES.forEach((h, i) => {
      pen.line(turned([[7.25, h], [9.8, h]], s), 0.1, BLACK);
      pen.disc(s * (i ? 7.29 : 7.25), h, 0.2, BLACK);
    });
    pen.quiet(s * 6.9, s * 9.8, 12, 13.1);
    // two lines down the band, from lamp to lamp and under the door
    pen.fill(s * 1.01 - 0.16, s * 1.01 + 0.16, 15.6, 20, BLACK);
    pen.fill(s * 1.01 - 0.16, s * 1.01 + 0.16, 9, 9.93, BLACK);
    pen.line(turned([[BAND, 9], [BAND, 22.6]], s), 0.07, SEAM);
    // slits that let air in to the brakes
    for (let i = 0; i < 7; i++) pen.line(turned([[6.5, 9.68 + i * 0.27], [7.2, 9.7 + i * 0.27]], s), 0.12, i ? shade(RED, 0.5) : shade(RED, 0.6));
    pen.glazed(turned(SCREEN, s), shade(RED, 0.62), 0.22);
  });
  // the door in the middle, by which people went from one engine to another
  pen.line([[-BAND, 17.2], [BAND, 17.2]], 0.09, SEAM);
  pen.line([[-BAND, 9.98], [BAND, 9.98]], 0.09, SEAM);
  pen.round(1.8, 2.24, 13.36, 13.78, 0.08, shade(YELLOW, 0.8));
  pen.line([...HATCH, HATCH[0]].map(([a, h]): Point => [-a, h]), 0.08, SEAM);
  pen.round(-4.68, -4.04, 18.46, 18.86, 0.08, shade(RED, 0.72));
  pen.text(letter, 0, 9.5, 0.42, BLACK, undefined, 'slab');
  ribbed(pen, -broad, broad);
  return pen.canvas;
}

/** The ribbed band of silver round the foot of the nose. */
function ribbed(pen: FacePen | SidePen, x0: number, x1: number): void {
  pen.fill(x0, x1, pen.low, 8.99, SILVER);
  for (const h of [8.12, 8.56]) pen.fill(x0, x1, h - 0.045, h + 0.045, shade(SILVER, 0.62));
  pen.quiet(x0, x1, 7.8, 8.8);
}

// ---------------------------------------------------------------------------
// The sides, as (d, height)

/** Where the drawings of the sides and of the roof end behind the front coupler, and how long they are: of the engine with a cab, and of the one without. */
export interface Sheet {
  rear: number;
  long: number;
}
export const CAB: Sheet = { rear: 94, long: 93 };
export const BOOSTER: Sheet = { rear: 92.3, long: 89.4 };

/** The edges of red, yellow and black: first the round end in which the red stops below the grille, then the round tongue that the steel puts out into it. */
const EDGES: { color: string; line: Point[]; foot: number }[] = [
  { color: BLACK, foot: 10.87, line: [[43.7, 23.2], [46.11, 19.3], [46.11, 18.91], [46.24, 17.93], [46.17, 16.92], [45.76, 15.99], [44.93, 15.13], [43.89, 14.29], [42.87, 13.75], [41.55, 13.52], [30.17, 13.5], [29.2, 13.42], [28.38, 13.27], [27.7, 13.02], [27.16, 12.72], [26.82, 12.37], [26.72, 12.1], [26.8, 11.8], [27.2, 11.43], [27.88, 11.09], [28.5, 10.93], [29, 10.87]] },
  { color: YELLOW, foot: 10.58, line: [[43.4, 23.2], [45.87, 19.3], [45.87, 18.89], [45.99, 17.91], [45.92, 16.91], [45.52, 16.06], [44.69, 15.21], [43.66, 14.4], [42.65, 13.95], [41.55, 13.76], [30.18, 13.74], [29.07, 13.67], [28.12, 13.47], [27.44, 13.22], [26.9, 12.87], [26.57, 12.52], [26.42, 12.13], [26.54, 11.72], [26.92, 11.37], [27.63, 10.95], [28.42, 10.65], [29, 10.58]] },
  { color: RED, foot: 9.93, line: [[42.4, 23.2], [45.15, 19.3], [45.15, 18.83], [45.27, 17.86], [45.16, 16.95], [44.81, 16.19], [44.11, 15.34], [43.3, 14.76], [42.38, 14.48], [41.36, 14.39], [29.1, 14.39], [28.01, 14.13], [27.2, 13.77], [26.53, 13.32], [26.12, 12.88], [25.85, 12.43], [25.75, 12.09], [25.89, 11.64], [26.32, 11.13], [27.08, 10.56], [27.86, 10.18], [28.8, 9.95], [29.2, 9.93]] },
];

/** The same edges over the roof, as (d, a) from the gutter to the middle: the silver runs forwards there. */
const CROWN: { color: string; line: Point[] }[] = [
  { color: BLACK, line: [[43.4, 9.8], [43.3, 9.35], [42.6, 8.9], [41.6, 8.3], [40.4, 7.6], [38.6, 6.45], [36.9, 5.3], [33.6, 3.1], [31.5, 1.95], [29.9, 1], [29.1, 0.4], [28.9, 0]] },
  { color: YELLOW, line: [[43.1, 9.8], [43, 9.35], [42.3, 9], [41.3, 8.4], [40.15, 7.72], [38.35, 6.57], [36.65, 5.42], [33.35, 3.22], [31.3, 2.1], [29.7, 1.15], [28.85, 0.5], [28.6, 0]] },
  { color: RED, line: [[42.5, 9.8], [42.4, 9.35], [41.6, 9.1], [40.5, 8.6], [39.3, 7.95], [37.6, 6.85], [36.1, 5.8], [32.8, 3.6], [30.8, 2.55], [29.1, 1.6], [28.2, 0.8], [27.9, 0]] },
];

/** Windows of the cab: the outline of the pane that can be opened with the one before it. */
const PANE: Point[] = [[14.43, 20.65], [14.5, 20.39], [14.68, 20.14], [15.06, 20.05], [19.72, 20.04], [19.8, 22.99], [16.47, 22.97], [16.07, 22.94], [15.72, 22.83], [15.44, 22.57], [15.2, 22.22], [14.88, 21.67], [14.64, 21.25], [14.48, 20.91]];

/** Heights of the grille over the whole side, and of the four bright ribs along it. */
const GRILLE = { low: 19.25, high: 23.15, ribs: [[19.27, 19.55], [20.5, 20.8], [21.73, 22], [22.91, 23.15]] };

/** A side of any F7, told by distances that run back from its front coupler. */
class Flank {
  constructor(readonly pen: SidePen, private readonly rear: number) {}

  at(d: number): number { return this.rear - d; }
  place(points: readonly Point[]): Point[] { return points.map(([d, h]) => [this.at(d), h]); }
  fill(d0: number, d1: number, h0: number, h1: number, color: string): void { this.pen.fill(this.at(d1), this.at(d0), h0, h1, color); }
  seam(d0: number, d1: number, h0: number, h1: number, color = SEAM, width = 0.09): void { this.pen.seam(this.at(d1), this.at(d0), h0, h1, color, width); }
  line(points: readonly Point[], width: number, color: string): void { this.pen.line(this.place(points), width, color); }

  /** Upright slats of stainless steel, with ribs across them. */
  grille(d0: number, d1: number): void {
    const { low, high, ribs } = GRILLE;
    this.fill(d0, d1, low, high, '#6b706f');
    for (let d = d0 + 0.2; d < d1 - 0.1; d += 0.4) this.fill(d, d + 0.22, low, high, '#34393b');
    for (const [h0, h1] of ribs) {
      this.fill(d0 - 0.1, d1 + 0.1, h0, h1, '#d6d8d3');
      this.fill(d0, d1, h0 - 0.13, h0, '#34393b');
    }
    this.pen.quiet(this.at(d1), this.at(d0), low - 0.1, high);
  }

  porthole(d: number, h: number): void {
    this.pen.pane(this.at(d) - 1.58, this.at(d) + 1.58, h - 1.58, h + 1.58, 1.58, '#dadcd7', 0.27);
    this.pen.line(Array.from({ length: 33 }, (_, i): Point => [this.at(d) + 1.88 * Math.cos((i * Math.PI) / 16), h + 1.88 * Math.sin((i * Math.PI) / 16)]), 0.07, SEAM);
  }

  /** Eleven slits one above the other, pressed out of the sheet. */
  louvres(d0: number, d1: number, color: string): void {
    const [low, step] = [14.95, 2.9 / 11];
    for (let i = 0; i < 11; i++) this.fill(d0, d1, low + i * step, low + (i + 0.45) * step, shade(color, 0.46));
    this.pen.quiet(this.at(d1), this.at(d0), low, low + 2.9);
  }

  /** A hatch over sand, with its handle. */
  sand(d0: number, d1: number, h0: number, h1: number, color: string): void {
    const line = rounded(this.at(d1), this.at(d0), h0, h1, 0.35);
    this.pen.line([...line, line[0]], 0.1, SEAM);
    this.pen.round(this.at((d0 + d1) / 2) - 0.4, this.at((d0 + d1) / 2) + 0.4, (h0 + h1) / 2 - 0.15, (h0 + h1) / 2 + 0.25, 0.1, shade(color, 0.72));
  }

  /** Red, yellow and black along the foot of the side, over the sill with its rivets. */
  foot(d0: number, d1: number): void {
    this.fill(d0, d1, 8.87, 10.87, BLACK);
    this.fill(d0, d1, 8.87, 10.58, YELLOW);
    this.fill(d0, d1, 8.87, 9.93, RED);
    this.sill(d0, d1);
  }

  sill(d0: number, d1: number): void {
    this.fill(d0, d1, this.pen.low, 8.87, SILVER);
    this.fill(d0, d1, 8.68, 8.87, BLACK);
    for (let d = d0 + 0.4; d < d1; d += 0.8) this.pen.disc(this.at(d), 8.25, 0.09, shade(SILVER, 0.68));
    this.pen.quiet(this.at(d1), this.at(d0), 7.9, 8.6);
  }

  /** The door at the rear, over steps let into the side. */
  door(d0: number, d1: number, h1 = 18.5): void {
    this.fill(d0, d1, 8.87, h1, shade(SILVER, 0.96));
    this.fill(d0 + 0.45, d1 - 0.45, 9.1, 13.4, shade(SILVER, 0.55));
    for (const h of [9.1, 10.75, 12.4]) this.fill(d0 + 0.45, d1 - 0.45, h, h + 0.3, SILVER);
    this.seam(d0, d1, 8.87, h1);
    this.line([[d0, 13.75], [d1, 13.75]], 0.09, SEAM);
  }
}

/** The side of the engine with the cab. */
export function cabSide(far: boolean): HTMLCanvasElement {
  const { rear: end, long } = CAB;
  const pen = new SidePen(long, REACH.low, REACH.side, far, 16);
  const f = new Flank(pen, end);
  pen.fill(0, long, REACH.low, REACH.side, SILVER);
  f.fill(26, end, 10.8, 13.6, STEEL);
  for (const [i, { color, line, foot }] of EDGES.entries()) {
    const top = CROWN[i].line[1][0];
    pen.poly(f.place([[0, REACH.side], [top - 1.4, REACH.side], [top - 0.65, 24.2], [top, 23.2], ...smooth(line.slice(1)), [end, foot], [end, REACH.low], [0, REACH.low]]), color);
  }
  f.sill(8.4, end);
  pen.modelling(0.06);
  // the ends of the oval, which stop short on the side of the nose
  f.fill(3.5, 10.02, 11.53, 13.53, BLACK);
  f.fill(3.5, 10.02, 11.8, 13.24, YELLOW);
  for (const h of LINES) f.line([[4.36, h], [10.02, h]], 0.1, BLACK);
  pen.quiet(f.at(9.9), f.at(4.3), 12, 13.1);
  ribbed(pen, f.at(8.4), f.at(0));
  f.grille(25.4, 92.7);
  // the cab
  pen.glazed(f.place(PANE), shade(RED, 0.5), 0.2);
  f.line([[16.5, 20.05], [16.5, 22.97]], 0.18, shade(RED, 0.5));
  f.line([[13.8, 20.76], [14.27, 21.61], [14.83, 22.51], [15.15, 23.07], [15.43, 23.4], [15.78, 23.59], [16.33, 23.68], [17.2, 23.69], [20.3, 23.63], [25.4, 23.45]], 0.12, shade(RED, 0.55));
  f.sand(16.35, 18.67, 14.4, 16.25, RED);
  f.seam(21.2, 24.6, 14.45, 23.4, shade(RED, 0.5));
  pen.pane(f.at(24.25), f.at(21.45), 20.03, 22.98, 0.45, GASKET, 0.12);
  f.fill(21.45, 24.15, 14.65, 15.6, '#a8aba8');
  // the ladder below its door is let into the side
  f.fill(21.6, 24.6, 8.95, 13.8, shade(RED, 0.5));
  for (const [h0, h1] of [[11.67, 13.4], [9.02, 10.7]]) {
    f.fill(21.75, 24.05, h0, h1, '#9b9f9c');
    f.fill(21.6, 24.6, h0 - 0.42, h0 - 0.12, RED);
  }
  f.porthole(32.9, 16.9);
  f.porthole(73.2, 16.8);
  f.louvres(40.3, 43.15, RED);
  for (const d of [50.4, 57.9, 62.6]) f.louvres(d, d + 3, SILVER);
  f.sand(66.1, 68.3, 15.3, 17.3, SILVER);
  // strips over the joints of the sheets
  f.line([[24.9, 14.6], [40.8, 14.6]], 0.07, shade(RED, 0.62));
  f.line([[42.5, 14.62], [44, 14.62]], 0.07, SHADOW);
  f.line([[45.2, 14.6], [end, 14.6]], 0.07, SHADOW);
  for (const d of [40.2, 55.67, 70.96]) f.line([[d, 8.9], [d, 14.4]], 0.08, SHADOW);
  for (const d of [44.6, 61.48]) f.line([[d, 14.6], [d, 19.2]], 0.08, d < 45 ? shade(RED, 0.62) : SHADOW);
  f.door(77.94, 81.57);
  return pen.canvas;
}

/** The side of the engine without one, which has a door near each end. */
export function boosterSide(far: boolean): HTMLCanvasElement {
  const { rear: end, long } = BOOSTER;
  const pen = new SidePen(long, REACH.low, REACH.side, far, 16);
  const f = new Flank(pen, end);
  pen.fill(0, long, REACH.low, REACH.side, SILVER);
  f.fill(0, end, 10.8, 14.6, STEEL);
  f.foot(0, end);
  pen.modelling(0.06);
  f.grille(4.7, 90.5);
  for (const d of [31.8, 51.7, 71.3]) f.porthole(d, 16.85);
  for (const d of [8, 64.25]) f.sand(d, d + 2.2, 15.3, 17.3, SILVER);
  f.line([[0, 14.6], [end, 14.6]], 0.07, SHADOW);
  for (const d of [26.6, 42.5, 58, 74]) f.line([[d, 8.9], [d, 14.6]], 0.08, SHADOW);
  for (const d of [22.9, 41.2, 61.4]) f.line([[d, 14.6], [d, 19.2]], 0.08, SHADOW);
  f.door(14.9, 18.5);
  f.door(76.9, 80.7);
  return pen.canvas;
}

/** A roof from above, whose upper half on the drawing is the right side of the engine. */
function roof({ rear, long }: Sheet): { pen: SidePen; f: Flank } {
  const pen = new SidePen(long, -REACH.broad, REACH.broad, false, 12);
  pen.fill(0, long, -REACH.broad, REACH.broad, shade(SILVER, 0.94));
  return { pen, f: new Flank(pen, rear) };
}

export function cabRoof(): HTMLCanvasElement {
  const { pen, f } = roof(CAB);
  for (const { color, line } of CROWN) {
    const right = smooth(line);
    pen.poly(f.place([...right, ...right.map(([d, a]): Point => [d, -a]).reverse(), [0, -REACH.broad], [0, REACH.broad]]), color);
  }
  // the band over the nose ends where the windscreens begin
  f.fill(0, 9.6, -BAND, BAND, YELLOW);
  twice((s) => f.line([[0, s * BAND], [9.6, s * BAND]], 0.07, SEAM));
  f.line([[9.7, -6.4], [9.62, 0], [9.7, 6.4]], 0.09, SEAM);
  hatches(f, [31, 43.5, 82.4], 23, 93.66);
  brakes(f, 33);
  return pen.canvas;
}

export function boosterRoof(): HTMLCanvasElement {
  const { pen, f } = roof(BOOSTER);
  hatches(f, [5.7, 15.4, 28.4, 41.2, 75.1, 79.8, 89.6], 2.9, 92.3);
  brakes(f, 31);
  return pen.canvas;
}

/** Joints between the parts of the roof that can be lifted off to get at the engine, and the rivets along its shoulders. */
function hatches(f: Flank, across: number[], d0: number, d1: number): void {
  twice((s) => {
    f.line([[d0, s * 8], [d1, s * 8]], 0.08, SHADOW);
    for (const d of across) f.line([[d, 0], [d, s * 8.9]], 0.1, SEAM);
  });
}

/** Two gratings along the middle, over the wires that are heated when the motors brake. */
function brakes(f: Flank, d0: number): void {
  twice((s) => {
    f.fill(d0, d0 + 7.6, Math.min(s * 0.3, s * 2.4), Math.max(s * 0.3, s * 2.4), '#4b5051');
    for (let d = d0 + 0.3; d < d0 + 7.5; d += 0.6) f.line([[d, s * 0.35], [d, s * 2.35]], 0.14, '#8b908e');
  });
  f.pen.quiet(f.at(d0 + 7.6), f.at(d0), -2.4, 2.4);
}
