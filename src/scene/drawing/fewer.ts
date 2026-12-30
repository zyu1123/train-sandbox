import { ShapeUtils, Vector2 } from 'three';
import type { Makeup, Net, Play, Ring } from './makeup';

/**
 * Draws solids with fewer faces where nobody can tell, because they are too
 * far off. Everything goes by the size of a speck, in millimetres: that is
 * how much of a model one pixel of step one takes in. What is left out are
 * whole solids no larger than that, faces that are narrower still, and lines
 * of corners that are nearly straight. All that is kept are corners which are
 * there anyway, so that a model needs nothing more for it than other faces.
 *
 * Every model on the table goes through this when it is made, hundreds of
 * solids each. So there are no little vectors in here, only numbers.
 */

type Numbers = ArrayLike<number>;
/** Numbers of corners, three to a face. */
export type Faces = Numbers;

/** Where all the corners of a model are, and which way they look: three numbers for each. */
export interface Corners {
  position: Numbers;
  normal: Numbers;
}

/** What is left out may move an outline or a surface by so many specks. */
const OFF = 0.3;
/** But what goes round a post may not come nearer to its middle than by this part of its thickness, or one that is no wider than a pixel would fall between two of them. */
const SLIMMER = 0.15;
/** Faces narrower than this many specks are left out, if there are much larger ones on the same solid. */
const NARROW = 0.5;
/** But for those that are so long that they cover this many specks all the same, as the edge of a plot does. */
const LONG = 10;
/** What is shaded goes by the way in which it faces. That may be off by so much, as a part of one: about six degrees. */
const LEAN = 0.1;
/** Nobody sees how it is shaded between lines that are no further from each other than so many specks. */
const SHADED = 3;
/** So many times as thick as it is, a wire counts as large at the most, however long it may be. */
const SLENDER = 12;
/** Twice the area of a face that is none. */
const NOTHING = 1e-9;

/** Something that is a part of a model, and says which faces there have to be of it where a speck is so large: all of them if that is nothing. */
export interface Part {
  at(speck: number): Faces;
}

const length = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z);

const apart = (at: Numbers, a: number, b: number): number => length(at[a * 3] - at[b * 3], at[a * 3 + 1] - at[b * 3 + 1], at[a * 3 + 2] - at[b * 3 + 2]);

/** What stands on the last face that `measure` has been asked about, twice as long as that is large. */
const out = { x: 0, y: 0, z: 0 };

/** Twice the area of a face. */
function measure(at: Numbers, a: number, b: number, c: number): number {
  const [x, y, z] = [at[a * 3], at[a * 3 + 1], at[a * 3 + 2]];
  const [bx, by, bz] = [at[b * 3] - x, at[b * 3 + 1] - y, at[b * 3 + 2] - z];
  const [cx, cy, cz] = [at[c * 3] - x, at[c * 3 + 1] - y, at[c * 3 + 2] - z];
  out.x = by * cz - bz * cy;
  out.y = bz * cx - bx * cz;
  out.z = bx * cy - by * cx;
  return length(out.x, out.y, out.z);
}

/** Does something look the same way as a corner does? More than nothing if so, and nothing if the corner looks nowhere. */
const alike = ({ x, y, z }: typeof out, normal: Numbers, corner: number): number => x * normal[corner * 3] + y * normal[corner * 3 + 1] + z * normal[corner * 3 + 2] || 0;

/** So many lines beside each other, which go through the same places. From a line to the next it is so many corners, and from a place to the next. */
class Lines {
  /** If the last is where the first is, this many are the most that can be left out between two of them, or there would not be three sides left of what they go round. */
  private readonly most: number;
  /** Nothing may be moved by more than this, however far off it is. */
  private readonly limit: number;

  constructor(
    private readonly at: Float32Array,
    private readonly count: number,
    private readonly step: number,
    places: number,
    private readonly apart: number,
    /** Which way each corner faces, if that matters. */
    private readonly up?: Float32Array,
    /** How far they may come out or go in. */
    private readonly play?: Play,
  ) {
    const last = count - 1;
    let [isRound, thick] = [last > 1, 0];
    for (let place = 0; place < places && isRound; place++) isRound = this.across(0, last, place) < 1e-4;
    // how thick it is where it is thickest
    const [half, quarter] = [last >> 1, last >> 2];
    for (let place = 0; place < places && isRound; place++) thick = Math.max(thick, Math.min(this.across(0, half, place), this.across(quarter, quarter + half, place)));
    this.most = isRound ? Math.max(Math.round(last / 3), 1) : last;
    this.limit = isRound ? SLIMMER * thick : Infinity;
  }

  private across(a: number, b: number, place: number): number {
    return apart(this.at, a * this.step + place * this.apart, b * this.step + place * this.apart);
  }

  /** Those lines that have to stay if nothing may be moved by more than `off` in these places. */
  kept(off: number, places: readonly number[]): number[] {
    const last = this.count - 1;
    const by = Math.min(off, this.limit);
    const list = [0];
    for (let from = 0; from < last; ) {
      let to = from + 1;
      while (to < last && to - from < this.most && this.isNear(from, to + 1, by, places)) to++;
      list.push(to);
      from = to;
    }
    return list;
  }

  /**
   * Could all lines between two others lie on what is between those, give or
   * take `off`? This is asked more often than anything else when a model is
   * made, so it is written out at length.
   */
  private isNear(from: number, to: number, off: number, places: readonly number[]): boolean {
    const { at, up, play } = this;
    const step = 3 * this.step;
    for (let n = 0; n < places.length; n++) {
      const a = from * step + 3 * places[n] * this.apart;
      const b = to * step + 3 * places[n] * this.apart;
      const x = at[a];
      const y = at[a + 1];
      const z = at[a + 2];
      const wx = at[b] - x;
      const wy = at[b + 1] - y;
      const wz = at[b + 2] - z;
      const long = wx * wx + wy * wy + wz * wz;
      const shaded = (SHADED / OFF) * off;
      const isShaded = long > shaded * shaded;
      for (let i = a + step; i !== b; i += step) {
        // how far along the straight line it is, as a part of that, and the way from there to it
        const px = at[i] - x;
        const py = at[i + 1] - y;
        const pz = at[i + 2] - z;
        const q = long && Math.min(Math.max((px * wx + py * wy + pz * wz) / long, 0), 1);
        const sx = px - wx * q;
        const sy = py - wy * q;
        const sz = pz - wz * q;
        if (sx * sx + sy * sy + sz * sz > off * off) return false;
        if (!up) continue;
        const nx = up[i];
        const ny = up[i + 1];
        const nz = up[i + 2];
        if (play) {
          const inwards = sx * nx + sy * ny + sz * nz;
          if (inwards > play.in || -inwards > play.out) return false;
        }
        if (!isShaded) continue;
        const ux = up[a] + (up[b] - up[a]) * q;
        const uy = up[a + 1] + (up[b + 1] - up[a + 1]) * q;
        const uz = up[a + 2] + (up[b + 2] - up[a + 2]) * q;
        const one = length(ux, uy, uz) || 1;
        if (length(ux / one - nx, uy / one - ny, uz / one - nz) > LEAN) return false;
      }
    }
    return true;
  }
}

/** A piece of a solid: how large it is, how wide if it is a strip, and its faces with no outline more than `off` from where it was. */
interface Piece {
  area: number;
  width: number;
  faces(off: number): Faces;
}

/** So many numbers, from nought. */
function upTo(count: number): number[] {
  const all: number[] = [];
  for (let i = 0; i < count; i++) all.push(i);
  return all;
}

const same = (one: ArrayLike<unknown>, other: ArrayLike<unknown>): boolean => {
  if (one.length !== other.length) return false;
  for (let i = 0; i < one.length; i++) if (one[i] !== other[i]) return false;
  return true;
};

function woven({ down, across, corners: [a, b, c, d], row, column }: Net, first: number, { position, normal }: Corners, play?: Play): Piece {
  // where the lines across and those down meet
  const [rows, columns] = [down + 1, across + 1];
  const at = new Float32Array(rows * columns * 3);
  const up = new Float32Array(rows * columns * 3);
  for (let r = 0, i = 0; r < rows; r++) {
    for (let k = 0; k < columns; k++, i += 3) {
      const [low, right] = [r === down, k === across];
      const from = 3 * (first + (low ? (right ? c : b) : right ? d : a) + row * (low ? r - 1 : r) + column * (right ? k - 1 : k));
      for (let n = 0; n < 3; n++) {
        at[i + n] = position[from + n];
        up[i + n] = normal[from + n];
      }
    }
  }

  // the corners say which way the faces look, and that is not always the order in which they are given
  let [sense, area] = [0, 0];
  for (let r = 0; r < down; r++) {
    for (let k = 0; k < across; k++) {
      const here = r * columns + k;
      const by = first + row * r + column * k;
      area += measure(at, here, here + columns, here + 1) / 2;
      sense += alike(out, normal, by + a);
      area += measure(at, here + columns + 1, here + 1, here + columns) / 2;
      sense += alike(out, normal, by + c);
    }
  }
  const widest = (lines: number, step: number, over: number): number => {
    let most = 0;
    for (let i = 0; i < lines; i++) most = Math.max(most, apart(at, i * step, i * step + over));
    return most;
  };

  const everyRow = upTo(rows);
  const beside = new Lines(at, columns, 1, rows, columns, up, play);
  const below = new Lines(at, rows, columns, columns, 1, up, play);
  const facesOf = (high: readonly number[], wide: readonly number[]): Faces => {
    const faces: number[] = [];
    const add = (one: number, two: number, three: number): void => {
      if (measure(position, one, two, three) < NOTHING) return;
      if (sense > 0) faces.push(one, two, three);
      else faces.push(one, three, two);
    };
    for (let i = 1; i < high.length; i++) {
      for (let k = 1; k < wide.length; k++) {
        const [top, low] = [first + row * high[i - 1], first + row * (high[i] - 1)];
        const [left, right] = [column * wide[k - 1], column * (wide[k] - 1)];
        add(top + a + left, low + b + left, top + d + right);
        add(low + b + left, low + c + right, top + d + right);
      }
    }
    return faces;
  };
  let last: { off: number; wide: readonly number[]; high: readonly number[]; faces: Faces } | null = null;
  return {
    area,
    width: Math.min(across === 1 ? widest(rows, columns, 1) : Infinity, down === 1 ? widest(columns, 1, columns) : Infinity),
    faces: (off) => {
      if (last?.off === off) return last.faces;
      const wide = beside.kept(off, everyRow);
      const high = below.kept(off, wide);
      last = { off, wide, high, faces: last && same(last.wide, wide) && same(last.high, high) ? last.faces : facesOf(high, wide) };
      return last.faces;
    },
  };
}

function flat(ring: Ring, first: number, { position, normal }: Corners): Piece {
  const count = ring.length;
  const corner = (i: number): number => first + ring[i];
  // what stands on it, twice as long as it is large, whatever its outline is like
  let [x, y, z, long] = [0, 0, 0, 0];
  for (let i = 1; i < count; i++) {
    long = Math.max(long, apart(position, corner(0), corner(i)));
    if (i === 1) continue;
    measure(position, corner(0), corner(i - 1), corner(i));
    x += out.x;
    y += out.y;
    z += out.z;
  }
  const twice = length(x, y, z);
  const outside = ring.reduce((sum, i) => sum + alike({ x, y, z }, normal, first + i), 0) > 0;

  const faces = (list: readonly number[]): number[] => {
    const all: number[] = [];
    const add = (a: number, b: number, c: number): void => void (outside ? all.push(a, b, c) : all.push(a, c, b));
    const isHollow = list.some((_, i) => {
      measure(position, corner(list[i]), corner(list[(i + 1) % list.length]), corner(list[(i + 2) % list.length]));
      return out.x * x + out.y * y + out.z * z < -1e-6 * twice * twice;
    });
    if (!isHollow) {
      for (let i = 2; i < list.length; i++) add(corner(list[0]), corner(list[i - 1]), corner(list[i]));
      return all;
    }
    // seen along the axis that it faces most
    const [ax, ay, az] = [Math.abs(x), Math.abs(y), Math.abs(z)];
    const [across, up] = ax >= ay && ax >= az ? [1, 2] : ay >= az ? [2, 0] : [0, 1];
    const seen = list.map((i) => new Vector2(position[3 * corner(i) + across], position[3 * corner(i) + up]));
    for (const [a, b, c] of ShapeUtils.triangulateShape(seen, []).map((face) => face.map((i) => corner(list[i])))) {
      measure(position, a, b, c);
      if (out.x * x + out.y * y + out.z * z > 0) add(a, b, c);
      else add(a, c, b);
    }
    return all;
  };
  const [area, width] = [twice / 2, twice / 2 / (long || 1)];
  if (count < 6) {
    const whole = faces(upTo(count));
    return { area, width, faces: () => whole };
  }
  // once round, and back to where it began
  const at = new Float32Array(3 * count + 3);
  for (let i = 0; i <= count; i++) for (let k = 0; k < 3; k++) at[3 * i + k] = position[3 * corner(i % count) + k];
  const round = new Lines(at, count + 1, 1, 1, 0);
  let last: { off: number; kept: readonly number[]; faces: Faces } | null = null;
  return {
    area,
    width,
    faces: (off) => {
      if (last?.off === off) return last.faces;
      const kept = round.kept(off, [0]);
      last = { off, kept, faces: last && same(last.kept, kept) ? last.faces : faces(kept.slice(0, -1)) };
      return last.faces;
    },
  };
}

/** A solid, or a flat patch. */
export class Solid implements Part {
  /** How large it looks: about the side of a square that covers as much, or not much more than it is thick. */
  readonly size: number;
  /** What it is made up of. If nobody knows, it is drawn with all its faces or not at all, unless there is a list of others that will do. */
  private readonly pieces: Piece[] | null;
  private readonly largest: number;
  private readonly sparse?: Faces;
  /** What has been left of its pieces the last time, and all of that in one. */
  private last: { left: readonly Faces[]; all: Faces } | null = null;

  /** `first` is the number that its first corner has in the model. */
  constructor(
    private readonly faces: Faces,
    makeup: Makeup | null,
    first: number,
    corners: Corners,
  ) {
    this.sparse = makeup?.sparse?.map((corner) => first + corner);
    this.pieces = !makeup || this.sparse ? null : [...makeup.nets.map((net) => woven(net, first, corners, makeup.play)), ...makeup.rings.map((ring) => flat(ring, first, corners))];
    this.largest = this.pieces?.reduce((most, { area }) => Math.max(most, area), 0) ?? 0;
    this.size = faces.length ? this.measured(corners.position) * (makeup?.weight ?? 1) : 0;
  }

  private measured(position: Numbers): number {
    const { faces, pieces } = this;
    const [x, y, z] = [position[faces[0] * 3], position[faces[0] * 3 + 1], position[faces[0] * 3 + 2]];
    let [area, sx, sy, sz, volume, long] = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < faces.length; i += 3) {
      const a = faces[i] * 3;
      area += measure(position, faces[i], faces[i + 1], faces[i + 2]) / 2;
      sx += out.x / 2;
      sy += out.y / 2;
      sz += out.z / 2;
      volume += (out.x * (position[a] - x) + out.y * (position[a + 1] - y) + out.z * (position[a + 2] - z)) / 6;
      if (!pieces) for (let k = i; k < i + 3; k++) long = Math.max(long, apart(position, faces[0], faces[k]));
    }
    // the faces of a solid look every way, those of a patch the same way, and those of a ribbon this way and back
    const one = length(sx, sy, sz);
    const thick = (4 * Math.abs(volume)) / area;
    const wide = pieces ? Math.min(...pieces.map(({ width }) => width)) : area / (long || 1);
    if (one > 0.95 * area) return Math.min(Math.sqrt(area / 2), SLENDER * wide);
    if (one > 0.05 * area) return Math.sqrt((area + one) / 4);
    return Math.min(Math.sqrt(area / 4), SLENDER * (thick > 1e-3 ? thick : wide));
  }

  at(speck: number): Faces {
    if (!speck) return this.faces;
    if (this.size < speck) return [];
    const { pieces, largest, last } = this;
    if (!pieces) return this.sparse ?? this.faces;
    const left: Faces[] = [];
    for (const piece of pieces) {
      if (piece.width >= NARROW * speck || piece.area >= Math.min(largest / 2, LONG * speck * speck)) left.push(piece.faces(OFF * speck));
    }
    if (last && same(last.left, left)) return last.all;
    const all: number[] = [];
    for (const faces of left) for (let i = 0; i < faces.length; i++) all.push(faces[i]);
    this.last = { left, all };
    return all;
  }
}

/** When something is drawn: only for specks of these sizes, and in such a way as if it were so many times as large as it is. */
export interface Shown {
  from: number;
  until: number;
  weight: number;
}

/** What nothing else has been said about. */
export const ALWAYS: Shown = { from: 0, until: Infinity, weight: 1 };

/** How things are drawn that somebody wants to be `shown` in some way, where all of them are drawn like `outer` already. */
export const both = (outer: Shown, { from, until, weight }: Partial<Shown>): Shown => ({
  from: Math.max(outer.from, from ?? 0),
  until: Math.min(outer.until, until ?? Infinity),
  weight: outer.weight * (weight ?? 1),
});

/** What is there only for specks of some sizes. */
export const between = (part: Part, { from, until }: Shown): Part => (from <= 0 && until === Infinity ? part : { at: (speck) => (speck >= from && speck < until ? part.at(speck) : []) });

/** What is drawn in another way from some size of a speck on. The first way is the one for near by. */
export const ways = (list: readonly { from: number; part: Part }[]): Part => ({
  at: (speck) => list.reduce((best, way) => (way.from <= speck ? way : best)).part.at(speck),
});
