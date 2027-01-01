import { type Assembly, bar, box, rod } from '../../../../drawing/build';
import { DARK, type Point, SIDES, type Side, type Spot, manhole, over, pierced, pipe } from '../../../china/engines';
import { type BogieStyle, Car, M, SidePen, loft, prism, slabUp } from '../../../kit';
import { knuckle } from '../knuckle';
import { BAND, BLACK, COAT, HALF, LINE, ORANGE, RED, SEAM, SILVER, wall } from './gs4-look';

/**
 * The tender of GS-4, with oil in front and water behind, which carries the bands of the engine on into the train. Measured through the same
 * cameras as the engine, on photographs of 4449 in Chicago, Bolam and Sacramento.
 */

/** Places are still distances from the front of the engine: this is where they are in the tender's own frame. */
const aft = (d: number): number => 164.4 - d;

const [FRONT, REAR] = [121, 205];
/** The bend of the corners at the far end, and where the bunker for the oil ends. */
const BEND = 1.8;
const BUNKER = 155.3;

/** The outline seen from above, back along the right side, round the far end and forwards again. */
const PLAN: Point[] = (() => {
  const corner = [0, 1, 2, 3, 4].map((i): Point => { const a = (Math.PI / 2) * (i / 4); return [aft(REAR - BEND + BEND * Math.sin(a)), HALF - BEND + BEND * Math.cos(a)]; });
  return [[aft(FRONT), HALF], [aft(BUNKER), HALF], ...corner, ...[...corner].reverse().map(([x, z]): Point => [x, -z]), [aft(BUNKER), -HALF], [aft(FRONT), -HALF]];
})();
const LONG = REAR - FRONT - BEND;
const ROUND = 2 * LONG + Math.PI * BEND + 2 * (HALF - BEND);

function sides(pen: SidePen): void {
  const { width, low, high } = pen;
  pen.fill(0, width, low, high, RED);
  pen.fill(0, width, BAND.sill, BAND.head, ORANGE);
  // rows of rivets, and the joint where the bottom of the oil tank slants forwards
  const rows = [127, 133, 139, 145, 151, ...Array.from({ length: 13 }, (_, i) => 156.5 + i * 3.75)];
  for (const p of [(d: number) => d - FRONT, (d: number) => width - (d - FRONT)]) {
    for (const d of rows) {
      for (let h = BAND.foot + 0.6; h < BAND.gutter - 0.4; h += 0.75) pen.disc(p(d), h, 0.1, h > BAND.sill && h < BAND.head ? SEAM.orange : SEAM.red);
    }
    pen.line([[p(BUNKER), BAND.head], [p(140), BAND.sill]], 0.1, SEAM.orange);
    // the front corner is black below, behind a silver curve
    const curve: Point[] = [[143.3, BAND.foot], [142.5, 8.6], [141.4, 9.5], [139.9, 10.45], [138.1, 11.35], [135.8, 12.2], [133.4, 12.75], [130.8, BAND.sill]];
    pen.poly([...curve, [FRONT, BAND.sill], [FRONT, BAND.foot]].map(([d, h]) => [p(d), h]), BLACK);
    pen.line(curve.map(([d, h]) => [p(d), h]), LINE, SILVER);
  }
  for (const h of [BAND.foot + LINE / 2, BAND.sill, BAND.head, BAND.gutter]) pen.fill(0, width, h - LINE / 2, h + LINE / 2, SILVER);
}

function tank(kit: Car): void {
  const pen = new SidePen(ROUND, BAND.foot, BAND.gutter + LINE / 2, false, 14);
  sides(pen);
  kit.paste(pen.canvas, wall(PLAN, BAND.foot, BAND.gutter + LINE / 2));
  // the oil bunker, whose sides go up straight to a rounded lid
  const lid: Point[] = [[9.95, 24.6], [9.3, 25.4], [7.6, 26], [4, 26.45], [0, 26.6]];
  const section: Point[] = [[HALF - 0.05, 21.5], [HALF - 0.05, 24.4], ...lid, ...lid.slice(0, -1).reverse().map(([z, y]): Point => [-z, y]), [0.05 - HALF, 24.4], [0.05 - HALF, 21.5]];
  kit.add(COAT.black, prism(section, aft(BUNKER), aft(124)), prism(section.map(([z, y]) => [z * 0.99, y > 22 ? 21.5 + (y - 21.5) * 0.72 : y]), aft(124.1), aft(FRONT)));
  for (const side of SIDES) kit.add(COAT.line, bar([aft(BUNKER), 24.45, side * HALF], [aft(124), 24.45, side * HALF], 0.24), bar([aft(124), 24.45, side * HALF], [aft(FRONT), 23.6, side * (HALF - 0.05)], 0.24));
  // behind it the top of the tank bends in from both sides, and down at the far end
  const rows = [BUNKER - 0.2, 170, 190, 195, 198, 200.5, 202.4, 203.6, 204.5, REAR - 0.02].map((d): Spot[] => {
    const t = Math.max(d - 195, 0) / (REAR - 195);
    const rise = 4 * Math.sqrt(1 - t * t);
    const turn = Math.max(d - (REAR - BEND), 0) / BEND;
    const half = HALF - 0.04 - BEND * (1 - Math.sqrt(1 - turn * turn));
    return Array.from({ length: 17 }, (_, i): Spot => {
      const a = (Math.PI * i) / 16;
      return [aft(d), BAND.gutter + rise * Math.sin(a) ** 0.86, half * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.86];
    });
  });
  kit.add(COAT.black, loft(rows.reverse()));
  kit.add(COAT.black, box(0.4, BAND.gutter - BAND.foot + 0.2, 2 * HALF - 0.04, aft(FRONT + 0.22), (BAND.gutter + BAND.foot) / 2, 0), box(1.6, 14, 13, aft(FRONT - 0.7), 15.4, 0));
}

/** What stands on top: the lids over oil and water, the rails, and the hoops over the ladder at the far end. */
function fittings(kit: Car): void {
  kit.add(COAT.black, box(9, 0.5, 5, aft(138), 26.7, 0), rod(1.3, 1.3, 'y', aft(130), 27, 0, 18), rod(1.45, 0.3, 'y', aft(130), 27.6, 0, 18), box(9, 0.8, 6.4, aft(173), 25.8, 0), manhole(aft(186), 25.5));
  for (const side of SIDES) {
    kit.add(COAT.deep, ...pipe(0.24, ...over(side, [aft(157.5), 25, 6.4], [aft(157.5), 26.7, 6.4], [aft(178), 26.7, 6.4], [aft(179.5), 25, 6.4])));
    for (const d of [164, 171]) kit.add(COAT.deep, rod(0.12, 1.9, 'y', aft(d), 25.8, side * 6.4, 6));
    const [z0, z1] = [side * 8.7, side * 6.2];
    for (const z of [z0, z1]) {
      const hoop: Spot[] = [[aft(205.7), 8.2, z], [aft(205.7), 22.4, z], [aft(204.6), 25.2, z], [aft(202), 27.1, z], [aft(198.6), 27.2, z], [aft(197), 25.6, z], [aft(196.8), 24, z]];
      kit.add(COAT.deep, ...pipe(0.24, ...hoop));
    }
    for (let h = 9.4; h < 22; h += 1.85) kit.add(COAT.deep, box(0.24, 0.22, 2.6, aft(205.7), h, (z0 + z1) / 2));
    for (const h of [9.4, 21]) kit.add(COAT.deep, ...[z0, z1].map((z) => bar([aft(205.8), h, z], [aft(204.7), h, z], 0.22)));
    // hand rails beside the gap to the cab
    for (const d of [121.6, 123.4]) kit.add(COAT.line, ...pipe(0.22, ...over(side, [aft(d), 20.5, 10], [aft(d), 20.3, 10.42], [aft(d), 9, 10.42], [aft(d), 8.8, 10])));
  }
  // lamps at the far end: one to run backwards by, and two red ones
  kit.add(COAT.black, box(1.8, 0.6, 1.6, aft(203.4), 24.2, 0), rod(1.05, 2.2, 'x', aft(204.4), 25.1, 0, 20, 0.7), rod(1.15, 0.3, 'x', aft(205.4), 25.1, 0, 20));
  kit.lamp('rear-head', 0.9, aft(205.6), 25.1, 0);
  for (const side of SIDES) {
    kit.add(COAT.black, box(0.7, 1.1, 1.1, aft(205.2), 22.6, side * 5), rod(0.52, 0.5, 'x', aft(205.6), 22.6, side * 5, 14));
    kit.lamp('rear-tail', 0.42, aft(205.8), 22.6, side * 5);
  }
}

function underframe(kit: Car): void {
  const [front, rear] = [FRONT + 0.3, REAR + 0.4];
  const middle = aft((front + rear) / 2);
  kit.add(COAT.black, box(rear - front, 1, 2 * HALF - 0.5, middle, 7.5, 0));
  kit.add(M.dark, box(rear - front - 4, 1.8, 5, middle, 6.2, 0));
  for (const side of SIDES) {
    // a channel runs along under the tank
    for (const h of [7.05, 7.78]) kit.add(COAT.deep, box(rear - front, 0.16, 0.5, middle, h, side * (HALF - 0.2)));
    // the box between the trucks
    const chest: Point[] = [[179.5, 7.4], [177.8, 5.4], [175.6, 3.65], [162.4, 3.65], [160.8, 5.4], [159, 7.4]].map(([d, h]) => [aft(d), h]);
    kit.add(COAT.black, slabUp(chest, 0.6, side * 7.6));
    for (const d of [164.5, 168.8, 173]) kit.add(COAT.deep, box(0.3, 3, 0.2, aft(d), 5.5, side * 8.25));
    // steps at both ends
    for (const [d, foot] of [[122, 2.6], [124.4, 2.6], [202.4, 2.9], [204.8, 2.9]]) kit.add(COAT.deep, box(0.26, 7.6 - foot, 0.26, aft(d), (7.6 + foot) / 2, side * 9.6));
    for (const [d, foot] of [[123.2, 2.7], [203.6, 3]]) for (const h of [foot, foot + 2.1]) kit.add(COAT.deep, box(2.6, 0.2, 1, aft(d), h, side * 9.5));
  }
  kit.add(DARK, box(14, 3.4, 14.6, aft(169), 5.6, 0));
  knuckle(kit, aft(209.8), -1, 7.2);
  kit.add(M.steel, ...pipe(0.4, [aft(205), 6.6, 2.6], [aft(207), 5, 2.9], [aft(208.4), 3.4, 2.4]));
}

export function gs4Tender(): Car {
  const kit = new Car();
  tank(kit);
  fittings(kit);
  underframe(kit);
  return kit;
}

/** Three axles in one casting, whose sides rise over the boxes of the axles, with coil springs between them. `end` is where its brake cylinders are. */
const six = (end: Side): BogieStyle => ({
  base: 20.7,
  wheel: 2.86,
  frame: 'none',
  axles: [10.35, 0, -10.35],
  wheels: ['#8d8981', '#5e5b55', '#77736b'],
  own(kit: Assembly) {
    const half: Point[] = [[0, 5.9], [6.4, 5.7], [10.35, 5.9], [13.2, 5.4], [13.6, 4.4], [11.9, 4.2], [11.9, 1.9], [8.8, 1.9], [8.6, 3.9], [1.7, 3.9], [1.55, 1.9], [0, 1.9]];
    const profile = [...half.map(([x, h]): Point => [-x, h]).reverse(), ...half.slice(1, -1)].reverse();
    for (const side of SIDES) {
      const z = side * 7.1;
      kit.add(COAT.deep, pierced(profile, [], 0.42, z));
      for (const x of [10.35, 0, -10.35]) kit.add(COAT.deep, box(2.1, 2.3, 1.2, x, 2.9, z), rod(0.85, 0.5, 'z', x, 2.86, side * 7.85, 16));
      for (const x of [5.2, -5.2]) {
        kit.add(COAT.deep, box(5.6, 0.5, 1, x, 1.7, z));
        for (const dx of [-1.1, 1.1]) kit.add(M.dark, rod(0.8, 2.2, 'y', x + dx, 2.9, side * 7.2, 12), ...[2.2, 2.9, 3.6].map((y) => rod(0.95, 0.24, 'y', x + dx, y, side * 7.2, 12)));
      }
      const x = end * 11.6;
      kit.add(COAT.grey, rod(1.25, 0.4, 'x', x + end * 1.9, 5.6, side * 8.2, 18));
      kit.add(COAT.black, rod(1.2, 3.6, 'x', x, 5.6, side * 8.2, 18), rod(0.24, 5, 'x', x - end * 4, 5.6, side * 8.2, 8));
    }
    kit.add(M.dark, box(3, 1.4, 14, 5.2, 5, 0), box(3, 1.4, 14, -5.2, 5, 0), box(1.2, 1, 14, 13, 4.9, 0), box(1.2, 1, 14, -13, 4.9, 0), rod(0.6, 13.6, 'z', 0, 2.86, 0, 10));
  },
});

/** The trucks of the tender, front and rear: their brake cylinders are at the ends that look at each other. */
export const TENDER_TRUCKS = [six(-1), six(1)];
