import type * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { Car, FacePen, M, bothSides, loft, slabUp } from '../kit';
import { front } from './hxd1d-front';
import { BRASS, CAST, CREAM, CROWNED, DARK, FAR, GREY, HOLLOW, HOOD, NEAR, SLATES, crown, face, louvres, side } from './hxd1d-paint';
import { roof, roofGear } from './hxd1d-roof';
import { EAVES, FLAT, HALF, L, LOW, LOWER, PIVOT, PLAIN, POCKET, REACH, SPAN, STRAIGHT, SWEEP, TALL, TOP, UPPER, across, backAt, behind, bent, camber, type Line, outAt, planAt, read, sided, unrolled } from './hxd1d-shape';
import { type Place, atEnd, onSide, papered, pipe, stretched, tubes, wallOf } from './modern';
import type { Spot } from './shaoshan';

/**
 * HXD1D, the red passenger engine from Zhuzhou. Its right side and its roof
 * follow no. 0174 seen from above, the front no. 0524, the left side no. 0165.
 * Its shape, its drawings, front, roof and bogies have files of their own beside this one.
 */
const SKIRT = paint(GREY);
const TREAD = paint('#8f8b85');
const TANK = paint('#6f7a86');

/** The skin of one end, put together for the front one. */
function nose(kit: Car, drawings: readonly HTMLCanvasElement[], number: string): void {
  const pen = new FacePen(REACH, 0, TALL, 26);
  face(pen, number);
  const above = new FacePen(CROWNED, NEAR, FAR, 18);
  crown(above);
  const flat = (_x: number, y: number, z: number): [number, number] => {
    const [u, v] = unrolled(-z, y);
    return [0.5 + u / (2 * REACH), v / TALL];
  };
  const fronts = [
    loft(UPPER.map((y) => across(y, planAt(y).line.slice(0, 12)) as [number, number, number][])),
    ...[1, -1].map((s) => loft(sided(LOWER.map((y) => {
      const { line } = planAt(y);
      const inner = read(POCKET, y);
      return [...line.slice(4, 12).reverse(), [(inner + line[4][0]) / 2, 0], [inner, 0]].map(([a, d]): Spot => [L / 2 - (d || backAt(y, a)), y, a]);
    }), s))),
  ].map((sheet) => papered(bent(sheet, -1), flat));
  const level = (y: number): Line => [...planAt(y).line, [planAt(y).half, PLAIN]];
  // behind the highest level the roof rises a little further
  const rise = [1, 0.6, 0.25].map((t) => across(TOP, level(TOP).map(([a, d]) => [a, d + (PLAIN - d) * t] as const)).map(([x, y, z]): Spot => [x, y + (camber(z) - y) * (1 - (1 - t) ** 2), z]));
  const top = papered(bent(loft([...rise, ...[TOP, 24.68, 24.3, 23.6, 22.8, EAVES].map((y) => across(y, level(y)))] as [number, number, number][][]), 1),
    (x, _y, z) => [0.5 - z / (2 * CROWNED), (L / 2 - x - NEAR) / (FAR - NEAR)]);
  for (const end of [1, -1] as const) {
    for (const sheet of fronts) kit.paste(pen.canvas, atEnd(end, sheet.clone()));
    kit.paste(above.canvas, atEnd(end, top.clone()));
    for (const s of [1, -1] as const) {
      const corner = bent(loft(sided([...UPPER, 8, LOW].map(behind), s)), -1);
      const there = end * s > 0 ? 1 : -1;
      kit.paste(drawings[there > 0 ? 0 : 1], papered(atEnd(end, corner), onSide(L, LOW, EAVES, there)));
    }
  }
}

/** The grey skirt below the drawings, down to the steps at the foot of the nose. */
function skirt(kit: Car): void {
  const hang = (y: number, d: number): Spot => {
    const low = read(SWEEP, d);
    const at = low + ((y - 3.68) * (LOW - low)) / (LOW - 3.68);
    return [L / 2 - d, at, outAt(at, d)];
  };
  const columns = behind(LOW).map(([x]) => L / 2 - x);
  const foot = [6.4, 5.6, 4.9, 4.2, 3.6, 3, 2.4, 1.9];
  for (const end of [1, -1] as const) {
    for (const s of [1, -1]) {
      kit.add(SKIRT, atEnd(end, bent(loft(sided([LOW, 5.6, 4.26, 3.68].map((y) => columns.map((d) => hang(y, d))), s)), -1)));
      kit.add(SKIRT, atEnd(end, loft(sided([4.22, 0].map((y) => foot.map((d): Spot => { const at = y || Math.max(read(SWEEP, d), 2.95); return [L / 2 - d, at, outAt(at, d) - 0.03]; })), s))));
    }
  }
}

/** The body: both noses, the sides between them, the slopes with the louvres, and the roof. */
function shell(kit: Car, number: string): void {
  const drawings = bothSides(L, LOW, EAVES, 16, (pen) => side(pen, number));
  nose(kit, drawings, number);
  skirt(kit);
  const levels = [...UPPER, 8, LOW].reverse();
  const front: [number, number][] = [...SWEEP.filter(([d]) => d > STRAIGHT).reverse(), [STRAIGHT, read(SWEEP, STRAIGHT)] as const, ...levels.map((y) => [STRAIGHT, y] as const)].map(([d, y]) => [L / 2 - d, y]);
  const under: [number, number][] = [[-49.1, 7.71], [49.1, 7.71]];
  const outline = [...under, ...front, ...front.map(([x, y]): [number, number] => [-x, y]).reverse()];
  const slope = Math.hypot(HALF - FLAT, TOP - EAVES);
  ([1, -1] as const).forEach((s, i) => {
    kit.paste(drawings[i], papered(wallOf(outline, HALF, s), onSide(L, LOW, EAVES, s)));
    const pen = new FacePen(SPAN / 2, 0, slope, 16);
    louvres(pen, s < 0);
    const rows = [-SPAN / 2, SPAN / 2].map((x): [number, number, number][] => { const row: [number, number, number][] = [[x, EAVES, s * HALF], [x, TOP, s * FLAT]]; return s > 0 ? row : row.reverse(); });
    kit.paste(pen.canvas, papered(loft(rows), (x, y) => [0.5 + (s * x) / SPAN, (y - EAVES) / (TOP - EAVES)]));
  });
  roof(kit);
}

/** Rails either side of the doors, a gutter over them, and the steps that hang below. */
function doors(kit: Car): void {
  for (const end of [1, -1]) {
    for (const s of [-1, 1]) {
      const at: Place = (d, y, z) => [end * (L / 2 - d), y, s * z];
      for (const d of [12.57, 17.06]) kit.add(M.bright, ...pipe([at(d, 19.5, HALF), at(d, 19.35, HALF + 0.42), at(d, 8.1, HALF + 0.42), at(d, 7.95, HALF)], 0.26));
      kit.add(HOOD, box(4.5, 0.2, 0.4, ...at(15.04, 21.62, HALF + 0.12)));
      for (const y of [5.28, 2.44]) kit.add(TREAD, box(2.4, 0.18, 1.4, ...at(14.9, y, 8.95)), box(2.4, 0.36, 0.12, ...at(14.9, y - 0.05, 9.63)));
      // each tread is held by an arm of two cheeks that reach round behind the wheel's guard
      const cheek: Line = [[7.6, 7.8], [7.6, 1.95], [9.5, 1.95], [9.5, 2.35], [8.25, 2.65], [8.25, 4.75], [9.5, 4.95], [9.5, 5.2], [8.4, 5.45], [8.7, 7.8]];
      for (const d of [13.68, 16.12]) kit.add(CAST, stretched(cheek.map(([z, y]) => [s * z, y] as const), at(d - 0.07, 0, 0)[0], at(d + 0.07, 0, 0)[0]));
      // grease for the flanges
      kit.add(CREAM, rod(0.68, 1.4, 'y', ...at(12.75, 3.95, 8.8), 12), ...pipe([at(12.75, 3.3, 8.8), at(12.45, 1.95, 8.7), at(11.2, 1.95, 8.5), at(10.9, 3, 8.4)], 0.14)).add(CAST, box(0.3, 2, 0.5, ...at(13.5, 4.4, 8.6)));
    }
  }
}

/** Dark behind the skirts, so that nobody can look through under the cabs, and a floor between them. */
function fill(kit: Car): void {
  kit.add(DARK, box(L - 28, 0.3, 19, 0, 7.95, 0));
  const hem: Line = [[4.9, 3.25], [6.18, 3.84], [7.24, 4.6], [8.75, 5.5], [10.16, 6.35], [11.24, 6.98], [12.34, 7.3], [15, 7.7], [15, 8.7]];
  for (const end of [1, -1] as const) {
    const block = (front: Line, half: number): THREE.BufferGeometry => atEnd(end, slabUp([...front, ...hem].map(([d, y]) => [L / 2 - d, y] as const), half));
    kit.add(HOLLOW, block([[1.65, 8.7], [1.65, 5.5], [1.95, 3.2]], 7.2), block([[5, 8.7], [5, 3.3]], 8.9));
  }
}

/** Between the bogies: the transformer, and on either side of it a long tank for air, a cabinet of taps and boxes. One side is the other turned round. */
function below(kit: Car): void {
  fill(kit);
  kit.add(DARK, box(20, 5.8, 13, -1, 4.7, 0), box(20.5, 0.25, 13.6, -1, 6.3, 0));
  for (const s of [1, -1]) {
    // the transformer's feet
    for (const x of [-9.7, 2.4]) kit.add(CAST, ...[-0.66, 0.66].map((dx) => box(0.12, 1.15, 1.9, x + dx, 2.3, s * 7.4))).add(DARK, box(1.2, 1.1, 0.4, x, 2.35, s * 6.6));
    const at = (x: number, y: number, z: number): Spot => [s * x, y, s * z];
    tank(kit, at);
    kit.add(SLATES, box(3.1, 1.65, 2.3, ...at(8.48, 6.18, 8.4))).add(DARK, box(3, 2.3, 0.3, ...at(8.48, 4.35, 7.6)));
    const cheek: Line = [[9.55, 5.5], [9.55, 3.25], [8.4, 3.1], [7, 3.3], [7, 5.5]];
    for (const x of [6.98, 9.98]) kit.add(SLATES, stretched(cheek.map(([z, y]) => [s * z, y] as const), s * (x - 0.06), s * (x + 0.06)));
    kit.add(CREAM, rod(0.4, 1.4, 'z', ...at(8.6, 4.25, 8.5), 12)).add(CAST, ...[7.6, 9.45].map((x) => rod(0.3, 1.2, 'z', ...at(x, 4.4, 8.3), 10)));
    // two boxes behind windows of brass, and the thick cable between them
    kit.add(SLATES, slabUp([[-14.83, 7.8], [-14.05, 5.6], [-12.94, 5.6], [-10.6, 6.64], [-10.6, 7.8]].map(([x, y]) => [s * x, y] as const), 1.3, s * 8.2), box(2.55, 1.7, 1.8, ...at(13.48, 6.95, 8.6)));
    kit.add(BRASS, box(0.95, 0.55, 0.08, ...at(-12.9, 6.95, 9.52)), box(0.95, 0.55, 0.08, ...at(13.2, 6.95, 9.52)), box(1.1, 0.6, 0.08, ...at(-1.6, 4.3, 9.53)));
    kit.add(CAST, ...tubes([at(4.9, 7.8, 8.8), at(5.4, 7.2, 9), at(10.7, 7.2, 9), at(11.6, 5.77, 9), at(13.6, 4.95, 9), at(15.4, 5, 8.6), at(15.4, 7.8, 7.5)], 0.24)).add(SLATES, box(0.4, 1.7, 0.16, ...at(13.65, 5.4, 9.3)));
    for (const end of [1, -1]) brackets(kit, end, s);
  }
}

/** A tank with round ends, hung from the sill by two straps. */
function tank(kit: Car, at: (x: number, y: number, z: number) => Spot): void {
  const [y, z] = [4.6, 7.95];
  const ends: Line = [[0, 0.1], [0.25, 0.75], [0.75, 1.15], [1.45, 1.45], [2.2, 1.55]];
  const rows = [...ends.map(([x, r]) => [x - 13.05, r]), ...[...ends].reverse().map(([x, r]) => [5.46 - x, r])];
  kit.add(TANK, loft(rows.map(([x, r]) => Array.from({ length: 17 }, (_, i) => [...at(x, y + r * Math.sin((i * Math.PI) / 8), z + r * Math.cos((i * Math.PI) / 8))] as [number, number, number]))));
  for (const x of [-7.1, 1.05]) kit.add(SLATES, rod(1.62, 0.4, 'x', ...at(x, y, z), 18), box(0.9, 1.9, 0.5, ...at(x, 6.95, 8.9)), box(0.8, 0.35, 0.3, ...at(x, 3.7, 9.45)));
  for (const x of [-4.6, -2.1]) kit.add(DARK, rod(1.57, 0.08, 'x', ...at(x, y, z), 18));
}

/** What hangs from the sill beside a bogie: holders for cables, and the arm that its damper pushes against. */
function brackets(kit: Car, end: number, s: number): void {
  const [x0, z] = [end * PIVOT, s * 9.2];
  for (const [x, y] of [[-15.75, 5.85], [-5.17, 5.75], [9.28, 5.7]]) kit.add(SLATES, box(0.6, 7.8 - y, 0.3, x0 + end * x, (7.8 + y) / 2, z - s * 0.1));
  kit.add(SLATES, box(1.9, 1.85, 0.9, x0 - end * 1.07, 6.88, s * 9)).add(HOLLOW, box(1, 1.1, 0.06, x0 - end * 0.85, 6.75, s * 9.46));
  // a box of terminals with green labels
  kit.add(CAST, box(1.6, 1.4, 1.2, x0 - end * 9.27, 7.1, s * 8.8)).add(paint('#8fae7c', 'bare'), ...[-0.38, 0.38].map((dx) => box(0.6, 0.34, 0.06, x0 - end * 9.27 + dx, 7.05, s * 9.42)));
}

export function hxd1d(livery: Livery): Car {
  const kit = new Car();
  shell(kit, String(livery.number).padStart(4, '0'));
  for (const end of [1, -1] as const) front(kit, end);
  roofGear(kit);
  doors(kit);
  below(kit);
  return kit;
}
