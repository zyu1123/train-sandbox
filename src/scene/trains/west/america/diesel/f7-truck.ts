import { type Assembly, bar, box, rod } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type BogieStyle, M, prism, slabUp } from '../../../kit';
import type { Point } from '../../kit/papered';

/**
 * The truck that Martin Blomberg drew for the passenger engines of this maker: its frame rests on leaf springs that lie across it, hung on long
 * straps outside, and on coils at either end. Measured on 347C from both sides; `x` runs from the middle of the truck, both halves are alike.
 */

const COAT = paint('#a9adaa');
const DARK = paint('#5c5f5e');
const WHEEL = 3.175;
const AXLE = 8.575;

/** One half of the side frame, from the middle of its upper edge round the horns that hold the axle to the middle below. */
const FRAME: Point[] = [[0, 6.9], [4.6, 6.9], [6.4, 7.35], [10.7, 7.35], [12.6, 7.15], [12.6, 5.5], [12, 5], [11.5, 4.3], [11.2, 3.1], [10.9, 1.9], [9.95, 1.9], [9.95, 4.5], [7.2, 4.5], [7.2, 1.9], [6.3, 1.9], [6.2, 2.9], [5.8, 3.7], [5.2, 4.3], [4.6, 4.7], [0, 4.7]];

function truck(kit: Assembly): void {
  const line = [...FRAME, ...FRAME.slice(1, -1).map(([x, h]): Point => [-x, h]).reverse()];
  kit.add(DARK, box(6, 2.6, 8.4, 0, 4.4, 0), box(25, 1.1, 1.1, 0, 5.6, 3.4), box(25, 1.1, 1.1, 0, 5.6, -3.4));
  for (const e of [1, -1]) kit.add(DARK, box(5.2, 3.7, 8.2, e * 5.4, 3.7, 0), box(0.9, 1.1, 12.8, e * 12.1, 6.3, 0));
  for (const s of [1, -1]) {
    kit.add(COAT, slabUp(line, 0.32, s * 6.55));
    // the bolster comes out over the spring plank, whose straps hang down outside the frame
    kit.add(COAT, box(3.4, 1.5, 1.6, 0, 5.75, s * 7.2), box(4.1, 0.45, 1.5, 0, 1.28, s * 7.1));
    kit.add(DARK, box(3.2, 0.34, 0.8, 0, 3.1, s * 7.1), box(2.7, 0.34, 0.8, 0, 2.66, s * 7.1), box(2.1, 0.34, 0.8, 0, 2.22, s * 7.1), box(1.2, 3.6, 0.6, 0, 3.4, s * 7));
    for (const e of [1, -1]) {
      kit.add(COAT, box(0.36, 5.6, 0.3, e * 1.86, 3.85, s * 7.6), rod(0.32, 0.5, 'z', e * 1.86, 6.45, s * 7.65, 10));
      kit.add(COAT, box(4.7, 0.27, 0.6, e * 8.58, 1.82, s * 6.55));
      // the box round the bearing slides up and down between the horns
      kit.add(DARK, box(2.55, 2.5, 0.8, e * AXLE, 3.2, s * 6.5));
      kit.add(COAT, rod(1.2, 0.5, 'z', e * AXLE, WHEEL, s * 7.05, 18), rod(0.62, 0.3, 'z', e * AXLE, WHEEL, s * 7.4, 12));
      kit.add(COAT, rod(0.85, 3.2, 'x', e * 7.6, 6.55, s * 7.75, 14), rod(0.95, 0.3, 'x', e * 6, 6.55, s * 7.75, 14), box(1.2, 0.6, 1.2, e * 7.6, 7, s * 7));
      kit.add(COAT, bar([e * 5.75, 6.55, s * 7.75], [e * 5, 4.4, s * 7.3], 0.32), rod(0.42, 0.3, 'z', e * 4.5, 5.8, s * 6.95, 10));
    }
  }
}

export const BLOMBERG: BogieStyle = { base: 2 * AXLE, wheel: WHEEL, frame: 'none', own: truck };

/** What hangs between the trucks: a tank for the water of the boiler and a longer one for the fuel, whose lower edges are drawn in. */
export function tanks(kit: Assembly, at: (d: number) => number): void {
  const [coat, under] = [paint('#b9bcb8'), paint('#9da19d')];
  const round = (top: number, half: number): Point[] => [[0, 2.55], [half - 2.3, 2.6], [half - 1, 3.05], [half - 0.3, 3.9], [half, 5.1], [half, top], [-half, top], [-half, 5.1], [0.3 - half, 3.9], [1 - half, 3.05], [2.3 - half, 2.6]];
  kit.add(coat, prism(round(7.7, 8.5), at(44.2), at(36.3)), prism(round(7.7, 8.8), at(58.1), at(44.6)));
  kit.add(under, box(0.24, 4.6, 16.4, at(44.4), 5.2, 0));
  for (const s of [1, -1]) {
    kit.add(coat, box(7.3, 1.5, 0.3, at(40.25), 6.05, s * 8.62), box(12.6, 0.2, 0.3, at(51.4), 6.1, s * 8.9));
    for (const d of [46.5, 51.3, 56.2]) kit.add(under, box(0.35, 2.4, 0.16, at(d), 6.4, s * 8.86));
    kit.add(M.dark, rod(0.42, 0.4, 'z', at(48.6), 6.9, s * 8.95, 12));
    kit.add(coat, rod(0.95, 9.4, 'x', at(65), 5.2, s * 7.3, 14), box(0.4, 2.2, 1, at(62), 6.7, s * 7.3), box(0.4, 2.2, 1, at(68), 6.7, s * 7.3));
  }
}
