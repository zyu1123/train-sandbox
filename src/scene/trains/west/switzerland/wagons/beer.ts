import { bar, box, facePolygon, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { SIDES, pierced } from '../../../china/engines';
import { atEnd } from '../../../china/modern';
import { Car, FacePen, type SidePen, flanked, mirrored, prism } from '../../../kit';
import { BEAM, FLOOR, IRON, type Under, boards, crank, railing, steps, underframe } from './frame';

/** Van with thick walls that beer was sent in, cooled with ice. After the drawing of number 516353, whose brewery is left out. */

const SMALL: Under = { long: 51.25, axles: [-15.435, 15.815] };
const [REAR, FRONT] = [-18.25, 21.75];
const [HALF, EAVES] = [8.75, 21.6];
const DOOR = [-2.45, 5.95] as const;
/** The roof is an arc from one edge to the other. */
const ROOF: [number, number][] = Array.from({ length: 6 }, (_, i) => [9.03 * (1 - i / 5), 23.94 - 2.34 * (1 - i / 5) ** 2]);

const CREAM = '#e4dcc7';
const INK = '#4a463f';

function side(pen: SidePen): void {
  const X = (x: number): number => x - REAR;
  pen.fill(0, pen.width, pen.low, pen.high, CREAM);
  boards(pen, 0, pen.width, pen.low, pen.high, 0.82, shade(CREAM, 0.8), true);
  pen.fill(0, pen.width, pen.low, pen.low + 0.5, shade(CREAM, 0.7));
  pen.text('Pd', X(-8.4), 12.6, 1.05, INK, undefined, 'narrow');
  pen.text('516353', X(-8.4), 14, 1.05, INK, 3.3, 'narrow');
  pen.text('15 t', X(-16.6), 15.7, 0.75, INK, undefined, 'narrow');
  pen.text('11 070 kg', X(-16.2), 13.7, 0.6, INK, 2.4, 'narrow');
  pen.text('35 m3', X(18.4), 10.2, 0.6, INK, undefined, 'narrow');
  pen.fill(X(-17.7), X(-12.6), 8.2, 12.4, '#3d3a37');
  pen.quiet(X(-17.5), X(-12.8), 8.4, 12.2);
}

/** The door with its two leaves, their hinges at the corners and the wheel that shuts them tight. */
function door(pen: SidePen): void {
  const [w, low, high] = [pen.width, pen.low, pen.high];
  pen.fill(0, w, low, high, shade(CREAM, 0.95));
  pen.seam(0.35, w - 0.35, low + 0.35, high - 0.35, shade(CREAM, 0.55), 0.14);
  pen.fill(w / 2 - 0.09, w / 2 + 0.09, low + 0.3, high - 0.3, shade(CREAM, 0.5));
  for (const y of [low + 1.4, high - 1.7]) for (const [a, b] of [[0.1, 1.5], [w - 1.5, w - 0.1]]) pen.fill(a, b, y, y + 0.36, INK);
  pen.disc(w / 2 + 0.35, 13, 0.85, INK);
  pen.disc(w / 2 + 0.35, 13, 0.55, shade(CREAM, 0.95));
  pen.fill(w / 2 - 0.6, w / 2 + 2.1, 12.88, 13.12, INK);
  for (const x of [w / 2 - 0.5, w / 2 + 0.38]) pen.fill(x, x + 0.14, 9.2, 11.2, INK);
}

export function beerWagon(): Car {
  const kit = new Car();
  const cream = paint(CREAM);
  underframe(kit, SMALL);
  flanked(kit, REAR, FRONT, FLOOR, EAVES + 0.1, HALF, side);
  flanked(kit, ...DOOR, FLOOR + 0.1, 18.3, HALF + 0.33, door);
  const inner = ROOF.map(([a, y]): [number, number] => [a * 0.965, y - 0.28]);
  const pen = new FacePen(HALF, FLOOR, 23.8, 16);
  pen.fill(-HALF, HALF, pen.low, pen.high, CREAM);
  boards(pen, -HALF, HALF, pen.low, pen.high, 0.82, shade(CREAM, 0.8), true);
  const gable = mirrored([[HALF, FLOOR], [HALF, inner[0][1]], ...inner.slice(1)]);
  for (const end of SIDES) kit.paste(pen.canvas, atEnd(end, facePolygon(gable, end > 0 ? FRONT : -REAR)));
  kit.add(paint('#aeaba0'), prism([...mirrored(ROOF), ...mirrored(inner).reverse()], -22.9, 22.2));
  for (const s of SIDES) {
    kit.add(cream, box(DOOR[1] - DOOR[0] - 0.04, 10.7, 0.32, (DOOR[0] + DOOR[1]) / 2, FLOOR + 5.45, s * (HALF + 0.14)));
    kit.add(cream, box(DOOR[1] - DOOR[0] + 0.6, 0.35, 0.6, (DOOR[0] + DOOR[1]) / 2, 18.5, s * (HALF + 0.22)));
    kit.add(cream, box(FRONT - REAR, 0.5, 0.3, (FRONT + REAR) / 2, EAVES - 0.35, s * (HALF + 0.1)));
    for (const x of [REAR + 0.19, FRONT - 0.19]) kit.add(cream, box(0.5, EAVES - FLOOR - 0.6, 0.24, x, (EAVES + FLOOR) / 2 - 0.3, s * (HALF + 0.08)));
    // what holds up the end of the roof above the platform
    kit.add(cream, pierced([[REAR, 19.3], [REAR, 21.7], [REAR - 4.3, 21.7], [REAR - 4.3, 21.2]], [], 0.14, s * 8.3));
  }
  const edge = BEAM - SMALL.long / 2;
  kit.add(IRON, box(REAR - edge, 0.3, 16.6, (REAR + edge) / 2, FLOOR + 0.12, 0));
  railing(kit, edge + 0.2, 8, 13.7, [-3.3, 3.3]);
  for (const s of SIDES) kit.add(IRON, bar([REAR, 12.5, s * 8.1], [REAR - 0.5, 9, s * 8.1], 0.26));
  crank(kit, edge + 0.8, -3.4, 14.4);
  steps(kit, edge + 0.1, edge + 3.6, [4.7, 2.95]);
  steps(kit, DOOR[0], DOOR[1], [3.9]);
  return kit;
}
