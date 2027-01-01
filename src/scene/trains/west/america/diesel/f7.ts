import * as THREE from 'three';
import type { Livery } from '../../../../../data/trains';
import { bar, box, rod, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { Car, M, loft, rounded, tapered } from '../../../kit';
import { type Point, type Spot, papered } from '../../kit/papered';
import { knuckle } from '../knuckle';
import { DARK, climbs, papers, pipe, roofGear, section, twice, wall } from './f7-body';
import { BLACK, BOOSTER, CAB, RED, YELLOW, boosterRoof, boosterSide, cabRoof, cabSide, face } from './f7-paint';
import { HALF, SKIRT, above, ahead, front } from './f7-shape';
import { tanks } from './f7-truck';

/**
 * The F7 in the colours of the trains from Chicago to California: an engine with a cab, and one without between or behind. Measured on 347C, with
 * the roof of 300 from above. The numbers of the four engines of a set differ by a letter alone.
 */

/** Halfway between the faces of the couplers of the engine with a cab, from which `x` is counted; `d` runs back from the front one. */
const MIDDLE = 48.26;
const X = (d: number): number => MIDDLE - d;
/** Where the body ends. */
const REAR = 93.66;

const [RED_COAT, YELLOW_COAT] = [paint(RED), paint(YELLOW)];
/** A measured point (d, a, height), of which `s` tells the side. */
const place = ([d, a, h]: Spot, s = 1): Spot => [X(d), h, s * a];
const rail = (thick: number, s: number, ...points: Spot[]): THREE.BufferGeometry[] => pipe(thick, ...points.map((p) => place(p, s)));

/** A hose that hangs from one point to another, drawn towards a third. */
function hose(thick: number, from: Spot, by: Spot, to: Spot): THREE.BufferGeometry[] {
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...from), new THREE.Vector3(...by), new THREE.Vector3(...to));
  return pipe(thick, ...curve.getPoints(5).map((p): Spot => [p.x, p.y, p.z]));
}

/** The skin of the engine with the cab, from its rear end round the nose. */
function skin(): Spot[][] {
  return front().map((half) => {
    const right = [...half].reverse().map((p) => place(p));
    const [, y, z] = right[0];
    return [[X(REAR), y, z], ...right, ...half.slice(1).map((p) => place(p, -1)), [X(REAR), y, -z]];
  });
}

/** The nose and the cab: lamps, boards with the number, rails to hold on to, wipers, horns. */
function head(kit: Car, number: string): void {
  lamps(kit);
  boards(kit, number);
  twice((s) => {
    // rails beside the door, on the roof over the windscreens and round the foot of the nose
    kit.add(YELLOW_COAT, ...rail(0.26, s, [2.75, 3.35, 16.7], [2.2, 3.35, 16.6], [1.75, 3.36, 16.1], [1.55, 3.36, 13.3], [1.7, 3.36, 12.95], [2.25, 3.36, 12.9]));
    const over = Array.from({ length: 7 }, (_, i): Spot => {
      const a = 7.9 - i * 1.16;
      return [15.5 - (2.01 * i) / 6, a, above(15.5 - (2.01 * i) / 6, a)[2] + 0.5];
    });
    kit.add(YELLOW_COAT, ...rail(0.2, s, above(15.5, 7.85, -0.1), ...over, above(13.65, 0.85, -0.1)));
    kit.add(YELLOW_COAT, ...rail(0.24, s, [6.95, 9.1, 8.36], [6.71, 9.75, 8.34], [6.2, 9.85, 8.33], [4.1, 7.95, 8.3], [3.55, 7.3, 8.29], [3.75, 6.9, 8.29]));
    // wipers
    const foot = ahead(s * 5.65, 25.35, 0.05);
    const tip = ahead(s * 5.35, 22.7, 0.12);
    kit.add(paint(shade(RED, 0.75)), box(0.5, 0.5, 0.35, X(foot[0]), foot[2], foot[1])).add(DARK, bar(place(foot), place(tip), 0.11));
    // the rail over the side window that lets the rain run off, and the shield against the wind before it
    kit.add(paint(shade(RED, 0.8)), ...rail(0.17, s, [13.85, 9.4, 20.85], [14.83, 9.44, 22.51], [15.43, 9.44, 23.4], [16.33, 9.42, 23.7], [25.3, 9.4, 23.45]));
    kit.add(RED_COAT, box(1.05, 2.95, 0.1, X(16.95), 21.45, s * 9.98), box(0.14, 0.14, 0.7, X(16.95), 22.7, s * 9.63), box(0.14, 0.14, 0.7, X(16.95), 20.2, s * 9.63));
    // beside the door of the cab
    for (const d of [20.72, 24.95]) kit.add(RED_COAT, ...rail(0.26, s, [d, 9.3, 22.4], [d, 9.82, 22.35], [d, 9.82, 8.6], [d, 9.3, 8.5]));
  });
  // on the right the fireman climbs up to the windscreens
  for (const [p, q] of [[[11.35, 2.6, 22.95], [11.9, 4.3, 22.55]], [[11.9, 4.6, 22.35], [12.4, 6.4, 21.75]], [[10.9, 6.9, 20.75], [11.9, 8.45, 20.3]]] as [Spot, Spot][]) {
    const up = ([d, a, h]: Spot): Spot => [d - 0.35, a + 0.1, h + 0.45];
    kit.add(YELLOW_COAT, ...rail(0.15, 1, p, up(p), up(q), q));
  }
  for (const h of [17.55, 14.8, 12.2]) kit.add(YELLOW_COAT, ...rail(0.18, 1, [9.5, 9.3, h], [9.5, 9.85, h], [12.1, 9.85, h], [12.1, 9.3, h]));
  horns(kit);
}

/** The big lamps: a wandering light over a red one in the housing on top, and two in one glass on the door. */
function lamps(kit: Car): void {
  const glass = paint('#3d4644', 'bare');
  for (const [d, h, r, long] of [[2.78, 20.69, 1.73, 6], [1.76, 15, 1.69, 2.6]]) {
    kit.add(YELLOW_COAT, rod(r - 0.16, long, 'x', X(d + 0.2) - long / 2, h, 0, 28));
    kit.add(YELLOW_COAT, new THREE.TorusGeometry(r - 0.2, 0.2, 8, 32).rotateY(Math.PI / 2).translate(X(d + 0.2), h, 0));
    kit.add(glass, rod(r - 0.3, 0.14, 'x', X(d + 0.12), h, 0, 28));
  }
  kit.lamp('tail', 0.48, X(2.95), 21.32, 0).lamp('head', 0.56, X(2.95), 20.08, 0);
  for (const z of [0.6, -0.6]) kit.lamp('head', 0.54, X(1.93), 14.93, z);
  // the small ones that told what kind of train it was
  twice((s) => {
    const [x, y, z] = place([5.6, 7.55, 18.7], s);
    const turn = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateY(-s * 0.95).translate(x, y, z);
    kit.add(RED_COAT, turn(rod(0.5, 0.5, 'x', 0, 0, 0, 16))).add(paint('#c9cdc8'), turn(rod(0.38, 0.62, 'x', 0, 0, 0, 14)));
  });
}

/** The boards with the number, which stand out from the cheeks of the nose. */
function boards(kit: Car, number: string): void {
  const [wide, tall] = [5.25, 1.75];
  twice((s) => {
    const turn = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateY(-s * 0.79).translate(...place([5.03, 7.96, 16.54], s));
    const line = (grow: number, inner: number): Point[] => rounded(-wide / 2 - grow, wide / 2 + grow, -tall / 2 - grow, tall / 2 + grow, 0.5).map(([a, h]) => [a - (a < 0 ? inner : 0), h]);
    // it is built lying on its back
    kit.add(RED_COAT, turn(tapered(line(0.5, 0.55), line(0.36, 0), -2.2, 0).rotateX(Math.PI / 2).rotateY(Math.PI / 2)));
    kit.sign(wide, tall, (pen) => {
      pen.round(-wide / 2, wide / 2, 0, tall, 0.35, BLACK);
      [...number].forEach((sign, i, all) => pen.text(sign, (i - (all.length - 1) / 2) * 1.2, tall / 2 - 0.06, 1.85, '#d5d8d2', undefined, 'latin'));
    }, (board) => turn(board.translate(0.03, 0, 0)));
  });
}

/** The two horns, which stand side by side on the right half of the roof. */
function horns(kit: Car): void {
  const coat = paint(shade(RED, 0.88));
  for (const [a, d, h] of [[3.7, 22.9, 27.65], [2, 22.3, 27.95]]) {
    const roof = above(d, a)[2] - 0.1;
    kit.add(coat, rod(0.42, 0.9, 'x', X(d + 0.45), h, a, 16, 0.76), rod(0.24, 1.6, 'x', X(d + 1.7), h, a, 12, 0.42), rod(0.38, 0.8, 'x', X(d + 2.9), h, a, 12));
    kit.add(coat, box(1.1, h - roof, 0.3, X(d + 2.1), (h + roof) / 2, a));
  }
}

/** The plan of the nose at its foot, from the middle to where the sides are straight, as (d, a). */
const PLAN: Point[] = [[1.2, 0], [1.28, 1.8], [1.64, 3.59], [2.35, 5.28], [3.38, 6.81], [4.7, 8.1], [6.3, 9.01], [8.08, 9.39], [9.83, 9.46]];

/** A point of that plan at the way `t` from the middle, moved inwards. */
function onPlan(t: number, inside: number): Point {
  let left = t;
  for (let i = 1; i < PLAN.length; i++) {
    const [[d0, a0], [d1, a1]] = [PLAN[i - 1], PLAN[i]];
    const long = Math.hypot(d1 - d0, a1 - a0);
    if (left > long && i < PLAN.length - 1) { left -= long; continue; }
    const [u, v] = [(d1 - d0) / long, (a1 - a0) / long];
    return [d0 + u * left + v * inside, a0 + v * left - u * inside];
  }
  return PLAN[0];
}

/** The apron under the nose and the plate before the wheels, both of them bent like the nose, with an opening for the coupler. */
function pilot(kit: Car): void {
  // height, how far inside the plan, and how far round it goes
  const apron: Spot[] = [[7.62, 0.18, 14.2], [7, 0.24, 13.4], [6.4, 0.5, 12.6], [5.9, 0.85, 12.1]];
  const plate: Spot[] = [[6, 1.1, 11.4], [5.98, 0.3, 12], [4.64, 0.26, 10.9], [3.25, 0.24, 10]];
  const toe: Spot[] = [[3.25, 0.24, 10], [2.45, 0.24, 9.3], [0.75, 0.3, 7.7], [0.45, 0.9, 7]];
  const sheet = (rows: Spot[], from: number, s: 1 | -1, count: number): Spot[][] => [...rows].reverse().map(([h, inside, to]) => {
    const row = Array.from({ length: count + 1 }, (_, i): Spot => {
      const [d, a] = onPlan(from + ((to - from) * i) / count, inside);
      return [X(d), h, s * a];
    });
    // each row runs over from the left to the right, as the plate faces ahead
    return s > 0 ? row : row.reverse();
  });
  const inner = (rows: Spot[][]): Spot[][] => rows.map((row) => row.map(([x, y, z]): Spot => [x - 0.22, y, z * 0.985]).reverse());
  const [coat, back] = [paint('#bfc2bf'), paint('#7d817f')];
  twice((s) => {
    for (const rows of [sheet(apron, 2.45, s, 8), sheet(plate, 2.34, s, 8)]) kit.add(coat, loft(rows, 0.5)).add(back, loft(inner(rows), 0.5));
    // the edge of the opening
    kit.add(coat, box(0.7, 2.6, 0.12, X(1.95), 4.6, s * 2.36));
  });
  const right = sheet(toe, 0, 1, 9);
  const whole = sheet(toe, 0, -1, 9).map((row, r) => [...row, ...right[r].slice(1)]);
  kit.add(coat, loft(whole, 0.5)).add(back, loft(inner(whole), 0.5));
  // what one sees through the opening
  kit.add(DARK, box(0.3, 4.2, 5.4, X(4.6), 5.4, 0));
}

/** What is hung on the front below the nose: the end of the frame, hoses, steps, the lever that opens the coupler. */
function gear(kit: Car): void {
  const [coat, bright] = [paint('#b7bab7'), M.bright];
  kit.add(coat, box(2.4, 1.1, 4.26, X(1.66), 8, 0), box(2, 0.3, 4.5, X(1.6), 7.3, 0));
  twice((s) => {
    kit.add(coat, box(0.5, 0.2, 2.9, 0, 0, 0).rotateY(-s * 0.4).translate(...place([2.7, 6.2, 7.12], s)));
    for (const [d, a, d1, a1, thick] of [[1.98, 5.42, 1.75, 5.75, 0.36], [2.4, 6.1, 1.9, 6, 0.24], [2.85, 6.8, 2.1, 6.25, 0.24], [3.3, 7.42, 2.3, 6.5, 0.24]]) {
      kit.add(DARK, ...hose(thick, place([d, a, 7.05], s), place([d - 0.45, a + 0.1, 4.8], s), place([d1, a1, 2.55], s)));
    }
    kit.add(YELLOW_COAT, ...rail(0.42, s, [1.45, 4.05, 2.35], [1.1, 4.2, 2.35], [1.75, 6.2, 2.35], [2.6, 6.3, 2.35]));
    kit.add(bright, ...rail(0.17, s, [1.4, 0, 3.98], [1.4, 4.9, 3.98], [2.1, 5.3, 5.2], [3.3, 7.25, 5.2]));
    kit.add(YELLOW_COAT, bar(place([3.4, 7.3, 5.1], s), place([3.6, 7.45, 3.1], s), 0.2));
    // steps in the end of the plate and behind it
    kit.add(coat, box(1.5, 0.22, 1.3, X(5.7), 2.4, s * 7.7), ...rail(0.2, s, [9.1, 8.9, 7.7], [9.2, 8.9, 3.8], [11.4, 8.9, 3.8], [11.5, 8.9, 7.7]), box(2.2, 0.2, 1, X(10.3), 3.8, s * 8.6), box(2.1, 0.2, 0.8, X(10.3), 5.8, s * 8.6));
  });
}

/** The engine with the cab, whose number ends in a letter of its own. */
function cab(letter: string, number: string): Car {
  const kit = new Car();
  papered(kit, skin(), papers(face(letter), [cabSide(false), cabSide(true)], cabRoof(), CAB, MIDDLE));
  kit.add(M.dark, box(REAR - 9.3, 0.3, 2 * HALF - 0.3, X((REAR + 8.7) / 2), SKIRT + 0.2, 0));
  wall(kit, X(REAR), -1);
  head(kit, number + letter);
  pilot(kit);
  gear(kit);
  knuckle(kit, X(0), 1, 7.7);
  knuckle(kit, X(96.52), -1, 7.7);
  roofGear(kit, X, [42.9, 49.2, 57.6, 63.5, 71.8], [53.2, 66]);
  tanks(kit, X);
  climbs(kit, X, [77.8, 81.85], [89.8, 93.5], [22.9, 78.8, 91]);
  return kit;
}

/** The engine without one, whose two ends are alike. Measured on the drawing of its maker, and on those behind 300. */
function booster(): Car {
  const kit = new Car();
  const [first, last] = [2.9, 92.3];
  const x = (d: number): number => 47.625 - d;
  const cuts = papers(null, [boosterSide(false), boosterSide(true)], boosterRoof(), BOOSTER, 47.625);
  twice((s) => papered(kit, section().map(([a, h]): Spot[] => (s > 0 ? [last, first] : [first, last]).map((d): Spot => [x(d), h, s * a])), cuts));
  kit.add(M.dark, box(last - first - 0.4, 0.3, 2 * HALF - 0.3, x((first + last) / 2), SKIRT + 0.2, 0));
  for (const [d, way] of [[first, 1], [last, -1]] as const) wall(kit, x(d), way);
  knuckle(kit, x(0), 1, 7.7);
  knuckle(kit, x(95.25), -1, 7.7);
  roofGear(kit, x, [41.3, 47.6, 56, 61.9, 70.2], [51.7, 64]);
  tanks(kit, (d) => x(d - 1.3));
  climbs(kit, x, [14.7, 18.7, 76.5, 81.1], [3.4, 6.7, 88.8, 92.1], [5, 16.7, 78.8, 90.4]);
  return kit;
}

export function f7(kind: string, livery: Livery): Car {
  if (kind === 'second-b') return booster();
  return cab(kind === 'engine' ? 'C' : 'L', `${livery.number ?? ''}`);
}
