import { type Soup, pieces, places } from './soup';

/**
 * Models from elsewhere have often been made for a picture that takes an hour
 * to work out, with every bolt round and every chair in its place. This takes
 * corner after corner away where that changes the shape the least: one corner
 * at a time goes to where one of its neighbours is, and the faces between the
 * two are gone. How far a face may be from where it was is what it goes by.
 */

/** Ten numbers tell how far any spot is from a number of planes, squared and added up. The last one is how much they weigh. */
const EACH = 11;

/** How far a line between two colours may go astray, as a part of what a surface may: the pen draws it, so everybody sees it. */
const LINES = 0.6;
/** A face may not turn further than this when one of its corners moves, as a cosine. */
const TURNED = 0.25;
/** A corner that is there already will do for another one if it looks nearly the same way, */
const FACING = 0.93;
/** and if it is no further from the right spot on the sheet than this. */
const BESIDE = 0.0015;
/** A piece goes as a whole when it is smaller than so many times what a surface may be off. */
const SPECK = 2.2;

export class Simpler {
  /** Where the places are, and which of them the corners of the faces that are left are at. */
  private readonly at: Float64Array;
  private readonly faces: Uint32Array;
  /** Which corners of the soup those faces have. */
  private readonly corners: Uint32Array;
  private left: number;
  /** Corners that there have not been before. */
  private readonly more = { position: [] as number[], normal: [] as number[], paint: [] as number[], uv: [] as number[] };
  private readonly surfaces: Float64Array;
  private readonly lines: Float64Array;
  /** How large the piece is that a place belongs to. */
  private readonly sizes: Float32Array;
  private readonly count: number;

  constructor(
    private readonly soup: Soup,
    near: number,
  ) {
    const { position, order } = soup;
    const found = places(soup, near);
    const { of, count } = found;
    this.count = count;
    this.at = new Float64Array(3 * count);
    of.forEach((place, corner) => {
      for (let k = 0; k < 3; k++) this.at[3 * place + k] = position[3 * corner + k];
    });
    this.faces = Uint32Array.from(order, (corner) => of[corner]);
    this.corners = order.slice();
    this.left = order.length / 3;
    this.surfaces = new Float64Array(EACH * count);
    this.lines = new Float64Array(EACH * count);
    this.sizes = new Float32Array(count);
    for (const piece of pieces(soup, found)) {
      const size = this.sizeOf(piece);
      for (const face of piece) for (let k = 0; k < 3; k++) this.sizes[this.faces[3 * face + k]] = size;
    }
    this.weigh();
    this.tidy();
  }

  /** From one end to the other of a few faces. */
  private sizeOf(faces: Uint32Array): number {
    const [low, high] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
    for (const face of faces) {
      for (let i = 0; i < 9; i++) {
        const v = this.at[3 * this.faces[3 * face + Math.floor(i / 3)] + (i % 3)];
        low[i % 3] = Math.min(low[i % 3], v);
        high[i % 3] = Math.max(high[i % 3], v);
      }
    }
    return Math.hypot(high[0] - low[0], high[1] - low[1], high[2] - low[2]);
  }

  /** The normal of a face, as long as twice its area, with one of its corners at another place if there is one given. */
  private across(face: number, from = -1, to = -1): [number, number, number] {
    const { at, faces } = this;
    const [a, b, c] = [0, 1, 2].map((k) => 3 * (faces[3 * face + k] === from ? to : faces[3 * face + k]));
    const [ux, uy, uz] = [at[b] - at[a], at[b + 1] - at[a + 1], at[b + 2] - at[a + 2]];
    const [vx, vy, vz] = [at[c] - at[a], at[c + 1] - at[a + 1], at[c + 2] - at[a + 2]];
    return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  }

  /** Another plane that a place lies in. */
  private add(to: Float64Array, place: number, x: number, y: number, z: number, d: number, weight: number): void {
    const i = EACH * place;
    to[i] += weight * x * x;
    to[i + 1] += weight * y * y;
    to[i + 2] += weight * z * z;
    to[i + 3] += weight * x * y;
    to[i + 4] += weight * x * z;
    to[i + 5] += weight * y * z;
    to[i + 6] += weight * x * d;
    to[i + 7] += weight * y * d;
    to[i + 8] += weight * z * d;
    to[i + 9] += weight * d * d;
    to[i + 10] += weight;
  }

  /** How far, squared, the place `to` is on the average from the planes that go through `from`. */
  private off(planes: Float64Array, from: number, to: number): number {
    const i = EACH * from;
    if (!planes[i + 10]) return 0;
    const [x, y, z] = [this.at[3 * to], this.at[3 * to + 1], this.at[3 * to + 2]];
    const sum =
      planes[i] * x * x + planes[i + 1] * y * y + planes[i + 2] * z * z +
      2 * (planes[i + 3] * x * y + planes[i + 4] * x * z + planes[i + 5] * y * z) +
      2 * (planes[i + 6] * x + planes[i + 7] * y + planes[i + 8] * z) +
      planes[i + 9];
    return Math.abs(sum) / planes[i + 10];
  }

  /** Does the pen draw a line, or does the picture on it break off, where two faces meet that have these corners there? */
  private isLine(a: number, b: number): boolean {
    if (a === b) return false;
    const { paint, uv } = this.soup;
    for (let k = 0; k < 4; k++) if (paint[4 * a + k] !== paint[4 * b + k]) return true;
    return !!uv && Math.abs(uv[2 * a] - uv[2 * b]) + Math.abs(uv[2 * a + 1] - uv[2 * b + 1]) > BESIDE;
  }

  /** What every place lies in: its faces, and upright on them the lines that go through it. */
  private weigh(): void {
    const { at, faces, corners, count } = this;
    /** The side of a face that has been met between two places, waiting for the one on its other side. */
    const sides = new Map<number, number>();
    const line = (side: number): void => {
      const face = Math.floor(side / 3);
      const [a, b] = [faces[side], faces[3 * face + ((side + 1) % 3)]];
      const [nx, ny, nz] = this.across(face);
      const [ex, ey, ez] = [at[3 * b] - at[3 * a], at[3 * b + 1] - at[3 * a + 1], at[3 * b + 2] - at[3 * a + 2]];
      let [x, y, z] = [ey * nz - ez * ny, ez * nx - ex * nz, ex * ny - ey * nx];
      const long = Math.hypot(x, y, z);
      if (!long) return;
      [x, y, z] = [x / long, y / long, z / long];
      const d = -(x * at[3 * a] + y * at[3 * a + 1] + z * at[3 * a + 2]);
      for (const place of [a, b]) this.add(this.lines, place, x, y, z, d, Math.hypot(ex, ey, ez));
    };
    for (let face = 0; face < this.left; face++) {
      let [x, y, z] = this.across(face);
      const double = Math.hypot(x, y, z);
      if (double) {
        [x, y, z] = [x / double, y / double, z / double];
        const a = 3 * faces[3 * face];
        const d = -(x * at[a] + y * at[a + 1] + z * at[a + 2]);
        for (let k = 0; k < 3; k++) this.add(this.surfaces, faces[3 * face + k], x, y, z, d, double);
      }
      for (let k = 0; k < 3; k++) {
        const side = 3 * face + k;
        const [a, b] = [faces[side], faces[3 * face + ((k + 1) % 3)]];
        const key = Math.min(a, b) * count + Math.max(a, b);
        const other = sides.get(key);
        if (other === undefined) {
          sides.set(key, side);
          continue;
        }
        sides.set(key, -1);
        if (other < 0) continue;
        const [mine, next] = [corners[side], corners[3 * face + ((k + 1) % 3)]];
        const [theirs, last] = [corners[other], corners[3 * Math.floor(other / 3) + ((other + 1) % 3)]];
        const isSame = faces[other] === a ? !this.isLine(mine, theirs) && !this.isLine(next, last) : !this.isLine(mine, last) && !this.isLine(next, theirs);
        if (isSame) continue;
        line(side);
        line(other);
      }
    }
    // where there is no other side, the surface ends
    for (const side of sides.values()) if (side >= 0) line(side);
  }

  /** Leave out the faces that have shrunk to a line. */
  private tidy(): void {
    const { faces, corners } = this;
    let to = 0;
    for (let face = 0; face < this.left; face++) {
      const [a, b, c] = [faces[3 * face], faces[3 * face + 1], faces[3 * face + 2]];
      if (a === b || b === c || c === a) continue;
      for (let k = 0; k < 3; k++) {
        faces[3 * to + k] = faces[3 * face + k];
        corners[3 * to + k] = corners[3 * face + k];
      }
      to++;
    }
    this.left = to;
  }

  /** The faces that meet at every place, one place after the other. */
  private meetings(): { first: Uint32Array; around: Uint32Array } {
    const first = new Uint32Array(this.count + 1);
    const end = 3 * this.left;
    for (let i = 0; i < end; i++) first[this.faces[i] + 1]++;
    for (let i = 0; i < this.count; i++) first[i + 1] += first[i];
    const next = first.slice();
    const around = new Uint32Array(end);
    for (let i = 0; i < end; i++) around[next[this.faces[i]]++] = Math.floor(i / 3);
    return { first, around };
  }

  private get known(): number {
    return this.soup.position.length / 3;
  }

  private read(name: 'position' | 'normal' | 'paint' | 'uv', each: number, corner: number, k: number): number {
    return corner < this.known ? this.soup[name]![each * corner + k] : this.more[name][each * (corner - this.known) + k];
  }

  /** A corner at the place `to` for a face that has had this one at the place `from`: one that is there already, or else a new one. */
  private cornerAt(face: number, corner: number, from: number, to: number, others: Uint32Array | number[]): number {
    const { uv } = this.soup;
    const spot = uv && this.spotFor(face, from, to);
    let [best, nearest] = [-1, FACING];
    for (const other of others) {
      if ([0, 1, 2, 3].some((k) => this.read('paint', 4, other, k) !== this.read('paint', 4, corner, k))) continue;
      if (spot && Math.abs(this.read('uv', 2, other, 0) - spot[0]) + Math.abs(this.read('uv', 2, other, 1) - spot[1]) > BESIDE) continue;
      const alike = [0, 1, 2].reduce((sum, k) => sum + this.read('normal', 3, other, k) * this.read('normal', 3, corner, k), 0);
      if (alike > nearest) [best, nearest] = [other, alike];
    }
    if (best >= 0) return best;
    const { more } = this;
    for (let k = 0; k < 3; k++) {
      more.position.push(this.at[3 * to + k]);
      more.normal.push(this.read('normal', 3, corner, k));
    }
    for (let k = 0; k < 4; k++) more.paint.push(this.read('paint', 4, corner, k));
    if (spot) more.uv.push(...spot);
    return this.known + more.position.length / 3 - 1;
  }

  /** Where on the sheet a place is if the picture on a face goes on as it does there. */
  private spotFor(face: number, from: number, to: number): [number, number] {
    const own = [0, 1, 2].map((k) => ({ place: this.faces[3 * face + k], u: this.read('uv', 2, this.corners[3 * face + k], 0), v: this.read('uv', 2, this.corners[3 * face + k], 1) }));
    const [a] = own.filter(({ place }) => place === from);
    if (own.some(({ u }) => u < 0)) return [a.u, a.v];
    const [b, c] = own.filter(({ place }) => place !== from);
    const way = (p: number, q: number): number[] => [0, 1, 2].map((k) => this.at[3 * q + k] - this.at[3 * p + k]);
    const dot = (p: number[], q: number[]): number => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const [e, f, g] = [way(a.place, b.place), way(a.place, c.place), way(a.place, to)];
    const [ee, ef, ff, ge, gf] = [dot(e, e), dot(e, f), dot(f, f), dot(g, e), dot(g, f)];
    const under = ee * ff - ef * ef;
    if (under <= 1e-12 * ee * ff) return [a.u, a.v];
    const [s, t] = [(ge * ff - gf * ef) / under, (gf * ee - ge * ef) / under];
    const within = (v: number): number => Math.min(Math.max(v, 0), 1);
    return [within(a.u + s * (b.u - a.u) + t * (c.u - a.u)), within(a.v + s * (b.v - a.v) + t * (c.v - a.v))];
  }

  /** Go round once and take away what can go, the least missed first. Returns how many faces that were. */
  private round(limit: number, least: number): number {
    const { count, faces, corners } = this;
    const { first, around } = this.meetings();
    const [target, cost] = [new Uint32Array(count), new Float32Array(count).fill(Infinity)];
    for (let place = 0; place < count; place++) {
      for (let i = first[place]; i < first[place + 1]; i++) {
        for (let k = 0; k < 3; k++) {
          const to = faces[3 * around[i] + k];
          if (to === place) continue;
          const off = Math.max(this.off(this.surfaces, place, to), this.off(this.lines, place, to) / LINES ** 2);
          if (off < cost[place]) [cost[place], target[place]] = [off, to];
        }
      }
    }
    const wanted = Uint32Array.from({ length: count }, (_, place) => place).filter((place) => cost[place] <= limit * limit).sort((a, b) => cost[a] - cost[b]);
    const goal = this.left - least;
    // if not all of them can go, those have to that are missed the least, and it takes a few rounds to find out which these are
    const bar = least ? cost[wanted[Math.min(wanted.length - 1, Math.ceil(goal / 2))]] * 1.5 : Infinity;
    const isTouched = new Uint8Array(count);
    let gone = 0;
    for (const from of wanted) {
      const to = target[from];
      if (gone >= goal || cost[from] > bar) break;
      if (isTouched[from] || isTouched[to]) continue;
      const own = around.subarray(first[from], first[from + 1]);
      const has = (face: number, place: number): boolean => faces[3 * face] === place || faces[3 * face + 1] === place || faces[3 * face + 2] === place;
      const turns = own.some((face) => {
        if (has(face, to) || !has(face, from)) return false;
        const [before, after] = [this.across(face), this.across(face, from, to)];
        return before[0] * after[0] + before[1] * after[1] + before[2] * after[2] < TURNED * Math.hypot(...before) * Math.hypot(...after);
      });
      if (turns) continue;
      const others = [...new Set([...around.subarray(first[to], first[to + 1])].flatMap((face) => [0, 1, 2].filter((k) => faces[3 * face + k] === to).map((k) => corners[3 * face + k])))];
      for (const face of own) {
        if (!has(face, from)) continue;
        if (has(face, to)) {
          // it is a line now
          for (let k = 0; k < 3; k++) if (faces[3 * face + k] === from) faces[3 * face + k] = to;
          gone++;
          continue;
        }
        const k = [0, 1, 2].find((i) => faces[3 * face + i] === from)!;
        const corner = this.cornerAt(face, corners[3 * face + k], from, to, others);
        if (!others.includes(corner)) others.push(corner);
        corners[3 * face + k] = corner;
        faces[3 * face + k] = to;
      }
      for (const planes of [this.surfaces, this.lines]) for (let i = 0; i < EACH; i++) planes[EACH * to + i] += planes[EACH * from + i];
      isTouched[from] = isTouched[to] = 1;
    }
    this.tidy();
    return gone;
  }

  /** Take away faces for as long as nothing is moved further than `limit` by that, but leave `least` of them. That is done a little at a time. */
  *shrink(limit: number, least = 0): Generator<number, void> {
    const { faces, sizes } = this;
    if (Number.isFinite(limit)) for (let face = 0; face < this.left; face++) if (sizes[faces[3 * face]] < SPECK * limit) faces[3 * face + 1] = faces[3 * face];
    this.tidy();
    while (this.left > least) {
      const gone = this.round(limit, least);
      yield this.left;
      if (gone < this.left / 200) break;
    }
  }

  /** So many faces are left. */
  get size(): number {
    return this.left;
  }

  /** The faces that are left. Their corners are those of `all`. */
  get order(): Uint32Array<ArrayBuffer> {
    return this.corners.slice(0, 3 * this.left);
  }

  /** The soup with the corners that have been added to it, and all of its faces. */
  get all(): Soup {
    const { soup, more } = this;
    const grown = <T extends Float32Array<ArrayBuffer> | Uint8Array<ArrayBuffer>>(list: T, added: number[]): T => {
      const long = new (list.constructor as new (length: number) => T)(list.length + added.length);
      long.set(list);
      long.set(added, list.length);
      return long;
    };
    return { ...soup, position: grown(soup.position, more.position), normal: grown(soup.normal, more.normal), paint: grown(soup.paint, more.paint), uv: soup.uv && grown(soup.uv, more.uv) };
  }
}
