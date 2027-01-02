import * as THREE from 'three';
import { Assembly, box, rod } from '../../../drawing/build';
import { type Paint, paint } from '../../../drawing/ink';
import { SIDES, type Point, type Side, type Spot, belt, pierced, strip } from '../../china/engines';
import { type BogieStyle, spun } from '../../kit';
import type { Stock } from '../../stock';
import type { Coat } from './croc-coat';

/**
 * What turns under each end of the Crocodile. Its two motors turn a shaft between the first two of the driven axles.
 * From a crank on that shaft and from another one on a blind shaft in front of the wheels hangs a three-cornered frame,
 * which goes round with them without ever turning itself. It takes the first axle along by a block that can slide up
 * and down in it, and the two others by coupling rods from a pin at its foot. After a photograph of it from near by.
 */

/** The middle of one end is so far back from its buffers. */
const MIDDLE = 30.25;
/** Where a point is in the frame of that end: s back from the buffers, y above the rails, a to its right. */
export const at = (s: number, y: number, a: number): Spot => [MIDDLE - s, y, a];
/** The same for outlines that stand lengthwise. */
export const outlined = (points: readonly (readonly [s: number, y: number])[]): Point[] => points.map(([s, y]) => [MIDDLE - s, y]);

/** Radius of the driven wheels, where their axles are, and the radius of the circle that all pins go round on. */
const WHEEL = 4.22;
const AXLES = [21.7, 40.45, 51.07];
const CRANK = 1.89;
/** The shaft that the motors turn, and the blind one. */
export const GEARED = [31.1, 6] as const;
const BLIND = [14.95, 5.1] as const;
/** The pin at the foot of the frame, and the joint between the two coupling rods. */
const FOOT = [26.45, 4.27] as const;
const JOINT = 41.75;
const SPOKES = 13;

const BRASS = paint('#a18c62');

/** How far from the middle of the track the layers of all this are. */
const OUT = { tyre: 5.3, arm: 6.05, frame: 6.54, rod: 6.78, nut: 7.02 };

/** Something round on one side of the engine, between two distances from its middle. */
const disc = (side: Side, r: number, from: number, to: number, [x, y]: readonly [number, number] = [0, 0], sides = 16): THREE.BufferGeometry =>
  rod(r, to - from, 'z', x, y, (side * (from + to)) / 2, sides);

/** A driven wheel with its pin at angle 0. Opposite that its rim is filled with a weight, as far as a straight edge. */
function driver({ tyre, spoke, gap, rod: steel }: Coat, side: Side): Assembly {
  const kit = new Assembly();
  // a section of something round: how far from the axle and how far out, upwards on the outside
  const ring = (...line: Point[]): THREE.BufferGeometry => spun(line.map(([at, out]) => new THREE.Vector2(at, out)), 40).rotateX((side * Math.PI) / 2);
  kit.add(tyre, ring([3.86, 5.2], [3.86, 4.5], [WHEEL, 4.5], [WHEEL, OUT.tyre], [3.86, OUT.tyre]));
  kit.add(spoke, ring([3.42, OUT.tyre + 0.04], [3.42, 4.6], [3.9, 4.6], [3.9, OUT.tyre + 0.04], [3.42, OUT.tyre + 0.04]));
  for (let i = 0; i < SPOKES; i++) kit.add(spoke, box(2.8, 0.3, 0.62, 2.1, 0, side * (OUT.tyre - 0.24)).rotateZ(((i + 0.5) * 2 * Math.PI) / SPOKES));
  const [edge, rim] = [2.2, 3.5];
  const spread = Math.acos(edge / rim);
  const weight = Array.from({ length: 11 }, (_, i): Point => {
    const angle = Math.PI - spread + (i * spread) / 5;
    return [rim * Math.cos(angle), rim * Math.sin(angle)];
  });
  kit.add(spoke, pierced(weight, [], 0.35, side * (OUT.tyre - 0.08)), disc(side, 1, 4.6, OUT.tyre + 0.36, [0, 0], 16));
  kit.add(gap, disc(side, 0.62, 5.2, OUT.tyre + 0.4, [0, 0], 12));
  kit.add(spoke, disc(side, 0.72, 5.2, OUT.arm, [CRANK, 0], 12));
  return kit.add(steel, disc(side, 0.36, 5.3, OUT.nut, [CRANK, 0], 10));
}

/** The crank on the end of the shaft that the motors turn. */
function geared({ iron, rod: steel }: Coat, side: Side): Assembly {
  const kit = new Assembly().add(iron, disc(side, 1.1, 5.3, OUT.arm + 0.05, [0, 0], 20));
  kit.add(iron, pierced(belt([0, 0, 1], [CRANK, 0, 0.7]), [], 0.17, side * (OUT.arm - 0.04)));
  return kit.add(steel, disc(side, 0.4, OUT.arm, OUT.nut, [CRANK, 0], 8));
}

/** The one on the blind shaft, which has a weight like a crescent on its far side. */
function blind({ iron, gap, rod: steel }: Coat, side: Side): Assembly {
  const half: Point[] = [[CRANK + 0.5, 0.2], [CRANK + 0.35, 0.42], [1.34, 0.48], [0.85, 0.55], [0.3, 0.94], [-0.4, 0.98], [-0.6, 1.4], [-0.6, 2.1], [-0.85, 2.38], [-1.55, 2], [-2.2, 1.25], [-2.5, 0.47]];
  const kit = new Assembly().add(iron, pierced([...half, ...half.map(([x, y]): Point => [x, -y]).reverse()], [], 0.16, side * (OUT.arm + 0.02)));
  kit.add(iron, disc(side, 0.75, 3.6, OUT.arm)).add(gap, disc(side, 0.3, OUT.arm, OUT.arm + 0.22, [0, 0], 12));
  return kit.add(steel, disc(side, 0.32, OUT.arm, OUT.nut, [CRANK, 0], 8));
}

/** An eye that takes hold of a pin, with the box on it that oils it. */
function eye(kit: Assembly, coating: Paint, side: Side, [s, y]: readonly [number, number], r: number, out: number, oiler: readonly [wide: number, high: number]): void {
  const [x] = at(s, 0, 0);
  kit.add(coating, disc(side, r, out - 0.2, out + 0.2, [x, y], 18), box(oiler[0], oiler[1], 0.34, x, y + r * 0.7 + oiler[1] / 2, side * out));
}

/** Everything that hangs on the pins of one side, drawn where it would be if there were no cranks. */
function rods({ rod: steel, groove, deep }: Coat, side: Side): Assembly {
  const kit = new Assembly();
  const z = side * OUT.frame;
  // the frame: a web with a strap along its edges, and a window for the block
  const [upper, lower]: [number, number][][] = [[[30.5, 6.42], [21.76, 5.74], [15.3, 5.4]], [[15.3, 4.87], [17.5, 4.57], [20, 4.14], [20.7, 3.46], [22.72, 3.46], [23.5, 4.16], [26, 4.22], [26.9, 4.5], [27.6, 4.86], [30.5, 5.48]]];
  const window = outlined([[22.62, 3.5], [20.84, 3.5], [20.84, 5.66], [22.62, 5.66]]);
  kit.add(groove, pierced(outlined([...upper, ...lower]).reverse(), [window], 0.05, z));
  for (const edge of [upper, lower]) kit.add(steel, ...strip(outlined(edge), 0.25, z - 0.17, z + 0.17));
  for (const s of [22.64, 20.82]) kit.add(steel, box(0.26, 2.4, 0.34, ...at(s, 4.6, z)));
  eye(kit, steel, side, GEARED, 0.8, OUT.frame, [0.95, 0.95]);
  eye(kit, steel, side, BLIND, 0.52, OUT.frame, [0.55, 0.7]);
  eye(kit, steel, side, FOOT, 0.64, OUT.frame, [0.6, 0.55]);
  const [x] = at(AXLES[0], 0, 0);
  kit.add(BRASS, box(0.96, 1.5, 0.44, x, 4.4, z)).add(steel, disc(side, 0.46, OUT.frame, OUT.frame + 0.34, [x, WHEEL], 6));

  // the coupling rods, one from the foot of the frame to the second axle and a little past it, and one from there to the third
  const run = (from: number, to: number, high: number, y: number): void => {
    const [x0, x1] = [at(to, 0, 0)[0], at(from, 0, 0)[0]];
    kit.add(steel, box(x1 - x0, high, 0.26, (x0 + x1) / 2, y, side * OUT.rod));
    kit.add(groove, box(x1 - x0 - 2.6, high * 0.42, 0.31, (x0 + x1) / 2, y, side * OUT.rod));
  };
  run(FOOT[0], AXLES[1], 0.66, (FOOT[1] + WHEEL) / 2);
  run(AXLES[1], JOINT, 0.6, WHEEL);
  run(JOINT, AXLES[2], 0.56, WHEEL);
  eye(kit, steel, side, FOOT, 0.56, OUT.rod, [0.2, 0.1]);
  eye(kit, steel, side, [AXLES[1], WHEEL], 0.7, OUT.rod, [0.95, 0.78]);
  eye(kit, steel, side, [JOINT, WHEEL], 0.52, OUT.rod, [0.62, 0.6]);
  eye(kit, steel, side, [AXLES[2], WHEEL], 0.74, OUT.rod, [0.95, 0.78]);
  for (const [s, y] of [FOOT, [JOINT, WHEEL]] as const) kit.add(deep, disc(side, 0.26, OUT.rod, OUT.nut, [at(s, 0, 0)[0], y], 6));
  return kit;
}

/** The parts that move, put on the body of one end of the engine. */
export function fitRods(body: THREE.Group, coat: Coat): void {
  for (const side of SIDES) {
    const add = (name: string, part: THREE.Mesh, x: number, y: number): void => {
      part.name = `${name}:${side}`;
      part.position.set(x, y, 0);
      body.add(part);
    };
    const wheel = driver(coat, side).mesh();
    AXLES.forEach((s, i) => add(`wheel:${i}`, i ? wheel.clone() : wheel, at(s, 0, 0)[0], WHEEL));
    add('geared', geared(coat, side).mesh(), at(GEARED[0], 0, 0)[0], GEARED[1]);
    add('blind', blind(coat, side).mesh(), at(BLIND[0], 0, 0)[0], BLIND[1]);
    add('rods', rods(coat, side).mesh(), 0, 0);
  }
}

/** What puts them where they are after so many millimetres of travel. The end that is turned round goes backwards in its own frame. */
function mover(body: THREE.Object3D, way: 1 | -1): (travelled: number) => void {
  const sides = SIDES.map((side) => ({
    // the cranks on the right are a quarter turn ahead of those on the left
    lead: side > 0 ? 0 : Math.PI / 2,
    turning: ['wheel:0', 'wheel:1', 'wheel:2', 'geared', 'blind'].map((name) => body.getObjectByName(`${name}:${side}`)!),
    rods: body.getObjectByName(`rods:${side}`)!,
  }));
  return (travelled) => {
    for (const { lead, turning, rods: hung } of sides) {
      const angle = (-way * travelled) / WHEEL + lead;
      for (const part of turning) part.rotation.z = angle;
      hung.position.set(CRANK * Math.cos(angle), CRANK * Math.sin(angle), 0);
    }
  };
}

/** The end of the engine that leads, the cab in the middle, and the end that is turned round. */
export const [LEAD, CAB, REAR] = ['engine', 'engine-cab', 'engine-rear'];

/** What there is to say about the wheels for those who build a train with them. */
export const DRIVEN: Required<Pick<Stock, 'gear' | 'axles'>> = {
  // the cab has none, but it rides on the frames of the others, as stiff as they are
  gear: (kind, body) => (kind === LEAD ? mover(body, 1) : kind === REAR ? mover(body, -1) : kind === CAB ? () => undefined : undefined),
  axles: (kind) => (kind === LEAD ? AXLES.map((s) => MIDDLE - s) : kind === REAR ? AXLES.map((s) => s - MIDDLE) : []),
};

/** The guiding axle under the front of either end, which finds its own way round a curve. */
const guide = (tyre: string, spoke: string): BogieStyle => ({ base: 0, wheel: 2.97, frame: 'none', spokes: 10, wheels: [tyre, spoke, spoke] });
export const GUIDES: Record<string, BogieStyle> = { brown: guide('#9a8e7e', '#54504c'), green: guide('#bbb9ae', '#aeada3') };
