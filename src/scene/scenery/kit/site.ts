import * as THREE from 'three';
import type { Assembly, Model } from '../../drawing/build';
import { facings, isDrawnOn, spots } from '../../drawing/corners';
import { ALWAYS, type Shown, Solid, between, both } from '../../drawing/fewer';
import { LAMPS_APART, type Paint, atWindow, crop, flooded, openAt, paint } from '../../drawing/ink';
import { lightsUp, shiningOf } from '../../drawing/town';
import { arrange, levelled } from '../../drawing/levels';
import { type Net, type Ring, cells, grid, ringFrom } from '../../drawing/makeup';
import { type Drawing, STREET, street } from './sheet';

/**
 * What the buildings are put together with, in model millimetres (1:150).
 * Each model is built round its own origin on the table: x to its right, y
 * up, and its front facing -z, which is +y on the layout.
 */

/** A point in 0–1 derived from an item's variant, different for each `salt`. */
export const pick = (variant: number, salt: number): number => {
  const v = Math.sin(variant * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
export const choose = <T>(list: readonly T[], variant: number, salt: number): T => list[Math.floor(pick(variant, salt) * list.length)];

export type Spot = readonly [x: number, y: number, z: number];

/** All that a kind of thing can look like: how each look is made, by its name. A kind with only one look has it under ''. */
export type Looks = Readonly<Record<string, () => Assembly | Site>>;
/** The looks of several kinds, by the names of the kinds. */
export type Kinds = Readonly<Record<string, Looks>>;

/** One look for each of these. */
export const each = <T extends string>(names: readonly T[], make: (name: T) => Assembly | Site): Looks => Object.fromEntries(names.map((name) => [name, () => make(name)]));

const less = (a: Spot, b: Spot): Spot => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Spot, b: Spot): Spot => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Spot, b: Spot): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** As far from a spot as `by` times the way `a`. */
const beyond = (from: Spot, a: Spot, by: number): Spot => [from[0] + a[0] * by, from[1] + a[1] * by, from[2] + a[2] * by];
const unit = (a: Spot): Spot => {
  const long = Math.hypot(...a) || 1;
  return [a[0] / long, a[1] / long, a[2] / long];
};

/** Which way a flat patch faces. Its first corners tell, unless there may be a hollow just there. */
function facingOf([first, ...others]: readonly Spot[]): Spot {
  const ways = others.map((spot) => less(spot, first));
  if (ways.length < 4) return unit(cross(ways[0], ways[1]));
  return unit(ways.slice(1).reduce<Spot>((sum, way, i) => beyond(sum, cross(ways[i], way), 1), [0, 0, 0]));
}

/**
 * Faces written straight into one list. A house has hundreds of them, and to
 * make a geometry of each and merge them all would take far longer.
 */
class Faces {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly uv: number[] = [];
  readonly paint: number[] = [];
  readonly index: number[] = [];
  /** Where in the index each solid begins, what it is made up of, and when it is drawn. */
  readonly solids: { begins: number; nets: Net[]; rings: Ring[]; shown: Shown }[] = [];
  /** When all that is being made is drawn. */
  shown = ALWAYS;
  /** There is a light on all night in what is being made. */
  open = false;

  /** What comes from here on is another solid, or a patch by itself. */
  another(): this {
    this.solids.push({ begins: this.index.length, nets: [], rings: [], shown: this.shown });
    return this;
  }

  /** The solid that is being worked on. */
  get last(): { nets: Net[]; rings: Ring[] } {
    return this.solids[this.solids.length - 1];
  }

  corner(at: Spot, normal: Spot, coat: Paint, u = -1, v = -1): number {
    this.position.push(...at);
    this.normal.push(...normal);
    this.paint.push(...coat);
    this.uv.push(u, v);
    return this.position.length / 3 - 1;
  }

  /** A flat patch with three corners or more, anticlockwise as seen from in front. */
  patch(corners: readonly Spot[], paint: Paint, on?: Drawing): void {
    const normal = facingOf(corners);
    const coat = openAt(atWindow(paint, corners[0][0] + corners[0][2], corners[0][1]), this.open);
    const first = this.position.length / 3;
    corners.forEach((at, i) => {
      if (!on) this.corner(at, normal, coat);
      else {
        const [u, v, du, dv] = on.at;
        this.corner(at, normal, coat, u + (i === 1 || i === 2 ? du : 0), v + (i > 1 ? dv : 0));
      }
    });
    for (let i = 2; i < corners.length; i++) this.index.push(first, first + i - 1, first + i);
    this.last.rings.push(ringFrom(first, corners.length));
  }

  /** One of the flat patches that a skin is made of, anticlockwise from its lower left corner. At a point where all of them meet, the upper two are the same. */
  tile(corners: readonly Spot[], coat: Paint): void {
    const [a, b, c, d] = corners;
    const normal = unit(cross(less(b, a), less(c, a)));
    const first = this.position.length / 3;
    for (const at of corners) this.corner(at, normal, coat);
    this.index.push(first, first + 1, first + 2);
    if (Math.hypot(...less(c, d)) > 1e-6) this.index.push(first, first + 2, first + 3);
  }
}

const WHITE = paint('#ffffff');
const GROWN = crop('#ffffff');

type Hue = readonly [r: number, g: number, b: number];
/** The light of a lamp in the street. */
const WARM: Hue = [1, 0.82, 0.5];
/** What a drawing is on that has a lamp behind it, or over it. */
const BRIGHT = paint('#ffffff', 'lamp');
const [FLOODLIGHT, HOUSING] = [paint('#ffe3ae', 'lamp'), paint('#4a4641')];

/** The walls of a storey, seen from above as a rectangle with its middle at (x, z), or as large round if it is `round`, with lamps at the foot of them that shine up as far as the eaves. */
export interface Floodlit {
  x?: number;
  z?: number;
  /** Half as wide and as deep as the walls are. */
  half: readonly [x: number, z: number];
  round?: boolean;
  from: number;
  to: number;
  /** How far before the walls the lamps stand, and on what. Without that none of them are to be seen. */
  lamps?: { before: number; on: number };
}

interface Rod {
  /** Radius at the far end, when it tapers. */
  to?: number;
  sides?: number;
  /** Wrapped once round it. */
  on?: Drawing;
  open?: boolean;
  casts?: boolean;
}

/**
 * A building in the making. Everything is given as somebody sees it who stands
 * in front of the wall being worked on: u to the right, v up and w towards them.
 */
export class Site {
  /** What throws a shadow, and what is too small for its shadow to be missed. */
  private readonly mass = new Faces();
  private readonly trim = new Faces();
  private readonly lamps: number[] = [];
  private from: Spot = [0, 0, 0];
  private right: Spot = [1, 0, 0];
  private up: Spot = [0, 1, 0];
  private out: Spot = [0, 0, 1];

  /** Turn to a wall that faces the given way: 0 is towards +z, a half turn the front of a model. Its foot has its middle at x, y, z. */
  facing(turn: number, x = 0, y = 0, z = 0): this {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    this.from = [x, y, z];
    this.right = [c, 0, -s];
    this.up = [0, 1, 0];
    this.out = [s, 0, c];
    return this;
  }

  /** Work for a while somewhere else on the same wall: moved, turned about the upright, or tilted back from it. */
  at(u: number, v: number, w: number, make: () => void, turn = 0, tilt = 0): this {
    let { right, up, out } = this;
    const mix = (a: Spot, b: Spot, angle: number): Spot => {
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      return [a[0] * c + b[0] * s, a[1] * c + b[1] * s, a[2] * c + b[2] * s];
    };
    if (turn) [right, out] = [mix(right, out, -turn), mix(out, right, turn)];
    if (tilt) [up, out] = [mix(up, out, -tilt), mix(out, up, tilt)];
    return this.moved(this.spot(u, v, w), right, up, out, make);
  }

  private moved(at: Spot, wayRight: Spot, wayUp: Spot, wayOut: Spot, make: () => void): this {
    const { from, right, up, out } = this;
    [this.from, this.right, this.up, this.out] = [at, wayRight, wayUp, wayOut];
    make();
    [this.from, this.right, this.up, this.out] = [from, right, up, out];
    return this;
  }

  private while(shown: Partial<Shown>, make: () => void): this {
    const { mass, trim } = this;
    const before = mass.shown;
    mass.shown = trim.shown = both(before, shown);
    make();
    mass.shown = trim.shown = before;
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

  /** It does not close at night: behind all of its windows there is a light on. */
  open(): this {
    this.mass.open = this.trim.open = true;
    return this;
  }

  /** At night there is light round this spot, or along the way from there to another one. It reaches so far, and `air` says how much of it is seen in the air. */
  shine(at: Spot, reach: number, { to = at, hue = WARM, strong = 1, air = 0.35 }: { to?: Spot; hue?: Hue; strong?: number; air?: number } = {}): this {
    this.lamps.push(...this.spot(...at), reach, ...this.spot(...to), -1, hue[0] * strong, hue[1] * strong, hue[2] * strong, air);
    return this;
  }

  /** At night there is a beam of light from one spot towards another one, so far and with so wide an angle. */
  beam(at: Spot, to: Spot, reach: number, wide = 0.7, { hue = WARM, strong = 1, air = 0.2 }: { hue?: Hue; strong?: number; air?: number } = {}): this {
    this.lamps.push(...this.spot(...at), reach, ...this.spot(...to), Math.cos(wide / 2), hue[0] * strong, hue[1] * strong, hue[2] * strong, air);
    return this;
  }

  /** How much there is of what throws a shadow, to know later what has come since. */
  get built(): number {
    return this.mass.index.length;
  }

  /**
   * Work on the skin of something round that has been built `since`: on the
   * face through which one leaves it, going from (u, v, w) in the direction
   * that `turn` and `up` give, and flat on that face.
   */
  onto(since: number, u: number, v: number, w: number, turn: number, up: number, make: () => void): this {
    const { index, position } = this.mass;
    const from = this.spot(u, v, w);
    const way = this.way(Math.sin(turn) * Math.cos(up), Math.sin(up), Math.cos(turn) * Math.cos(up));
    const corner = (i: number): Spot => [position[index[i] * 3], position[index[i] * 3 + 1], position[index[i] * 3 + 2]];
    let far = 0;
    let face: { out: Spot; middle: Spot } | undefined;
    for (let i = since; i < index.length; i += 3) {
      const [a, b, c] = [corner(i), corner(i + 1), corner(i + 2)];
      const out = cross(less(b, a), less(c, a));
      const along = dot(out, way);
      const t = dot(out, less(a, from)) / along;
      if (along <= 0 || t <= far) continue;
      const at = beyond(from, way, t);
      if ([[a, b], [b, c], [c, a]].some(([p, q]) => dot(cross(less(q, p), less(at, p)), out) < 0)) continue;
      far = t;
      face = { out: unit(out), middle: [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3] };
    }
    if (!face) return this;
    // half way to the middle of the face, or what lies there would stick out over its edge
    const at = beyond(from, way, far);
    const { out, middle } = face;
    const right = unit(cross([0, 1, 0], out));
    return this.moved(beyond(at, less(middle, at), 0.5), right, cross(out, right), out, make);
  }

  private spot(u: number, v: number, w: number): Spot {
    const { from, right, up, out } = this;
    return [
      from[0] + right[0] * u + up[0] * v + out[0] * w,
      from[1] + right[1] * u + up[1] * v + out[1] * w,
      from[2] + right[2] * u + up[2] * v + out[2] * w,
    ];
  }

  private way(u: number, v: number, w: number): Spot {
    return less(this.spot(u, v, w), this.from);
  }

  /** A flat patch lying on the wall, or `w` in front of it. */
  rect(coat: Paint, u0: number, u1: number, v0: number, v1: number, w = 0.15): this {
    this.trim.another().patch([this.spot(u0, v0, w), this.spot(u1, v0, w), this.spot(u1, v1, w), this.spot(u0, v1, w)], coat);
    return this;
  }

  /** Any flat shape without hollows, its corners anticlockwise. */
  shape(coat: Paint, points: ReadonlyArray<readonly [u: number, v: number]>, w = 0.15): this {
    this.trim.another().patch(points.map(([u, v]) => this.spot(u, v, w)), coat);
    return this;
  }

  disc(coat: Paint, u: number, v: number, r: number, w = 0.15, sides = 14): this {
    return this.shape(coat, Array.from({ length: sides }, (_, i) => {
      const a = (i / sides) * Math.PI * 2;
      return [u + r * Math.cos(a), v + r * Math.sin(a)];
    }), w);
  }

  /** A drawing on the wall, its lower edge in the middle at (u, v). If it is `bright`, a lamp lights it at night. */
  drawn(what: Drawing, u: number, v: number, w = 0.15, width = what.width, height = what.height, bright = false): this {
    const h = width / 2;
    this.trim.another().patch([this.spot(u - h, v, w), this.spot(u + h, v, w), this.spot(u + h, v + height, w), this.spot(u - h, v + height, w)], bright ? BRIGHT : WHITE, what);
    return this;
  }

  /** The same for a drawing of what grows there, which goes by the seasons. */
  grown(what: Drawing, u: number, v: number, w: number, width: number, height: number): this {
    const h = width / 2;
    this.trim.another().patch([this.spot(u - h, v, w), this.spot(u + h, v, w), this.spot(u + h, v + height, w), this.spot(u - h, v + height, w)], GROWN, what);
    return this;
  }

  /** A drawing cut out round, its middle at (u, v). */
  roundel(what: Drawing, u: number, v: number, r: number, w = 0.15, sides = 18, bright = false): this {
    const [s, t, ds, dt] = what.at;
    const first = this.trim.position.length / 3;
    this.trim.another().last.rings.push(ringFrom(first, sides));
    for (let i = 0; i < sides; i++) {
      const [x, y] = [Math.cos((i / sides) * Math.PI * 2), Math.sin((i / sides) * Math.PI * 2)];
      this.trim.corner(this.spot(u + x * r, v + y * r, w), this.out, bright ? BRIGHT : WHITE, s + ds * (0.5 + x / 2), t + dt * (0.5 + y / 2));
      if (i > 1) this.trim.index.push(first, first + i - 1, first + i);
    }
    return this;
  }

  /** A box. It throws a shadow if it is large enough for that to show. */
  block(coat: Paint, u0: number, u1: number, v0: number, v1: number, w0: number, w1: number, casts?: boolean): this {
    const [, middle, long] = [u1 - u0, v1 - v0, w1 - w0].sort((a, b) => a - b);
    const faces = ((casts ?? (middle >= 3 && long >= 7)) ? this.mass : this.trim).another();
    const p = (i: number): Spot => this.spot(i & 1 ? u1 : u0, i & 2 ? v1 : v0, i & 4 ? w1 : w0);
    for (const [a, b, c, d] of [[4, 5, 7, 6], [1, 0, 2, 3], [5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4]]) {
      faces.patch([p(a), p(b), p(c), p(d)], coat);
    }
    return this;
  }

  /** A board with a drawing on its front, its lower edge in the middle at (u, v) and its back at `w`. */
  board(what: Drawing, coat: Paint, u: number, v: number, w = 0, thick = 0.9): this {
    const h = what.width / 2;
    this.block(coat, u - h, u + h, v, v + what.height, w, w + thick);
    return this.drawn(what, u, v, w + thick + 0.05);
  }

  /** A board that stands out from the wall, to be read from both sides by people walking past. Two arms hold it, unless something else does. */
  flag(what: Drawing, coat: Paint, u: number, v: number, w = 0.8, thick = 1.2, held = false): this {
    const h = thick / 2;
    this.block(coat, u - h, u + h, v, v + what.height, w, w + what.width);
    if (!held && w > 0) for (const arm of [0.12, 0.84]) this.block(coat, u - 0.25, u + 0.25, v + what.height * arm, v + what.height * arm + 0.5, 0, w, false);
    this.at(u, v, w + what.width / 2, () => this.drawn(what, 0, 0, h + 0.05), Math.PI / 2);
    this.at(u, v, w + what.width / 2, () => this.drawn(what, 0, 0, h + 0.05), -Math.PI / 2);
    return this;
  }

  /** A prism: an outline seen from in front, its corners anticlockwise and without hollows, between two depths. */
  prism(coat: Paint, points: ReadonlyArray<readonly [u: number, v: number]>, w0: number, w1: number, casts = true): this {
    const faces = (casts ? this.mass : this.trim).another();
    faces.patch(points.map(([u, v]) => this.spot(u, v, w1)), coat);
    faces.patch([...points].reverse().map(([u, v]) => this.spot(u, v, w0)), coat);
    points.forEach(([u, v], i) => {
      const [a, b] = points[(i + 1) % points.length];
      faces.patch([this.spot(u, v, w1), this.spot(u, v, w0), this.spot(a, b, w0), this.spot(a, b, w1)], coat);
    });
    return this;
  }

  /** Any flat patch in space, its corners anticlockwise as seen from outside. */
  facet(coat: Paint, corners: readonly Spot[], casts = true, on?: Drawing): this {
    (casts ? this.mass : this.trim).another().patch(corners.map((c) => this.spot(...c)), on ? WHITE : coat, on);
    return this;
  }

  /** Flat patches in rows and columns that make up one skin. `at` says where their corners are: `column` counts to the right as seen from outside, and `row` upwards. */
  skin(coat: Paint, rows: number, columns: number, at: (column: number, row: number) => Spot, casts = true): this {
    const faces = (casts ? this.mass : this.trim).another();
    const first = faces.position.length / 3;
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) faces.tile([at(column, row), at(column + 1, row), at(column + 1, row + 1), at(column, row + 1)].map((spot) => this.spot(...spot)), coat);
    }
    faces.last.nets.push(cells(first, rows, columns, [0, 3, 2, 1], 4));
    return this;
  }

  /** A round bar from one point to another. */
  rod(coat: Paint, a: Spot, b: Spot, r: number, { to = r, sides = 7, on, open = false, casts = false }: Rod = {}): this {
    const faces = (casts ? this.mass : this.trim).another();
    const along = unit(less(this.spot(...b), this.spot(...a)));
    const side = unit(cross(Math.abs(along[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], along));
    const other = cross(along, side);
    const [start, end] = [this.spot(...a), this.spot(...b)];
    const ring = Array.from({ length: sides + 1 }, (_, i) => {
      const angle = (i / sides) * Math.PI * 2;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      return [side[0] * c + other[0] * s, side[1] * c + other[1] * s, side[2] * c + other[2] * s] as Spot;
    });
    const first = faces.position.length / 3;
    // round it go pairs of corners, one at either end
    faces.last.nets.push({ down: sides, across: 1, corners: [first, first + 2, first + 3, first + 1], row: 2, column: 1 });
    ring.forEach((n, i) => {
      const u = on ? on.at[0] + on.at[2] * (i / sides) : -1;
      faces.corner(beyond(start, n, r), n, on ? WHITE : coat, u, on ? on.at[1] : -1);
      faces.corner(beyond(end, n, to), n, on ? WHITE : coat, u, on ? on.at[1] + on.at[3] : -1);
      if (i) faces.index.push(first + i * 2 - 2, first + i * 2, first + i * 2 - 1, first + i * 2 - 1, first + i * 2, first + i * 2 + 1);
    });
    if (open) return this;
    const cap = ring.slice(0, -1);
    if (to) faces.patch(cap.map((n) => beyond(end, n, to)), coat);
    if (r) faces.patch(cap.map((n) => beyond(start, n, r)).reverse(), coat);
    return this;
  }

  /** A ball, or anything squashed or stretched like one. `rough` is how far its outline strays from that, as a part of its size. */
  ball(coat: Paint, u: number, v: number, w: number, ru: number, rv = ru, rw = ru, { round = 9, rows = 5, casts = false, on, rough = 0 }: { round?: number; rows?: number; casts?: boolean; on?: Drawing; rough?: number } = {}): this {
    const faces = (casts ? this.mass : this.trim).another();
    const first = faces.position.length / 3;
    faces.last.nets.push(grid(first, rows, round));
    for (let r = 0; r <= rows; r++) {
      const up = (r / rows - 0.5) * Math.PI;
      for (let c = 0; c <= round; c++) {
        const a = (c / round - 0.5) * Math.PI * 2; // the middle of a drawing comes to the front
        const [x, y, z] = [Math.cos(up) * Math.sin(a), Math.sin(up), Math.cos(up) * Math.cos(a)];
        // leaves do not grow in the shape of a ball
        const k = rough && r && r < rows ? 1 + rough * Math.sin(((c % round) * 2.4 + r * 1.7 + u + w) * 1.9) : 1;
        const at = this.spot(u + x * ru * k, v + y * rv * k, w + z * rw * k);
        const [s, t, ds, dt] = on?.at ?? [-1, -1, 0, 0];
        faces.corner(at, unit(this.way(x / ru, y / rv, z / rw)), on ? WHITE : coat, s + (ds * c) / round, t + (dt * r) / rows);
        if (!r || !c) continue;
        const here = first + r * (round + 1) + c;
        const [p, q, m, n] = [here - round - 2, here - round - 1, here, here - 1];
        if (r > 1) faces.index.push(p, q, m);
        if (r < rows) faces.index.push(p, m, n);
      }
    }
    return this;
  }

  /** Light up what has been built so far from below, as is done with old buildings. To be called last. */
  floodlit(storeys: readonly Floodlit[]): this {
    const REACH = 5;
    for (const { position, normal, paint: coats } of [this.mass, this.trim]) {
      for (let i = 0; i < position.length / 3; i++) {
        const [px, y, pz, ny] = [position[3 * i], position[3 * i + 1], position[3 * i + 2], normal[3 * i + 1]];
        // what looks up gets nothing of it
        if (ny > 0.35) continue;
        let light = 0;
        for (const { x = 0, z = 0, half: [hx, hz], round, from, to } of storeys) {
          const [dx, dz] = [Math.abs(px - x), Math.abs(pz - z)];
          const off = round ? Math.hypot(dx, dz) - hx : Math.max(dx - hx, dz - hz);
          const up = (y - from) / (to - from);
          if (up < -0.03 || up > 1.15) continue;
          // the eaves are lit from below, and least at their edge
          if (ny < -0.35) light = Math.max(light, off < 11 ? 0.5 - 0.03 * Math.max(off, 0) : 0);
          else if (off < REACH) light = Math.max(light, 1 - 0.78 * Math.min(Math.max(up, 0), 1) ** 0.7);
        }
        const at = 4 * i;
        const coat = flooded([coats[at], coats[at + 1], coats[at + 2], coats[at + 3]], light);
        coats[at + 3] = coat[3];
      }
    }
    for (const { x = 0, z = 0, half: [hx, hz], round, lamps } of storeys) {
      if (!lamps) continue;
      const { before, on } = lamps;
      for (const [turn, wide, deep] of round ? [] : ([[0, hx, hz], [Math.PI, hx, hz], [Math.PI / 2, hz, hx], [-Math.PI / 2, hz, hx]] as const)) {
        this.facing(turn, x + Math.sin(turn) * (deep + before), on, z + Math.cos(turn) * (deep + before));
        // where the shader takes them to be, which counts from the middle of the model
        const middle = turn === 0 ? x : turn === Math.PI ? -x : turn > 0 ? -z : z;
        for (let k = Math.ceil((middle - wide) / LAMPS_APART); k * LAMPS_APART - middle <= wide; k++) this.floodlight(k * LAMPS_APART - middle);
      }
      if (round) for (let side = 0; side < 8; side++) {
        const turn = (side * Math.PI) / 4;
        const out = hx * Math.cos(Math.PI / 8) + before;
        this.facing(turn, x + Math.sin(turn) * out, on, z + Math.cos(turn) * out).floodlight(0);
      }
    }
    return this;
  }

  private floodlight(u: number): void {
    this.block(HOUSING, u - 0.75, u + 0.75, 0, 0.5, -0.5, 0.5, false).block(FLOODLIGHT, u - 0.6, u + 0.6, 0.5, 0.62, -0.35, 0.35, false);
  }

  /** The finished building. */
  model(): Model {
    const { mass, trim } = this;
    const joined = (of: 'position' | 'normal' | 'uv'): Float32Array => {
      const all = new Float32Array(mass[of].length + trim[of].length);
      all.set(mass[of]);
      all.set(trim[of], mass[of].length);
      return all;
    };
    const colours = new Uint8Array(mass.paint.length + trim.paint.length);
    colours.set(mass.paint);
    colours.set(trim.paint, mass.paint.length);
    const [position, normal] = [joined('position'), joined('normal')];
    const before = mass.position.length / 3;
    const parts = [mass, trim].flatMap((faces) => {
      const first = faces === trim ? before : 0;
      return faces.solids.map((solid, i) => {
        const own = faces.index.slice(solid.begins, faces.solids[i + 1]?.begins).map((corner) => corner + first);
        const { nets, rings, shown } = solid;
        return { part: between(new Solid(own, { nets, rings, weight: shown.weight }, first, { position, normal }), shown), casts: faces === mass };
      });
    });
    const arranged = arrange(parts);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(facings(normal), 4, true));
    const uv = spots(joined('uv'));
    const isDrawn = isDrawnOn(uv);
    if (isDrawn) geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true));
    geometry.setAttribute('paint', new THREE.BufferAttribute(colours, 4, true));
    const corners = before + trim.position.length / 3;
    geometry.setIndex(new THREE.BufferAttribute(new (corners > 65535 ? Uint32Array : Uint16Array)(arranged.faces), 1));
    if (this.lamps.length) geometry.userData.lamps = this.lamps;
    const finished = levelled(geometry, arranged);
    lightsUp(finished, [mass, trim].flatMap(shiningOf));
    return { geometry: finished, material: isDrawn ? street() : STREET };
  }
}
