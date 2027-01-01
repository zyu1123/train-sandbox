import type * as THREE from 'three';
import { bar, box, rod } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { DARK, type Point, SIDES, type Side, type Spot, button, drape, over, pipe, stick, turned } from '../../../china/engines';
import { type Car, type FacePen, M, loft, slab, slabUp, tapered } from '../../../kit';
import { knuckle } from '../knuckle';
import { COAT } from './gs4-look';

/**
 * The front of the engine: a smokebox painted silver with two lamps one above the other, of which the upper one swung its beam to and fro, stairs up
 * to the running boards on either side, and an apron with silver stripes round the coupler. Measured with cameras fitted to photographs of 4449 in
 * Tacoma, Owosso, Bolam and Chicago and of 4439 in service.
 */

type Place = (d: number) => number;

const BRASS = paint('#c79b45', 'bare');
const NUMBER = '4449';
/** The middle of the smokebox's front and of its door. */
const AXIS = 19.72;

function numbered(kit: Car, wide: number, high: number, coat: string, place: (board: THREE.BufferGeometry) => void, size = high * 0.8): void {
  kit.sign(wide, high, (pen: FacePen) => {
    pen.fill(-wide / 2, wide / 2, 0, high, '#e4e2d8');
    pen.fill(-wide / 2 + 0.1, wide / 2 - 0.1, 0.1, high - 0.1, coat);
    pen.text(NUMBER, 0, high / 2 - 0.02, size, '#f1eee5', wide * 0.82, 'slab');
  }, place);
}

/** A lamp in a cone that grows out of the door. Its glass is at d. */
function lantern(kit: Car, at: Place, d: number, y: number, r: number, root: number): void {
  kit.add(COAT.silver, stick([at(d + 0.35), y, 0], [at(d + 3.6), y + (AXIS - y) * 0.12, 0], r * 1.12, 28, root));
  kit.add(COAT.silver, turned([[r * 0.86, at(d)], [r * 1.24, at(d)], [r * 1.24, at(d + 0.42)], [r, at(d + 0.42)]], y, 0, 32));
  kit.add(COAT.deep, rod(r * 0.95, 0.3, 'x', at(d + 0.25), y, 0, 28));
  kit.lamp('head', r * 0.8, at(d + 0.02), y, 0);
}

export function smokebox(kit: Car, at: Place): void {
  // the ring with its bolts, the plate drawn in towards the door, and the door
  kit.add(COAT.silver, turned([[0, at(6.4)], [1.2, at(6.46)], [2.4, at(6.78)], [3.4, at(7.35)], [4.1, at(8)], [4.4, at(8.45)], [4.42, at(8.75)], [4.8, at(8.75)], [5.6, at(9)], [6.2, at(9.45)], [6.4, at(9.9)], [7.2, at(9.9)], [7.2, at(10.6)]], AXIS));
  for (let i = 0; i < 44; i++) {
    const a = (Math.PI * 2 * (i + 0.5)) / 44;
    kit.add(COAT.grey, rod(0.15, 0.24, 'x', at(9.82), AXIS + 6.8 * Math.sin(a), 6.8 * Math.cos(a), 6));
  }
  // the dogs that hold the door shut, and its two hinges on the left
  for (let i = 0; i < 22; i++) {
    const a = (Math.PI * 2 * (i + 0.5)) / 22;
    const spot = (r: number, d: number): Spot => [at(d), AXIS + r * Math.sin(a), r * Math.cos(a)];
    kit.add(COAT.grey, bar(spot(4.15, 8.05), spot(4.95, 8.85), 0.34));
  }
  for (const y of [AXIS + 2.45, AXIS - 2.45]) {
    kit.add(COAT.silver, bar([at(8.7), y, -4.6], [at(9.35), y, -7.3], 0.62), rod(0.42, 1.35, 'y', at(9.4), y, -7.55, 12), box(1.4, 0.7, 0.9, at(10.2), y, -7.35));
    kit.add(COAT.silver, bar([at(8.35), y, 5.0], [at(8.0), y, 3.9], 0.46));
  }
  lantern(kit, at, 4.4, 21.23, 1.36, 1.95);
  lantern(kit, at, 4.5, 17.7, 1.12, 2.05);
  for (const side of SIDES) {
    // its number in a box on either side, turned outwards
    const [x, y, z, turn] = [at(6.7), 19.57, side * 3.43, side * -0.62];
    kit.add(COAT.silver, box(1.5, 1.3, 2.05).rotateY(turn).translate(x, y, z));
    numbered(kit, 1.9, 1.15, '#43413e', (board) => board.translate(0.78, 0, 0).rotateY(turn).translate(x, y, z));
    // the lamps that told what kind of train was coming, which are red where the engine is the last of one
    const lamp: Spot = [at(11.6), 24.28, side * 6.85];
    kit.add(COAT.silver, turned([[0.34, 0.95], [0.62, 0.7], [0.92, 0.05], [0.86, -0.6], [0.45, -1.3], [0, -1.6]], 0, 0, 18).translate(...lamp));
    kit.lamp('tail', 0.42, lamp[0] + 0.92, lamp[1], lamp[2]);
    kit.add(COAT.silver, rod(0.36, 0.3, 'z', lamp[0] + 0.1, lamp[1], lamp[2] + side * 0.86, 12), stick([lamp[0] - 0.3, lamp[1] - 0.2, lamp[2]], [lamp[0] - 0.5, lamp[1] - 1.1, side * 5.4], 0.2, 8));
  }
  // the rail round the lower half, the pipe to the upper lamp, and the air horn
  const rail = [[20.6, 6.3], [18.6, 6.2], [15.9, 4.5], [15.6, 4], [15.5, -4], [15.8, -4.5], [18.4, -6.2], [20.1, -6.3]].map(([y, z]): Spot => [at(8.6), y, z]);
  kit.add(COAT.black, ...pipe(0.26, ...rail));
  for (const [y, z] of [[20.1, 6.25], [16.1, 4.6], [16.1, -4.6], [19.7, -6.25]]) kit.add(COAT.silver, stick([at(8.6), y, z], [at(10.1), y, z], 0.13, 6));
  kit.add(COAT.grey, ...pipe(0.22, [at(11.6), 25.9, 4], [at(9.4), 25, 4.6], [at(8.4), 22.6, 4.2], [at(7.4), 21.8, 2.6], [at(6.9), 21.8, 1.7]));
  kit.add(BRASS, turned([[0, at(9.8)], [0.5, at(9.6)], [0.84, at(9.3)], [0.62, at(9.6)], [0.38, at(10.2)], [0.32, at(11.8)]], 26.4, -4.83, 20));
}

/** The stairs between the skirt and a plate inside it, on either side. */
export function stairs(kit: Car, at: Place): void {
  const plate: Point[] = [[17.4, 17.2], [14.6, 17.2], [13.3, 16.8], [12.2, 15.9], [6.4, 7.1], [9.4, 7.1], [17.4, 13]].map(([d, h]) => [at(d), h]);
  for (const side of SIDES) {
    kit.add(COAT.black, slabUp(plate, 0.12, side * 7.7));
    for (const [d, h] of [[7.9, 8.95], [9.5, 11.3], [10.95, 13.35], [12.2, 15.1], [13.6, 16.6]]) kit.add(M.dark, box(1.1, 0.2, 2.3, at(d), h, side * 8.88));
    kit.add(DARK, box(0.2, 9.2, 2.2, at(16.9), 12.6, side * 8.85));
  }
}

/** Where the front of the apron is, `a` out of the middle: its foot is further forward than its top, and its middle than its corners. */
const TOP = 6.83;
const FOOT = 0.95;
const CORNER = 7;
function apron(a: number, h: number): number {
  const t = (h - FOOT) / (TOP - FOOT);
  const bow = (Math.abs(a) / CORNER) ** 2;
  return -0.55 + 0.75 * bow + (2.55 - 0.3 * bow) * t;
}

function pilot(kit: Car, at: Place): void {
  const steps = [0, 0.25, 0.5, 0.75, 1];
  /** Along its front at a height from one place across to another, and back to the plate behind it on whichever side is meant. */
  const line = (a0: number, a1: number, h: number): Point[] => steps.map((t): Point => { const a = a0 + (a1 - a0) * t; return [at(apron(a, h)), a]; });
  const block = (a0: [number, number], a1: number, h0: number, h1: number): Point[][] => [[a0[0], h0], [a0[1], h1]].map(([a, h]) => [...line(a, a1, h), [at(4.2), a1], [at(4.2), a]]);
  for (const side of SIDES) {
    const [low, high] = block([side * 1.3, side * 1.75], side * CORNER, 3.9, TOP);
    kit.add(COAT.orange, tapered(low, high, 3.9, TOP));
  }
  const whole = (h: number, more = 0): Point[] => [...line(-CORNER - more, CORNER + more, h).map(([x, a]): Point => [x + more, a]), [at(4.2), CORNER + more], [at(4.2), -CORNER - more]];
  kit.add(COAT.orange, tapered(whole(FOOT), whole(3.9), FOOT, 3.9));
  kit.add(COAT.grey, tapered(whole(FOOT, 0.14), whole(FOOT, 0.14), 0.45, FOOT));
  // five silver stripes round it, which run into one field in the middle
  const off = 0.06;
  for (const side of SIDES) {
    for (let i = 0; i < 5; i++) {
      const top = 3.77 - i * 0.571;
      const rows = [top - 0.35, top].map((h): Spot[] => {
        const front = [...steps].reverse().map((t): Spot => { const a = 0.75 + (CORNER - 0.75) * t; return [at(apron(a, h)) + off, h, a]; });
        return [[at(4.1), h, CORNER + off], [at(apron(CORNER, h)) + off, h, CORNER + off], ...front.slice(1)];
      });
      const seen = rows.map((row) => row.map(([x, y, z]): Spot => [x, y, side * z]));
      kit.add(COAT.line, loft(side < 0 ? seen : seen.map((row) => row.reverse())));
    }
  }
  kit.add(COAT.line, loft([FOOT + 0.02, 3.88].map((h) => [-1, 0, 1].map((s): Spot => [at(apron(0.75, h)) + off, h, s * 0.75]))));
}

/** The boxes on either side of the apron, whose faces are swept back to the skirts, with a step under them. */
function boxes(kit: Car, at: Place): void {
  for (const side of SIDES) {
    const plan = (more: number): Point[] => [[at(3.95 - more), side * 6.9], [at(6.1 - more), side * (10.06 + more * 0.5)], [at(6.12), side * (10.06 + more * 0.5)], [at(6.9), side * 6.9]];
    kit.add(COAT.orange, tapered(plan(0), plan(0), 2.26, 6.83));
    kit.add(COAT.grey, tapered(plan(0.45), plan(0.45), 1.75, 2.26));
    const spot = (a: number, h: number): Spot => [at(3.95 + ((a - 6.9) * 2.15) / 3.16) + 0.06, h, side * a];
    const hole = [spot(7.92, 3.96), spot(8.93, 3.96), spot(8.93, 4.5), spot(7.92, 4.5)];
    kit.add(DARK, drape(side > 0 ? hole : [...hole].reverse()));
    // a brass foot for a flag
    kit.add(BRASS, rod(0.17, 2.6, 'y', at(4.6), 8, side * 6.3, 8), rod(0.26, 0.7, 'y', at(4.6), 8.7, side * 6.3, 8));
  }
}

export function deck(kit: Car, at: Place): void {
  pilot(kit, at);
  boxes(kit, at);
  knuckle(kit, at(-1.46), 1, 6.9);
  kit.add(COAT.black, box(8.4, 0.3, 13.8, at(6.9), 6.9, 0), box(4.5, 0.3, 19.9, at(8.6), 6.93, 0), box(1.4, 2.9, 3.6, at(4.8), 5.4, 0));
  // the cooler for the compressed air behind its screen
  kit.add(DARK, box(3.4, 4.2, 10.3, at(8.3), 9.1, 0));
  const frame = 0.42;
  for (const z of [-5.25, 0, 5.25]) kit.add(COAT.silver, box(0.2, 2.6, frame, at(6.48), 9.75, z));
  for (const y of [8.6, 10.95]) kit.add(COAT.silver, box(0.2, frame * 0.9, 10.5, at(6.44), y, 0));
  // over it a platform with a silver rim, and the engine's number under that
  const rim = (more: number): Point[] => Array.from({ length: 13 }, (_, i): Point => {
    const a = 8 - (16 * i) / 12;
    return [at(3.85 + 4.4 * (Math.abs(a) / 8) ** 2) + more, a];
  });
  kit.add(COAT.black, slab([[at(11), 7.6], ...rim(0), [at(11), -7.6]], 11.34, 11.6));
  const band = [11.28, 11.68].map((y) => rim(0.08).map(([x, z]): Spot => [x, y, z]));
  const inner = [11.28, 11.68].map((y) => rim(-0.12).map(([x, z]): Spot => [x, y, z]));
  kit.add(COAT.silver, loft([inner[0], band[0], band[1], inner[1]].map((row) => row.reverse())));
  kit.add(COAT.silver, box(0.16, 1.1, 3, at(4.0), 10.65, 0), box(0.3, 0.9, 0.3, at(4.3), 11, 0));
  numbered(kit, 3, 1.1, '#b23d2e', (board) => board.translate(at(3.89), 10.65, 0));
  // the rail along the edge of the deck, the bar that uncouples, and the hose of the brake
  for (const side of SIDES) {
    kit.add(COAT.deep, ...pipe(0.24, ...over(side, [at(4.6), 7.75, 1.6], [at(4.4), 7.85, 7.9], [at(4.5), 7.8, 8.3], [at(4.8), 5.7, 8.5])), rod(0.12, 1.1, 'y', at(4.42), 7.4, side * 7.4, 6), rod(0.12, 1.1, 'y', at(4.55), 7.4, side * 1.8, 6));
  }
  const hose: Spot[] = [[at(3), 7.2, 3.7], [at(1.4), 6.6, 3.6], [at(0.8), 5.4, 3.2], [at(0), 3.9, 2], [at(-0.75), 2.5, 0.7]];
  kit.add(COAT.deep, ...pipe(0.44, ...hose), rod(0.3, 0.6, 'y', at(3), 7.2, 3.7, 8));
  kit.add(M.steel, stick(hose[4], [at(-0.75), 2.2, 0.35], 0.26, 8));
}

/** The horn-like boards with the number that stand out of the casing on either side, seen from the front and from the side. */
export function boards(kit: Car, at: Place): void {
  for (const side of SIDES as readonly Side[]) {
    const [front, rear] = [[at(13), 6.2], [at(17.9), 8.1]] as const;
    const turn = Math.atan2(rear[1] - front[1], front[0] - rear[0]);
    const long = Math.hypot(front[0] - rear[0], rear[1] - front[1]);
    const plan = [front, rear, [rear[0], 4], [front[0], 4]].map(([x, z]): Point => [x, side * z]);
    kit.add(COAT.black, tapered(plan, plan, 25.4, 27.6));
    numbered(kit, long - 0.3, 1.9, '#43413e', (board) => {
      board.rotateY(-side * (Math.PI / 2 - turn)).translate((front[0] + rear[0]) / 2 + 0.05 * Math.sin(turn), 26.5, side * ((front[1] + rear[1]) / 2 + 0.05 * Math.cos(turn)));
    }, 1.7);
    kit.add(COAT.deep, button([at(15.4), 25.2, side * 6.4], [0, -1, 0], 0.3, 0.3, 8));
  }
}
