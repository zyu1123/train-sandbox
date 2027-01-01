import { bar, box, pipe, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { SIDES, type Spot } from '../../../china/engines';
import { Car, type SidePen, flanked } from '../../../kit';
import { logs } from '../../../loads/timber';
import { BEAM, COMMON, FLOOR, IRON, WHITE, boards, crank, patches, railing, steps, underframe } from './frame';

/** Low wagon M4 with stakes along its sides and a platform at one end, loaded with the trunks of firs. After a photograph of number 566708. */

const [REAR, FRONT] = [-23.6, 26.72];
const [HALF, RIM] = [8.55, 9.95];
const STAKES = [-19.8, -9.7, -0.1, 5.3, 14.9, 25];
const BROWN = '#75493b';

function side(pen: SidePen): void {
  const X = (x: number): number => x - REAR;
  pen.fill(0, pen.width, pen.low, pen.high, BROWN);
  boards(pen, 0, pen.width, pen.low, pen.high, 1.25, shade(BROWN, 0.68));
  pen.text('M4', X(-17.4), 9.2, 0.95, WHITE, undefined, 'narrow');
  pen.text('566708', X(-14), 9.2, 0.95, WHITE, 3.4, 'narrow');
  pen.seam(X(-7.6), X(-4.6), 8, 9.6, WHITE, 0.08);
  for (const [i, line] of ['A', 'B', 'C'].entries()) pen.text(line, X(-7.1 + i), 9.2, 0.5, WHITE, undefined, 'narrow');
  for (const [i, line] of ['15 t', '18 t', '20 t'].entries()) pen.text(line, X(-7.1 + i), 8.45, 0.44, WHITE, 0.85, 'narrow');
  for (const x of [-22.6, 26.2]) patches(pen, X(x), 8.95);
}

export function timberWagon(): Car {
  const kit = new Car();
  const brown = paint(BROWN);
  underframe(kit, COMMON);
  flanked(kit, REAR, FRONT, FLOOR, RIM, HALF + 0.03, side);
  for (const z of SIDES) {
    kit.add(brown, box(FRONT - REAR, RIM - FLOOR + 0.05, 0.4, (FRONT + REAR) / 2, (RIM + FLOOR) / 2, z * (HALF - 0.2)));
    // the stakes in their shoes
    kit.add(IRON, ...STAKES.flatMap((x) => [box(0.62, 7.9, 0.44, x, 9.7, z * (HALF + 0.24)), box(1.1, 1, 0.5, x, 6.9, z * (HALF + 0.14))]));
    // a rod below the frame, drawn tight, keeps it from sagging
    const spot = (x: number, y: number): Spot => [x, y, z * 7.3];
    kit.add(IRON, ...pipe([spot(-11, 6), spot(-2.5, 4.4), spot(4.7, 4.4), spot(13.2, 6)], 0.32), bar(spot(-2.5, 4.4), spot(-2.5, 6), 0.4), bar(spot(4.7, 4.4), spot(4.7, 6), 0.4));
  }
  for (const x of [REAR + 0.2, FRONT - 0.2]) kit.add(brown, box(0.4, RIM - FLOOR + 0.02, 2 * HALF - 0.1, x, (RIM + FLOOR) / 2, 0));
  kit.add(paint('#93806a', 'planks'), box(FRONT - REAR - 0.6, 0.3, 2 * HALF - 0.6, (FRONT + REAR) / 2, FLOOR + 0.12, 0));
  logs(kit, 1.7, FLOOR + 0.15, 46, 16.4, 3);

  const edge = BEAM - COMMON.long / 2;
  kit.add(IRON, box(REAR - edge, 0.3, 16.2, (REAR + edge) / 2, FLOOR + 0.1, 0));
  railing(kit, edge + 0.2, 8.3, 13.6, [-6.7, -3, 2.8, 6.7]);
  steps(kit, edge + 0.1, edge + 3.7, [4.85, 2.95]);
  crank(kit, edge + 0.9, -1.1, 14);
  return kit;
}
