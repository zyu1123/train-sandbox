import { bar, box, facePolygon, pipe, rod, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { SIDES, type Spot, pierced } from '../../../china/engines';
import { atEnd } from '../../../china/modern';
import { Car, FacePen, type SidePen, flanked, mirrored, prism, slab } from '../../../kit';
import { FLOOR, IRON, type Under, WHITE, crank, railing, slate, steps, underframe } from './frame';

/**
 * Guard's van Db, which closes a goods train. Some 385 of them were built from 1957 on, on the frames of old coaches,
 * and the railwaymen called them after the satellite of that year: Sputnik, the one that goes with you. It is a cabin
 * with a bay to look out of, and in front of its door a porch and a platform for the man at the brake. That end has
 * the tail lamp, and is the front one here. After a photograph of number 10651.
 */

const VAN: Under = { long: 57.75, axles: [-15.625, 15.625] };
const HALF = 8.75;
/** The cabin between its walls, and how far its roof reaches. */
const [REAR, DOOR] = [-12.675, 8.775];
const [BACK, PORCH] = [-14.1, 16.75];
/** The bay: at the wall and further out. */
const BAY = { at: [-2.75, 7.8], out: [-2, 7.05], z: 9.6, y: [12.45, 19.3] } as const;
/** The platforms at either end stop here. */
const EDGE = VAN.long / 2 - 3.95;
const ARCH: [number, number][] = [[8.8, 20.1], [8.36, 21], [7.42, 21.95], [4.96, 23.4], [2.5, 24.05], [0, 24.2]];

const BROWN = '#76493b';
const RAIL = paint('#c9c4b5', 'bare');
const LINE = shade(BROWN, 0.6);
/** What turns with the wind on the roof. */
const VANE = paint('#8d8a81');

function side(pen: SidePen): void {
  const X = (x: number): number => x - REAR;
  pen.fill(0, pen.width, pen.low, pen.high, BROWN);
  pen.modelling(0.12);
  pen.pane(X(-8.95), X(-4.55), 12.95, 18.2, 0.5, '#cfcabc', 0.24);
  pen.fill(X(-8.8), X(-4.7), 15.45, 15.7, '#cfcabc');
  pen.text('Db', X(5.95), 9.85, 0.95, WHITE, undefined, 'narrow');
  pen.text('10651', X(4.45), 9.85, 0.95, WHITE, 2, 'narrow');
  pen.text('11 t', X(5.1), 8.95, 0.5, WHITE, undefined, 'narrow');
  pen.text('100 km/h', X(5.1), 8.2, 0.5, WHITE, undefined, 'narrow');
  slate(pen, X(-11.9), X(-8.9), 7.75, 10.4);
}

/** The wall that the door to the porch is in, and the plain one at the other end. */
function wall(door: boolean): FacePen {
  const pen = new FacePen(HALF, FLOOR, 24.1, 16);
  pen.fill(-HALF, HALF, pen.low, pen.high, door ? shade(BROWN, 0.9) : BROWN);
  if (!door) return pen;
  pen.seam(-3.2, 1.7, 7.9, 19.2, LINE, 0.12);
  pen.line([[-2.75, 13.2], [-2.75, 14.3]], 0.16, WHITE);
  pen.line([[-2.75, 13.75], [-2.1, 13.75]], 0.16, WHITE);
  return pen;
}

function bay(kit: Car): void {
  const { at: [a0, a1], out: [b0, b1], z, y: [low, high] } = BAY;
  const brown = paint(BROWN);
  // the narrow panes in its slanting sides, for a look along the train
  const slit = new FacePen(0.55, low, high, 16);
  slit.fill(-0.55, 0.55, low, high, shade(BROWN, 0.86));
  slit.pane(-0.36, 0.36, 13.1, 18.7, 0.34, LINE, 0.1);
  for (const s of SIDES) {
    const plan = (d: number): [number, number][] => [[a0 - d, s * 8.7], [b0 - d, s * (z + d)], [b1 + d, s * (z + d)], [a1 + d, s * 8.7]];
    kit.add(brown, slab(plan(0), low, high), slab(plan(0.12), high, high + 0.22), slab(plan(0.12), low - 0.22, low));
    for (const way of SIDES) {
      const [from, to] = way > 0 ? [a1, b1] : [a0, b0];
      const turn = Math.atan2(z - HALF, Math.abs(from - to));
      const pane = facePolygon([[-0.55, low + 0.04], [0.55, low + 0.04], [0.55, high - 0.04], [-0.55, high - 0.04]], 0.04);
      kit.paste(slit.canvas, pane.rotateY(-s * (way > 0 ? Math.PI / 2 - turn : Math.PI / 2 + turn)).translate((from + to) / 2, 0, (s * (z + HALF)) / 2));
    }
  }
  flanked(kit, b0 + 0.03, b1 - 0.03, low + 0.04, high - 0.04, z + 0.03, (pen) => {
    pen.fill(0, pen.width, pen.low, pen.high, BROWN);
    for (const x of [0.65, 5]) pen.pane(x, x + 3.35, 13.05, 18.6, 0.6, LINE, 0.2);
  });
}

export function van(): Car {
  const kit = new Car();
  const brown = paint(BROWN);
  underframe(kit, VAN);
  flanked(kit, REAR, DOOR, FLOOR, 20.3, HALF, side);
  const gable = mirrored([[HALF, FLOOR], [HALF, 20.2], ...ARCH.slice(1).map(([a, y]): [number, number] => [a * 0.98, y - 0.2])]);
  for (const end of SIDES) kit.paste(wall(end > 0).canvas, atEnd(end, facePolygon(gable, end > 0 ? DOOR : -REAR)));
  bay(kit);

  // the roof, with a fold on either side of its middle and a deeper board under its edge above the porch
  const inner = (by: number): [number, number][] => ARCH.map(([a, y], i) => [a * (1 - by * 0.035), i ? y - by * 0.42 : y]);
  const shell = (by: number, x0: number, x1: number) => prism([...mirrored(ARCH), ...mirrored(inner(by)).reverse()], x0, x1);
  const grey = paint('#c2bfb3');
  kit.add(grey, shell(0.8, BACK, PORCH));
  kit.add(paint('#5b4a42'), prism([...mirrored(inner(0.7)), ...mirrored(inner(1.2)).reverse()].map(([a, y]) => [a, y + 0.06] as const), DOOR + 0.02, PORCH - 0.5));
  kit.add(brown, prism([...mirrored(inner(0.7)), ...mirrored(inner(2.4)).reverse()], PORCH - 0.6, PORCH - 0.15));
  for (const s of SIDES) for (const [a, y] of [[2.6, 24.06], [5.6, 23.1]]) kit.add(grey, box(PORCH - BACK - 0.6, 0.2, 0.34, (PORCH + BACK) / 2, y, s * a));
  for (const [x, r] of [[-0.8, 1.02], [-2.9, 0.86]]) kit.add(VANE, rod(r, 1.3, 'x', x, 25.35, 0, 14), rod(0.4, 1.4, 'y', x, 24.4, 0, 8));

  // the floor, the rails of the porch and what one holds on to when climbing up
  const deck = paint('#8b7c69', 'planks');
  kit.add(deck, box(EDGE - DOOR, 0.3, 16.8, (EDGE + DOOR) / 2, FLOOR + 0.15, 0), box(REAR + EDGE, 0.3, 15.6, (REAR - EDGE) / 2, FLOOR + 0.15, 0));
  for (const s of SIDES) {
    const spot = (x: number, y: number): Spot => [x, y, s * 8.35];
    kit.add(RAIL, rod(0.2, 13, 'y', PORCH - 0.5, 14, s * 8.35, 8), ...[9.2, 14.2].map((y) => bar(spot(DOOR, y), spot(PORCH - 0.5, y), 0.3)));
    kit.add(RAIL, ...pipe([spot(PORCH - 0.5, 13.7), spot(17.7, 13.6), spot(18, 13.1), spot(17.1, 10), spot(PORCH - 0.5, 9.7)], 0.28));
    const low = (x: number, y: number): Spot => [x, y, s * 7.5];
    kit.add(RAIL, ...pipe([low(REAR, 9.1), low(-24, 9.1), low(-24.6, 8.6), low(-24.6, FLOOR - 0.3)], 0.28));
    // the case below the cabin, with a flap in it
    kit.add(IRON, pierced([[-1, 3.5], [4.3, 3.5], [5.6, 7.3], [-2.1, 7.3]], [], 0.7, s * 7.6), box(4.5, 2.5, 0.16, 1.6, 5.1, s * 8.34));
  }
  railing(kit, EDGE + 0.1, 8.2, 13.75, [-3.9, 2.8], RAIL);
  crank(kit, EDGE - 0.4, 4.9, 14.6);
  steps(kit, 17.9, 24.6, [6.35, 4.85, 3.15]);
  // a chest on the porch
  kit.add(IRON, box(4, 4.1, 5.3, 14.3, FLOOR + 2.3, -2.6));

  // the lamp that stands on the beam
  kit.add(IRON, box(0.5, 2.2, 0.7, EDGE - 0.3, 8.6, -5), rod(0.78, 0.9, 'x', EDGE - 0.3, 10.25, -5, 14));
  kit.lamp('tail', 0.62, EDGE + 0.17, 10.25, -5);
  return kit;
}
