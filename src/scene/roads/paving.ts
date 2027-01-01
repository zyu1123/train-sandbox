import { type CutOff, NEAR, type Part, outsideAll, partsIn, widest } from '../../core/roads/field';
import { SURFACES, type Strand } from '../../core/roads/strands';
import { BOARDS, CLIMB, HIGH, type RailLine, climbed, linesIn, offLine } from '../../core/roads/track';
import { type Surface, THICK } from '../../core/scenery/catalogue';
import { CELL } from '../../core/terrain/field';
import { type Paint, paint } from '../drawing/ink';

/**
 * How the drawn roads are paved. They are cut out of the same squares that the
 * ground is made of, and out of finer ones along their edges, so that they lie
 * on it wherever it goes: each corner knows how far it is from the edge, and
 * all that is painted on a road runs so far from that.
 */

/** All the roads of a table, where some of them are cut off, and the tracks that they lead over. */
export interface Ways {
  strands: readonly Strand[];
  cuts: readonly CutOff[];
  lines: readonly RailLine[];
}

/** A corner of what a road is made of, high above the table. There may be rails near it that the road climbs to. */
export interface Corner {
  x: number;
  y: number;
  z: number;
  climbs: boolean;
}

/** Whoever puts it together. */
export interface Paver {
  /** A flat piece of its surface, its corners counter-clockwise from above. What is `level` leans nowhere. */
  top(coat: Paint, corners: readonly Corner[], level: boolean): void;
  /** The edge below two corners, down to so high. It is on the right of whoever goes from the one to the other. */
  side(coat: Paint, from: Corner, to: Corner, down: readonly [from: number, to: number]): void;
}

/** What is painted on a road, from its edge inwards: how deep each of the colours goes. */
type Bands = readonly (readonly [to: number, coat: Paint])[];

const TAR = paint('#827b72', 'plain', 0.4);
const EARTH = paint('#b99f76', 'plain', 0.5);
const BANDS: Record<Surface, Bands> = {
  asphalt: [[2, paint('#aaa190', 'plain', 0.4)], [4.4, TAR], [5, paint('#eee7d6', 'bare', 0.6)], [Infinity, TAR]],
  // two ruts, and grass between them
  dirt: [[1.6, paint('#a3a06c', 'plain', 0.5)], [3, EARTH], [6, paint('#a1875f', 'plain', 0.5)], [7, EARTH], [Infinity, paint('#a3a06c', 'plain', 0.5)]],
  path: [[0.7, paint('#a89a80')], [Infinity, paint('#d3c4a0', 'plain', 0.5)]],
};
const EDGES: Record<Surface, Paint> = { asphalt: paint('#8f877a'), dirt: paint('#8d8656'), path: paint('#93866d') };
const PLANKS = paint('#8c7355', 'ribs');

/** The finest squares are so much smaller than those of the ground. */
const FINER = 8;
const STEP = CELL / FINER;
/** An edge is put right wherever it would be further off than this. */
const OFF = 0.03;
/** What lies under a better road reaches so far in under it. */
const TUCK = 0.3;
/** It goes down into the ground by so much. */
const SUNK = 0.2;

/** From the ground to the rails, more or less. */
export const UP = HIGH - THICK.asphalt;
/** Between the boards there is room for the rails. */
const [RAIL, INSIDE] = [5.5, 3.5];
/** How the surface leans at a spot is told from how high it is so far to either side. */
export const ASIDE = 3;
/** The boards are so thick. */
const THICKNESS = 2;

/** On a piece that has been laid a new junction paints over the edge as far as this from it, so little above it. */
const [MOUTH, ABOVE] = [5.2, 0.05];
/** A junction has to go in this much further than the edge that was there. */
const DEEPER = 0.05;

/** A spot on a road or beside it: how high the ground is there, and how far it is outside the roads of the kind that is being paved, outside the better ones, outside those that have been laid, and from the middle of the nearest track. */
interface Spot {
  x: number;
  y: number;
  ground: number;
  f: number;
  better: number;
  laid: number;
  rail: number;
  /** How much of the climb to the rails lies behind it, from nothing to one. */
  climb: number;
}
type Shape = readonly Spot[];

const between = (a: number, b: number, t: number): number => a + (b - a) * t;

/** A spot on the way from one to another. It is the same one whichever of them is first. */
function halt(p: Spot, q: Spot, t: number): Spot {
  if (p.x > q.x || (p.x === q.x && p.y > q.y)) return halt(q, p, 1 - t);
  return {
    x: between(p.x, q.x, t),
    y: between(p.y, q.y, t),
    ground: between(p.ground, q.ground, t),
    f: between(p.f, q.f, t),
    better: between(p.better, q.better, t),
    laid: between(p.laid, q.laid, t),
    rail: between(p.rail, q.rail, t),
    climb: between(p.climb, q.climb, t),
  };
}

/** Cut a shape in two where something is nothing: first the part where it is more, then the one where it is less. */
function cut(shape: Shape, of: (spot: Spot) => number): [more: Shape, less: Shape] {
  const all = shape.map(of);
  if (all.every((v) => v >= 0)) return [shape, []];
  if (all.every((v) => v <= 0)) return [[], shape];
  const [more, less]: Spot[][] = [[], []];
  shape.forEach((p, i) => {
    const j = (i + 1) % shape.length;
    const [a, b] = [all[i], all[j]];
    if (a >= 0) more.push(p);
    if (a <= 0) less.push(p);
    if (a * b >= 0) return;
    const at = halt(p, shape[j], a / (a - b));
    more.push(at);
    less.push(at);
  });
  return [more.length > 2 ? more : [], less.length > 2 ? less : []];
}

const isAt = (value: number, there: number): boolean => Math.abs(value - there) < 1e-6;

/** One kind of road in one part of the table. */
class Pavement {
  private readonly spots = new Map<number, Spot>();
  private readonly own: readonly Part[];
  private readonly better: readonly Part[];
  private readonly laid: readonly Part[];
  private readonly deepest: number;
  private readonly thick: number;
  /** The tracks that matter to the square that is being paved. */
  private near: readonly RailLine[] = [];

  constructor(
    private readonly surface: Surface,
    parts: readonly Part[],
    private readonly cuts: readonly CutOff[],
    private readonly lines: readonly RailLine[],
    private readonly ground: (x: number, y: number) => number,
    private readonly paver: Paver,
  ) {
    const rank = SURFACES.indexOf(surface);
    this.own = parts.filter(({ strand }) => strand.surface === surface);
    this.better = parts.filter(({ strand }) => SURFACES.indexOf(strand.surface) < rank);
    this.laid = this.own.filter(({ strand }) => strand.laid);
    this.deepest = BANDS[surface][BANDS[surface].length - 2][0];
    this.thick = THICK[surface];
  }

  /** The squares between these corners of the grid. */
  lay(a0: number, b0: number, cells: number): void {
    for (const at of this.squares(a0, b0, cells)) {
      const [a, b] = [a0 + (at % cells), b0 + Math.floor(at / cells)];
      const [i, j] = [a * FINER, b * FINER];
      const [mx, my] = [(a + 0.5) * CELL, (b + 0.5) * CELL];
      this.near = this.lines.map((line) => line.filter((rails) => offLine([rails], mx, my) < CLIMB + CELL)).filter((line) => line.length);
      if (this.spot(i + FINER / 2, j + FINER / 2).f > 0.75 * CELL) continue;
      const [sw, se, nw, ne] = [this.spot(i, j), this.spot(i + FINER, j), this.spot(i, j + FINER), this.spot(i + FINER, j + FINER)];
      // folded the same way as the ground is
      if (Math.abs(sw.ground - ne.ground) <= Math.abs(se.ground - nw.ground)) {
        this.triangle(sw, se, ne);
        this.triangle(sw, ne, nw);
      } else {
        this.triangle(se, ne, nw);
        this.triangle(se, nw, sw);
      }
    }
  }

  /** The numbers of those that a road may lie in, row by row. */
  private squares(a0: number, b0: number, cells: number): Set<number> {
    const found = new Set<number>();
    const within = (mm: number, from: number): number => Math.min(Math.max(Math.floor(mm / CELL) - from, 0), cells - 1);
    for (const { strand, from, to } of this.own) {
      if (strand.laid) continue;
      const { course: { x, y } } = strand;
      const far = widest(strand) + 5;
      for (let i = from; i < to; i++) {
        const [west, east] = [Math.min(x[i], x[i + 1]) - far, Math.max(x[i], x[i + 1]) + far];
        const [south, north] = [Math.min(y[i], y[i + 1]) - far, Math.max(y[i], y[i + 1]) + far];
        if (east <= a0 * CELL || west >= (a0 + cells) * CELL || north <= b0 * CELL || south >= (b0 + cells) * CELL) continue;
        for (let b = within(south, b0); b <= within(north, b0); b++) for (let a = within(west, a0); a <= within(east, a0); a++) found.add(b * cells + a);
      }
    }
    return found;
  }

  /** What there is at a corner of the finest squares. */
  private spot(i: number, j: number): Spot {
    const key = (i + 65536) * 131072 + j + 65536;
    let spot = this.spots.get(key);
    if (!spot) {
      const [x, y] = [i * STEP, j * STEP];
      const f = outsideAll(this.own, x, y);
      // nobody asks about the rest further off
      const near = f < 2 * CELL;
      const offs = near ? this.near.map((line) => offLine(line, x, y)) : [];
      const rail = Math.min(...offs, 4 * CLIMB);
      spot = {
        x,
        y,
        f,
        ground: this.ground(x, y),
        better: near && this.better.length ? outsideAll(this.better, x, y, true) : CLIMB,
        laid: near && this.laid.length ? outsideAll(this.laid, x, y, true) : CLIMB,
        rail,
        climb: rail < CLIMB ? climbed(offs) : 0,
      };
      this.spots.set(key, spot);
    }
    return spot;
  }

  /** The spot half way between two, if the way from the one to the other is not as straight as it looks. */
  private bend(p: Spot, q: Spot): Spot | null {
    const [i, j] = [(p.x + q.x) / STEP, (p.y + q.y) / STEP];
    if (i % 2 || j % 2) return null;
    const far = Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
    if (Math.min(p.f, q.f) > 0.75 * far || Math.max(p.f, q.f) < -this.deepest - 0.75 * far) return null;
    const middle = this.spot(i / 2, j / 2);
    if (Math.min(p.f, q.f, middle.f) > 0) return null;
    const isOff = (of: (spot: Spot) => number, most: number, from = -Infinity, to = Infinity): boolean => {
      const [a, b, m] = [of(p), of(q), of(middle)];
      return Math.max(a, b, m) > from && Math.min(a, b, m) < to && Math.abs(m - (a + b) / 2) > most;
    };
    if (isOff(({ f }) => f, OFF, -this.deepest, 0)) return middle;
    if (this.better.length && isOff(({ better }) => better, OFF, -1, 0)) return middle;
    if (this.laid.length && isOff(({ laid }) => laid, OFF, -MOUTH, 0)) return middle;
    return this.lines.length && isOff(({ climb }) => climb * (HIGH - this.thick), 0.15) ? middle : null;
  }

  /** A triangle, its corners counter-clockwise, or as many smaller ones as it takes. Two that share a side divide it alike. */
  private triangle(p: Spot, q: Spot, r: Spot): void {
    const [a, b, c] = [this.bend(p, q), this.bend(q, r), this.bend(r, p)];
    if (!a && !b && !c) return this.within([p, q, r]);
    if (a && b && c) {
      this.triangle(a, b, c);
      this.triangle(p, a, c);
      this.triangle(a, q, b);
      this.triangle(c, b, r);
    } else if (a && b) {
      this.triangle(a, q, b);
      this.triangle(p, a, b);
      this.triangle(p, b, r);
    } else if (b && c) {
      this.triangle(b, r, c);
      this.triangle(q, b, c);
      this.triangle(q, c, p);
    } else if (c && a) {
      this.triangle(c, p, a);
      this.triangle(r, c, a);
      this.triangle(r, a, q);
    } else if (a) {
      this.triangle(p, a, r);
      this.triangle(a, q, r);
    } else if (b) {
      this.triangle(q, b, p);
      this.triangle(b, r, p);
    } else if (c) {
      this.triangle(r, c, q);
      this.triangle(c, p, q);
    }
  }

  /** What there is of a road in a triangle. */
  private within(triangle: Shape): void {
    let [, shape] = cut(triangle, ({ f }) => f);
    if (shape.length && this.better.length) [shape] = cut(shape, ({ better }) => better + TUCK);
    for (const { x, y, c, s, half } of this.cuts) {
      if (!shape.length) return;
      const [mx, my] = [shape.reduce((sum, spot) => sum + spot.x, 0) / shape.length - x, shape.reduce((sum, spot) => sum + spot.y, 0) / shape.length - y];
      if (Math.abs(mx * c + my * s) < 2 * CELL && Math.abs(my * c - mx * s) < half + 2) [, shape] = cut(shape, (spot) => (spot.x - x) * c + (spot.y - y) * s);
    }
    if (!shape.length) return;
    if (this.laid.length) {
      const [beside, on] = cut(shape, ({ laid }) => laid);
      if (on.length) {
        const [edge] = cut(on, ({ laid }) => laid + MOUTH);
        if (edge.length) this.paint(cut(edge, ({ laid, f }) => laid - f - DEEPER)[0], ABOVE);
      }
      shape = beside;
    }
    if (!shape.length) return;
    this.edge(shape);
    if (!this.lines.length) return this.paint(shape);
    const [open, boards] = cut(shape, ({ rail }) => rail - BOARDS);
    this.paint(open);
    this.board(boards);
  }

  private high({ ground, rail, climb }: Spot): number {
    return ground + (rail < BOARDS + 1e-6 ? HIGH : this.thick + (HIGH - this.thick) * climb);
  }

  private corners = (shape: Shape, up = 0): Corner[] => shape.map((spot) => ({ x: spot.x, y: spot.y, z: this.high(spot) + up, climbs: spot.rail < CLIMB + ASIDE }));

  /** The colours on it. */
  private paint(shape: Shape, up = 0): void {
    let rest = shape;
    for (const [to, coat] of BANDS[this.surface]) {
      if (!rest.length) return;
      const [band, deeper] = to === Infinity ? [rest, []] : cut(rest, ({ f }) => f + to);
      if (band.length) this.paver.top(coat, this.corners(band, up), false);
      rest = deeper;
    }
  }

  /** The boards beside the rails, and between them. */
  private board(shape: Shape): void {
    if (!shape.length) return;
    const [outer, rest] = cut(shape, ({ rail }) => rail - RAIL);
    const [, inner] = rest.length ? cut(rest, ({ rail }) => rail - INSIDE) : [[], []];
    for (const [boards, at] of [[outer, RAIL], [inner, INSIDE]] as const) {
      if (!boards.length) continue;
      this.paver.top(PLANKS, this.corners(boards), true);
      this.along(boards, ({ rail }) => isAt(rail, at), PLANKS, (spot) => this.high(spot) - THICKNESS);
    }
  }

  /** The edge of the road. */
  private edge(shape: Shape): void {
    this.along(shape, ({ f }) => isAt(f, 0), EDGES[this.surface], ({ ground }) => ground - SUNK);
  }

  /** What goes down where a shape comes to an end. */
  private along(shape: Shape, isEnd: (spot: Spot) => boolean, coat: Paint, down: (spot: Spot) => number): void {
    shape.forEach((p, i) => {
      const q = shape[(i + 1) % shape.length];
      if (!isEnd(p) || !isEnd(q) || Math.hypot(p.x - q.x, p.y - q.y) < 1e-3) return;
      const [from, to] = this.corners([p, q]);
      this.paver.side(coat, from, to, [down(p), down(q)]);
    });
  }
}

/** Pave all the roads in a square of the table, from one corner of its grid on. */
export function pave({ strands, cuts, lines }: Ways, ground: (x: number, y: number) => number, a0: number, b0: number, cells: number, paver: Paver): void {
  const [west, south, size] = [a0 * CELL, b0 * CELL, cells * CELL];
  const area = [west, south, west + size, south + size] as const;
  const parts = partsIn(strands, ...area, NEAR);
  const near = linesIn(lines, ...area, CLIMB);
  for (const surface of SURFACES) {
    if (parts.some(({ strand }) => strand.surface === surface && !strand.laid)) new Pavement(surface, parts, cuts, near, ground, paver).lay(a0, b0, cells);
  }
}
