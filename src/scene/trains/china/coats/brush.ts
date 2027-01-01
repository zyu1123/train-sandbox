import { curve } from '../../bullet';
import type { SidePen } from '../../kit';

/** Points are distances from the front of a car, or from the tip of its nose, and heights. */
export type Line = ReadonlyArray<readonly [d: number, y: number]>;

/** The black of the windows, between these heights, and the edge at the floor, below which all cars are grey. */
export const BAND = { low: 11.45, high: 17.85, colour: '#363b41' } as const;
export const FLOOR = 6.05;

export const SILVER = '#d6d5cf';
export const FLANK = '#c8c7c1'; // the same silver, where it looks down
const SKIRT = '#8e8b84';

/** What a pattern is drawn with on one side of a car. */
export class Brush {
  readonly length: number;

  constructor(readonly pen: SidePen) {
    this.length = pen.width;
  }

  shape(points: Line, colour: string | CanvasGradient): void {
    this.pen.poly(points.map(([d, y]) => [this.length - d, y] as const), colour);
  }

  /** A ribbon between its upper and its lower edge, both given from the front backwards. */
  ribbon(upper: Line, lower: Line, colour: string | CanvasGradient): void {
    this.shape([...curve(upper, 3), ...curve(lower, 3).reverse()], colour);
  }

  line(points: Line, wide: number, colour: string): void {
    this.pen.line(points.map(([d, y]) => [this.length - d, y] as const), wide, colour);
  }

  /** Paint that goes from one colour over into the next along the car. */
  fading(...stops: readonly (readonly [d: number, colour: string])[]): CanvasGradient {
    const x = (d: number): number => (this.pen.far ? d : this.length - d);
    const [from, to] = [stops[0][0], stops[stops.length - 1][0]];
    const g = this.pen.canvas.getContext('2d')!.createLinearGradient(x(from), 0, x(to), 0);
    for (const [d, colour] of stops) g.addColorStop((d - from) / (to - from), colour);
    return g;
  }
}

/** The edge along the side of the nose, which parts the silver above it from what looks down. */
export const EDGE: Line = [[0, 6.2], [1, 6.49], [3, 7.22], [6, 8.19], [10, 9.55], [12, 10.08]];
/** Where the grey of the skirts rises over the first bogie, and the fold that catches the light above it. */
const RISE: Line = [[11.6, 2.9], [15, 4], [17.5, 4.65], [20, 5.1], [25, 6], [30, 6.75], [35, 7.45], [40, 8.1], [42.5, 8.3], [46, 8.4], [50, 8.35], [55, 7.85], [57.5, 7.3], [60, 6.65], [62.5, 6.35], [66, 6.15], [70, FLOOR]];
const CREST: Line = [[25, 6], [30, 7.15], [35, 8.25], [40, 9], [45, 9.35], [50, 9.15], [55, 8.35], [60, 6.9], [63, 6.3]];

/** The bare body, on which everything else is painted. */
export function silver({ pen, length: L }: Brush): void {
  pen.fill(0, L, pen.low, pen.high, SILVER);
  pen.fill(0, L, pen.low, BAND.low + 0.5, FLANK);
}

/** The fold above the first bogie. */
export function fold(brush: Brush, colour: string | CanvasGradient): void {
  brush.ribbon(CREST, [[25, 6], [44, 6], [63, 6.3]], colour);
}

export function skirts(brush: Brush, nose: boolean): void {
  const { pen, length: L } = brush;
  if (nose) brush.shape([...curve(RISE, 3), [L, FLOOR], [L, pen.low], [11, pen.low]], SKIRT);
  else pen.fill(0, L, pen.low, FLOOR, SKIRT);
}
