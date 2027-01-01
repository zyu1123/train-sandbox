import { bar, box, pipe } from '../../../../drawing/build';
import type { Paint } from '../../../../drawing/ink';
import { type Car, Half, M, type SidePen, mirroredAt, prism } from '../../../kit';
import { WOOD, brakeWheel, irons, ladder, onEnd, onSide, pressed, rising, step, underframe, walk } from './parts';

/** A wagon with four walls and a roof, 40 feet long: what a boxcar and a refrigerator car have in common. */
export interface House {
  /** Half its width, and the heights where its sides begin, where they end under the roof, and of the ridge. */
  wide: number;
  sole: number;
  eaves: number;
  ridge: number;
  /** What its sides, its ends and its roof are painted with. */
  sides: Paint;
  ends: Paint;
  roof: Paint;
  /** Heights of the ribs in its ends, and of the rungs of the ladders at its corners. */
  ribs: readonly number[];
  rungs: readonly number[];
  /** How far it is from one of the ribs of the roof to the next. */
  bay: number;
}

export const LENGTH = 80;
export const INSET = 10.75;

/** `draw` paints a side, and `more` puts on it whatever stands out from it. */
export function house(of: House, draw: (pen: SidePen) => void, more: (half: Half) => void): Car {
  const { wide, sole, eaves, ridge, sides, ends, ribs, rungs, bay } = of;
  const [L, up] = [LENGTH, rungs[rungs.length - 1] + 1];
  const half = new Half(L);
  half.wall(0, L, sole, eaves, wide, draw);
  more(half);
  pressed(half, ends, wide, sole, eaves, ribs);
  // ladders at the right-hand corner, and irons at the other, on the side and round the corner from it
  ladder(onSide(half, sides, wide), L - 3.2, L - 0.3, sole, up, rungs);
  ladder(onEnd(half, ends), wide - 3.7, wide - 0.8, sole, up, rungs, 0.75);
  irons(onSide(half, sides, wide), 0.5, 3.2, rungs.slice(1, 4));
  irons(onEnd(half, ends), 0.6 - wide, 3.2 - wide, rungs.slice(1, 4), 0.7);
  for (const u of [0.6, L - 3.1]) step(half, u, u + 2.6, sole + 0.1, 3.1, wide - 0.3);
  // boards from the ridge to the head of the ladder, and a rail beside them
  for (const u of [L - 3.1, L - 2, L - 0.9]) half.add(WOOD, box(0.95, 0.17, wide - 2.1, half.x(u), ridge + 0.5, 1.55 + (wide - 2.1) / 2));
  half.add(M.steel, box(3.2, 0.3, 0.3, half.x(L - 2), ridge + 0.3, wide - 1.4), bar([half.x(L - 2), ridge + 0.3, wide - 1.4], [half.x(L - 2), eaves, wide - 0.6], 0.3));
  half.add(M.steel, ...pipe([[half.x(L - 3.4), ridge + 0.4, 2.4], [half.x(L - 3.4), ridge + 1.1, 2.8], [half.x(L - 3.4), ridge + 1.1, wide - 2], [half.x(L - 3.4), ridge + 0.4, wide - 1.6]], 0.2));

  const kit = half.whole();
  roofed(kit, of, mirroredAt(L, rising(1.9, bay, 6)).map(half.x));
  kit.add(M.dark, box(L - 0.4, 0.5, wide * 2 - 0.4, 0, sole + 0.35, 0));
  underframe(kit, L, sole, INSET);
  brakeWheel(kit, L / 2 + 1.7, eaves - 1.1, 1.9, ends);
  kit.add(WOOD, box(1.5, 0.2, 4.6, L / 2 + 0.7, eaves - 6.6, 1.9));
  return kit;
}

/** A low gable with a rib over every joint of its sheets, and the planks along it. */
function roofed(kit: Car, { wide, eaves, ridge, roof }: House, ribs: number[]): void {
  const edge = wide + 0.14;
  kit.add(roof, prism([[edge, eaves - 0.2], [edge, eaves + 0.2], [0, ridge], [-edge, eaves + 0.2], [-edge, eaves - 0.2]], -LENGTH / 2 - 0.12, LENGTH / 2 + 0.12));
  for (const x of ribs) for (const s of [-1, 1]) kit.add(roof, bar([x, eaves + 0.2, s * (edge + 0.04)], [x, ridge, 0], 0.4));
  walk(kit, -LENGTH / 2 - 1.5, LENGTH / 2 + 1.5, ridge, ribs);
  for (const s of [-1, 1]) for (const z of [-1.2, 1.2]) kit.add(M.steel, bar([s * (LENGTH / 2 + 1.3), ridge + 0.45, z], [s * (LENGTH / 2 - 0.1), ridge - 1.6, z], 0.24));
}
