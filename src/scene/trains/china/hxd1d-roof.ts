import type * as THREE from 'three';
import { bar, box, rod, shade } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { Car, FacePen, M, type Way, downOf, loft, slabUp } from '../kit';
import { BRASS, CAST, DECK, HOOD, HOSE, IRON, PALE, SLATES } from './hxd1d-paint';
import { FLAT, L, SPAN, TOP, camber, facing, type Line } from './hxd1d-shape';
import { type Place, papered, pipe, stretched } from './modern';
import type { Spot } from './shaoshan';

/** The roof of the HXD1D, and what stands on it. It follows no. 0174 seen from above. */
const ROOF = '#77828f';
const RUST = paint('#a25a50');
const GLAZE = paint('#94483b', 'bare');
const RIB = paint('#847a6f');

/** The roof seen from above, x forwards: red-brown decks round the pantographs, and a grey one between them. */
function decks(pen: FacePen): void {
  const half = SPAN / 2;
  pen.fill(-half, half, -FLAT, FLAT, ROOF);
  for (const s of [-1, 1]) {
    pen.fill(Math.min(s * 23.6, s * half), Math.max(s * 23.6, s * half), -FLAT, FLAT, DECK);
    pen.line([[s * 35.6, -FLAT], [s * 35.6, FLAT]], 0.1, shade(DECK, 0.68));
    pen.line([[s * 23.6, -FLAT], [s * 23.6, FLAT]], 0.14, '#4d4347');
    // a plate to walk on before the pantograph
    pen.poly([[s * 40.8, -4.5], [s * 49.4, -4.5], [s * 49.9, 0], [s * 49.4, 4.5], [s * 40.8, 4.5]], shade(DECK, 1.07));
    pen.line([[s * 40.8, -4.5], [s * 49.4, -4.5], [s * 49.9, 0], [s * 49.4, 4.5], [s * 40.8, 4.5], [s * 40.8, -4.5]], 0.1, shade(DECK, 0.68));
    // soot below its knee
    for (const y of [-0.9, 0.9]) pen.stripe(Math.min(s * 41.5, s * 48.5), Math.max(s * 41.5, s * 48.5), y - 0.45, y + 0.45, shade(DECK, 0.86));
  }
  pen.line([[0, -FLAT], [0, FLAT]], 0.12, shade(ROOF, 0.6));
  // rails to hold on to beside the edges
  for (const x of [5.9, 11.7, 30, 47]) for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pen.line([[sx * x - 0.6, sy * 6.9], [sx * x + 0.6, sy * 6.9]], 0.16, x > 23.6 ? shade(DECK, 0.68) : shade(ROOF, 0.6));
  // bolts along the seams and the edges
  for (const x of [-35.6, -23.6, 0, 23.6, 35.6]) for (const y of [-7.4, -4.4, -1.5, 1.5, 4.4, 7.4]) for (const dx of [-0.45, 0.45]) pen.disc(x + dx, y, 0.1, '#50525a');
}

export function roof(kit: Car): void {
  const pen = new FacePen(SPAN / 2, -FLAT, FLAT, 10);
  decks(pen);
  const flat = (x: number): [number, number, number][] => [FLAT, 6.4, 4.6, 2.4, 0, -2.4, -4.6, -6.4, -FLAT].map((z) => [x, camber(z), z]);
  kit.paste(pen.canvas, papered(loft([flat(-SPAN / 2), flat(SPAN / 2)]), (x, _y, z) => [0.5 + x / SPAN, (z + FLAT) / (2 * FLAT)]));
}

/** Where a pantograph is when it is up: knee and shoe, as (d, y), and how high the shoe is when it is down. They bend towards their own cab. */
const UP = { knee: [18.3, 32.4], head: [28.5, 36.6] } as const;
const FOLDED = 29.65;
const HINGE = [29.3, 28.95] as const;

/** An insulator with its sheds, standing up from y0 to y1. */
function sheds(kit: Car, glaze: Paint, [x, y0, z]: Spot, y1: number, r: number, count: number): void {
  const step = (y1 - y0) / count;
  kit.add(glaze, rod(r * 0.5, y1 - y0, 'y', x, (y0 + y1) / 2, z, 6), ...Array.from({ length: count }, (_, i) => rod(r, step * 0.48, 'y', x, y0 + (i + 0.5) * step, z, 10, r * 0.7)));
}

function pantograph(kit: Car, at: Place, way: Way): void {
  const { knee, head } = UP;
  for (const [d, a, r] of [[25.2, 0, 0.6], [30.15, 3.35, 0.76], [30.15, -3.35, 0.76]]) {
    const foot = at(d, 25.1, a);
    sheds(kit, GLAZE, foot, 27.2, r, 5);
    kit.add(IRON, rod(0.36, 0.9, 'y', foot[0], 27.6, foot[2], 8));
  }
  const spot = ([d, y]: readonly [number, number], a: number, up = 0): Spot => at(d, y + up, a);
  const beam = (d0: number, d1: number, y: number, a: number): THREE.BufferGeometry => box(Math.abs(d1 - d0), 0.4, 0.55, ...at((d0 + d1) / 2, y, a));
  kit.add(HOOD, beam(24.6, 31.3, 27.85, 0.8), beam(24.6, 31.3, 27.85, -0.8), box(0.7, 0.4, 7.6, ...at(30.15, 28.15, 0)), box(1.3, 0.7, 2.2, ...at(23.9, 28.2, 0)));
  // the air spring that lifts it lies between the beams
  kit.add(HOSE, rod(0.5, 1.7, 'x', ...at(28.1, 28.5, 0), 12)).add(IRON, box(3.2, 0.3, 1.2, ...at(26, 28.45, 0)));
  // white cables lead the current down to the roof
  for (const s of [-1, 1]) {
    kit.add(PALE, ...pipe([at(29.2, 28.3, s * 3), at(28.1, 26.65, s * 3.6), at(25.6, 26.1, s * 4.9), at(23.4, 26, s * 5.3), at(22.5, 25.1, s * 5.4)], 0.2));
  }
  const on = ([d, y]: readonly [number, number], up = 0): [number, number] => [at(d, 0, 0)[0], y + up];
  const own = { shaft: on(HINGE), knee: on(knee), tip: on(head, -0.45) };
  // the rod that guides the upper arm runs in front of the lower one
  const crank: Spot = at(knee[0] - 0.6, knee[1] - 0.75, 0.45);
  kit.arm(way, { ...own, down: downOf(own, 1, FOLDED - 0.45), rod: { foot: at(23.3, 28.3, 0.45), holds: crank, thick: 0.2 } }, IRON, {
    lower: (one) => void one.add(RUST, rod(0.5, 3.2, 'z', ...spot(HINGE, 0), 12), bar(spot(HINGE, 0), spot(knee, 0), 0.6)).add(IRON, rod(0.3, 2.6, 'z', ...spot(knee, 0), 10)),
    upper: (one) => void one.add(IRON, bar(crank, spot(knee, 0.45), 0.34), ...[-1, 1].map((s) => bar(spot(knee, s * 1.1), spot(head, s * 2.2, -0.45), 0.36))),
    head: (one) => {
      one.add(IRON, rod(0.16, 5.4, 'z', ...spot(head, 0, -0.45), 8), ...[-1, 1].map((s) => box(3.2, 0.2, 0.2, ...spot(head, s * 2.6, -0.32))));
      for (const d of [head[0] - 1.45, head[0] + 1.45]) {
        const strip = (a: number, down: number): Spot => at(d, head[1] - down, a);
        one.add(IRON, box(0.38, 0.28, 7.8, ...strip(0, 0)));
        for (const s of [-1, 1]) one.add(IRON, ...pipe([strip(s * 3.9, 0), strip(s * 4.9, 0.3), strip(s * 5.7, 0.95), strip(s * 6.1, 1.8)], 0.22));
      }
    },
  });
}

/** Three horns over the cab, in one of them a loudspeaker, on a rack with their pipes. */
function horns(kit: Car, at: Place): void {
  for (const [d, x, r] of [[12.48, -1.51, 0.53], [11.42, 1.24, 0.6]]) {
    const y = 25.8;
    const [from, to] = [at(d + 2.3, y, x), at(d + 0.75, y, x)];
    const bell = rod(r, 0.9, 'x', 0, 0, 0, 14, 0.24);
    kit.add(BRASS, (from[0] < to[0] ? bell.rotateY(Math.PI) : bell).translate(...at(d + 0.45, y, x)), bar(from, to, 0.42), rod(0.42, 0.5, 'x', ...at(d + 2.4, y, x), 10));
    kit.add(M.grille, rod(r * 0.8, 0.06, 'x', ...at(d - 0.02, y, x), 14));
    kit.add(CAST, box(0.3, 1, 1, ...at(d + 1.5, 25.35, x)));
  }
  kit.add(CAST, ...pipe([at(14.75, 25.1, -2.3), at(14.75, 26.5, -2.3), at(14.75, 26.5, 1.75), at(14.75, 25.1, 1.75)], 0.16));
  kit.add(PALE, box(1.6, 0.95, 1.6, ...at(13.1, 25.62, 3.45))).add(M.grille, box(0.08, 0.8, 1.35, ...at(12.27, 25.62, 3.45)));
  kit.add(CAST, box(1.7, 0.5, 1, ...at(13, 25.25, -0.1)));
}

/** A fairing on either edge of the roof beside the pantograph, white outside and brown within. */
function fairing(kit: Car, end: 1 | -1, s: number): void {
  const across = (points: Line, d: number): [number, number, number][] => {
    const row = points.map(([z, y]): [number, number, number] => [end * (L / 2 - d), y, s * z]);
    return end * s > 0 ? row : row.reverse();
  };
  const [outer, inner]: Line[] = [[[8.05, TOP], [7.7, 25.55], [7.25, 25.92]], [[7.25, 25.92], [6.6, 25.92], [6.2, 25.05]]];
  const flat = (points: Line): Line => points.map(([z]) => [z, camber(z) - 0.05]);
  const [back, front] = [[33.2, 32.6], [26.9, 27.2]];
  for (const [line, coat] of [[outer, PALE], [inner, RUST]] as const) {
    kit.add(coat, loft([across(flat(line), back[0]), across(line, back[1]), across(line, front[1]), across(flat(line), front[0])]));
  }
}

/** A ventilator: a stem with a plate on it, and over that a cap. */
function vent(kit: Car, x: number, z: number, r: number, plate: number, top: number, cap: Paint, isRound = true): void {
  kit.add(IRON, rod(0.24, plate - 25.1, 'y', x, (plate + 25.1) / 2, z, 6), rod(r, 0.12, 'y', x, plate, z, 12));
  kit.add(cap, isRound ? rod(r * 0.95, top - plate, 'y', x, (top + plate) / 2, z, 12, r * 0.45) : box(0.62, top - plate, 0.62, x, (top + plate) / 2, z));
}

/** Half tubes side by side over an outlet for warm air. They lie across the roof. */
function grid(kit: Car, from: number, z: number): void {
  const arc = Array.from({ length: 6 }, (_, i): [number, number] => [-0.6 * Math.cos((Math.PI * i) / 5), 25 + 0.65 * Math.sin((Math.PI * i) / 5)]);
  kit.add(RIB, ...Array.from({ length: 7 }, (_, i) => slabUp(arc.map(([x, y]) => [from + 0.65 + i * 1.27 + x, y] as const), 2.5, z)));
}

/** A camera under a hood that looks back along the roof at a pantograph, in a white ring. */
function camera(kit: Car, x: number, z: number, way: number): void {
  const at = (dx: number, y: number): [number, number] => [x + way * dx, y];
  kit.add(IRON, box(2.7, 0.9, 1.8, x, 25.5, z), box(3.3, 0.14, 2.3, x, 26, z));
  kit.add(SLATES, slabUp([at(-1.5, 26.05), at(-1.3, 26.45), at(-0.6, 26.9), at(0.4, 27.1), at(1.2, 27.1), at(1.45, 26.05)], 0.95, z));
  kit.add(PALE, box(0.06, 0.6, 0.7, x + way * 1.37, 26.6, z)).add(M.grille, box(0.08, 0.36, 0.44, x + way * 1.38, 26.6, z));
}

/** What the current passes on its way in, from the pantograph at cab II: the breaker and an arrester. Its voltage is taken at the other one. */
function current(kit: Car): void {
  kit.add(RUST, box(5.6, 0.2, 4.8, -33.2, 25.2, -2.4), box(2.1, 0.9, 1.9, -26.55, 25.4, -4.1), box(0.9, 0.55, 0.9, -25, 25.25, -4.1));
  sheds(kit, GLAZE, [-33.35, 25.3, -3.3], 27.5, 0.72, 5);
  sheds(kit, GLAZE, [-26.55, 25.85, -4.1], 28.6, 0.5, 6);
  sheds(kit, HOSE, [-29.05, 25.1, -3.45], 28.2, 0.5, 7);
  kit.add(HOOD, rod(0.95, 0.3, 'y', -29.05, 28.35, -3.45, 14), rod(0.34, 0.9, 'y', -26.55, 29, -4.1, 10));
  const lead = (points: Spot[]): void => { kit.add(IRON, ...pipe(points, 0.2)); };
  lead([[-37.6, 28.15, -3.3], [-36.5, 27.8, -3.4], [-35.2, 28.05, -3.4], [-33.35, 27.6, -3.3], [-31.8, 28.2, -3.4], [-30.4, 28.1, -3.4], [-29.05, 28.4, -3.45], [-27.6, 28.3, -3.8], [-26.55, 28.75, -4.1]]);

  kit.add(RUST, stretched([[-4.6, 25.1], [-4.6, 25.7], [-7, 26.35], [-7, 25]], 32.2, 35.1));
  const [foot, head]: Spot[] = [[33.6, 26.1, -5.7], [33.4, 28.6, -3.7]];
  const along = (t: number): Spot => [foot[0] + (head[0] - foot[0]) * t, foot[1] + (head[1] - foot[1]) * t, foot[2] + (head[2] - foot[2]) * t];
  kit.add(GLAZE, bar(foot, head, 0.6), ...[0, 1, 2, 3, 4, 5].map((i) => bar(along((i + 0.3) / 6), along((i + 0.65) / 6), 1.05)));
  kit.add(HOOD, box(0.9, 0.75, 0.9, ...head), ...pipe([head, [34.6, 28.75, -3], [36, 28.2, -2.5], [37.5, 28.2, -2.2]], 0.2));
}

/** Everything on the roof. The gear for the high voltage is not alike at the two ends, nor are the vents. */
export function roofGear(kit: Car): void {
  for (const end of [1, -1] as const) {
    const at = facing(end);
    pantograph(kit, at, end > 0 ? 'back' : 'ahead');
    horns(kit, at);
    for (const s of [-1, 1]) fairing(kit, end, s);
    grid(kit, end > 0 ? 13.9 : -22.8, end * -4.2);
    // eyes to lift the roof by
    for (const s of [-1, 1]) {
      kit.add(RUST, ...[27.7, 45.4].map((x) => box(0.7, 0.45, 0.16, end * x, 25.2, s * 7))).add(IRON, ...[4.1, 19.4].map((x) => box(0.7, 0.45, 0.16, end * x, 25.2, s * 7)));
    }
  }
  current(kit);
  // the lid of a hatch, with two posts
  kit.add(RUST, box(5.3, 0.4, 3.7, 27.95, 25.25, 0), ...[25.6, 30.3].map((x) => box(0.28, 1, 0.28, x, 25.65, -1.65)));
  camera(kit, 13.1, 1.4, 1);
  camera(kit, -10.3, 2, -1);
  vent(kit, 1.5, 2, 0.62, 26.5, 26.85, IRON);
  vent(kit, 5.85, 2, 0.62, 26.5, 27.35, RIB, false);
  vent(kit, 18.1, 4, 0.62, 26.5, 27.35, RIB, false);
  for (const [x, z] of [[-4.4, 2.1], [-11.45, -1.2]]) vent(kit, x, z, 0.9, 25.85, 26.45, RIB);
  kit.add(IRON, rod(0.55, 1, 'y', 16.3, 25.55, 2.9, 12), rod(0.8, 0.45, 'y', 25.4, 25.3, 5, 12, 0.35)).add(RUST, rod(0.6, 0.4, 'y', -25.45, 25.25, 5.4, 12, 0.3));
}
