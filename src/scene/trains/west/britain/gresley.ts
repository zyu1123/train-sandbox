import * as THREE from 'three';
import { Assembly, bar, box, rod } from '../../../drawing/build';
import { type Paint, paint } from '../../../drawing/ink';
import { CHALK, DARK, type Point, SIDES, type Side, type Spot, belt, lathed, pierced, pipe, stick } from '../../china/engines';
import { type BogieStyle, type Car, M, slabUp } from '../../kit';
import type { Gear } from '../../rods';

/**
 * What the two express engines of Nigel Gresley have in common: wheels and
 * rods, and the frames under the cab and the tender. Measured with cameras
 * fitted to six photographs of 4472 at once.
 */

/** Places along an engine were measured backwards from its leading axle: this is where that is in its own frame, and in that of its tender. */
export const at = (d: number): number => 37.5 - d;
export const aft = (d: number): number => 110.7 - d;

/** Half the width over the frames of the tender. */
const FRAME = 7.5;

const IRON = M.black;
const STEEL = paint('#cfcdc5', 'bare');
const GROOVE = paint('#99968d', 'bare');

export const GEAR: Omit<Gear, 'holes'> = {
  wheel: 6.865, // 6 feet 8 inches across
  axles: [at(24.2), at(39.13), at(54.06)],
  main: 1,
  crank: 2.23,
  rod: 22.65,
  bore: 6.86,
  cylinder: [at(9.7), at(4)],
  slide: 8.12,
  link: [at(26.2), 10.58],
  eccentric: 13.16,
  spindle: [at(13.75), 10.85],
  reach: { foot: 3.15, back: 1.29, trail: 1.665, union: [2.4, -1.2], out: { wheel: 5.1, coupling: 6.2, main: 7.15, cross: 7.4, eccentric: 8, link: 8.2, lever: 8.15 } },
};
const { reach, crank } = GEAR as Required<typeof GEAR>;

/** What the wheels of an engine are painted. */
export interface Wheels {
  tyre: string;
  disc: string;
  hub: string;
  /** The thin lines round the rim and the end of the axle. */
  line: string;
}

// ---------------------------------------------------------------------------
// Wheels and rods

/** The radii of a wheel: of its tread, of the line on its rim, of the edge of that, and of its hub, and how many spokes it has if it is no disc. */
type Round = readonly [tread: number, line: number, rim: number, hub: number, spokes: number];
const DRIVING: Round = [6.865, 6.24, 5.72, 1.6, 20];

/** A ring turned about an axle: its section as (radius, z) points for the right-hand side, running outwards over the tread and then in again over the face. */
function ring(section: Point[], side: Side, sides = 48): THREE.BufferGeometry {
  const line = side > 0 ? section : section.map(([r, z]): Point => [r, -z]).reverse();
  return lathed(line, 0, 0, sides).rotateX(Math.PI / 2);
}

/** One wheel about the origin, with the paint of each of its parts. */
function wheel(side: Side, [tread, line, rim, hub, spokes]: Round, look: Wheels): [Paint, THREE.BufferGeometry][] {
  // where two colours meet on it there is no line of ink
  const [tyre, disc, black, white] = [look.tyre, look.disc, look.hub, look.line].map((color, i) => paint(color, i === 1 ? 'plain' : 'bare', i === 3 ? 0 : 1));
  const sides = tread > 5 ? 48 : 32;
  const cap = hub * 0.68;
  const parts: [Paint, THREE.BufferGeometry][] = [
    [tyre, ring([[rim, -0.45], [tread, -0.45], [tread, 0.4], [line, 0.4]], side, sides)],
    [white, ring([[line + 0.15, 0.38], [line + 0.15, 0.45], [line - 0.15, 0.45], [line - 0.15, 0.3]], side, sides)],
    [disc, ring([[line - 0.1, 0.34], [rim, 0.34], [rim, spokes ? -0.45 : 0.05], ...(spokes ? [] : [[hub, 0.2], [0, 0.2]] as Point[])], side, sides)],
    [white, rod(cap + 0.17, 0.2, 'z', 0, 0, side * 0.46, 24)],
    [black, rod(cap, 0.2, 'z', 0, 0, side * 0.54, 24)],
  ];
  if (!spokes) return [...parts, [disc, rod(hub, 0.6, 'z', 0, 0, side * 0.1, 24)]];
  const [from, to] = [hub * 0.8, rim + 0.1];
  const thick = tread * 0.032 + 0.1;
  const spoke = new THREE.CylinderGeometry(thick * 0.65, thick, to - from, 4, 1, true).translate(0, (from + to) / 2, 0);
  for (let i = 0; i < spokes; i++) parts.push([disc, spoke.clone().rotateZ(((i + 0.5) * 2 * Math.PI) / spokes)]);
  return parts;
}

/** A pair of wheels under a truck. */
const pair = (round: Round, look: Wheels) => (kit: Assembly): void => {
  for (const side of SIDES) {
    for (const [coating, solid] of wheel(side, round, look)) kit.add(coating, solid.translate(0, 0, side * reach.out.wheel));
    if (round[4]) kit.add(paint(look.disc), rod(round[3], 0.8, 'z', 0, 0, side * reach.out.wheel, 24));
  }
};

/** A driving wheel with its crank pin at angle 0. The main one has a heavier balance weight, and carries the return crank. */
function driver(side: Side, main: boolean, look: Wheels): THREE.Mesh {
  const kit = new Assembly();
  const disc = paint(look.disc);
  for (const [coating, solid] of wheel(side, DRIVING, look)) kit.add(coating, solid);
  // the weight fills the rim on the far side from the crank
  const [from, rim] = [main ? 3.6 : 4.85, DRIVING[2] + 0.15];
  const spread = Math.acos(from / rim);
  const weight = Array.from({ length: 17 }, (_, i): Point => {
    const a = Math.PI - spread + (spread * i) / 8;
    return [rim * Math.cos(a), rim * Math.sin(a)];
  });
  kit.add(disc, pierced(weight, [], 0.27));
  kit.add(disc, pierced(belt([0, 0, DRIVING[3]], [crank, 0, 0.95]), [], 0.42, 0));
  const pin = (main ? reach.out.eccentric : reach.out.coupling + 0.34) - reach.out.wheel;
  kit.add(STEEL, rod(0.46, pin - 0.3, 'z', crank, 0, (side * (pin + 0.3)) / 2, 14));
  if (main) {
    const [a, b] = [reach.back * Math.cos(reach.trail), reach.back * Math.sin(reach.trail)];
    const z = side * (pin - 0.3);
    kit.add(STEEL, bar([crank, 0, z], [a, b, z], 0.5), rod(0.72, 0.4, 'z', crank, 0, z, 16), rod(0.42, 0.7, 'z', a, b, z + side * 0.3, 12));
  }
  return kit.mesh();
}

/**
 * The parts of the gear that move, by the names that rods.ts knows them by.
 * With a `skirt` that hides what lets the steam into the cylinders, nothing is made of that.
 */
export function fitRods(engine: THREE.Group, look: Wheels, skirt = false): void {
  const { union, out, foot } = reach;
  for (const side of SIDES) {
    const add = (name: string, part: THREE.Object3D): void => {
      part.name = `${name}:${side}`;
      engine.add(part);
    };
    const make = (name: string, draw: (kit: Assembly) => void): void => {
      const kit = new Assembly();
      draw(kit);
      add(name, kit.mesh());
    };
    const plain = driver(side, false, look);
    GEAR.axles.forEach((x, i) => {
      const wheel = i === GEAR.main ? driver(side, true, look) : plain.clone();
      wheel.position.set(x, GEAR.wheel, side * out.wheel);
      add(`wheel:${i}`, wheel);
    });
    /** A bar along x with a groove milled into it, as high at its ends as is said. */
    const fluted = (kit: Assembly, x0: number, x1: number, h0: number, h1: number, thick: number): void => {
      const trapeze = (a: number, b: number, k: number): Point[] => [[a, (-h0 / 2) * k], [b, (-h1 / 2) * k], [b, (h1 / 2) * k], [a, (h0 / 2) * k]];
      kit.add(STEEL, slabUp(trapeze(x0, x1, 1), thick / 2));
      kit.add(GROOVE, slabUp(trapeze(x0 + 1.1, x1 - 1.1, 0.5), thick / 2 + 0.04));
    };
    const eye = (kit: Assembly, x: number, r: number, thick: number): void => {
      kit.add(STEEL, rod(r, thick, 'z', x, 0, 0, 18), box(0.55, 0.5, thick * 0.7, x, r + 0.1, 0));
    };
    make('coupling', (kit) => {
      const [front, middle, rear] = GEAR.axles;
      fluted(kit, middle + 0.4, front - 0.4, 0.98, 0.98, 0.3);
      fluted(kit, rear + 0.4, middle - 0.4, 0.98, 0.98, 0.3);
      for (const x of [front, middle, rear]) eye(kit, x, 0.86, 0.5);
      for (const x of [front, rear]) kit.add(M.dark, rod(0.36, 0.78, 'z', x, 0, 0, 12));
      kit.add(STEEL, rod(0.6, 0.44, 'z', middle - 1.75, 0, 0, 14)); // where its two parts are jointed
    });
    make('main', (kit) => {
      const half = GEAR.rod / 2;
      fluted(kit, -half + 0.6, half - 0.5, 1.28, 0.98, 0.36);
      kit.add(STEEL, box(2.1, 1.62, 0.56, -half + 0.05, 0, 0), box(0.6, 0.45, 0.4, -half, 1, 0));
      eye(kit, half, 0.74, 0.5);
    });
    // the crosshead hangs under its bars, with the piston rod in front of it and an arm down to the lever of the valve
    make('cross', (kit) => {
      const up = GEAR.slide - GEAR.bore;
      kit.add(M.bright, rod(0.3, 9.4, 'x', 5.2, 0, 0, 12));
      kit.add(STEEL, box(2.6, 0.24, 0.94, 0.2, up, 0), box(1.5, up + 0.6, 0.5, 0.2, (up - 0.6) / 2, side * -0.1), rod(0.5, 1.2, 'x', 1, 0, 0, 12));
      if (skirt) return;
      const z = side * (out.lever - out.cross);
      kit.add(STEEL, box(0.55, 0.9 - union[1], 0.3, 0, (union[1] - 0.6) / 2, side * 0.34), bar([-0.2, union[1], side * 0.34], [0.3, union[1], z], 0.4), bar([0.2, union[1], z], [union[0], union[1], z], 0.36));
    });
    make('eccentric', (kit) => {
      const half = GEAR.eccentric / 2;
      fluted(kit, -half + 0.3, half - 0.3, 0.72, 0.6, 0.24);
      kit.add(STEEL, rod(0.6, 0.4, 'z', -half, 0, 0, 14), rod(0.42, 0.36, 'z', half, 0, 0, 12));
    });
    if (skirt) {
      for (const name of ['link', 'lever']) add(name, new THREE.Object3D());
      continue;
    }
    make('link', (kit) => {
      // slotted, and a little bent, with a tail that the eccentric rod takes hold of
      const bend = (y: number): number => 0.06 * y * y;
      const rows = [1.7, 0.6, -0.6, -1.75];
      for (const off of [-0.36, 0.36]) for (const [i, y] of rows.slice(1).entries()) kit.add(STEEL, bar([bend(rows[i]) + off, rows[i], 0], [bend(y) + off, y, 0], 0.24));
      for (const y of [rows[0], rows[3]]) kit.add(STEEL, box(0.96, 0.4, 0.3, bend(y), y, 0));
      kit.add(STEEL, box(0.44, foot - 1.6, 0.26, 0, -(foot + 1.6) / 2, 0), rod(0.4, 0.34, 'z', 0, -foot, 0, 12), rod(0.36, 0.9, 'z', 0, 0, 0, 14));
    });
    const drop = GEAR.spindle[1] - GEAR.bore - union[1];
    make('lever', (kit) => {
      kit.add(STEEL, box(0.42, drop, 0.24, 0, -drop / 2, 0), rod(0.38, 0.34, 'z', 0, -drop, 0, 12), rod(0.38, 0.34, 'z', 0, 0, 0, 12));
    });
    // the rod that the link moves, with a tail behind it, and the valve's own
    make('valve', (kit) => {
      const [x, y] = GEAR.spindle;
      const z = side * (out.lever - 0.32);
      kit.add(STEEL, bar([x, y, z], [at(25.5), 11.05, z], 0.42), bar([at(26.8), 11, z], [at(31.4), 10.75, z], 0.4), box(1.1, 0.8, 0.2, at(25.3), 11.05, z), box(1.1, 0.8, 0.2, at(26.9), 11, z));
      kit.add(STEEL, rod(0.42, 0.5, 'z', at(31.5), 10.75, z, 12), rod(0.26, 3.6, 'x', x + 1.6, y - 0.7, z, 10), box(0.4, 0.9, 0.2, x, y - 0.35, z));
    });
  }
}

// ---------------------------------------------------------------------------
// Frames

const mirror = (points: Point[]): Point[] => points.map(([o, h]): Point => [-o, h]).reverse();
/** Points given by their distance behind the leading axle, in a vehicle's own frame. */
const placed = (own: (d: number) => number, points: Point[]): Point[] => points.map(([d, h]) => [own(d), h]);

/** The plates between the wheels of an engine, the inner cylinder, the ash pan, and brakes; and in front the irons that push aside whatever lies on the rails. */
export function frames(kit: Car, guard: Paint = IRON): void {
  const plates: Point[] = [[66, 12], [66, 5.6], [57, 5], [21, 5], [18, 7.4], [-2.6, 7.4], [-5, 5.9], [-5.2, 8.6], [-3.3, 10.4], [-1.6, 11.5], [0.6, 12.1], [2, 12.1]];
  for (const side of SIDES) {
    kit.add(IRON, slabUp(placed(at, plates), 0.15, side * 4.2));
    for (const d of GEAR.axles.map((x) => at(x))) {
      kit.add(M.dark, box(2.6, 3.4, 0.5, at(d), 6.2, side * 4.36));
      // a brake block behind each wheel on its hanger
      kit.add(M.dark, box(0.4, 6, 0.3, at(d + 7.85), 7.4, side * 4.95), bar([at(d + 7.3), 7.8, side * 5.09], [at(d + 7), 5.4, side * 5.09], 0.72));
    }
    kit.add(M.dark, bar([at(24), 2.7, side * 3.4], [at(62), 2.7, side * 3.4], 0.4));
    kit.add(guard, bar([at(-4.9), 6.2, side * 4.3], [at(-4.3), 0.9, side * 5], 0.5));
  }
  kit.add(IRON, box(13, 4.6, 8.3, at(6.5), 9.8, 0), box(40, 3, 8.2, at(43), 10.6, 0));
  kit.add(M.dark, box(1.2, 0.8, 8.6, at(61), 2.9, 0));
  // the ash pan under the firebox, and what lies between the frames behind it
  kit.add(IRON, slabUp(placed(at, [[69.4, 3.4], [69.4, 9.2], [57.5, 9.2], [57.5, 5.4], [60, 3.4]]), 5.4), box(13, 3.4, 9, at(75.5), 7.2, 0));
}

/** A leaf spring with its ends on hangers `half` to either side of `x`, and the lid of the axle box under it. */
function spring(kit: Car, x: number, half: number, [high, low, foot]: [high: number, low: number, foot: number], box0: number, z: number, side: Side): void {
  for (const end of [-1, 1]) {
    kit.add(M.dark, bar([x + end * half, high, z], [x, low, z], 0.46));
    kit.add(M.bright, rod(0.2, high - foot + 0.3, 'y', x + end * half, (high + foot) / 2, z + side * 0.1, 8));
    kit.add(M.dark, rod(0.46, 0.5, 'y', x + end * half, foot + 1.1, z + side * 0.1, 10), rod(0.36, 0.5, 'z', x + end * half, high, z, 10));
  }
  kit.add(M.dark, box(0.9, high - low + 0.3, 0.6, x, (high + low) / 2, z), box(2.3, 2.7, 0.8, x, box0, z - side * 0.1));
  kit.add(M.steel, box(1.5, 1.5, 0.3, x, box0 - 0.1, z + side * 0.38));
}

/** The frames outside the axle under the cab, whose spring can be seen in an opening. */
export function rearFrames(kit: Car): void {
  const plate: Point[] = [
    [81.7, 6.3], [80.9, 5.75], [79.7, 5.75], [79.2, 6.3], [78.5, 6.3], [78.5, 5], [81.9, 5], [81.9, 3.6], [80.6, 2.85], [78.4, 2.85], [76.1, 3.3],
    [75.6, 2.2], [71.6, 2.2], [71.1, 3.2], [63.4, 3.2], [63.4, 8.4], [81.7, 8.4],
  ];
  for (const side of SIDES) {
    kit.add(IRON, pierced(placed(at, plate), [placed(at, [[75.8, 2.7], [71.4, 2.7], [71.4, 6.1], [75.8, 6.1]])], 0.15, side * 7.2));
    spring(kit, at(73.6), 4.75, [7.4, 6.3, 3.2], 4.1, side * 7.55, side);
    // a step up to the cab
    kit.add(IRON, box(0.4, 1.7, 1.2, at(79.6), 2.3, side * 7.5), box(2.6, 0.24, 1.6, at(79.6), 1.75, side * 7.9));
  }
  kit.add(M.dark, box(1, 2.4, 14.2, at(80.8), 7, 0));
}

/** What is seen inside the cab: the end of the boiler, the floor, and two seats. */
export function footplate(kit: Car): void {
  kit.add(M.dark, slabUp(placed(at, [[72.4, 9], [70.7, 9], [70.7, 24], [72, 23]]), 5.6), box(12.4, 0.4, 16.3, at(76.4), 9.2, 0));
  for (const side of SIDES) kit.add(M.dark, box(2, 3.4, 2, at(77), 11, side * 6.8));
  kit.add(M.bright, ...[-2, 0, 2].map((z) => rod(0.5, 0.2, 'x', at(72.5), 20.4, z, 12)));
}

/** The frames of a tender outside its wheels. */
export function tenderFrames(kit: Car): void {
  const axles = [125.38, 114.4, 103.41, 92.43];
  /** How the plate goes round a wheel, from the box of its axle forwards. */
  const round: Point[] = [[-1.9, 2.6], [-2.05, 3.6], [-2.75, 4.3], [-4.2, 4.65]];
  const foot = axles.flatMap((d) => [...mirror(round), ...round].map(([o, h]): Point => [d + o, h]));
  // at both ends it is lower than between the wheels
  const inner = foot.slice(3, -3);
  const plate: Point[] = [[132.6, 8.9], [132.6, 3.05], [127.4, 3.05], ...inner, [90.4, 3.05], [84.9, 3.05], [84.9, 5], [87.2, 5], [87.2, 5.9], [84.9, 5.9], [84.9, 8.9]];
  const holes = axles.map((d) => placed(aft, [[d + 1.75, 2.95], [d - 1.75, 2.95], [d - 1.75, 6.15], [d + 1.75, 6.15]]));
  for (const side of SIDES) {
    kit.add(IRON, pierced(placed(aft, plate), holes, 0.14, side * FRAME));
    for (const d of axles) spring(kit, aft(d), 3.85, [7.9, 6.5, 4.4], 4.4, side * (FRAME + 0.38), side);
    kit.add(M.dark, bar([aft(130.9), 2.1, side * FRAME], [aft(90), 2.1, side * FRAME], 0.36));
    for (const d of [130.6, 119.9, 108.9, 97.9]) kit.add(M.dark, bar([aft(d), 5, side * FRAME], [aft(d - 0.3), 2, side * FRAME], 0.5));
  }
  kit.add(M.dark, box(47.2, 4.2, 8, aft(108.8), 7.1, 0));
  for (const d of [84.9, 132.4]) kit.add(IRON, box(0.4, 3.6, FRAME * 2, aft(d + (d < 100 ? 0.3 : 0)), 7, 0));
}

// ---------------------------------------------------------------------------
// Ends

/** A round buffer whose head is at `x`: `out` is 1 at the front of a vehicle and -1 at its rear, and `beam` is where it stands. */
export function buffer(kit: Car, x: number, beam: number, y: number, z: number, out: Side, r = 1.23, stock: Paint = IRON): void {
  const long = Math.abs(x - beam);
  kit.add(stock, rod(0.95, 0.3, 'x', beam + out * 0.15, y, z, 18), rod(0.72, long * 0.62, 'x', beam + out * long * 0.31, y, z, 18));
  kit.add(M.bright, rod(0.42, long * 0.5, 'x', beam + out * long * 0.7, y, z, 12), rod(r, 0.28, 'x', x - out * 0.16, y, z, 26), rod(r * 0.72, 0.14, 'x', x - out * 0.04, y, z, 22));
}

/** A screw coupling hanging from its hook. */
export function screw(kit: Car, beam: number, y: number, out: Side): void {
  kit.add(M.dark, box(1.5, 0.5, 0.4, beam + out * 0.7, y, 0), box(0.4, 0.8, 0.4, beam + out * 1.5, y + 0.25, 0));
  for (const z of [-0.45, 0.45]) kit.add(M.dark, bar([beam + out * 1, y, z], [beam + out * 1.1, y - 2.6, z], 0.26));
  kit.add(M.dark, rod(0.3, 1.3, 'z', beam + out * 1.1, y - 2.6, 0, 10), rod(0.3, 1.2, 'z', beam + out * 1.05, y - 1.3, 0, 10));
}

/** The pipe of the vacuum brake, standing on a beam. */
export const vacuum = (x: number, y: number, z: number, out: Side): THREE.BufferGeometry[] =>
  pipe(0.42, [x - out * 0.4, y - 1.6, z], [x, y - 0.6, z], [x, y + 1.6, z], [x + out * 0.45, y + 2.1, z], [x + out * 0.9, y + 1.5, z], [x + out * 0.95, y - 0.4, z]);

/** What people walk through from one vehicle to the next: bellows on the wall at `wall`, and the frame at their end with a door in it. */
export function gangway(kit: Car, wall: number, face: number, low: number, high: number): void {
  const [out, long, tall, middle] = [Math.sign(face - wall), Math.abs(face - wall) - 0.35, high - low, (high + low) / 2];
  kit.add(M.bellows, box(long, tall - 0.6, 5, wall + (out * long) / 2, middle, 0));
  const folds = Math.max(Math.round(long / 0.9), 2);
  for (let i = 0; i < folds; i++) kit.add(M.bellows, box((long / folds) * 0.45, tall - 0.2, 5.4, wall + (out * long * (i + 0.5)) / folds, middle, 0));
  kit.add(IRON, box(0.4, tall, 5.9, face - out * 0.2, middle, 0)).add(DARK, box(0.1, tall - 2, 4, face, middle - 0.3, 0));
}

/** An oil lamp standing on a bracket, whose glass looks forwards from `x`. */
export function oilLamp(kit: Car, x: number, y: number, z: number): void {
  kit.add(CHALK, box(1, 1.3, 1.1, x - 0.6, y, z), rod(0.44, 0.5, 'y', x - 0.6, y + 0.85, z, 12), stick([x - 0.6, y + 1, z], [x - 0.6, y + 1.35, z], 0.26, 10), rod(0.52, 0.24, 'x', x - 0.06, y - 0.05, z, 18));
  kit.lamp('head', 0.4, x, y - 0.05, z);
}

// ---------------------------------------------------------------------------
// Trucks

/** The frame of the leading truck, inside its wheels. */
function leading(kit: Assembly): void {
  for (const side of SIDES) {
    const z = side * 4;
    kit.add(M.dark, slabUp([[-7.6, 2.6], [-5, 1.7], [5, 1.7], [7.6, 2.6], [7.6, 3.7], [5.4, 4.4], [-5.4, 4.4], [-7.6, 3.7]], 0.2, z), box(5.4, 0.9, 0.9, 0, 2.6, side * 4.4));
  }
  kit.add(M.dark, box(3.4, 1.6, 8, 0, 4.6, 0), box(1, 1, 7.8, 5.2, 3.6, 0), box(1, 1, 7.8, -5.2, 3.6, 0));
}

/** A tender runs on four axles that lie in its own frames: only a bar in the middle holds two of them together. */
const coupled = (kit: Assembly): unknown => kit.add(M.dark, box(12.4, 1.4, 2.4, 0, 4.3, 0));

/** The trucks of such an engine, and the one of which its tender has two. */
export const trucks = (look: Wheels): Record<'bogie' | 'pony' | 'tender', BogieStyle> => ({
  bogie: { base: 12.87, wheel: 3.26, frame: 'none', turned: pair([3.26, 2.86, 2.5, 0.95, 10], look), own: leading },
  pony: { base: 0, wheel: 3.78, frame: 'none', turned: pair([3.78, 3.32, 2.95, 1.05, 0], look) },
  tender: { base: 10.98, wheel: 4.29, frame: 'none', turned: pair([4.29, 3.78, 3.4, 1.15, 0], look), own: coupled },
});

/** Points along a line of the engine, on one of its sides. */
export const along = (side: Side, ...spots: [d: number, h: number, a: number][]): Spot[] => spots.map(([d, h, a]) => [at(d), h, side * a]);
