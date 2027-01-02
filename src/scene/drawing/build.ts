import * as THREE from 'three';
import { ALWAYS, type Corners, type Part, type Shown, Solid, between, both, ways } from './fewer';
import { INK, type Paint, paint } from './ink';
import { joined, orderOf } from './joined';
import { type Arranged, type Levels, arrange, levelled, levelsOf } from './levels';
import { BOX, type Makeup, SNUG, cells, madeUp, makeupOf, standInsOf } from './makeup';
import { closely } from './room';
import { Sheet } from './sheets';
import { CROWD_SHADE } from './sun';

/** Small helpers for putting models together out of simple solids. Sizes are model millimetres. */

const CUBE = new THREE.BoxGeometry(1, 1, 1);

/** A box of the given size, centred on (x, y, z). There are thousands of them on a table, and stretching a cube is the quickest way to one. */
export function box(sx: number, sy: number, sz: number, x = 0, y = 0, z = 0): THREE.BufferGeometry {
  const { position, normal, uv } = CUBE.attributes;
  const corners = position.array.slice();
  for (let i = 0; i < corners.length; i += 3) {
    corners[i] = corners[i] * sx + x;
    corners[i + 1] = corners[i + 1] * sy + y;
    corners[i + 2] = corners[i + 2] * sz + z;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(corners, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal.array.slice(), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv.array.slice(), 2));
  g.setIndex(new THREE.BufferAttribute(CUBE.index!.array.slice(), 1));
  return madeUp(g, BOX);
}

/** The same box without its underside: nobody can see that it has none where it is let into what it lies on. */
export function sunk(solid: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const [name, { array, itemSize: n }] of Object.entries(solid.attributes)) {
    // the underside is the fourth of its six faces, and each of them has four corners
    g.setAttribute(name, new THREE.Float32BufferAttribute([...array.slice(0, 12 * n), ...array.slice(16 * n)], n));
  }
  g.setIndex(Array.from({ length: 5 }, (_, face) => [0, 2, 1, 2, 3, 1].map((i) => 4 * face + i)).flat());
  return madeUp(g, { rings: BOX.rings.slice(0, 5) });
}

/**
 * A cylinder lying along one axis, centred on (x, y, z). `rFar` gives the
 * radius at the far end (the +axis end) when it tapers; zero makes a cone.
 */
export function rod(
  r: number,
  length: number,
  axis: 'x' | 'y' | 'z',
  x = 0,
  y = 0,
  z = 0,
  sides = 12,
  rFar = r,
): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(rFar, r, length, sides);
  if (axis === 'x') g.rotateZ(-Math.PI / 2);
  else if (axis === 'z') g.rotateX(Math.PI / 2);
  g.translate(x, y, z);
  return g;
}

const ALONG_X = new THREE.Vector3(1, 0, 0);

export type Point = readonly [x: number, y: number, z: number];

/** A thin square bar from one point to another. */
export function bar(from: Point, to: Point, thickness: number): THREE.BufferGeometry {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const g = box(a.distanceTo(b), thickness, thickness);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(ALONG_X, b.clone().sub(a).normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}

/** A rail bent out of one pipe, along a line of points. */
export const pipe = (points: readonly Point[], thickness: number): THREE.BufferGeometry[] => points.slice(1).map((to, i) => bar(points[i], to, thickness));

type Flat = readonly [number, number];

/**
 * The triangles of a flat shape whose outline is given counter-clockwise, as
 * the numbers of its points, three to each: one for every side of it up to its
 * centre, which has the number -1. If there is a side that cannot be seen from
 * there, they run from point to point instead.
 */
export function facesOf(points: readonly Flat[], [x, y]: Flat): number[] {
  const next = (i: number): number => (i + 1) % points.length;
  const isSeen = points.every(([a, b], i) => (a - x) * (points[next(i)][1] - y) - (b - y) * (points[next(i)][0] - x) > -1e-6);
  if (isSeen) return points.flatMap((_, i) => [-1, i, next(i)]);
  return THREE.ShapeUtils.triangulateShape(points.map(([a, b]) => new THREE.Vector2(a, b)), []).flat();
}

/** Where in such a list the points of the outline come up, one after the other. One that lies on a straight line between others may be in none of the triangles. */
export const roundOf = (count: number, faces: readonly number[]): number[] =>
  Array.from({ length: count }, (_, i) => faces.indexOf(i)).filter((at) => at >= 0);

/**
 * A flat polygon standing in the plane x = `x`, facing +x. Its points are
 * (a, y) as seen from in front: a to the viewer's right, y up, listed
 * counter-clockwise. The texture is stretched over the polygon's bounding box.
 */
export function facePolygon(points: ReadonlyArray<readonly [number, number]>, x: number): THREE.BufferGeometry {
  let minA = Infinity;
  let maxA = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [a, y] of points) {
    minA = Math.min(minA, a);
    maxA = Math.max(maxA, a);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const position: number[] = [];
  const uv: number[] = [];
  const normal: number[] = [];
  const push = ([a, y]: readonly [number, number]): void => {
    position.push(x, y, -a); // the viewer's right is -z when looking back along x
    uv.push((a - minA) / (maxA - minA), (y - minY) / (maxY - minY));
    normal.push(1, 0, 0);
  };
  const centre = [(minA + maxA) / 2, (minY + maxY) / 2] as const;
  const faces = facesOf(points, centre);
  for (const i of faces) push(points[i] ?? centre);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return madeUp(g, { rings: [roundOf(points.length, faces)] });
}

/** Where a skin ends: at one x all round, or at an x that depends on the point (z, y) of its profile. */
type Edge = number | ((z: number, y: number) => number);

/**
 * A skin stretched along x between x0 and x1 over a profile of (z, y) points.
 * The profile runs from +z to -z, so the skin faces up and outwards.
 */
export function skin(profile: ReadonlyArray<readonly [number, number]>, x0: Edge, x1: Edge): THREE.BufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const count = profile.length;
  // The normal at each profile point, from its neighbours: the tangent turned
  // a quarter, which is up at the crown and outwards at the shoulders.
  const normals = profile.map((_, i) => {
    const [za, ya] = profile[Math.max(i - 1, 0)];
    const [zb, yb] = profile[Math.min(i + 1, count - 1)];
    const len = Math.hypot(zb - za, yb - ya);
    return [(za - zb) / len, (yb - ya) / len] as const; // (ny, nz)
  });
  const vertex = (i: number, end: 0 | 1): void => {
    const [z, y] = profile[i];
    const edge = end ? x1 : x0;
    position.push(typeof edge === 'number' ? edge : edge(z, y), y, z);
    normal.push(0, normals[i][0], normals[i][1]);
    uv.push(end, i / (count - 1));
  };
  for (let i = 0; i < count - 1; i++) {
    vertex(i, 0);
    vertex(i, 1);
    vertex(i + 1, 1);
    vertex(i, 0);
    vertex(i + 1, 1);
    vertex(i + 1, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return madeUp(g, { nets: [cells(0, count - 1, 1, [0, 5, 2, 1])], play: SNUG });
}

/** A model: one solid with everything on it, and what to draw it with. */
export interface Model {
  /** With all its faces. There are fewer for when it is seen from further off: see levels.ts. */
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.ShaderMaterial;
  /** It has not been made yet. That is done when somebody looks at it, and takes a while. It may have to wait for what it is made of. */
  readonly missing?: boolean | 'waiting';
  /** Whoever shows it for a while says so, and says when that is over, if it is one that may go when nobody does: see later.ts. */
  hold?(): void;
  letGo?(): void;
}

/** A solid with its paint on it, and with the place of what is drawn on it if there is anything, stripped of whatever would keep it from being merged with others. */
function coat(solid: THREE.BufferGeometry, paint: Paint, uv?: THREE.BufferAttribute): THREE.BufferGeometry {
  const { position, normal } = solid.attributes;
  const [all] = new Uint32Array(Uint8Array.from(paint).buffer);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', position);
  g.setAttribute('normal', normal);
  if (uv) g.setAttribute('uv', uv);
  g.setAttribute('paint', new THREE.BufferAttribute(new Uint8Array(new Uint32Array(position.count).fill(all).buffer), 4, true));
  g.setIndex(orderOf(solid));
  return g;
}

/** An outline without any dents on a drawing, the whole of which is 1 wide and 1 high. */
type Outlined = ReadonlyArray<readonly [u: number, v: number]>;
/** The parts of a drawing that are laid on it once more, so far in front of it. */
const LAID = new WeakMap<HTMLCanvasElement, { part: Outlined; out: number; lit: boolean }[]>();
/** There is a lamp behind this part. */
export const lightUp = (drawing: HTMLCanvasElement, part: Outlined): void => lay(drawing, part, 0.03, true);
/** This part is on a board that stands out by so much. */
export const lay = (drawing: HTMLCanvasElement, part: Outlined, out: number, lit = false): void => void LAID.set(drawing, [...(LAID.get(drawing) ?? []), { part, out, lit }]);
/** What of a solid has such parts of its drawing on it. */
function laidParts(solid: THREE.BufferGeometry, parts: readonly { part: Outlined; out: number }[]): THREE.BufferGeometry | null {
  const { position, normal, uv } = (solid.index ? solid.toNonIndexed() : solid).attributes;
  const [spots, ways, seen]: [number[], number[], number[]] = [[], [], []];
  for (const { part, out } of parts) for (let i = 0; i < position.count; i += 3) {
    const s = THREE.ShapeUtils.area(part.map(([u, v]) => new THREE.Vector2(u, v))) < 0 ? -1 : 1;
    let piece = [i, i + 1, i + 2].map((k) => [uv.getX(k), uv.getY(k), position.getX(k), position.getY(k), position.getZ(k), normal.getX(k), normal.getY(k), normal.getZ(k)]);
    for (const [j, [u0, v0]] of part.entries()) {
      const [u1, v1] = part[(j + 1) % part.length];
      /** How far inside of this edge it is. */
      const inside = ([u, v]: number[]): number => s * ((u1 - u0) * (v - v0) - (v1 - v0) * (u - u0));
      piece = piece.flatMap((a, n) => {
        const b = piece[(n + 1) % piece.length];
        const [p, q] = [inside(a), inside(b)];
        const kept = p >= 0 ? [a] : [];
        return p * q < 0 ? [...kept, a.map((one, m) => one + ((b[m] - one) * p) / (p - q))] : kept;
      });
    }
    for (let n = 2; n < piece.length; n++) for (const [u, v, x, y, z, nx, ny, nz] of [piece[0], piece[n - 1], piece[n]]) {
      spots.push(x + out * nx, y + out * ny, z + out * nz);
      ways.push(nx, ny, nz);
      seen.push(u, v);
    }
  }
  if (!spots.length) return null;
  const made = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', spots, 3], ['normal', ways, 3], ['uv', seen, 2]] as const) made.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  return made;
}

/** A solid with its paint on it, and what helps to draw it with fewer faces from further off. */
interface Coated {
  solid: THREE.BufferGeometry;
  makeup: Makeup | null;
  /** What stands in for it where a speck is so large. */
  others: readonly { from: number; like: Coated }[];
  /** It has been a model by itself, whose levels they are, and is so many times as large now. */
  model?: { levels: Levels; size: number };
  shown: Shown;
}

function* solidsOf({ solid, others }: Coated): Generator<THREE.BufferGeometry> {
  yield solid;
  for (const { like } of others) yield* solidsOf(like);
}

/** The same, moved to where `at` takes it. */
function moved({ solid, makeup, others, model, shown }: Coated, at: THREE.Matrix4): Coated {
  const size = at.getMaxScaleOnAxis();
  return {
    solid: solid.clone().applyMatrix4(at),
    makeup,
    others: others.map(({ from, like }) => ({ from: from * size, like: moved(like, at) })),
    model: model && { ...model, size: model.size * size },
    shown: { ...shown, from: shown.from * size, until: shown.until * size },
  };
}

/** What there is of it in a model, in which the first corner of every solid has the number given. */
function partOf({ solid, makeup, others, model, shown }: Coated, corners: Corners, first: ReadonlyMap<THREE.BufferGeometry, number>): Part {
  const from = first.get(solid)!;
  const { array } = solid.index!;
  const faces = (start: number, count: number): Uint32Array => {
    const own = new Uint32Array(count);
    for (let i = 0; i < count; i++) own[i] = from + array[start + i];
    return own;
  };
  if (model) {
    const list = model.levels.list.map(({ speck, geometry: { drawRange } }) => ({ from: speck * model.size, part: { at: () => faces(drawRange.start, drawRange.count) } }));
    return ways(list);
  }
  const own = new Solid(faces(0, array.length), makeup && { ...makeup, weight: shown.weight }, from, corners);
  return between(others.length ? ways([{ from: 0, part: own }, ...others.map((other) => ({ from: other.from, part: partOf(other.like, corners, first) }))]) : own, shown);
}

/** Room round each drawing on a shared sheet, so that they do not run into each other seen from afar. */
const MARGIN = 6;

/** Several drawings on one sheet, and where on it each of them is: its corner and size as parts of the whole. */
export function pack(drawings: HTMLCanvasElement[]): { canvas: HTMLCanvasElement; at: Map<HTMLCanvasElement, [number, number, number, number]> } {
  const { width, height, places } = closely(drawings.map((d) => [d.width + 2 * MARGIN, d.height + 2 * MARGIN]));
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [width, height];
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available');
  const at = new Map<HTMLCanvasElement, [number, number, number, number]>();
  for (const [i, drawing] of drawings.entries()) {
    const { width: w, height: h } = drawing;
    const [left, top] = [places[i].x + MARGIN, places[i].y + MARGIN];
    // its outermost pixels carry on into the margin
    const across = [[0, 1, left - MARGIN, MARGIN], [0, w, left, w], [w - 1, 1, left + w, MARGIN]];
    const down = [[0, 1, top - MARGIN, MARGIN], [0, h, top, h], [h - 1, 1, top + h, MARGIN]];
    for (const [sx, sw, dx, dw] of across) {
      for (const [sy, sh, dy, dh] of down) ctx.drawImage(drawing, sx, sy, sw, sh, dx, dy, dw, dh);
    }
    at.set(drawing, [left / width, 1 - (top + h) / height, w / width, h / height]);
  }
  return { canvas, at };
}

/** Drawings that go on more than one model. */
const LASTING = new WeakSet<HTMLCanvasElement>();

/** Keep a drawing for other models. Any other one is torn up as soon as the model that it was made for is finished. */
export function keep(drawing: HTMLCanvasElement): HTMLCanvasElement {
  LASTING.add(drawing);
  return drawing;
}

const WHITE = paint('#ffffff');
/** The same with a lamp behind it. */
const SHINING = paint('#ffffff', 'lamp');

/** The drawings that somebody wants to have again of a model that there is already, while nothing else of it is made. */
let again: { canvas?: HTMLCanvasElement } | null = null;
/** What there is of the model then. */
const NOTHING = { geometry: new THREE.BufferGeometry(), material: INK };

/** All that is drawn on what `make` makes, which has one sheet. */
export function drawnAgain(make: () => unknown): HTMLCanvasElement {
  const wanted: typeof again = (again = {});
  try {
    make();
  } finally {
    again = null;
  }
  return wanted.canvas!;
}

/** A number on the side of something: what it is, and which of its figures are written here if not all of them. */
export interface Figures {
  text: string;
  part?: readonly [from: number, to: number];
  /** Its middle, and whether it runs along x or the other way as one reads it. */
  at: [x: number, y: number, z: number];
  way: 1 | -1;
  size: number;
  color: string;
  max?: number;
}

/** Puts a model together out of painted solids and drawings, so that it ends up as a single mesh. */
export class Assembly {
  /** The numbers on it, which are not the same on all that are made like it: see trains/kit/figures.ts. */
  readonly figures: Figures[] = [];
  private readonly solids: Coated[] = [];
  private readonly drawings = new Map<HTMLCanvasElement, Coated[]>();
  private shown = ALWAYS;

  private while(shown: Partial<Shown>, make: () => void): this {
    const before = this.shown;
    this.shown = both(before, shown);
    make();
    this.shown = before;
    return this;
  }

  /** People would miss what is made in here. It counts as so many times as large as it is when it is to be left out for being too small. */
  dear(weight: number, make: () => void): this {
    return this.while({ weight }, make);
  }

  /** What many little things add up to is made more plainly for those who see it from further off: `plain` takes the place of `fine` from where a speck is so large. */
  afar(from: number, fine: () => void, plain: () => void): this {
    return this.while({ until: from }, fine).while({ from }, plain);
  }

  add(coating: Paint, ...solids: THREE.BufferGeometry[]): this {
    if (again) return this;
    const { shown } = this;
    const coated = (solid: THREE.BufferGeometry): Coated => ({
      solid: coat(solid, coating),
      makeup: makeupOf(solid),
      others: standInsOf(solid).map(({ from, solid: other }) => ({ from, like: coated(other) })),
      shown,
    });
    this.solids.push(...solids.map(coated));
    return this;
  }

  /** Paste a drawing on: the solid's uv runs from 0 to 1 across it. */
  paste(drawing: HTMLCanvasElement, solid: THREE.BufferGeometry, coating = WHITE): this {
    if (again) {
      if (!this.drawings.has(drawing)) this.drawings.set(drawing, []);
      return this;
    }
    const coated: Coated = { solid: coat(solid, coating, solid.attributes.uv.clone() as THREE.BufferAttribute), makeup: makeupOf(solid), others: [], shown: this.shown };
    const list = this.drawings.get(drawing);
    if (list) list.push(coated);
    else this.drawings.set(drawing, [coated]);
    for (const lit of [true, false]) {
      const laid = laidParts(solid, (LAID.get(drawing) ?? []).filter((one) => one.lit === lit));
      if (laid) this.drawings.get(drawing)!.push({ solid: coat(laid, lit ? SHINING : coating, laid.attributes.uv as THREE.BufferAttribute), makeup: null, others: [], shown: this.shown });
    }
    return this;
  }

  /** What it is made of: each solid, and what it may be replaced with. */
  protected rework(make: (solid: THREE.BufferGeometry, color: string) => THREE.BufferGeometry | null, drawn = true): void {
    const made = (coated: Coated): Coated | null => {
      if (coated.model) return coated;
      const { paint: coats } = coated.solid.attributes;
      const bytes = coats.array as Uint8Array;
      const solid = make(coated.solid, `#${[0, 1, 2].map((i) => bytes[i].toString(16).padStart(2, '0')).join('')}`);
      // what has been cut is made for itself, and has the same faces from further off
      return !solid ? null : solid === coated.solid ? coated : { ...coated, solid, makeup: null, others: [] };
    };
    const all = (list: readonly Coated[]): Coated[] => list.flatMap((one) => made(one) ?? []);
    this.solids.splice(0, this.solids.length, ...all(this.solids));
    if (drawn) for (const [drawing, solids] of this.drawings) this.drawings.set(drawing, all(solids));
  }

  /** Press whatever stands out of a body back into it: `half` is how far it goes from the middle at x and y, or nothing where there is none. */
  within(half: (x: number, y: number) => number): this {
    this.rework((solid) => {
      const from = solid.attributes.position;
      const spots = Float32Array.from({ length: from.count * 3 }, (_, i) => from.getComponent(Math.floor(i / 3), i % 3));
      let isPressed = false;
      for (let i = 0; i < spots.length; i += 3) {
        const [x, y, z] = [spots[i], spots[i + 1], spots[i + 2]];
        let low = y;
        while (half(x, low) < Math.min(Math.abs(z), 0.6) && low > y - 9) low -= 0.25;
        const most = half(x, low);
        if (low === y && Math.abs(z) <= most) continue;
        isPressed = true;
        spots[i + 1] = low;
        spots[i + 2] = Math.sign(z) * Math.min(Math.abs(z), most);
      }
      if (!isPressed) return solid;
      const pressed = solid.clone().setAttribute('position', new THREE.BufferAttribute(spots, 3));
      pressed.computeVertexNormals();
      return pressed;
    });
    return this;
  }

  /** Everything of another assembly, moved to where `at` takes it. */
  include(other: Assembly, at: THREE.Matrix4): this {
    const [spot, way] = [new THREE.Vector3(), new THREE.Vector3()];
    for (const one of other.figures) this.figures.push({ ...one, at: spot.set(...one.at).applyMatrix4(at).toArray(), way: way.set(one.way, 0, 0).transformDirection(at).x < 0 ? -1 : 1 });
    this.solids.push(...other.solids.map((solid) => moved(solid, at)));
    for (const [drawing, solids] of other.drawings) {
      const list = this.drawings.get(drawing) ?? [];
      list.push(...solids.map((solid) => moved(solid, at)));
      this.drawings.set(drawing, list);
    }
    return this;
  }

  /** Keep all that is drawn on it, as it will be a part of several models. */
  keep(): this {
    for (const drawing of this.drawings.keys()) keep(drawing);
    return this;
  }

  /** A model that is finished already, moved to where `at` takes it. It has to be in plain paint: what is drawn on it would be lost. */
  stand({ geometry }: Model, at: THREE.Matrix4): this {
    if (again) return this;
    this.solids.push(moved({ solid: geometry, makeup: null, others: [], model: { levels: levelsOf(geometry), size: 1 }, shown: this.shown }, at));
    return this;
  }

  /** All these solids as one, with fewer faces for when it is seen from further off. */
  private merged(coated: readonly Coated[]): THREE.BufferGeometry {
    const solids = coated.flatMap((one) => [...solidsOf(one)]);
    let arranged: Arranged | undefined;
    const geometry = joined(solids, ({ position, normal }, first) => {
      const numbers = new Map(solids.map((solid, i) => [solid, first[i]]));
      arranged = arrange(coated.map((one) => ({ part: partOf(one, { position, normal }, numbers), casts: true })));
      return arranged.faces;
    });
    return levelled(geometry, arranged!);
  }

  model(): Model {
    if (!this.drawings.size) return again ? NOTHING : { geometry: this.merged(this.solids), material: INK };
    const { canvas, at } = pack([...this.drawings.keys()]);
    // they are on the sheet now, and it takes a browser long to notice that nobody looks at them any more
    for (const drawing of this.drawings.keys()) if (!LASTING.has(drawing)) drawing.width = drawing.height = 0;
    if (again) {
      again.canvas = canvas;
      return NOTHING;
    }
    const finest = Math.min(...[...this.drawings.keys()].map((drawing) => FINENESS.get(drawing) ?? Infinity));
    const pasted = [...this.drawings].flatMap(([drawing, solids]) => {
      const [u, v, du, dv] = at.get(drawing) as [number, number, number, number];
      for (const { solid: { attributes: { uv } } } of solids) {
        for (let i = 0; i < uv.count; i++) uv.setXY(i, u + uv.getX(i) * du, v + uv.getY(i) * dv);
      }
      return solids;
    });
    return { geometry: this.merged([...this.solids, ...pasted]), material: new Sheet(canvas, finest).material };
  }

  mesh(): THREE.Mesh {
    const { geometry, material } = this.model();
    return solidMesh(geometry, material);
  }
}

/** Shadows fall on whatever light falls on. */
const isLit = (material: THREE.Material): boolean => !!(material as THREE.ShaderMaterial).lights;

/** A mesh that throws a shadow and has shadows fall on it. */
export const solidMesh = (geometry: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh =>
  Object.assign(new THREE.Mesh(geometry, material), { castShadow: true, receiveShadow: isLit(material) });

/** Up to so many copies of one model, only those that are in the picture. They throw no shadows. */
export const crowdMesh = (geometry: THREE.BufferGeometry, material: THREE.Material, room: number): THREE.InstancedMesh =>
  Object.assign(new THREE.InstancedMesh(geometry, material, room), { receiveShadow: isLit(material), frustumCulled: false });

/** What throws the shadows of so many copies. There is nothing to be seen of it, whatever the layer. */
export function crowdShade(geometry: THREE.BufferGeometry, room: number): THREE.InstancedMesh {
  const mesh = Object.assign(new THREE.InstancedMesh(geometry, CROWD_SHADE, room), { castShadow: true, frustumCulled: false });
  mesh.layers.disableAll();
  return mesh;
}

type Drawn = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;

function* partsOf(model: THREE.Object3D): Generator<Drawn> {
  if (model instanceof THREE.Mesh) yield model as Drawn;
  for (const part of model.children) yield* partsOf(part);
}

/** The sheet with the drawings of a model, if there are any on it. There is never more than one. */
export function sheetOf(model: THREE.Object3D): Sheet | null {
  for (const { material } of partsOf(model)) {
    const sheet = Sheet.of(material);
    if (sheet) return sheet;
  }
  return null;
}

/** How many models have a sheet in common, if there are more than one. */
const sharers = new WeakMap<Sheet, number>();

/** One more model uses this sheet. */
export const shareAlso = (theirs: Sheet): void => void sharers.set(theirs, (sharers.get(theirs) ?? 1) + 1);

/** Have a new model use the sheet of another one that has the same drawings on it, instead of its own. */
export function share(model: THREE.Object3D, theirs: Sheet): void {
  const own = sheetOf(model);
  for (const part of partsOf(model)) if (part.material === own?.material) part.material = theirs.material;
  own?.dispose();
  shareAlso(theirs);
}

/** Free what a model of its own takes up on the graphics card. */
export function discard(model: THREE.Object3D): void {
  for (const { geometry } of partsOf(model)) geometry.dispose();
  const sheet = sheetOf(model);
  if (!sheet) return;
  const others = (sharers.get(sheet) ?? 1) - 1;
  if (others) sharers.set(sheet, others);
  else sheet.dispose();
}

/** How many pixels to a millimetre there are in a drawing. */
const FINENESS = new WeakMap<HTMLCanvasElement, number>();

/** A canvas to draw on in millimetres with y up, the way the models are measured. */
export function sheet(width: number, height: number, pxPerMm: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * pxPerMm);
  canvas.height = Math.round(height * pxPerMm);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available');
  ctx.setTransform(canvas.width / width, 0, 0, -canvas.height / height, 0, canvas.height);
  FINENESS.set(canvas, pxPerMm);
  return { canvas, ctx, px: canvas.width / width };
}

/** A colour made darker (factor below 1) or lighter (above 1). */
export const shade = (color: string, factor: number): string =>
  `#${new THREE.Color(color).multiplyScalar(factor).getHexString()}`;

/**
 * What lettering is set in: typefaces that come with a Mac, then their like on
 * Windows, where those beginning with ST need Office, and then those of Linux.
 * The simplified characters of China need faces of their own: a Japanese one
 * draws some of them its own way and lacks others.
 */
const FACES = {
  japanese: '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "PingFang SC", "Yu Gothic", "Noto Sans CJK JP", sans-serif',
  /** Strokes of one thickness, for numbers and notices. */
  hei: '"PingFang SC", "Heiti SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif',
  /** Thick and thin strokes, as in a printed book. */
  song: '"Songti SC", "STZhongsong", "SimSun", "Noto Serif CJK SC", serif',
  /** After stones cut under the Northern Wei: the name on the newest of the fast trains. */
  wei: '"Weibei SC", "Kaiti SC", "STXinwei", "KaiTi", "Noto Serif CJK SC", serif',
  /** Written with a brush, in one go. */
  xing: '"Xingkai SC", "Kaiti SC", "STXingkai", "KaiTi", "Noto Serif CJK SC", serif',
  /** Written with a brush, stroke by stroke. */
  kai: '"Kaiti SC", "KaiTi", "Noto Serif CJK SC", serif',
  /** Broad and low, as clerks wrote under the Han: the name on the first of the fast trains. */
  li: '"Libian SC", "Weibei SC", "Kaiti SC", "STLiti", "KaiTi", "Noto Serif CJK SC", serif',
  /** What the numbers of most railways of Europe and America are set in. */
  latin: '"Helvetica Neue", "Helvetica", "Arial", "Liberation Sans", sans-serif',
  /** The same drawn together, for long numbers in little room. */
  narrow: '"Avenir Next Condensed", "Arial Narrow", "Liberation Sans Narrow", "Arial", sans-serif',
  /** Eric Gill's, on everything that belonged to the London & North Eastern. */
  gill: '"Gill Sans", "Gill Sans MT", "Trebuchet MS", "Liberation Sans", sans-serif',
  /** With serifs, in gold on engines of old. */
  roman: '"Times New Roman", "Georgia", "Liberation Serif", serif',
  /** With serifs as thick as the strokes. */
  slab: '"Rockwell", "Roboto Slab", "Georgia", "Liberation Serif", serif',
} as const;
export type Face = keyof typeof FACES;

/**
 * Text in pixel space on a sheet whose own units are millimetres with y up,
 * which would mirror it. The patch it stands on is left a little see-through,
 * which `inked` reads as a request not to draw lines over the lettering.
 */
export function letter(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  maxWidth?: number,
  face: Face = 'japanese',
): void {
  const m = ctx.getTransform();
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${size * m.a}px ${FACES[face]}`;
  const limit = maxWidth === undefined ? undefined : maxWidth * m.a;
  ctx.fillText(text, x * m.a + m.e, y * m.d + m.f, limit);
  const wide = Math.min(ctx.measureText(text).width, limit ?? Infinity) + size * m.a * 0.3;
  const tall = size * m.a * 1.3;
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.fillRect(x * m.a + m.e - wide / 2, y * m.d + m.f - tall / 2, wide, tall);
  ctx.restore();
}

const cache = new Map<string, unknown>();

/** Build something once and reuse it under a key. */
export function once<T>(key: string, make: () => T): T {
  if (!cache.has(key)) {
    // all of it, whatever else is wanted at the moment
    const wanted = again;
    again = null;
    cache.set(key, make());
    again = wanted;
  }
  return cache.get(key) as T;
}
