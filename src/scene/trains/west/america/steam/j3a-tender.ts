import { type Assembly, bar, box, rod } from '../../../../drawing/build';
import { type BogieStyle, Car, M, SidePen, loft, prism } from '../../../kit';
import { DARK, type Point, SIDES, type Spot, manhole, over, pierced, pipe } from '../../../china/engines';
import { along, wall } from './gs4-look';
import { BAND, COAT, LIGHT, SEAM, band } from './j3a-look';
import { knuckle } from '../knuckle';

/**
 * The tender of J-3a, whose sides go up in one piece from low over the rails to the crown of the roof, as high as the cab in front and a little
 * higher than the cars behind. Measured through the same cameras as the engine; its far end is on none of the photographs, and how it looks is
 * assumed.
 */

/** Places are still distances from the front of the engine: this is where they are in the tender's own frame. */
const aft = (d: number): number => 145.55 - d;

const [FRONT, REAR] = [109.4, 183.3];
const HALF = 9.85;
/** Where the upright part of the side begins and ends, and the lower edge of what is bent in under it. */
const [SILL, EAVES, FOOT] = [7.9, 21.5, 4];
/** The bend of the corners at the far end, and the slanting corner at the front as (d, half the width). */
const BEND = 1.8;
const CORNER: Point[] = [[108.5, 7.6], [108.9, 9.1], [FRONT, HALF]];

/** The outline seen from above, back along the right side and round to the middle of the far end. `less` draws it in all round. */
const outline = (less: number): Point[] => {
  const turn = [0, 1, 2, 3, 4].map((i): Point => { const a = (Math.PI / 2) * (i / 4); return [aft(REAR - BEND + (BEND - less * 0.8) * Math.sin(a)), HALF - BEND + (BEND - less) * Math.cos(a)]; });
  const right: Point[] = [...CORNER.map(([d, z]): Point => [aft(d), z - less]), [aft(145), HALF - less], ...turn];
  return [...right, ...[...right].reverse().map(([x, z]): Point => [x, -z])];
};
/** Half its roof from the eaves up to the crown: how far out as a part of the whole, and how high above the eaves. */
const VAULT: Point[] = [[1, 0], [0.999, 0.7], [0.987, 1.4], [0.954, 1.95], [0.873, 2.75], [0.72, 3.7], [0.58, 4.4], [0.4, 5.2], [0.2, 5.85], [0, 6.1]];
const reach = (line: Point[]): number => line.slice(1).reduce((sum, [x, z], i) => sum + Math.hypot(x - line[i][0], z - line[i][1]), 0);
const ROUND = reach(outline(0));
/** How far round it the straight side begins, and where the drawing leaves that for the far end. */
const START = reach(outline(0).slice(0, 3));
const STOP = START + (REAR - BEND - FRONT) + 1.2;

function sides(pen: SidePen): void {
  const { width, low, high } = pen;
  pen.fill(0, width, low, high, LIGHT);
  band(pen, 0, STOP);
  band(pen, width - STOP, width);
  for (const p of [(d: number) => START + d - FRONT, (d: number) => width - START - (d - FRONT)]) {
    // the joints of its sheets, and the hatches over the coal
    for (const d of [123.6, 139, 154.6, 170]) for (const [h0, h1] of [[low, BAND.middle - BAND.half], [BAND.middle + BAND.half, high]]) pen.line([[p(d), h0], [p(d), h1]], 0.1, SEAM);
    pen.line([[p(112), high], [p(112), 19.6], [p(168), 19.6], [p(168), high]], 0.1, SEAM);
  }
}

function body(kit: Car): void {
  const pen = new SidePen(ROUND, SILL, EAVES, false, 14);
  sides(pen);
  kit.paste(pen.canvas, wall(outline(0), SILL, EAVES));
  // the lower part, which bends in under the sill
  const under: [less: number, h: number][] = [[0.75, FOOT], [0.36, 5], [0.12, 6.2], [0.01, 7.4], [0, SILL]];
  kit.add(COAT.light, loft(under.map(([less, h]) => outline(less).map(([x, z]): Spot => [x, h, z]))));
  kit.add(COAT.seam, loft([SILL - 0.06, SILL + 0.06].map((h) => outline(-0.03).map(([x, z]): Spot => [x, h, z]))));
  // the roof: level almost as far as the last axle, and from there down to the far end in one long bend
  const rows = [...CORNER.map(([d]) => d), 140, 163, 167, 171, 174.6, 177.6, 180, 181.5, 182.19, 182.77, 183.16, REAR - 0.02].map((d): Spot[] => {
    const t = Math.max(d - 163, 0) / (REAR - 163);
    const rise = 0.2 + 0.8 * (1 - t ** 2.2) ** 0.62;
    const turn = Math.max(d - (REAR - BEND), 0) / BEND;
    const half = (d < FRONT ? along(CORNER, d) : HALF) - BEND * (1 - Math.sqrt(1 - turn * turn));
    const right = VAULT.map(([z, y]): Spot => [aft(d), EAVES + y * rise, z * half]);
    return [...right, ...right.slice(0, -1).reverse().map(([x, y, z]): Spot => [x, y, -z])];
  });
  // where it ends it goes straight down to the upper edge of the wall
  const last = rows[rows.length - 1].map(([x, , z]): Spot => [x, EAVES, z]);
  kit.add(COAT.light, loft([last, ...[...rows].reverse()], 0.7));
  // its front wall, and the black hood that covers the gap to the cab
  const vault = rows[2].map(([, y, z]): Point => [z * 0.985, y - 0.15]);
  kit.add(DARK, prism([[HALF - 0.2, FOOT + 1], ...vault, [0.2 - HALF, FOOT + 1]], aft(110.4), aft(109.6)));
  kit.add(DARK, prism([[7.3, 7], ...vault.map(([z, y]): Point => [z * 0.88, y - 0.5]), [-7.3, 7]], aft(109.8), aft(106)));
}

function fittings(kit: Car): void {
  // the lids over the coal lie flush in the roof, and behind them is the way down to the water
  const [front, rear] = [112.5, 152];
  for (const side of SIDES) kit.add(COAT.seam, box(rear - front, 0.12, 0.1, aft((front + rear) / 2), 26.82, side * 3.6));
  for (const d of [front, 122.4, 132.2, 142.1, rear]) kit.add(COAT.seam, bar([aft(d), 26.86, -3.6], [aft(d), 27.62, 0], 0.1), bar([aft(d), 27.62, 0], [aft(d), 26.86, 3.6], 0.1));
  kit.add(COAT.light, manhole(aft(160), 26.9));
  for (const side of SIDES) {
    kit.add(COAT.rail, ...pipe(0.22, ...over(side, [aft(109.2), 20.6, 8.6], [aft(108.5), 20.4, 8.7], [aft(108.5), 9.2, 8.7], [aft(109.2), 9, 8.6])));
    // steps at the far corners, and a lamp on either side of the ladder
    for (const h of [1.9, 3.2]) kit.add(COAT.dark, box(2.4, 0.2, 1.6, aft(181), h, side * 8.2));
    for (const d of [180, 182]) kit.add(COAT.dark, box(0.24, 5.8, 0.3, aft(d), 4.6, side * 8.3));
    kit.add(COAT.dark, box(0.7, 1.1, 1.1, aft(REAR + 0.1), 19.2, side * 6.6), rod(0.5, 0.5, 'x', aft(REAR + 0.5), 19.2, side * 6.6, 14));
    kit.lamp('rear-tail', 0.42, aft(REAR + 0.72), 19.2, side * 6.6);
  }
  // a ladder up the far end, bent over at the top, and the lamp to run backwards by
  const [z0, z1] = [-4.6, -2.4];
  for (const z of [z0, z1]) kit.add(COAT.light, ...pipe(0.24, [aft(REAR + 0.6), 5.4, z], [aft(REAR + 0.6), 22.6, z], [aft(181), 25.4, z], [aft(179.6), 24.4, z]), bar([aft(REAR + 0.6), 6, z], [aft(REAR - 0.4), 6, z], 0.2), bar([aft(REAR + 0.6), 19.6, z], [aft(REAR - 0.2), 19.6, z], 0.2));
  for (let h = 6.4; h < 22; h += 1.85) kit.add(COAT.light, box(0.2, 0.2, z1 - z0, aft(REAR + 0.6), h, (z0 + z1) / 2));
  kit.add(COAT.light, rod(0.95, 2.4, 'x', aft(182.6), 24, 0, 20, 0.8), box(1.6, 1.4, 1.3, aft(182), 23, 0));
  kit.add(COAT.bright, rod(1.05, 0.3, 'x', aft(183.7), 24, 0, 20));
  kit.lamp('rear-head', 0.8, aft(183.85), 24, 0);
}

function underframe(kit: Car): void {
  const [front, rear] = [FRONT + 0.6, REAR - 0.5];
  const middle = aft((front + rear) / 2);
  kit.add(M.dark, box(rear - front, 0.5, 2 * HALF - 0.4, middle, 7.6, 0), box(rear - front - 6, 1.6, 5, middle, 6.6, 0), box(9, 3.4, 14, aft(143.6), 5.9, 0));
  kit.add(COAT.dark, box(1, 2.6, 15, aft(REAR - 0.7), 6.3, 0));
  knuckle(kit, aft(185.6), -1, 7.4);
  kit.add(M.steel, ...pipe(0.4, [aft(183), 5.6, 2.6], [aft(184), 4.2, 2.9], [aft(185), 3, 2.4]));
}

export function j3aTender(): Car {
  const kit = new Car();
  body(kit);
  fittings(kit);
  underframe(kit);
  return kit;
}

/** Three axles four and a half feet apart in one casting, of which only the lower half looks out from under the sides. */
const PITCH = 8.57;
const six: BogieStyle = {
  base: 2 * PITCH,
  wheel: 2.86,
  frame: 'none',
  axles: [PITCH, 0, -PITCH],
  wheels: ['#a9aca9', '#63686a', '#85898a'],
  own(kit: Assembly) {
    const half: Point[] = [[0, 5.6], [5, 5.4], [PITCH, 5.7], [10.9, 5.2], [11.4, 4.3], [10, 4], [10, 1.8], [7.2, 1.8], [7, 3.8], [1.6, 3.8], [1.5, 1.8], [0, 1.8]];
    const profile = [...half.map(([x, h]): Point => [-x, h]).reverse(), ...half.slice(1, -1)].reverse();
    for (const side of SIDES) {
      const z = side * 7;
      kit.add(COAT.deep, pierced(profile, [], 0.42, z));
      for (const x of [PITCH, 0, -PITCH]) kit.add(COAT.deep, box(2, 2.2, 1.1, x, 2.9, z), rod(0.85, 0.5, 'z', x, 2.86, side * 7.7, 16));
      for (const x of [PITCH / 2, -PITCH / 2]) {
        kit.add(COAT.deep, box(4.4, 0.5, 1, x, 1.7, z));
        kit.add(M.dark, rod(0.95, 2.2, 'y', x, 2.9, side * 7.1, 12), ...[2.2, 2.9, 3.6].map((y) => rod(1.1, 0.24, 'y', x, y, side * 7.1, 12)));
      }
    }
    kit.add(M.dark, box(3, 1.2, 14, PITCH / 2, 4.9, 0), box(3, 1.2, 14, -PITCH / 2, 4.9, 0), rod(0.6, 13.6, 'z', 0, 2.86, 0, 10));
  },
};
export const TENDER_J3A = [six, six];
