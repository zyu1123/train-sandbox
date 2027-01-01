import { type Assembly, box, rod } from '../../../../drawing/build';
import { type Paint, paint } from '../../../../drawing/ink';
import { type BogieStyle, Car, type FacePen, M, type Shape, type SidePen, buildCar, slabUp } from '../../../kit';
import type { Point } from '../../kit/papered';
import { knuckle } from '../knuckle';

/**
 * What American coaches had in common from the end of the thirties on, whichever works they came from: 85 feet over the couplers and 59 feet 6 between
 * the trucks, a section ten feet wide, and at either end bellows round the door. d is a distance from the face of the front coupler.
 */

export const OVERALL = 161.93;
/** Where a body ends, and how far it reaches to either side. */
export const END = 2.9;
export const HALF = 9.53;
export const SECTION: Shape = { half: HALF, bottom: 6.5, gutter: 20.5, rise: 5.2 };

export interface Coach {
  /** Over the couplers, where it is not the usual length. */
  overall?: number;
  shape?: Shape;
  /** A side, whose distances run backwards from the front coupler. */
  side(pen: SidePen, at: (d: number) => number): void;
  end(pen: FacePen): void;
  roof: Paint;
  /** What its steps and ladders are painted. */
  coat: Paint;
  /** `at` tells where along the coach a distance from its front coupler is. */
  fit?(kit: Car, at: (d: number) => number): void;
}

export function coach({ overall = OVERALL, shape = SECTION, side, end, roof, coat, fit }: Coach): Car {
  const length = overall - 2 * END;
  return buildCar({
    length,
    shape,
    side: (pen) => side(pen, (d) => length + END - d),
    end,
    roof,
    gangways: { front: false, rear: false },
    fit(kit) {
      for (const way of [1, -1] as const) finish(kit, overall / 2, way, coat, shape.bottom);
      fit?.(kit, (d) => overall / 2 - d);
    },
  });
}

/** What every end has: the bellows, the coupler, and steps with a rail on either side. */
export function finish(kit: Car, face: number, way: 1 | -1, coat: Paint, floor: number): void {
  bellows(kit, face - END, way);
  knuckle(kit, way * face, way, floor);
  for (const s of [1, -1]) {
    const x = (d: number): number => way * (face - d);
    for (const d of [3.5, 5.5]) kit.add(coat, box(0.24, floor - 3.1, 0.24, x(d), (floor + 3.3) / 2, s * 9.1));
    for (const h of [3.3, 4.9]) kit.add(coat, box(2.24, 0.2, 0.7, x(4.5), h, s * 9));
  }
}

/** Two uprights and a beam across them, which touch those of the next coach. */
export function bellows(kit: Assembly, x: number, way: 1 | -1): void {
  const deep = END - 0.1;
  const at = way * (x + deep / 2);
  for (const s of [1, -1]) kit.add(M.black, box(deep, 13.4, 1.8, at, 13.7, s * 3.6), box(0.4, 13.4, 0.5, way * (x + deep - 0.6), 13.7, s * 4.7));
  kit.add(M.black, box(deep, 1.5, 9, at, 21.15, 0), box(deep, 0.5, 5.4, at, 7.25, 0));
}

/** An end wall with its door. */
export function endWall(pen: FacePen, color: string, seam: string, door: string): void {
  const w = pen.width / 2;
  pen.fill(-w, w, pen.low, pen.high, color);
  pen.fill(-2.7, 2.7, 7.4, 20.4, '#4b5051');
  pen.fill(-1.95, 1.95, 7.5, 19.6, door);
  pen.pane(-1.1, 1.1, 14.2, 18.4, 0.3);
  for (const s of [-1, 1]) pen.line([[s * 6.9, pen.low], [s * 6.9, 23.4]], 0.12, seam);
}

/** Half the frame of a truck above its axles, as (x, height) from its middle. */
const FRAME: Point[] = [[0, 4.7], [0, 5.75], [9.4, 5.75], [11.2, 4.9], [11.2, 4.3], [10.2, 4.3], [9.9, 2.2], [9.2, 2.2], [9.2, 4], [7, 4], [6.9, 2.2], [6.3, 1.1], [5.2, 1.1], [5.4, 4.2], [4.4, 4.7]];

/** The truck with four wheels that ran under most of them. Its bolster swings on long hangers outside the frame, above two pairs of coil springs. */
export const truck = (coat: Paint, dark: Paint): BogieStyle => ({
  base: 16.19,
  wheel: 2.86,
  frame: 'none',
  own(kit) {
    kit.add(dark, box(5, 1.8, 13, 0, 4.2, 0));
    for (const e of [1, -1]) kit.add(dark, box(0.8, 0.8, 13, e * 10.6, 4.7, 0));
    for (const s of [1, -1]) {
      for (const e of [1, -1]) {
        kit.add(coat, slabUp(e > 0 ? FRAME : FRAME.map(([x, h]): Point => [-x, h]).reverse(), 0.4, s * 7));
        kit.add(coat, box(1.9, 1.9, 1, e * 8.1, 2.86, s * 7.1));
        kit.add(dark, rod(0.7, 0.4, 'z', e * 8.1, 2.86, s * 7.7, 12));
        for (const d of [1.05, 3.3]) kit.add(dark, rod(0.72, 2.5, 'y', e * d, 3.2, s * 6.9, 10));
        kit.add(coat, box(0.4, 3.2, 0.3, e * 4.6, 3.2, s * 7.5));
      }
      kit.add(coat, box(11.6, 0.8, 1, 0, 1.5, s * 7));
      // the cylinder of the brake, and its lever
      kit.add(dark, rod(0.55, 3.4, 'x', 7.3, 4.75, s * 7.7, 10));
    }
  },
});

/** Boxes under the floor for the batteries, the water and the cooling, given by where each begins and ends and how far down it reaches. */
export function boxes(kit: Assembly, coat: Paint, at: (d: number) => number, floor: number, list: readonly (readonly [d0: number, d1: number, low: number, side: 1 | -1 | 0])[]): void {
  for (const [d0, d1, low, side] of list) kit.add(coat, box(d1 - d0, floor + 0.1 - low, side ? 6 : 15.6, at((d0 + d1) / 2), (floor + 0.1 + low) / 2, side * 5.4));
}

export const DARK = paint('#5f625f');
