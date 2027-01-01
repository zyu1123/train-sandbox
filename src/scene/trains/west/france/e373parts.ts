import { type Assembly, box, rod } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { along } from '../../bullet';
import { type BogieStyle, M, type Outline, type SidePen, slabUp } from '../../kit';
import type { Rib } from '../kit/shell';
import { FINE, MOTOR, SIDE, damper, motored, placed } from './tgvparts';

/**
 * What the power cars and the trailers of the class 373 have in common: the colours in which it was delivered, the
 * heights where they meet, its section, and its bogies. `d` is a distance back from the tip of the nose, or from the
 * front end of a trailer.
 */

export const WHITE = '#e6e4dc';
export const YELLOW = '#f7ac10';
export const BLUE = '#1e2a55';
export const ROOF = '#35426c';
export const SKIRT = '#263459';
export const SLATS = '#4d4b49';
/** Seams in the yellow, and those in the blue. */
export const AMBER = '#523a0c';
export const INK = '#171d33';

/** Heights that are the same all along the train: the lower edge of the sides, the yellow band over it, and the edge of the blue roof. */
export const [HEM, BAND, EAVES] = [6.2, 7.91, 20];

/** Half a section of every car, from the fold in its flank up to its crown. */
export const BODY: Outline = [[8.37, 8], [8.78, 10], [8.45, 19.82], [8.2, 20.75], [7.72, 21.25], [6.02, 22.3], [4.25, 23.11], [2.16, 23.62], [0, 23.75]];
/** The skirt under it: how far out it is at some heights. */
const UNDER = [[2.31, 6.3], [3.94, 6.87], [6.08, 7.7], [HEM, 7.74]] as const;

/** A rib whose skirt is cut off at a height, as it is over the bogies. */
export function cut(d: number, hem: number, upper: Outline = BODY): Rib {
  const edge = [along(UNDER, hem), hem] as const;
  const skirt = UNDER.map(([y, a]) => (y > hem ? ([a, y] as const) : edge));
  return [[0, 2.31 + (hem - 2.31) * 1.3] as const, ...skirt, ...upper].map(([a, y]) => [a, y, d] as const);
}

/** The rounded end of an opening over a bogie, from where that is as high as it gets at `d` to where the skirt is whole again. */
export const rounding = (d: number, way: 1 | -1, upper?: Outline): Rib[] => [[0, HEM], [1.1, 5.04], [1.8, 3.7], [2, 2.31]].map(([by, y]) => cut(d + way * by, y, upper));

/** The colours that run through the whole train, from `front` to the rear end. */
export function bands(pen: SidePen, front = 0): void {
  const L = pen.width - front;
  pen.fill(0, L, pen.low, HEM - 0.06, SKIRT);
  pen.fill(0, L, HEM - 0.06, BAND, YELLOW);
  pen.fill(0, L, BAND, EAVES, WHITE);
  pen.fill(0, L, EAVES, pen.high, ROOF);
}

/** The plates that a skirt is made up of, whose seams lean. */
export function plates(pen: SidePen, from: number, to: number, count: number): void {
  for (let i = 1; i < count; i++) {
    const d = from + ((to - from) * i) / count;
    pen.line(placed(pen, [[d + 0.4, HEM - 0.1], [d - 0.4, pen.low]]), FINE, INK);
  }
}

/** Fine upright slats behind a frame, in fields. */
export function slatted(pen: SidePen, d0: number, d1: number, y0: number, y1: number): void {
  const [x0, x1] = [pen.width - d1, pen.width - d0];
  pen.fill(x0, x1, y0, y1, SLATS);
  const count = Math.round((x1 - x0) / 0.62);
  for (let i = 1; i < count; i++) pen.fill(x0 + ((x1 - x0) * i) / count - 0.09, x0 + ((x1 - x0) * i) / count + 0.09, y0, y1, '#5a5754');
  pen.quiet(x0 + 0.12, x1 - 0.12, y0 + 0.12, y1 - 0.12);
}

/** A yellow bracket under the edge of the body, which the damper of a bogie is held by. */
export function brackets(kit: Assembly, ...places: number[]): void {
  for (const x of places) for (const s of [1, -1]) kit.add(paint(YELLOW), box(2.7, 0.5, 0.8, x, 6.42, s * 7.85));
}

/** Under the ends of two trailers, which rest on springs of air in the gap between them. */
function sprung(kit: Assembly): void {
  for (const s of [1, -1] as const) {
    kit.add(M.bogie, slabUp(SIDE, 0.45, s * 6.3));
    for (const x of [-9.375, 9.375]) kit.add(M.bogie, rod(1.25, 1.3, 'z', x, 2.8, s * 6.9, 16));
    kit.add(M.bogie, box(3.4, 2.1, 1.5, 0, 4.2, s * 7));
    kit.add(paint(SKIRT), rod(1.2, 1.7, 'y', 0, 6, s * 7.1, 16), rod(1.2, 0.9, 'y', 0, 7.3, s * 7.1, 16, 0.75));
    damper(kit, s, -4.9, HEM + 0.1);
  }
  kit.add(M.bogie, box(3.6, 2, 13.6, 0, 3.6, 0));
}

export const POWERED: BogieStyle = { ...MOTOR, own: (kit) => motored(kit, HEM + 0.1) };
export const SPRUNG: BogieStyle = { ...MOTOR, own: sprung };
