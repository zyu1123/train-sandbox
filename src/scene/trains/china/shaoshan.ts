import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { Assembly, bar, box, rod } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { SKIN, cells, madeUp } from '../../drawing/makeup';
import { type Car, type FacePen, M, RAISED, type SidePen, type Way, bothSides, slabUp } from '../kit';

/**
 * What the electric engines of the Shaoshan family have in common: a body put
 * together from flat plates, single-arm pantographs on red insulators, and the
 * fittings of a buffer beam. `d` is a distance back from the end it belongs
 * to, z is across, y is up from the rail head.
 */

export type Spot = readonly [x: number, y: number, z: number];
type Line = readonly (readonly [number, number])[];

/** Where a point lies on a drawing. */
type Look = (p: Spot) => readonly [number, number];

function sheetOf(corners: readonly Spot[], paper: Look): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(corners.flatMap((p) => paper(p)), 2));
  g.computeVertexNormals();
  return g;
}

/** A plate through points in space, perhaps with holes. `look` is how they lie seen from its outer side, and on the drawing it is papered with. */
function plate(outline: readonly Spot[], look: Look, holes: readonly (readonly Spot[])[] = []): THREE.BufferGeometry {
  const flat = (line: readonly Spot[]) => line.map((p) => new THREE.Vector2(...look(p)));
  const all = [outline, ...holes].flat();
  const at = flat(all);
  const faces = THREE.ShapeUtils.triangulateShape(flat(outline), holes.map(flat)).map((face) => {
    const [a, b, c] = face.map((i) => at[i]);
    const outwards = (b.x - a.x) * (c.y - a.y) > (b.y - a.y) * (c.x - a.x);
    return outwards ? face : [face[0], face[2], face[1]];
  });
  return sheetOf(faces.flat().map((i) => all[i]), look);
}

/** The narrow faces between the edge of a hole and the same line further in. */
function jamb(edge: readonly Spot[], inner: readonly Spot[], look: Look): THREE.BufferGeometry {
  const flat = edge.map((p) => new THREE.Vector2(...look(p)));
  const [front, back] = THREE.ShapeUtils.area(flat) > 0 ? [edge, inner] : [[...edge].reverse(), [...inner].reverse()];
  return sheetOf(front.flatMap((p, i) => {
    const j = (i + 1) % front.length;
    return [p, front[j], back[j], p, back[j], back[i]];
  }), look);
}

/** A plate seen from above, such as a piece of roof. */
export const lid = (outline: readonly Spot[]): THREE.BufferGeometry => plate(outline, ([x, , z]) => [x, -z]);

/** How far each point of a line is from its beginning, measured along it. */
export const wayAlong = (line: Line): number[] => {
  let way = 0;
  return line.map(([a, b], i) => (way += i ? Math.hypot(a - line[i - 1][0], b - line[i - 1][1]) : 0));
};

/** One height of a front: how far back its middle lies there, and half its width. */
export type Row = readonly [y: number, back: number, half: number];

/** How far back the middle of a front is at a height. */
export function backAt(rows: readonly Row[], y: number): number {
  const i = Math.max(rows.findIndex(([top]) => top >= y), 1);
  const [[y0, d0], [y1, d1]] = [rows[i - 1], rows[i]];
  return d0 + ((d1 - d0) * (y - y0)) / (y1 - y0);
}

/**
 * A front facing +x, `at` in front of the middle of the engine. `plan` is what a row looks like from above, from the
 * middle out to where the side begins, as (distance from the middle, back). `foot` lifts the lower edge towards the corners.
 * The drawing is seen straight from in front, or `unrolled`, so that it keeps its width at round corners.
 */
export function frontSheet(at: number, rows: readonly Row[], plan: (half: number) => Line, foot?: (a: number) => number, crease = 0.25, unrolled = false): THREE.BufferGeometry {
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const wide = Math.max(...rows.map(([, , half]) => half));
  const [low, high] = [rows[0][0], rows[rows.length - 1][0]];
  const across = 2 * plan(wide).length - 1;
  const reach = unrolled ? wayAlong(plan(wide)).at(-1) ?? wide : wide;
  rows.forEach(([y, back, half], r) => {
    const right = plan(half);
    const drawn = unrolled ? wayAlong(right) : right.map(([a]) => a);
    const row = right.map(([a, b], i) => [a, b, drawn[i]]);
    [...row.slice(1).reverse().map(([a, b, u]) => [-a, b, -u]), ...row].forEach(([a, b, u], c) => {
      const up = Math.max(y, foot?.(Math.abs(a)) ?? y);
      position.push(at - back - b, up, -a);
      uv.push((u + reach) / (2 * reach), (up - low) / (high - low));
      if (!r || !c) return;
      const k = r * across + c;
      index.push(k - across - 1, k - across, k, k - across - 1, k, k - 1);
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return madeUp(toCreasedNormals(g, crease), { nets: [cells(0, rows.length - 1, across - 1, [0, 5, 2, 1])], play: SKIN });
}

/** The plan of a front whose corners are rounded with radius r. It is flat, or bowed so that it lies `bow` times the square of the distance further back. */
export const cornered = (r: number, bow = 0, steps = 6) => (half: number): Line => {
  const turn = Math.atan(2 * bow * (half - r));
  const wide = half - r + r * Math.sin(turn);
  const depth = bow * wide ** 2;
  return [
    ...(bow ? [0, 0.3, 0.6, 0.8] : [0]).map((q): [number, number] => [q * wide, depth * q ** 2]),
    ...Array.from({ length: steps + 1 }, (_, i): [number, number] => {
      const t = turn + (Math.PI / 2 - turn) * (i / steps);
      return [half - r + r * Math.sin(t), depth + r * (Math.cos(turn) - Math.cos(t))];
    }),
  ];
};

/** An opening in a wall, given like the wall itself, and how much deeper lies what closes it. */
export type Recess = readonly [outline: readonly Spot[], depth: number];

/** The skin of a body whose two ends are alike, papered with one drawing for each side and one for both fronts. */
export class Skin {
  private readonly sides: [HTMLCanvasElement, HTMLCanvasElement];

  constructor(
    private readonly kit: Car,
    private readonly length: number,
    private readonly low: number,
    private readonly high: number,
    side: (pen: SidePen) => void,
    px = 16,
  ) {
    this.sides = bothSides(length, low, high, px, side);
  }

  /** A piece of the side walls, given as (x, y, z) on the right-hand side. The left-hand side has it too. */
  wall(outline: readonly Spot[], recesses: readonly Recess[] = []): this {
    const { length, low, high } = this;
    for (const s of [1, -1]) {
      const at: Look = ([x, y]) => [s * (x / length) + 0.5, (y - low) / (high - low)];
      const there = (line: readonly Spot[], depth = 0) => line.map(([x, y, z]): Spot => [x, y, s * (z - depth)]);
      const holes = recesses.map(([edge, depth]) => [there(edge), there(edge, depth)]);
      const sheets = [plate(there(outline), at, holes.map(([edge]) => edge)), ...holes.flatMap(([edge, inner]) => [jamb(edge, inner, at), plate(inner, at)])];
      for (const sheet of sheets) this.kit.paste(this.sides[s > 0 ? 0 : 1], sheet);
    }
    return this;
  }

  /** A piece of the side walls near the ends, given as (d, y, z): there are four of it. */
  corner(outline: readonly Spot[], recesses: readonly Recess[] = []): this {
    for (const end of [1, -1]) {
      const there = (line: readonly Spot[]) => line.map(([d, y, z]): Spot => [end * (this.length / 2 - d), y, z]);
      this.wall(there(outline), recesses.map(([edge, depth]) => [there(edge), depth]));
    }
    return this;
  }

  /** The same drawing on both fronts. */
  fronts(drawing: HTMLCanvasElement, sheet: THREE.BufferGeometry): this {
    this.kit.paste(drawing, sheet).paste(drawing, sheet.clone().rotateY(Math.PI));
    return this;
  }
}

/** Turns what is made for the front end into the same thing at the rear. */
export const REAR = new THREE.Matrix4().makeRotationY(Math.PI);

/** What closes a body underneath: a dark filling that follows its lower edge, given as (x, y). */
export const belly = (kit: Assembly, hem: Line, half: number): void => {
  kit.add(M.dark, slabUp([...hem.map(([x, y]) => [x, y + 0.12] as const), [hem[hem.length - 1][0], 8.6], [hem[0][0], 8.6]], half));
};

// ---------------------------------------------------------------------------
// On the roof

export const RED_GLAZE = paint('#a2503f');

/** An insulator with ribs, standing between two heights. */
export function insulator(kit: Assembly, x: number, z: number, foot: number, head: number, r = 0.55, glaze: Paint = RED_GLAZE): void {
  const ribs = Math.max(Math.round((head - foot) / 0.5), 2);
  const step = (head - foot) / (ribs + 0.6);
  kit.add(glaze, rod(r * 0.5, head - foot, 'y', x, (foot + head) / 2, z, 8));
  for (let i = 0; i < ribs; i++) kit.add(glaze, rod(r, step * 0.36, 'y', x, foot + (i + 0.8) * step, z, 12, r * 0.68));
}

/** How high the wire is over the rails: 6 m, as on most lines that goods trains run on as well. */
export const WIRE = 37.5;

/** How one type of pantograph is made: its foot may be ahead of the shoe. */
interface Arms {
  ahead: number;
  lower: number;
  upper: number;
  /** Half the width of the knee, and half the distance between the two strips of the shoe. */
  knee: number;
  strips: number;
  /** The insulators it stands on, from its foot. */
  feet: readonly (readonly [dx: number, z: number])[];
}

/**
 * The single-arm pantograph near the front end: its shoe is above x and its knee points forwards. The shoe is at `high` when it is
 * up, and `low` above the roof when it is down. The usual one stands on one insulator in front and two behind. The one at the rear
 * is the same `turned` round.
 */
export function pantograph(kit: Car, way: Way, x: number, roof: number, high: number, low = 4.7, turned = false, glaze: Paint = RED_GLAZE, type: Partial<Arms> = {}): void {
  const { ahead, lower, upper, knee, strips, feet }: Arms = { ahead: 0, lower: 11.9, upper: 12.55, knee: 1.1, strips: 1.55, feet: [[4.7, 0], [-0.3, 3.5], [-0.3, -3.5]], ...type };
  const [base, head] = [roof + 2.85, high];
  const [foot, hinge, lift] = [x + ahead, 0.65 + ahead, base + 0.95];
  // the knee, from the lengths of the two arms
  const [ux, uy] = [-hinge, head - 0.35 - lift];
  const span = Math.hypot(ux, uy);
  const along = (lower ** 2 - upper ** 2 + span ** 2) / (2 * span);
  const off = Math.sqrt(lower ** 2 - along ** 2);
  const [kx, ky] = [x + hinge + (along * ux + off * uy) / span, lift + (along * uy - off * ux) / span];

  // what it stands on stays where it is
  const stand = new Assembly();
  stand.dear(RAISED, () => {
    for (const [dx, z] of feet) insulator(stand, foot + dx, z, roof, base - 0.1, 0.62, glaze);
    stand.add(M.steel, box(7.6, 0.4, 0.5, foot + 2.6, base, 0.7), box(7.6, 0.4, 0.5, foot + 2.6, base, -0.7), box(0.7, 0.45, 7.8, foot - 0.3, base, 0), box(0.6, 0.4, 2, foot + 6.2, base, 0));
    stand.add(M.steel, rod(0.42, 2.6, 'x', foot - 0.6, base + 0.5, 1.3, 8), rod(0.42, 2.6, 'x', foot - 0.6, base + 0.5, -1.3, 8));
  });
  kit.include(stand, turned ? REAR : new THREE.Matrix4());
  kit.arm(way, { shaft: [x + hinge, lift], knee: [kx, ky], tip: [x, head - 0.35], down: [x, roof + low - 0.35], rod: { foot: [foot + 6.2, base + 0.2, 0.4], holds: [kx + 0.7, ky - 0.85, 0.4], thick: 0.18 } }, M.steel, {
    lower: (one) => void one.add(M.steel, rod(0.62, 3.4, 'z', x + hinge, lift, 0, 12), bar([x + hinge, lift, 0], [kx, ky, 0], 0.62), rod(0.32, 2 * knee + 0.4, 'z', kx, ky, 0, 8)),
    upper: (one) => void one.add(M.steel, bar([kx, ky, 0.4], [kx + 0.7, ky - 0.85, 0.4], 0.3), ...[-1, 1].map((z) => bar([kx, ky, z * knee], [x, head - 0.35, z * 2.1], 0.36))),
    head: (one) => {
      // each strip of the shoe ends in a horn that bends down
      const arc = [[3.9, 0], [5, -0.25], [5.9, -0.85], [6.5, -1.8]];
      for (const z of [-1, 1]) {
        one.add(M.steel, box(2 * strips + 0.4, 0.22, 0.26, x, head - 0.28, z * 2.5));
        for (const dx of [-strips, strips]) arc.slice(1).forEach(([out, down], i) => one.add(M.steel, bar([x + dx, head + arc[i][1], z * arc[i][0]], [x + dx, head + down, z * out], 0.24)));
      }
      one.add(M.steel, rod(0.2, 5, 'z', x, head - 0.35, 0, 8));
      for (const dx of [-strips, strips]) one.add(M.steel, box(0.42, 0.3, 7.9, x + dx, head, 0));
    },
  }, turned);
}

/** A horn facing forwards, on a small bracket. */
export function horn(kit: Assembly, x: number, y: number, z: number, metal: Paint, foot: number): void {
  kit.add(metal, rod(0.28, 1.5, 'x', x, y, z, 12, 0.62), box(0.9, y - foot, 0.8, x - 0.5, (y + foot) / 2, z));
  kit.add(M.grille, rod(0.42, 0.08, 'x', x + 0.76, y, z, 12));
}

// ---------------------------------------------------------------------------
// Along the sides and on the buffer beam

/** A round tube from one point to another. */
export function tube(from: Spot, to: Spot, r: number): THREE.BufferGeometry {
  const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
  const way = b.clone().sub(a);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), way.clone().normalize());
  return rod(r, way.length(), 'x', 0, 0, 0, 8).applyQuaternion(turn).translate(...a.add(b).multiplyScalar(0.5).toArray());
}

/** An upright hand rail beside a door, on both sides, held `off` the wall at its two ends. */
export function rail(kit: Assembly, x: number, y0: number, y1: number, wall: number, metal: Paint = M.bright, off = 0.42): void {
  for (const s of [-1, 1]) {
    kit.add(metal, box(0.22, y1 - y0, 0.22, x, (y0 + y1) / 2, s * (wall + off)));
    for (const y of [y0 + 0.1, y1 - 0.1]) kit.add(metal, box(0.2, 0.2, off + 0.08, x, y, s * (wall + off / 2)), rod(0.3, 0.12, 'z', x, y, s * (wall + 0.04), 10));
  }
}

/** A short bent rail to hold on to at the corner of a cab, on both sides. */
export function grab(kit: Assembly, x: number, y0: number, y1: number, wall: number, metal: Paint): void {
  for (const s of [-1, 1]) {
    const [near, away] = [s * wall, s * (wall + 0.5)];
    kit.add(metal, box(0.24, y1 - y0 - 0.5, 0.24, x, (y0 + y1) / 2, away));
    for (const [y, turn] of [[y0, 0.35], [y1, -0.35]]) kit.add(metal, bar([x, y, near], [x, y + turn, away], 0.24));
  }
}

/** The steps that hang below a door, on both sides: two uprights and the treads between them. */
export function steps(kit: Assembly, x: number, wide: number, y0: number, y1: number, z: number, treads = 2): void {
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) kit.add(M.dark, box(0.25, y1 - y0, 0.7, x + (e * wide) / 2, (y0 + y1) / 2, s * z));
    for (let i = 0; i < treads; i++) kit.add(M.light, box(wide, 0.22, 1.1, x, y0 + 0.2 + (i * (y1 - y0)) / treads, s * z));
  }
}

/** The knuckle coupler of the Chinese railways. `x` is where the shank comes out of the beam, `out` how far it reaches. */
export function knuckle(kit: Assembly, x: number, out: number, y = 5.5): void {
  kit.add(M.black, box(out, 1.3, 1.3, x + out / 2 - 0.6, y, 0), box(1.7, 1.9, 1.5, x + out - 1.3, y, 0.65), box(1.1, 1.7, 0.7, x + out - 0.5, y, 1.05));
  kit.add(M.black, rod(0.62, 1.9, 'y', x + out - 0.85, y, -0.75, 10), box(0.7, 0.9, 0.7, x + out - 1.6, y + 1.2, 0));
}

/** An air hose hanging from its cock. */
export function hose(kit: Assembly, x: number, y: number, z: number, long: number, tap: Paint): void {
  kit.add(tap, rod(0.3, 0.7, 'x', x + 0.4, y, z, 8), bar([x + 0.6, y + 0.3, z], [x + 0.6, y - 0.25, z + 0.8 * Math.sign(z)], 0.2));
  const line: Spot[] = [[x + 0.75, y - 0.1, z], [x + 1, y - long * 0.3, z * 1.06], [x + 1.05, y - long * 0.55, z * 1.03], [x + 1, y - long * 0.8, z * 0.89], [x + 1.2, y - long, z * 0.64]];
  line.slice(1).forEach((to, i) => kit.add(M.black, tube(line[i], to, 0.17)));
}

/** A red socket for the cable that feeds the coaches, with a cover hanging in a frame of rod below it. */
export function jumper(kit: Assembly, x: number, y: number, z: number, red: Paint, frame: Paint): void {
  kit.add(red, rod(0.68, 0.5, 'x', x + 0.3, y, z, 14), rod(0.45, 0.35, 'x', x + 0.65, y, z, 12));
  for (const e of [-1, 1]) kit.add(frame, box(0.16, 1.4, 0.16, x + 0.75, y - 0.8, z + e * 0.8));
  for (const drop of [1.45, 0.12]) kit.add(frame, box(0.16, 0.16, 1.7, x + 0.75, y - drop, z));
}

// ---------------------------------------------------------------------------
// Parts of a bogie

/** What the boxes and cylinders on a bogie are painted, a little lighter than its frame. */
export const FITTINGS = paint('#8f9190');

/** A coil spring standing between two heights. */
export function coil(kit: Assembly, x: number, z: number, y0: number, y1: number, r: number): void {
  const turns = Math.max(Math.round((y1 - y0) / 0.62), 3);
  const step = (y1 - y0) / turns;
  kit.add(M.grille, rod(r * 0.72, y1 - y0, 'y', x, (y0 + y1) / 2, z, 10));
  for (let i = 0; i < turns; i++) kit.add(M.bogie, rod(r, step * 0.55, 'y', x, y0 + (i + 0.5) * step, z, 12));
}

/** An upright damper with its two eyes. */
export function damper(kit: Assembly, x: number, z: number, y0: number, y1: number, r = 0.38): void {
  const [long, low] = [y1 - y0, y0 + (y1 - y0) * 0.25];
  kit.add(FITTINGS, rod(r, long * 0.42, 'y', x, y1 - long * 0.29, z, 12), rod(r * 0.8, long * 0.35, 'y', x, low + long * 0.05, z, 12), rod(0.16, long, 'y', x, (y0 + y1) / 2, z, 6));
}

// ---------------------------------------------------------------------------
// Painted on

/** The badge of the railways: the end of a rail under an arch that is open below. */
export function emblem(pen: FacePen | SidePen, x: number, y: number, r: number, color: string, ground: string): void {
  pen.round(x - r * 0.2, x + r * 0.2, y + r * 0.8, y + r * 1.13, r * 0.08, color);
  pen.disc(x, y, r, color);
  pen.disc(x, y, r * 0.74, ground);
  pen.poly([[x, y - r * 0.05], [x - r * 0.8, y - r * 1.1], [x + r * 0.8, y - r * 1.1]], ground);
  pen.round(x - r * 0.37, x + r * 0.37, y - r * 0.05, y + r * 0.26, r * 0.1, color);
  const web = [[0.11, 0.1], [0.12, -0.72], [0.62, -0.88], [0.62, -1.04]];
  pen.poly([...web.map(([a, b]): [number, number] => [x + a * r, y + b * r]), ...web.reverse().map(([a, b]): [number, number] => [x - a * r, y + b * r])], color);
  pen.quiet(x - r * 1.1, x + r * 1.1, y - r * 1.2, y + r * 1.25);
}

/** An engine number such as SS8 0041, whose first figure is a small one: characters `step` apart round (x, y), their strokes `bold` thicker. */
export function plateNumber(pen: FacePen | SidePen, series: string, digits: string, x: number, y: number, size: number, step: number, color: string, bold = 0): void {
  const all = ['S', 'S', series, ...digits];
  const way = 'far' in pen && pen.far ? -1 : 1; // where the drawing runs from right to left
  all.forEach((c, i) => {
    const small = i === 2;
    for (const dx of bold ? [-bold / 2, bold / 2] : [0]) {
      pen.text(c, x + way * (i - (all.length - 1) / 2) * step + dx, y - (small ? size * 0.17 : 0), small ? size * 0.62 : size, color, step * 0.92, 'hei');
    }
  });
}
