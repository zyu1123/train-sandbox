import { type Assembly, box } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type BogieStyle, slabUp } from '../../../kit';
import type { Point } from '../../kit/papered';

/** The trucks of the riveted coaches, after the drawings of the railway: with four wheels, and with six under those that weighed the most. x runs along them. */

const [STEEL, DARK, LEAVES] = [paint('#55544f'), paint('#3f3e3b'), paint('#6b6962')];
/** How far from the middle their sides are. */
const SIDE = 6.4;

const turned = (points: readonly Point[]): Point[] => points.map(([x, h]): Point => [-x, h]).reverse();

/** Half the frame: the beam, which bends down round the wheel in front, and the jaws that hold the box of the axle. */
const FRAME: Point[] = [[0, 4.25], [0, 5.85], [8.9, 5.85], [9.7, 5.2], [9.85, 4.2], [8.95, 1], [6.3, 1], [5.5, 4.25]];

/** The box at the end of an axle, with its lid. */
function journal(kit: Assembly, x: number, s: number): void {
  kit.add(DARK, box(1.6, 2.2, 2.3, x, 2.9, s * (SIDE + 0.15))).add(LEAVES, box(1.2, 1.1, 0.2, x, 2.75, s * (SIDE + 1.35)));
}

/** Springs of flat leaves that carry the bolster, on a plank that hangs from the frame. */
function springs(kit: Assembly, x: number, s: number, wide: number): void {
  const z = s * (SIDE + 0.45);
  kit.add(STEEL, box(2 * wide, 0.6, 0.9, x, 1.35, z), box(wide * 1.05, 1.7, 1, x, 4.75, z));
  for (const e of [1, -1]) kit.add(STEEL, box(0.45, 3.4, 0.5, x + e * (wide - 0.22), 3.2, z));
  kit.add(LEAVES, box(wide * 1.3, 1.1, 0.9, x, 2.45, z), box(wide * 1.05, 0.8, 0.9, x, 3.4, z));
}

export const FOUR_WHEELS: BogieStyle = {
  base: 15.24,
  wheel: 2.86,
  frame: 'none',
  own(kit) {
    kit.add(DARK, box(4.6, 1.5, 12.8, 0, 4.6, 0));
    for (const e of [1, -1]) {
      // the brakes hang outside the wheels
      kit.add(DARK, box(0.9, 0.9, 12.8, e * 9.2, 5.3, 0), box(0.5, 0.6, 11, e * 11.6, 2.7, 0));
      for (const s of [1, -1]) {
        kit.add(STEEL, slabUp(e > 0 ? FRAME : turned(FRAME), 0.3, s * SIDE), box(2.8, 0.55, 0.5, e * 10.6, 5.5, s * 5), box(0.35, 3, 0.35, e * 11.6, 4.1, s * 5));
        kit.add(STEEL, box(3.4, 0.6, 0.35, e * 4.4, 1.75, s * SIDE));
        journal(kit, e * 7.62, s);
      }
    }
    for (const s of [1, -1]) springs(kit, 0, s, 2.9);
  },
};

const AXLES = [10.48, 0, -10.48];

export const SIX_WHEELS: BogieStyle = {
  base: 20.96,
  axles: AXLES,
  wheel: 2.86,
  frame: 'none',
  own(kit) {
    for (const e of [1, -1]) kit.add(DARK, box(1, 1.1, 12.8, e * 14.4, 5.1, 0), box(2.6, 1.3, 12.8, e * 5.24, 4.6, 0));
    kit.add(DARK, box(13, 1.2, 3.4, 0, 4.8, 0));
    for (const s of [1, -1]) {
      kit.add(STEEL, box(30, 1.6, 0.6, 0, 5.1, s * SIDE), box(23.4, 0.5, 0.35, 0, 1.45, s * SIDE));
      for (const x of AXLES) {
        kit.add(STEEL, slabUp([[x - 1.3, 1.3], [x - 1.65, 4.4], [x + 1.65, 4.4], [x + 1.3, 1.3]], 0.3, s * SIDE));
        journal(kit, x, s);
      }
      for (const e of [1, -1]) springs(kit, e * 5.24, s, 1.9);
    }
  },
};
