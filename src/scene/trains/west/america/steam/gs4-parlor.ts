import { box, facePolygon, rod } from '../../../../drawing/build';
import { type Point, SIDES, type Spot } from '../../../china/engines';
import { Car, FacePen, M, SidePen, loft, roofAt } from '../../../kit';
import { END } from '../coaches/lightweight';
import { knuckle } from '../knuckle';
import { ROOF, SECTION, bands, cover, door, skirts, window } from './gs4-coaches';
import { BLACK, COAT, wall } from './gs4-look';

/**
 * The parlor car that closed the train, with a lounge behind the windows of its round end. That end is seen on a car in the same colours that ran
 * behind 4449 in 1986. It is the front here, as the car runs turned round; t is a distance back from its tip.
 */

/** Over the coupler that sticks out at the round end and the one at the other: 79 feet and 2 inches. */
const LONG = 150.8;
const { half: HALF, bottom: LOW, gutter: HIGH, rise: RISE } = SECTION;
const TIP = LONG / 2 - 1.7;
const REAR = END - LONG / 2;
/** Where the round end begins, and how long half the outline is. */
const TURN = TIP - HALF;
const ARC = (Math.PI / 2) * HALF;
const REACH = ARC + TURN - REAR;
/** The roof comes down over so much of the end. */
const SLOPE = 12.5;

const widthAt = (t: number): number => (t < HALF ? Math.sqrt(HALF ** 2 - (HALF - t) ** 2) : HALF);
const heightAt = (t: number, part: number): number => HIGH + (roofAt(SECTION, part * HALF) - HIGH) * (t < SLOPE ? Math.sqrt(1 - (1 - t / SLOPE) ** 2) : 1);

/** One side from the flat end to the tip, flattened out. The other one is the same in a mirror. */
function side(): HTMLCanvasElement {
  const pen = new SidePen(REACH, LOW, HIGH, false, 16);
  bands(pen);
  door(pen, 1.8);
  for (let x = 18; x < REACH - ARC - 12; x += 9.4) window(pen, x, x + 6.7);
  // round the end from its tip: half of the window in the door, and three more
  for (const [a0, a1] of [[-1, 1.45], [4.3, 7.9], [8.9, 11.6], [12.5, 14.1]]) window(pen, REACH - a1, REACH - a0);
  pen.line([[REACH - 2.3, LOW + 0.3], [REACH - 2.3, 20.6], [REACH, 20.6]], 0.14, 'rgba(60, 22, 12, 0.6)');
  return pen.canvas;
}

function shell(kit: Car): void {
  const right = [...Array.from({ length: 13 }, (_, i): Point => { const a = (Math.PI / 2) * (i / 12); return [TURN + HALF * Math.cos(a), HALF * Math.sin(a)]; }), [REAR, HALF] as Point];
  const drawing = side();
  kit.paste(drawing, wall(right, LOW, HIGH));
  kit.paste(drawing, wall([...right].reverse().map(([x, z]): Point => [x, -z]), LOW, HIGH, true));
  const stations = [TIP - REAR, SLOPE, ...Array.from({ length: 10 }, (_, i) => HALF * (1 - Math.cos(((9 - i) / 9) * (Math.PI / 2))))];
  kit.add(ROOF, loft(stations.map((t) => Array.from({ length: 21 }, (_, i): Spot => { const part = Math.cos((Math.PI * i) / 20); return [TIP - t, heightAt(t, part), widthAt(t) * part]; })), 1.2));
  // the flat end
  const wallEnd = Array.from({ length: 13 }, (_, i): Point => { const a = HALF * Math.cos((i / 12) * Math.PI); return [a, roofAt(SECTION, a)]; });
  const pen = new FacePen(HALF, LOW, HIGH + RISE, 8);
  pen.fill(-HALF, HALF, LOW, HIGH + RISE, BLACK);
  kit.paste(pen.canvas, facePolygon([[-HALF, LOW], [HALF, LOW], ...wallEnd], -REAR).rotateY(Math.PI));
  kit.add(M.dark, box(TURN - REAR - 0.12, 0.3, 2 * HALF - 0.12, (TURN + REAR) / 2, LOW + 0.2, 0), rod(HALF - 0.06, 0.3, 'y', TURN, LOW + 0.2, 0, 48));
}

export function parlorLounge(): Car {
  const kit = new Car();
  shell(kit);
  cover(kit, REAR, -1, END - 0.1);
  knuckle(kit, -LONG / 2, -1, LOW);
  knuckle(kit, LONG / 2, 1, LOW);
  const at = (t: number): number => TIP - t;
  skirts(kit, at, 37, TIP - REAR - 36, [{ d: TIP - REAR, way: -1 }]);
  // an apron under the round end, open in the middle for the coupler
  for (const s of SIDES) {
    const row = (y: number, r: number): Spot[] => Array.from({ length: 7 }, (_, i): Spot => { const a = 0.3 + (i / 6) * (Math.PI / 2 - 0.3); return [TURN + r * Math.cos(a), y, s * r * Math.sin(a)]; });
    const rows = [row(4, HALF - 0.9), row(LOW + 0.1, HALF - 0.3)].map((line) => (s > 0 ? line : line.reverse()));
    kit.add(COAT.black, loft([...rows, ...[...rows].reverse().map((line) => line.map(([x, y, z], i): Spot => (i % 6 ? [x - 0.3, y, z * 0.97] : [x, y, z]))), rows[0]]));
  }
  // red lamps on either shoulder and one over the door
  for (const s of SIDES) {
    const [x, z] = [TURN + HALF * Math.cos(1.05), HALF * Math.sin(1.05)];
    kit.add(COAT.black, box(1.6, 1.2, 1.1, x - 0.1, 20, s * z));
    kit.lamp('tail', 0.46, x + 0.72, 20, s * (z + 0.05));
  }
  kit.add(COAT.black, rod(0.75, 1.4, 'x', TIP - 0.1, 19.9, 0, 16));
  kit.lamp('tail', 0.56, TIP + 0.62, 19.9, 0);
  for (const t of [40, 70, 100, 125]) kit.add(ROOF, box(3.4, 0.5, 1.5, at(t), 25.55, t < 80 ? 2.4 : -2.4));
  return kit;
}
