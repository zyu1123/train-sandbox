import { box, facePolygon } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { Car, FacePen, M, SidePen, loft, roofAt, tapered } from '../../../kit';
import { DARK, type Point, SIDES, type Spot, pipe } from '../../../china/engines';
import { wall } from './gs4-look';
import { type Edge, OPENING, ROOF, SECTION, TRUCK, aerial, collar, door, ground, lids, skirt, underneath, window } from './j3a-coaches';
import { COAT, SEAM, band } from './j3a-look';
import { knuckle } from '../knuckle';

/**
 * The car that closed the grey train, with a lounge behind the windows of its round end. That end is half an ellipse, fitted together with a camera
 * to a photograph of one side; the lamps, the sign and the plate over the coupler are those of a photograph of April 1939. It is the front here,
 * as the car runs turned round; t is a distance back from its tip.
 */

const LONG = 156.13;
const { half: HALF, bottom: LOW, gutter: HIGH, rise: RISE } = SECTION;
const [TIP, REAR] = [LONG / 2, -LONG / 2];
/** How long the round end is, and where it begins. */
const DEPTH = 19.3;
const TURN = TIP - DEPTH;
/** The roof comes down over so much of it, at first slowly and at the very end steeply. */
const SLOPE = 13;

/** The outline seen from above, drawn in by `less`. */
const edge: Edge = (t, less) => {
  if (t >= DEPTH) return [TIP - t, HALF - less];
  const turn = Math.acos(1 - t / DEPTH);
  return [TURN + (DEPTH - less) * Math.cos(turn), (HALF - less) * Math.sin(turn)];
};
const BOW = Array.from({ length: 15 }, (_, i) => DEPTH * (1 - Math.cos((Math.PI / 2) * (i / 14))));
const RIGHT: Point[] = [...BOW.map((t) => edge(t, 0)), [REAR, HALF]];
const REACH = RIGHT.slice(1).reduce((sum, [x, z], i) => sum + Math.hypot(x - RIGHT[i][0], z - RIGHT[i][1]), 0);

/** Windows of the lounge, measured along the side from the tip, and those of the rooms in front of it, from the other end. */
const ROUND: Point[] = [[5.1, 10.5], [11.9, 17.5], [19, 24.4]];
const STRAIGHT: Point[] = [[82.5, 88.5], [91.8, 100.1], [104.6, 111.2], [123.2, 131]];

/** One side from the flat end to the tip, flattened out. The other one is the same in a mirror. */
function side(): HTMLCanvasElement {
  const pen = new SidePen(REACH, LOW, HIGH, false, 16);
  ground(pen);
  band(pen, 7.7, REACH);
  door(pen, 1.9, 7);
  for (const [x0, x1] of STRAIGHT) window(pen, x0, x1);
  for (const [a0, a1] of ROUND) window(pen, REACH - a1, REACH - a0);
  // half of the door in the tip with its narrow window
  window(pen, REACH - 1.1, REACH + 1);
  pen.line([[REACH - 2.5, LOW + 0.4], [REACH - 2.5, 20.4], [REACH, 20.4]], 0.14, SEAM);
  pen.line([[REACH - 17.1, 9.7], [REACH - 12, 9.7]], 0.17, '#e2e3dc');
  return pen.canvas;
}

function shell(kit: Car): void {
  const drawing = side();
  kit.paste(drawing, wall(RIGHT, LOW, HIGH));
  kit.paste(drawing, wall([...RIGHT].reverse().map(([x, z]): Point => [x, -z]), LOW, HIGH, true));
  const height = (t: number, part: number): number => HIGH + (roofAt(SECTION, part * HALF) - HIGH) * (t < SLOPE ? (1 - (1 - t / SLOPE) ** 2) ** 0.3 : 1);
  const rows = [TIP - REAR, DEPTH, 14.5, 10.6, 7.4, 4.8, 2.8, 1.4, 0.5, 0].map((t) => Array.from({ length: 17 }, (_, i): Spot => { const part = Math.cos((Math.PI * i) / 16); return [TIP - t, height(t, part), edge(t, 0)[1] * part]; }));
  kit.add(ROOF, loft(rows, 1.2));
  // the flat end, and the floor
  const arch = Array.from({ length: 13 }, (_, i): Point => { const a = HALF * Math.cos((i / 12) * Math.PI); return [a, roofAt(SECTION, a)]; });
  const pen = new FacePen(HALF, LOW, HIGH + RISE, 8);
  pen.fill(-HALF, HALF, LOW, HIGH + RISE, '#4d5154');
  kit.paste(pen.canvas, facePolygon([[-HALF, LOW], [HALF, LOW], ...arch], -REAR).rotateY(Math.PI));
  const floor = [...BOW.filter((_, i) => i % 2 === 0).map((t) => edge(t, 0.06)), [REAR + 0.1, HALF - 0.06] as Point];
  const round = [...floor, ...floor.slice(1).reverse().map(([x, z]): Point => [x, -z])];
  kit.add(M.dark, tapered(round, round, LOW + 0.05, LOW + 0.35));
}

function skirts(kit: Car): void {
  const [near, far] = [TRUCK, LONG - TRUCK];
  skirt(kit, edge, OPENING.map(([h, half]) => [h, near + half, far - half]));
  skirt(kit, edge, OPENING.map(([h, half]) => [h, far + half, LONG - 2]));
  const over = (middle: number): [number, number, number][] => OPENING.slice(3).map(([h, half]) => [h, middle - half, middle + half]);
  skirt(kit, edge, over(far));
  skirt(kit, edge, over(near), 5);
  // round the end it goes on as an apron, which is open in the middle for the coupler
  skirt(kit, edge, OPENING.map(([h, half]) => [h, 0.95, near - half]), 5);
  underneath(kit, TIP - 78);
  kit.add(DARK, box(9, 3, 5.4, TIP - 6, 5.4, 0));
}

export function roundEnd(): Car {
  const kit = new Car();
  shell(kit);
  collar(kit, REAR, -1);
  skirts(kit);
  knuckle(kit, TIP + 1.7, 1, LOW);
  // a red lamp that stands out from either shoulder
  for (const s of SIDES) {
    const [x, z] = edge(11, 0);
    kit.add(COAT.light, box(2, 1, 1.5, x, 20.1, s * (z + 0.35)));
    kit.lamp('tail', 0.42, x + 1.05, 20.1, s * (z + 0.6));
  }
  // the lit sign under the window of the door, without a name, and the plate over the coupler
  kit.add(COAT.dark, box(0.4, 4.6, 3.8, TIP + 0.1, 10.3, 0));
  kit.add(paint('#ece6cd'), box(0.2, 4.2, 3.4, TIP + 0.3, 10.3, 0));
  kit.add(COAT.bright, box(2.6, 1.3, 8.4, TIP - 1, 7.35, 0));
  aerial(kit, (t) => TIP - t, 34, 144);
  lids(kit, (t) => TIP - t, [30, 90]);
  // a rail bent round under the end
  for (const s of SIDES) kit.add(COAT.rail, ...pipe(0.16, ...[3.4, 5, 6.8].map((t): Spot => { const [x, z] = edge(t, -0.1); return [x, 5.2, s * z]; })));
  return kit;
}
