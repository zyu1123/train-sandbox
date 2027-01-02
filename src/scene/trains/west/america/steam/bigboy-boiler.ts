import * as THREE from 'three';
import type { Livery } from '../../../../../data/trains';
import { bar, box, pipe as rail, rod, skin } from '../../../../drawing/build';
import { BLACK, CHALK, DARK, IRON, type Point, SIDES, type Side, type Spot, WHITE, button, drawn, lathed, over, papered, pierced, pipe, plate, stick, turned } from '../../../china/engines';
import { Car, M, SidePen, bothSides, loft, prism, slab, slabUp } from '../../../kit';
import { CREW, person } from '../../../people';
import { GREEN, insideBigBoy } from './bigboy-cab';
import { GRAPHITE, STEEL, TREAD, spaced } from './bigboy-parts';

/** The boiler of 4014 with its cab. It rides on two pivots of its own, so that its front swings out over the front engine in a curve. */

/** Where a place behind the leading axle is in its own frame. */
const at = (d: number): number => 81.25 - d;
const spot = (d: number, y: number, z: number): Spot => [at(d), y, z];

/** The smokebox: the height of its axis, and its radius. */
const [AXIS, SMOKE] = [21.8, 7.6];

/** The top of the jacket is level, though it widens backwards. */
const TOP = 29.87;
const girth = (d: number): number => 8.12 + 0.38 * Math.min(Math.max((d - 38) / 28, 0), 1);

/** How far out its flank is at a height, or a pipe that lies `off` it. */
const flank = (d: number, y: number, off = 0): number => {
  const r = girth(d);
  return Math.sqrt(Math.max((r + off) ** 2 - (y - TOP + r) ** 2, 0));
};

/** Points round it at a place, from below over the right-hand side and the top to the left. */
const round = (d: number, more = 0, sides = 44): Spot[] =>
  Array.from({ length: sides + 1 }, (_, i) => {
    const [a, r] = [(i / sides - 0.25) * 2 * Math.PI, girth(d)];
    return spot(d, TOP - r + (r + more) * Math.sin(a), (r + more) * Math.cos(a));
  });

// ---------------------------------------------------------------------------
// Boiler

function barrel(kit: Car): void {
  kit.add(GRAPHITE, rod(SMOKE, 26, 'x', at(25), AXIS, 0, 52));
  kit.add(IRON, loft([round(133.4), round(66), round(52), round(37.9)]));
  // the ring that closes it in front, a broad band before the cab, and narrow ones over the joints between its sheets
  const band = (d: number, wide: number, more: number, rim: number): THREE.BufferGeometry => loft([round(d + wide / 2, -0.1), round(d + wide / 2, more), round(d - wide / 2, more), round(d - wide / 2, rim)], 0.4);
  kit.add(IRON, band(37.9, 0.5, 0.36, -0.7), band(125.2, 1.2, 0.2, -0.1));
  for (const d of [49.1, 61, 72, 81, 91.7, 102, 112.3, 121.6]) kit.add(M.bogie, loft([-0.24, 0, 0.24].map((off) => round(d - off, off ? -0.05 : 0.09).slice(8, -8)), 2));
  // it slides on the front engine, and a dark mass of pipes and stays fills the room between them
  kit.add(M.dark, box(50, 3.8, 6.4, at(38), 14.5, 0), box(20, 3, 12, at(139.6), 13.9, 0));
}

/** The flanks of the firebox under the running boards, with all the stays that hold them. */
function firebox(kit: Car): void {
  const [rear, front, low, high] = [130.2, 95.6, 11.5, 19.2];
  const outline: Point[] = [[rear, low], [98.4, low], [front, 13.2], [96.6, high], [rear, high]].map(([d, y]) => [at(d), y]);
  for (const side of SIDES) {
    const pen = new SidePen(rear - front, low, high, side < 0, 16);
    const p = (d: number): number => rear - d;
    pen.fill(0, pen.width, low, high, '#8b857d');
    const dot = (d: number, y: number, r = 0.13): void => pen.disc(p(d), y, r, '#6f6a63');
    for (let d = 129.4; d > 98; d -= 1) for (let y = 13.2; y < 18.6; y += 1) dot(d, y);
    for (let d = 129.6; d > 98; d -= 0.55) for (const y of [11.8, 12.4]) dot(d, y, 0.14);
    for (let y = 12; y < 17; y += 0.7) for (const d of [99.4, 98.7]) dot(d - (y - 12) * 0.25, y, 0.18);
    papered(kit, pen.canvas, outline, [at(rear), at(front), low, high], side * 8.66);
  }
  kit.add(GRAPHITE, slabUp(outline, 8.6));
  kit.add(M.dark, box(12, 3.2, 13, at(125), 10, 0));
}

// ---------------------------------------------------------------------------
// What stands on it

/** One line across a casing on top of the boiler: where, half how wide, how high, and the radius of its upper edges. */
type Rib = [d: number, half: number, top: number, r: number];

/** A casing that grows out of the jacket, given from its rear end forwards. */
function casing(ribs: Rib[]): THREE.BufferGeometry {
  const row = ([d, half, top, r]: Rib, flat = false): Spot[] => {
    const foot = TOP - girth(d) + Math.sqrt(girth(d) ** 2 - half ** 2) - 0.3;
    const right: Point[] = [[half, foot], ...Array.from({ length: 4 }, (_, i): Point => {
      const a = (i * Math.PI) / 6;
      return [half - r * (1 - Math.cos(a)), top - r * (1 - Math.sin(a))];
    }), [(half - r) / 2, top + 0.09]];
    return [...right, [0, top + 0.12] as Point, ...right.map(([z, y]): Point => [-z, y]).reverse()].map(([z, y]) => spot(d, flat ? foot : Math.max(y, foot), z));
  };
  return loft([row(ribs[0], true), ...ribs.map((rib) => row(rib))]);
}

const FRONT_BOX: Rib[] = [[56.7, 4.1, 30.3, 0.7], [56.3, 5.1, 30.6, 0.9], [55.3, 5.8, 30.78, 1], [54.2, 5.95, 30.8, 1], [46.2, 5.95, 30.8, 1], [44.4, 5.4, 30.75, 1], [42.6, 3.9, 30.54, 0.6], [39.6, 1, 30.02, 0.1]];
const REAR_BOX: Rib[] = [[98.7, 4.1, 30.3, 0.7], [98.3, 5.1, 30.6, 0.9], [97.3, 5.8, 30.78, 1], [96.2, 5.95, 30.8, 1], [87.2, 5.95, 30.8, 1], [84.8, 5.4, 30.75, 1], [82, 3.9, 30.5, 0.6], [77.8, 1, 30.02, 0.1]];
const TURRET: Rib[] = [[134.4, 6.1, 30.05, 1.2], [130.5, 6.3, 30.35, 1.2], [123.2, 6.3, 30.6, 1.2], [121, 5.8, 30.6, 1.1], [118.8, 4.6, 30.48, 0.9], [116.6, 2.9, 30.24, 0.5], [114.2, 1.2, 30, 0.1]];

/** The two chimneys in one casing, which is rounded off in front. */
function stacks(kit: Car): void {
  const [rear, middle, half, foot, rim] = [29.25, 19.5, 3.3, 27.6, 30.86];
  const loop = (inset: number, y: number): Spot[] => {
    const w = half - inset;
    const bow = Array.from({ length: 9 }, (_, i): Spot => spot(middle - w * Math.cos((i * Math.PI) / 16), y, w * Math.sin((i * Math.PI) / 16)));
    const right: Spot[] = [...bow, spot(rear - inset - 0.4, y, w), spot(rear - inset, y, w - 0.4)];
    return [...right, ...right.map(([x, high, z]): Spot => [x, high, -z]).reverse()];
  };
  kit.add(GRAPHITE, loft([loop(0, foot), loop(0, rim), loop(0.22, rim), loop(0.22, 30.2)], 0.4));
  kit.add(M.dark, slab(loop(0.1, 0).slice(0, -1).map(([x, , z]): Point => [x, z]), 30, 30.24));
  for (const d of [25.5, 19.4]) kit.add(GRAPHITE, turned([[2.15, 0], [2.15, 0.6], [2.38, 0.6], [2.38, 0]], 0, 0, 22).rotateZ(Math.PI / 2).translate(at(d), 30.16, 0)).add(DARK, rod(2.15, 0.1, 'y', at(d), 30.3, 0, 22));
  for (const side of SIDES) {
    for (const d of [27, 20]) kit.add(GRAPHITE, box(0.3, 2.3, 0.14, at(d), 29.5, side * (half + 0.05)));
    kit.add(IRON, bar(spot(22.1, 28.3, side * 3.5), spot(22.1, 30, side * 3.5), 0.26));
  }
}

function mountings(kit: Car): void {
  kit.add(IRON, casing(FRONT_BOX), casing(REAR_BOX), casing(TURRET));
  // lids over the sand
  for (const [d, z] of [[53.6, 2.9], [48.4, 2.9], [95.6, 2.9], [90.2, 2.9]]) for (const side of SIDES) kit.add(TREAD, rod(1, 0.14, 'y', 0, 30.94, side * z, 12).scale(1.25, 1, 1).translate(at(d), 0, 0));
  kit.add(IRON, lathed([[4.3, 28.9], [3.7, 29.7], [3.6, 30.4], [3.15, 30.81], [0, 30.87]], at(65.45), 0, 24));
  // three safety valves in one opening of the jacket
  kit.add(IRON, rod(1, 0.3, 'y', 0, 29.8, 0, 18).scale(2.4, 1, 1).translate(at(75.2), 0, 0));
  for (const d of [76.8, 75.2, 73.6]) kit.add(M.bogie, lathed([[0.52, 29.6], [0.52, 30.2], [0.66, 30.3], [0.6, 30.75], [0, 30.87]], at(d), 0, 10));
  // the turbine that makes the light, and the valves of the steam for everything else, on the left behind the sand
  kit.add(IRON, turned([[0, at(103)], [0.95, at(103.1)], [0.95, at(104.6)], [0.7, at(104.8)], [0.7, at(107)], [0, at(107)]], 29.6, -3.9, 18), box(3, 1.4, 1.6, at(105), 28.7, -3.9));
  kit.add(IRON, rod(0.42, 5, 'x', at(110.6), 29.2, -3.7, 10));
  for (const d of [108.8, 110.4, 112]) kit.add(IRON, rod(0.16, 1.4, 'y', at(d), 29.9, -3.7, 6), rod(0.42, 0.14, 'y', at(d), 30.6, -3.7, 10));
  // a pipe from the smokebox's valve goes back beside the chimneys
  kit.add(IRON, rod(0.5, 4.6, 'x', at(33), 29.7, -1.2, 12), rod(0.18, 1.2, 'y', at(36), 30.1, -1.2, 8), rod(0.45, 0.14, 'y', at(36), 30.7, -1.2, 10));
}

// ---------------------------------------------------------------------------
// The front

/** The door of the smokebox, and over it the bell between the boards with the number. */
function face(kit: Car, livery: Livery): void {
  kit.add(GRAPHITE, turned([[0, at(11.1)], [3, at(11.22)], [5.2, at(11.5)], [6.1, at(11.75)], [6.25, at(12.1)]], AXIS, 0, 30));
  // it is held shut by short clamps all the way round, each of which points to its middle and has a bolt in it
  for (let i = 0; i < 30; i++) {
    const a = ((i + 0.5) * Math.PI) / 15;
    const held = (solid: THREE.BufferGeometry): THREE.BufferGeometry => solid.rotateX(a).translate(0, AXIS + 6.5 * Math.cos(a), 6.5 * Math.sin(a));
    kit.add(GRAPHITE, held(box(0.3, 0.3, 0.34, at(11.72), 0, 0)), ...[-0.15, 0.15].map((y) => held(rod(0.17, 0.3, 'x', at(11.72), y, 0, 12)))).add(STEEL, held(rod(0.09, 0.1, 'x', at(11.53), 0.1, 0, 8)));
  }
  // two straps across its left half hang on a pin at the edge: flat, level, and riveted
  const bulge: Point[] = [[0, 11.1], [3, 11.22], [5.2, 11.5], [6.1, 11.75], [7.1, 11.9]];
  const ahead = (r: number): number => {
    const i = Math.max(bulge.findIndex(([far]) => far >= r), 1);
    const [[r0, d0], [r1, d1]] = [bulge[i - 1], bulge[i]];
    return d0 + ((d1 - d0) * (r - r0)) / (r1 - r0);
  };
  for (const y of [AXIS + 3.35, AXIS - 3.35]) {
    const off = y - AXIS;
    const reach = [0.9, 2.2, 3.5, 4.8, 6.1].map((z): [number, number] => [-z, ahead(Math.hypot(z, off)) - 0.06]);
    for (const [i, [z, d]] of reach.entries()) {
      if (i) {
        const [z0, d0] = reach[i - 1];
        const high = 0.5 + 0.06 * i;
        kit.add(GRAPHITE, box(0.16, high, Math.hypot(z - z0, d - d0) + 0.06, 0, 0, 0).rotateY(Math.atan2(d - d0, z0 - z)).translate(at((d + d0) / 2), y, (z + z0) / 2));
      }
      kit.add(STEEL, rod(0.1, 0.1, 'x', at(d) + 0.12, y, z, 8));
    }
    kit.add(GRAPHITE, rod(0.24, 1.1, 'y', at(11.75), y, -6.5, 12), box(0.5, 0.8, 0.7, at(11.95), y, -6.85));
  }
  kit.add(IRON, ...pipe(0.28, spot(11.2, 22.95, 5), spot(10.7, 22.95, 0), spot(11.2, 22.95, -5)));
  for (const z of [4.9, 0, -4.9]) kit.add(IRON, bar(spot(11.7, 22.95, z), spot(10.75, 22.95, z), 0.24));

  // the bell hangs in a yoke that stands on the door
  const [d, z] = [9.85, 0.1];
  kit.add(M.brass, lathed([[1.42, 27.8], [1.25, 28], [0.95, 28.6], [0.82, 29.4], [0.6, 29.8], [0, 29.88]], at(d), z, 18)).add(DARK, rod(1.2, 0.1, 'y', at(d), 27.86, z, 14));
  for (const side of SIDES) kit.add(IRON, ...pipe(0.36, spot(11.6, 25.8, z + side * 1.1), spot(10.2, 27.2, z + side * 1.55), spot(d, 29.5, z + side * 1.55)), rod(0.36, 0.5, 'z', at(d), 29.5, z + side * 1.5, 10));
  kit.add(IRON, bar(spot(d, 29.62, z - 1.5), spot(d, 29.62, z + 1.5), 0.36), rod(0.26, 0.8, 'y', at(d), 30.1, z, 8));

  for (const side of SIDES) {
    // each board turns a little outwards on a box like a wedge
    const [inner, outer]: Point[] = [[9.9, 2.75], [11.2, 6.2]];
    const plan: Point[] = [[at(inner[0]), side * inner[1]], [at(outer[0]), side * outer[1]], [at(outer[0] + 1), side * (outer[1] - 0.3)], [at(12.2), side * 2.75]];
    kit.add(IRON, slab(side > 0 ? plan : [...plan].reverse(), 28.12, 29.78));
    kit.add(IRON, slab((side > 0 ? plan : [...plan].reverse()).map(([x, a]): Point => [x + 0.08, a]), 29.78, 29.92));
    const [deep, across] = [outer[0] - inner[0], outer[1] - inner[1]];
    const [wide, turn] = [Math.hypot(deep, across) - 0.2, Math.atan2(deep, across)];
    kit.sign(wide, 1.5, (pen) => {
      pen.fill(-wide / 2, wide / 2, 0, 1.5, '#3d3a36');
      spaced(pen, `X${livery.number}`, 0.65, 0.74, 1.4);
    }, (board) => board.rotateY(-side * turn).translate(at((inner[0] + outer[0]) / 2) + 0.05, 28.95, (side * (inner[1] + outer[1])) / 2));
    kit.add(IRON, bar(spot(11.9, 27, side * 4.4), spot(11.4, 28.2, side * 4.6), 0.5));
    // a class lamp under it
    kit.add(IRON, rod(0.62, 1.1, 'x', at(12), 26.8, side * 6.35, 16), box(0.7, 0.5, 0.6, at(12.2), 26.1, side * 6.1), turned([[0.5, at(11.46)], [0.5, at(11.3)], [0.64, at(11.3)], [0.66, at(11.6)]], 26.8, side * 6.35, 20)).lens('marker', rod(0.48, 0.14, 'x', at(11.38), 26.8, side * 6.35, 18));
    // its light comes from somewhere before it where nothing is to be seen
    kit.lens('board', box(0.01, 0.01, 0.01, 0, 0, 0).translate(at((inner[0] + outer[0]) / 2) + 1.5, 28.3, side * ((inner[1] + outer[1]) / 2 + 0.3)));
  }
}

/** The sides of the smokebox: an opening with a frame, a line where it is joined, and the plate of its maker. */
function smokebox(kit: Car): void {
  for (const side of SIDES) {
    kit.add(GRAPHITE, box(2.7, 1.45, 0.3, at(14.3), 21.85, side * (SMOKE - 0.05))).add(DARK, box(2.2, 1, 0.3, at(14.3), 21.85, side * (SMOKE + 0.02)));
    const line = Array.from({ length: 6 }, (_, i): Spot => {
      const a = 0.62 - i * 0.248;
      return spot(16.4, AXIS + 7.68 * Math.sin(a), side * 7.68 * Math.cos(a));
    });
    kit.add(GRAPHITE, ...rail(line, 0.24));
    plate(kit, side, [at(23.7), at(21.1), 20.6, 21.9], SMOKE + 0.06, (pen) => {
      pen.fill(0, 2.6, 20.6, 21.9, '#4a4640');
      pen.seam(0.08, 2.52, 20.68, 21.82, '#b8923f', 0.1);
      for (const [y, half] of [[21.55, 0.9], [21.25, 0.6], [20.95, 0.9]]) pen.fill(1.3 - half, 1.3 + half, y - 0.06, y + 0.06, '#b8923f');
    }, 30);
    // a valve in the jacket's throttle rod, and the rod down to the board
    kit.add(IRON, button(spot(33.2, 24.6, side * 7), [0, 0.35, side], 1.05, 0.5, 14), button(spot(33.2, 24.6, side * 7.4), [0, 0.35, side], 0.45, 0.9, 10));
    kit.add(IRON, ...rail([spot(36.8, 22, side * 7.75), spot(30, 21, side * 7.85), spot(22.5, 19.2, side * 7.55)], 0.24));
  }
}

// ---------------------------------------------------------------------------
// Running boards, rails and pipes

/** The outer edge of the boards, which come in towards the front, more so on the right. */
const EDGE = (side: Side): Point[] => (side > 0 ? [[29, 10.35], [27, 10.2], [21.2, 9.2], [15.3, 8.72], [9.4, 8.6]] : [[14, 10.35], [10.2, 10.1]]);

function boards(kit: Car): void {
  for (const side of SIDES) {
    const plan = (edge: Point[], inner: Point[]): Point[] => {
      const points = [...edge, ...[...inner].reverse()].map(([d, a]): Point => [at(d), side * a]);
      return side > 0 ? points : points.reverse();
    };
    const front = EDGE(side);
    const tip = front[front.length - 1][0];
    kit.add(TREAD, slab(plan([[68.6, 10.35], ...front], [[68.6, 7.2], [38, 6.9], [24, 6.4], [tip, 5.8]]), 18.1, 18.5));
    kit.add(TREAD, slab(plan([[133.7, 10.35], [68.4, 10.35]], [[133.7, 7.2], [68.4, 7.2]]), 18.7, 19.1));
    kit.add(IRON, box(0.3, 0.9, 2.8, at(68.5), 18.6, side * 8.85));
    // brackets carry them
    for (const d of [118, 105, 93, 80, 62, 50, 36, 25]) kit.add(IRON, slabUp([[at(d) - 0.2, d > 68 ? 18.7 : 18.1], [at(d) - 0.2, 16.6], [at(d) + 0.2, 16.6], [at(d) + 0.2, d > 68 ? 18.7 : 18.1]], 1, side * 8.2));
  }
}

/** Where the upper rail stands off the boiler. */
const STANDS = [22.6, 31.3, 42.6, 55.9, 67.5, 78.1, 90.8, 102.5, 113.9, 122.4];
/** The lamps that the crew looks after the engine by at night. */
const LAMPS: Point[] = [[126.1, 24.8], [119.6, 25], [111.9, 25.35], [104.3, 25.75], [96.5, 25.8], [89.4, 25.8], [83.2, 25.8], [77.7, 24.1]];

function rails(kit: Car): void {
  for (const side of SIDES) {
    const out = (d: number): number => side * (7.85 - 0.95 * Math.min(Math.max((40 - d) / 26, 0), 1));
    const way: Spot[] = [spot(133.6, 26.35, side * 7.9), spot(42.6, 26.4, side * 7.85), spot(13.7, 26.5, side * 6.9), spot(9.7, 23.8, side * 6.8), spot(9.7, 18.5, side * 6.8)];
    kit.add(IRON, ...rail(way, 0.28));
    for (const d of STANDS) {
      const foot = d < 37.9 ? Math.sqrt(SMOKE ** 2 - (25.6 - AXIS) ** 2) - 0.15 : flank(d, 25.6) - 0.15;
      kit.add(IRON, bar(spot(d, 25.6, side * foot), spot(d, 26.35, out(d)), 0.26));
    }
    // the rod of the throttle, and that of the sanders under the board
    kit.add(IRON, bar(spot(82, 24.1, side * 8.5), spot(34, 24, side * 7.95), 0.22));
    for (const d of [80.5, 66, 51.5]) kit.add(IRON, bar(spot(d, 23.8, side * (flank(d, 23.8) - 0.1)), spot(d, 24.05, side * 8.35), 0.24));
    for (const [d, y] of LAMPS) {
      // a white ring with something dark in it, flat on the jacket
      const lean = -side * Math.asin((y - TOP + girth(d)) / girth(d));
      const disc = (r: number, off: number, sides: number): THREE.BufferGeometry => new THREE.CircleGeometry(r, sides).rotateY(side > 0 ? 0 : Math.PI).translate(0, 0, side * (girth(d) + off)).rotateX(lean).translate(at(d), TOP - girth(d), 0);
      kit.add(CHALK, disc(0.54, 0.1, 14)).add(M.dark, disc(0.34, 0.14, 10));
    }
    // two small lids in the jacket on top of each other
    for (const [d, y] of [[90.1, 21.9], [90.1, 24.2], [56.1, 22]]) kit.add(M.bogie, box(1.9, 1.6, 0.2, 0, 0, 0).rotateX(-side * Math.asin((y - TOP + girth(d)) / girth(d))).translate(at(d), y, side * (flank(d, y) - 0.02)));
  }
}

/** The pipes under the boards: the steam's way to the front cylinders, the air tank, and what comes from the cab. */
function plumbing(kit: Car): void {
  for (const side of SIDES) {
    const line = (points: Spot[]): Spot[] => over(side, ...points.map(([d, y, z]): Spot => [at(d), y, z]));
    const way = (points: Spot[], thick: number): THREE.BufferGeometry[] => pipe(thick, ...line(points));
    const z = side * 8.4;
    // the air tanks in their straps: a long one on the right, and on the left a second one behind it
    const tanks: Point[] = side > 0 ? [[67.7, 47.1]] : [[67.7, 45.6], [89.6, 70.6]];
    for (const [rear, front] of tanks) {
      kit.add(IRON, rod(1.33, rear - front, 'x', at((rear + front) / 2), 15.55, z, 18), rod(0.8, rear - front + 0.8, 'x', at((rear + front) / 2), 15.55, z, 12));
      for (const d of [rear - 2.5, front + 2.5]) kit.add(IRON, rod(1.42, 0.4, 'x', at(d), 15.55, z, 18), box(0.4, 1.8, 0.5, at(d), 17.2, z));
    }
    // the big pipe, lagged as far as the elbow, which hangs over the joint of the front engine
    kit.add(IRON, rod(1.05, 4.6, 'x', at(69.4), 13, z, 16), stick(spot(68, 12.9, z), spot(47.4, 12.9, z), 0.85, 14), ...way([[47.8, 12.9, 8.4], [41.2, 15.3, 8.4], [35.4, 15.6, 8.4]], 1.7));
    for (const d of [71.8, 67.2, 54]) kit.add(IRON, rod(1.18, 0.45, 'x', at(d), 13, z, 14));
    kit.add(IRON, ...way([[36.4, 15.6, 8.4], [33.6, 16, 8.3], [31, 16.7, 8], [27.6, 16.7, 7.5], [25.5, 15.9, 7.1], [24.8, 13.8, 6.95]], 2.1));
    kit.add(IRON, rod(1.4, 0.55, 'y', at(24.8), 14.5, side * 6.95, 16), rod(1.4, 0.4, 'y', at(24.8), 13.75, side * 6.95, 16));
    // it is fed from the cylinders' side of the smokebox
    kit.add(IRON, ...way([[69.4, 13, 8.4], [69.4, 13, 5]], 1.8));
    if (side > 0) {
      // the servo that reverses the engine
      kit.add(IRON, rod(0.9, 5.2, 'x', at(74.8), 16.1, 8.3, 16), rod(1, 0.35, 'x', at(72.4), 16.1, 8.3, 14), rod(1, 0.35, 'x', at(77.2), 16.1, 8.3, 14), box(1.4, 1.9, 0.6, at(74.8), 17.5, 8.1));
      kit.add(STEEL, rod(0.2, 6, 'x', at(80.4), 16.4, 8.3, 8));
    }
    // rods and thin pipes along the firebox
    kit.add(STEEL, ...rail(line([[133, 17.15, 9.5], [78, 17.15, 9.5]]), 0.22));
    for (const [y, a] of [[18.3, 9.9], [17.9, 9.6]]) kit.add(IRON, ...rail(line([[133.4, 13.4 + (y - 18.3), a], [130.6, 13.6 + (y - 18.3), a], [129.6, y, a], [84, y, a]]), 0.22));
    kit.add(IRON, ...way([[138, 12.6, 9], [130.8, 13.2, 9.2], [128.7, 14.6, 9.2], [128.2, 18.4, 9]], 0.6), ...way([[133.4, 14, 9.6], [130, 14.6, 9.6], [129.2, 18.4, 9.4]], 0.4));
    // the injector, and the long pipe that comes from it
    kit.add(IRON, rod(0.62, 3.4, 'x', at(132.8), 12.5, side * 9.4, 12), rod(0.75, 0.9, 'y', at(133.6), 13.1, side * 9.4, 12), box(3.4, 0.6, 1, at(133), 11.6, side * 9));
    kit.add(IRON, ...way([[147.9, 4.2, 8.6], [147.4, 7.6, 8.6], [146.2, 8.2, 8.6], [136.5, 8.8, 8.6], [117.6, 9.5, 8.8], [111.8, 10.6, 8.9], [98, 10.7, 8.9], [91.2, 12.9, 8.8], [84.3, 12.9, 8.6], [82.6, 14.4, 8]], 0.56));
    kit.add(IRON, ...way([[149.6, 4.2, 8.4], [149.2, 7.8, 8.4], [146, 9, 8.6], [141, 10.8, 8.8], [138, 12.6, 9]], 0.6));
  }
}

// ---------------------------------------------------------------------------
// Cab

/** Half its width, its rear and front edge, and the heights of its floor and of its eaves. */
const [CAB, REAR, FRONT, FLOOR, EAVES] = [10.42, 148.8, 133.7, 15.8, 25.1];

/** Its windows, each of two panes one over the other, and how high they are. */
const WINDOWS = [[147.05, 144.6], [144.2, 140.9], [140.4, 137.6]] as const;
const [SILL, HEAD] = [19.85, 24.4];
/** Those in front, on either side of the boiler: from where to where across, and how high. */
const [INNER, OUTER, LOW, HIGH] = [8, 9.85, 21.3, 24.7];

function cabSide(pen: SidePen, livery: Livery): void {
  const p = (d: number): number => REAR - d;
  const [line, post] = ['#3a3733', '#7d776d'];
  pen.fill(0, pen.width, pen.low, pen.high, BLACK);
  pen.fill(p(147.4), p(137.2), 19.55, 24.65, line);
  // three windows, each of two panes, one of which slides
  for (const [rear, front] of WINDOWS) pen.fill(p(rear + 0.12), p(front - 0.12), SILL - 0.12, HEAD + 0.12, post);
  for (let y = 16.4; y < 25; y += 0.6) for (const d of [148.5, 134.1]) pen.disc(p(d), y, 0.07, line);
  for (let d = 148; d > 134.2; d -= 0.7) pen.disc(p(d), 24.86, 0.07, line);
  pen.text(`${livery.number}`, p(141.2), 17.75, 3.1, WHITE, 6.4, 'gill');
  pen.text('4-8-8-4-1  68  23¾-23¾ / 32-32  540', p(141.2), 16.1, 0.42, WHITE, 6, 'narrow');
}

/** The roof across, from its eave over the top to the other side. */
const ARCH: Point[] = (() => {
  const right: Point[] = [[10.5, 25], [10.5, 25.9], [10.25, 26.7], [9.7, 27.5], [8.8, 28.25], [7.4, 28.95], [5.6, 29.5], [3, 29.86], [0, 29.95]];
  return [...right, ...right.slice(0, -1).map(([z, y]): Point => [-z, y]).reverse()];
})();

function cab(kit: Car, livery: Livery): void {
  const [long, middle] = [REAR - FRONT, at((REAR + FRONT) / 2)];
  const holes = WINDOWS.map(([rear, front]): Point[] => [[at(rear), SILL], [at(rear), HEAD], [at(front), HEAD], [at(front), SILL]]);
  const wall: Point[] = [[at(REAR), FLOOR], [at(FRONT), FLOOR], [at(FRONT), EAVES], [at(REAR), EAVES]];
  bothSides(long, FLOOR, EAVES, 24, (pen) => cabSide(pen, livery)).forEach((drawing, far) => papered(kit, drawing, wall, [at(REAR), at(FRONT), FLOOR, EAVES], far ? -CAB : CAB, holes));
  // it is a room that one can look into, and sit in: painted green inside
  kit.add(IRON, box(long, 0.3, CAB * 2 - 0.1, middle, FLOOR - 0.1, 0));
  for (const side of SIDES) {
    kit.add(GREEN, pierced(wall, holes, 0.12, side * (CAB - 0.14)));
    for (const [rear, front] of WINDOWS) kit.add(M.bogie, box(rear - front, 0.16, 0.12, at((rear + front) / 2), (SILL + HEAD) / 2, side * (CAB - 0.12)));
    // the front wall, which the boiler goes through, with its window
    const flat: Point[] = [[6, FLOOR], [CAB - 0.05, FLOOR], [CAB - 0.05, EAVES + 1], [6, EAVES + 1]];
    const hole: Point[] = [[INNER, LOW], [INNER, HIGH], [OUTER, HIGH], [OUTER, LOW]];
    const there = (points: Point[]): Point[] => (side > 0 ? points : points.map(([z, y]): Point => [-z, y]).reverse());
    kit.add(IRON, drawn(there(flat), at(FRONT) - 0.12, at(FRONT) + 0.1, [there(hole)])).add(GREEN, drawn(there(flat), at(FRONT) - 0.3, at(FRONT) - 0.1, [there(hole)]));
    for (const [z0, z1, y0, y1] of [[INNER - 0.16, INNER, LOW, HIGH], [OUTER, OUTER + 0.16, LOW, HIGH], [INNER - 0.16, OUTER + 0.16, HIGH, HIGH + 0.16], [INNER - 0.16, OUTER + 0.16, LOW - 0.16, LOW], [INNER, OUTER, 22.95, 23.07]]) {
      kit.add(M.steel, box(0.24, y1 - y0, z1 - z0, at(FRONT) + 0.08, (y0 + y1) / 2, (side * (z0 + z1)) / 2));
    }
  }
  insideBigBoy(kit, { front: at(FRONT), rear: at(REAR), half: CAB - 0.12, floor: FLOOR + 0.1 });
  const sits = FLOOR + 3.75;
  kit.folk((crew) => person(crew, CREW.driver, [at(FRONT) - 8.1, sits, 7.9], 0.1, 3));
  kit.mate((crew) => person(crew, CREW.fireman, [at(FRONT) - 8.1, sits, -7.9], -0.1, 3));
  // the roof reaches back over the tender, and its rear edge comes forwards towards the eaves
  kit.add(IRON, skin(ARCH, at(REAR + 0.9), at(FRONT - 1.4)), ...[REAR - 0.1, FRONT + 0.15].map((d) => prism(ARCH.map(([z, y]) => [z * 0.985, y - 0.2]), at(d + 0.1), at(d - 0.1))));
  const tail = ARCH.map(([z, y]): Spot => spot(REAR + 0.8 + 7.5 * Math.min(Math.max((y - 25.6) / 3.4, 0), 1) ** 0.55, y, z));
  const edge = ARCH.map(([z, y]): Spot => spot(REAR + 0.8, y, z));
  const under = (row: Spot[]): Spot[] => row.map(([x, y, z]) => [x, y - 0.22, z * 0.985]);
  kit.add(IRON, loft([under(tail), tail, edge], 0.5)).add(M.dark, loft([under(edge), under(tail)]));
  for (const side of SIDES) {
    const step = (d: number, y: number, a: number): Spot => spot(d, y, side * a);
    kit.add(M.steel, box(13.4, 0.36, 0.5, at(141.3), 26.72, side * 10.28)); // the gutter over the windows
    kit.add(IRON, box(10.6, 0.3, 0.9, at(142.3), 19.5, side * 10.6)); // where the driver leans out
    kit.add(IRON, box(20.6, 0.9, 1, at(138.6), 15.35, side * 9.9));
    // a stay under the floor
    kit.add(IRON, slabUp([[at(148.8), 14.9], [at(139.4), 11], [at(139.4), 14.9]], 0.16, side * 9.8), box(9.6, 0.9, 0.7, at(134.6), 11.15, side * 9.3));
    kit.add(IRON, bar(step(149.4, 15.2, 10), step(149.4, 24.6, 10), 0.26), bar(step(149.4, 24.6, 10), step(148.6, 24.6, 10), 0.24), bar(step(149.4, 15.4, 10), step(148.6, 15.4, 10), 0.24));
  }
  kit.add(M.dark, box(0.6, EAVES + 1 - FLOOR, CAB * 2 - 0.2, at(REAR), (FLOOR + EAVES + 1) / 2, 0)).add(DARK, box(1.6, 8.6, 4.4, at(REAR + 0.4), 20.4, 0));
  // a lid in the roof stands ajar
  kit.add(IRON, box(5.2, 0.24, 6, 0, 0, 0).rotateZ(-0.16).translate(at(142.6), 30.36, 0), box(4.6, 0.6, 5.6, at(142.2), 29.96, 0));
  for (const z of [-3.6, 3.6]) kit.add(IRON, bar(spot(145.8, 29.95, z), spot(139.6, 29.95, z), 0.2));
}

// ---------------------------------------------------------------------------

export function boiler(livery: Livery): THREE.Group {
  const kit = new Car();
  barrel(kit);
  firebox(kit);
  stacks(kit);
  mountings(kit);
  face(kit, livery);
  smokebox(kit);
  boards(kit);
  rails(kit);
  plumbing(kit);
  cab(kit, livery);
  const body = kit.body();
  // no light from the lamp or the fire in the cab comes through its floor
  for (const child of body.children) if (child.name === 'cab' || child.name === 'fire') child.userData.floor = FLOOR;
  return body;
}
