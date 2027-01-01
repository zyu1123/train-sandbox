import type * as THREE from 'three';
import type { Livery } from '../../../../../data/trains';
import { bar, box, facePolygon, pipe, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { Car, M, type Outline, bothSides, laidOn, loft, oval, slab, slabUp, tapered, twin } from '../../../kit';
import type { Stock } from '../../../stock';
import { type Paper, type Point, type Spot, papered } from '../../kit/papered';
import { coach } from './acela-coach';
import { FLANK, LAMPS, NOSE, SKIRT, face, flank } from './acela-paint';
import { roof } from './acela-roof';
import { GUTTER, REAR, X, above, ahead, beside, cab, facing, low, plan, wall, wide } from './acela-shape';
import { COACH_TRUCK, POWER_TRUCKS } from './acela-truck';

/**
 * The first train of America that was built to run at 240 km/h: a power car at either end, and coaches between them whose sides lean inwards, so that
 * they may tilt. The power car is as six photographs of six of them agree that it was.
 */

const DARK = paint('#454f56');
const BLACK = paint('#30383d', 'bare');
const place = ([d, a, h]: Spot): Spot => [X(d), h, a];

/** The nose is cut from the drawing seen from ahead and above, and what faces sideways from those of the sides. */
function papers(nose: HTMLCanvasElement, [right, left]: readonly HTMLCanvasElement[]): Paper[] {
  const along = (x: number): number => (x - X(REAR)) / (REAR - FLANK.front);
  const up = (h: number): number => (h - FLANK.low) / (FLANK.high - FLANK.low);
  const sideways = ({ x, y, z }: THREE.Vector3, s: number): boolean => s * z > 1.15 * (0.8 * x + 0.6 * y);
  return [
    { canvas: right, at: ([x, h]) => [along(x), up(h)], shows: (way) => sideways(way, 1) },
    { canvas: left, at: ([x, h]) => [1 - along(x), up(h)], shows: (way) => sideways(way, -1) },
    { canvas: nose, at: ([x, h, z]) => [0.5 - z / (2 * NOSE.broad), (0.6 * X(x) + 0.8 * h - NOSE.low) / (NOSE.high - NOSE.low)], shows: () => true },
  ];
}

/** A point of the skin moved outwards. */
const raised = (spot: Spot, by: number): Spot => {
  const way = facing(spot);
  return place(spot.map((v, i) => v + way[i] * by) as Spot);
};
function laid(outline: Outline, spot: (u: number, h: number) => Spot, by: number): THREE.BufferGeometry {
  const g = laidOn((u, h) => raised(spot(u, h), by), outline, 0.4);
  g.computeVertexNormals();
  return g;
}
/** Something laid on the nose, given as (a, height), or on one of its sides, as (d, height). */
const onNose = (outline: Outline, by: number): THREE.BufferGeometry => laid(outline, (u, h) => ahead(-u, h), by);
const onSide = (outline: Outline, s: 1 | -1, by: number): THREE.BufferGeometry => laid(outline.map(([d, h]) => [-s * d, h]), (u, h) => beside(-s * u, h, s), by);

/** The recess of the lamp low down on either side of the nose. */
const RECESS: Point[] = [[3.5, 6.2], [3.65, 5.78], [4.15, 5.52], [5.3, 5.68], [6.6, 6], [7.08, 6.2], [7.18, 6.55], [6.95, 7.05], [6.65, 7.48], [6.15, 7.62], [5.5, 7.53], [4.8, 7.18], [4.1, 6.75], [3.7, 6.5]];

function front(kit: Car): void {
  const glass = paint('#69757b');
  for (const s of [1, -1] as const) {
    const lamp = ([a, h]: readonly [number, number], r: number, by: number): THREE.BufferGeometry => onNose(oval(-s * a, h, r, r, 24), by);
    kit.lens('head', lamp(LAMPS.head, LAMPS.glass, 0.07)).lens('tail', lamp(LAMPS.tail, LAMPS.glass, 0.07), true);
    kit.add(glass, onSide(RECESS, s, 0.06)).lens('head', onSide(oval(6.1, 6.6, 0.68, 0.62, 18), s, 0.14));
    // the wipers, and the rails over the screens that keep the rain off them
    const spot = (a: number, h: number, by: number): Spot => raised(ahead(s * a, h), by);
    kit.add(BLACK, bar(spot(2.6, 16.45, 0.1), spot(5, 19.2, 0.3), 0.2), bar(spot(3.1, 16.45, 0.1), spot(5.05, 18.8, 0.3), 0.12), bar(spot(5.4, 17.2, 0.18), spot(4.7, 20.6, 0.18), 0.16));
    kit.add(paint('#6d7a83'), ...pipe([16.4, 18.6, 20.8, 23].map((d) => raised(above(d, s * (5.95 + 0.038 * (d - 16.4))), 0.05)), 0.18));
  }
}

/** What closes the body below: a tray inside the skirts of the nose, boxes between those further back, and the plough. */
function below(kit: Car): void {
  const outline = (h: number, inside: number, to: number): Point[] => twin(plan(h, inside, to)).map(([d, a]) => [X(d), a]);
  kit.add(M.black, tapered(outline(2.75, 1, 12), outline(6.8, 1, 20), 2.75, 6.8), slab(outline(2.75, 0.25, 12.5), 2.6, 2.8), box(REAR - 20.3, 0.4, 17.9, X((REAR + 19.7) / 2), 6.8, 0));
  kit.add(M.black, slabUp([[X(45.8), 6.9], [X(46.4), 3], [X(83), 3], [X(83.7), 6.9]], 8.6), slabUp([[X(112.2), 6.9], [X(112.8), 3.5], [X(REAR - 0.2), 3.5], [X(REAR - 0.2), 6.9]], 8.6));
  // the skirts seen from inside, past the wheels
  for (const [from, to] of [[12, 20.3], [41.8, 47], [82.5, 89], [107.9, 113]]) {
    const ds = Array.from({ length: 6 }, (_, i) => to + ((from - to) * i) / 5);
    for (const s of [1, -1] as const) {
      const row = (t: number): Spot[] => (s > 0 ? ds : [...ds].reverse()).map((d) => {
        const h = 6.7 - (6.66 - low(d)) * (1 - t);
        return [X(d), h, beside(d, h, s)[1] - s * 0.14];
      });
      kit.add(paint(shade(SKIRT, 0.8)), loft([0, 0.35, 0.7, 1].map(row)));
    }
  }
  // the plough hangs under the nose, bent back at both sides
  const board = (from: number, back: number, half: number, wide: number): Outline => [[from, 0], [from, half], [back, wide], [back + 0.4, wide - 0.3], [from + 0.7, half - 0.3], [from + 0.7, 0]];
  const closed = (line: Outline): Point[] => [...line, ...line.slice(1, -1).map(([d, a]): Point => [d, -a]).reverse()].map(([d, a]) => [X(d), a]);
  kit.add(DARK, tapered(closed(board(2.8, 9.7, 5.3, 6.2)), closed(board(3.9, 10.5, 5.1, 6.3)), 0.7, 2.15));
  for (const s of [1, -1]) kit.add(DARK, box(0.6, 1.6, 1.2, X(4.3), 2.1, s * 3.2), box(3, 1.4, 0.4, X(8.4), 2.2, s * 5.4));
}

/** The flat end over which the first coach is coupled, and half of the bellows between them. */
function rear(kit: Car): void {
  const right: Point[] = [[wide(3.3), 3.3], [wide(6.8), 6.8], [wide(12), 12], [wide(17), 17], [wide(GUTTER), GUTTER], [8.7, 22.35], [8.45, 22.1]];
  kit.add(paint('#59636a'), facePolygon([...right, ...right.map(([a, h]): Point => [-a, h]).reverse()], -X(REAR)).rotateY(Math.PI));
  kit.add(BLACK, box(2.29, 14.6, 15.6, X(REAR + 1.145), 14.6, 0));
  kit.add(DARK, box(2.29, 1.1, 1.8, X(REAR + 1.145), 5, 0));
}

function powerCar(kind: string, { number = 0 }: Livery): Car {
  const kit = new Car();
  const own = String(kind === 'cab' ? number : number - 13);
  const skins = papers(face(own), bothSides(REAR - FLANK.front, FLANK.low, FLANK.high, 14, (pen) => flank(pen, own)));
  for (const rows of [cab(), wall(1), wall(-1)]) papered(kit, rows.map((row) => row.map(place)), skins);
  front(kit);
  roof(kit);
  below(kit);
  rear(kit);
  // the steps under the door, folded up
  for (const s of [1, -1]) kit.add(paint('#8f999e'), box(2.3, 1.5, 0.5, X(31.2), 6.25, s * 9.1));
  return kit;
}

/** A power car at either end, and the coaches between them. */
export const ACELA: Stock = {
  body: (kind, livery) => (kind.startsWith('cab') ? powerCar(kind, livery) : coach(kind)).body(),
  trucks: (kind) => (kind.startsWith('cab') ? POWER_TRUCKS : [COACH_TRUCK, COACH_TRUCK]),
};
