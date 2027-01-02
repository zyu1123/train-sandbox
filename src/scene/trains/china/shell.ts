import * as THREE from 'three';
import type { Paint } from '../../drawing/ink';
import { type Net, SKIN, fused, grid, madeUp } from '../../drawing/makeup';
import { Car, FacePen, M, SidePen, loft, slab } from '../kit';

/**
 * The bodies of the big Chinese diesels. Their fronts are bowed and run round
 * the corners into the sides without an edge, and the roof comes down over each
 * cab like a hood. Distances `d` are from the foremost point backwards.
 */

export type Point = [number, number];
export type Spot = [number, number, number];

/** The plan of a front: its corners would lie `bow` back if it ran on across the whole width, and are quarters of an ellipse, `across` by `along`. */
export interface Bend {
  bow: number;
  across: number;
  along: number;
}

/** A point of such a plan: off the centre line, back from the middle, how far it is to there along the surface, and which way it faces. */
interface Step {
  a: number;
  back: number;
  way: number;
  ahead: number;
  out: number;
}

const [MIDDLE, CORNER] = [8, 14];
/** Steps of a line round the whole of a front. */
const ROUND = 64;
/** Over how much of its length a hood passes into the roof behind it. */
const BLEND = 6;

function planOf(half: number, { bow, across, along }: Bend): Step[] {
  if (!half) return Array.from({ length: MIDDLE + CORNER + 1 }, () => ({ a: 0, back: 0, way: 0, ahead: 1, out: 0 }));
  const k = bow / half ** 2;
  // the corner takes over from the bow where both have the same slope
  let turn = 0;
  for (let i = 0; i < 30; i++) turn = Math.atan((2 * k * (half - across + across * Math.sin(turn)) * across) / along);
  const edge = half - across + across * Math.sin(turn);
  const centre = k * edge ** 2 + along * Math.cos(turn);
  const steps: Step[] = [];
  const put = (a: number, back: number, ahead: number, out: number): void => {
    const last = steps[steps.length - 1];
    const size = Math.hypot(ahead, out);
    steps.push({ a, back, way: last ? last.way + Math.hypot(a - last.a, back - last.back) : 0, ahead: ahead / size, out: out / size });
  };
  for (let i = 0; i <= MIDDLE; i++) {
    const a = (edge * i) / MIDDLE;
    put(a, k * a * a, 1, 2 * k * a);
  }
  for (let i = 1; i <= CORNER; i++) {
    const t = turn + ((Math.PI / 2 - turn) * i) / CORNER;
    put(half - across + across * Math.sin(t), centre - along * Math.cos(t), across * Math.cos(t), along * Math.sin(t));
  }
  return steps;
}

/** How much smaller a section is than it was measured, in height and in width. */
export interface Section {
  y: number;
  z: number;
}

/**
 * A body in its true size. The cameras of the photographs got their scale from the width that the books give; wheels, rails and the
 * height of the exhausts in the same photographs show that this is the width over the hand rails, and not that of the walls.
 */
export const trued = (kit: Car, { y, z }: Section): Car => new Car().include(kit, new THREE.Matrix4().makeScale(1, y, z));

/** A plate that closes a body from below, behind the foot of its walls and a little inside the line in which they run round it. */
export const floor = (rim: readonly Spot[], foot: number): THREE.BufferGeometry => slab(rim.map(([x, , z]): Point => [x - Math.sign(x) * 0.1, z * 0.99]), foot + 0.01, foot + 0.15);

/** The line through a row of points, read at x. */
export function read(points: readonly Point[], x: number): number {
  const i = points.findIndex(([at]) => at > x);
  if (i < 0) return points[points.length - 1][1];
  if (!i) return points[0][1];
  const [[x0, y0], [x1, y1]] = [points[i - 1], points[i]];
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}

/** One line of equal height on the hood over a cab. It is `half` wide at the corner, and `end` where it meets the roof behind. */
export interface Level extends Bend {
  y: number;
  half: number;
  end?: number;
  back: number;
}

export interface ShellPlan {
  length: number;
  half: number;
  /** How far from the centre line anything may stand out. */
  reach: number;
  foot: number;
  bend: Bend;
  /** How far back the middle of a front lies at a row of heights, from the foot to above the eaves. */
  profile: Point[];
  /** Height of the upper edge of the walls, by the distance back from the middle of the front. */
  eaves: Point[];
}

/** A body with a cab at either end. */
export class Shell {
  readonly high: number;
  /** Half the width that is drawn as the front; what lies beyond is drawn as part of the sides. */
  readonly edge: number;
  /** Where the flat of the side begins, back from the middle of the front, and how much longer the corner is than it looks from the side. */
  private readonly turn: { back: number; way: number };
  private readonly steps: Step[];

  constructor(readonly plan: ShellPlan) {
    this.steps = planOf(plan.half, plan.bend);
    this.high = Math.max(...plan.eaves.map(([, y]) => y));
    this.edge = this.steps[MIDDLE].a;
    this.turn = this.steps[this.steps.length - 1];
  }

  /** How far forwards the surface of the front lies, at height y and `a` off the centre line. */
  nose(y: number, a = 0): number {
    return this.plan.length / 2 - read(this.plan.profile, y) - read(this.steps.map((s): Point => [s.a, s.back]), Math.abs(a));
  }

  /** The way along the surface from the middle of the front to what is seen from the side at distance d. */
  way(y: number, d: number): number {
    const back = d - read(this.plan.profile, y);
    if (back > this.turn.back) return this.turn.way + back - this.turn.back;
    return read(this.steps.map((s): Point => [s.back, s.way]), back);
  }

  /** Where that is drawn on the sheet for the side. */
  onSheet(y: number, d: number): number {
    return this.plan.length / 2 - read(this.plan.profile, y) - this.turn.back + this.turn.way - this.way(y, d);
  }

  /** A line round the front at height y and `off` the surface, between two points given by their ways from the middle, which count up to the right. Beyond `left` and `right` it stands still. */
  round(y: number, from: number, to: number, off = 0, count = ROUND, [left, right]: Point = [from, to]): Spot[] {
    const { length, profile, half, reach } = this.plan;
    const front = length / 2 - read(profile, y);
    const at = (way: number): Spot => {
      const w = Math.abs(way);
      if (w >= this.turn.way) return [front - this.turn.back - w + this.turn.way, y, Math.sign(way) * Math.min(half + off, reach)];
      const i = Math.max(this.steps.findIndex((s) => s.way > w), 1);
      const [p, q] = [this.steps[i - 1], this.steps[i]];
      const t = (w - p.way) / (q.way - p.way);
      const mix = (key: keyof Step): number => p[key] + (q[key] - p[key]) * t;
      return [front - mix('back') + off * mix('ahead'), y, Math.sign(way) * Math.min(mix('a') + off * mix('out'), reach)];
    };
    return Array.from({ length: count + 1 }, (_, i) => at(Math.min(Math.max(from + ((to - from) * i) / count, left), right)));
  }

  /** A strip round the front with this section: `off` the surface and up, from the lowest point on; each line may reach round to other points. */
  belt(section: { off: number; y: number; from: number; to: number }[], crease = 0.5): THREE.BufferGeometry {
    // the points of all lines lie above each other, however far each of them reaches
    const [first, last] = [Math.min(...section.map((s) => s.from)), Math.max(...section.map((s) => s.to))];
    return loft(section.map(({ off, y, from, to }) => this.round(y, first, last, off, ROUND, [from, to])), crease);
  }

  /** Such a strip as a plate, painted on its outer side and dark on the inner one, where one can look behind it. */
  plate(kit: Car, coat: Paint, section: Parameters<Shell['belt']>[0]): void {
    // the back of it is a little behind it: an engine whose cab one looks into is drawn from both sides, and the two would flicker through each other
    kit.add(coat, this.belt(section)).add(M.dark, this.belt([...section].reverse().map((line) => ({ ...line, off: line.off - 0.15 }))));
  }

  /** The walls, papered with a drawing of each side and one of the fronts, and a floor that closes them. */
  walls(kit: Car, side: (pen: SidePen) => void, face: (pen: FacePen) => void): void {
    const { length, foot } = this.plan;
    const front = new FacePen(this.edge, foot, this.high, 26, true);
    face(front);
    kit.paste(front.canvas, this.front(1)).paste(front.canvas, this.front(-1));
    for (const z of [1, -1] as const) {
      const pen = new SidePen(length, foot, this.high, z < 0, 16);
      side(pen);
      kit.paste(pen.canvas, this.flank(z));
    }
    const to = this.way(foot, 13);
    const rim = this.round(foot, -to, to);
    kit.add(M.dark, floor([...rim, ...rim.map(([x, y, z]): Spot => [-x, y, -z])], foot));
  }

  /** Height of the eaves, `back` from the middle of the front. */
  private eave(back: number): number {
    return read(this.plan.eaves, back);
  }

  /** The heights that a wall is made up of: a strip for each part of the profile, and one more up to the eaves. */
  private strips(): Point[] {
    const level = Math.min(...this.plan.eaves.map(([, y]) => y));
    const at = [this.plan.foot, ...this.plan.profile.map(([y]) => y).filter((y) => y > this.plan.foot && y < level), level];
    return at.slice(1).map((y, i): Point => [at[i], y]);
  }

  /** Strips of wall over a row of columns, each given as a step of the plan, on which side it is, and where on the drawing. */
  private wall(columns: { step: Step; z: number; u(y: number): number; x(y: number): number }[], end: 1 | -1): THREE.BufferGeometry {
    const { foot, profile } = this.plan;
    const position: number[] = [];
    const normal: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    const nets: Net[] = [];
    const strips = this.strips();
    const put = (rows: ((back: number) => number)[], slope: number): void => {
      const from = position.length / 3;
      const n = columns.length;
      nets.push(grid(from, rows.length - 1, n - 1));
      rows.forEach((row, r) => {
        columns.forEach(({ step, z, u, x }, c) => {
          const y = row(step.back);
          position.push(end * x(y), y, end * z * step.a);
          const size = Math.hypot(1, step.ahead * slope);
          normal.push((end * step.ahead) / size, (step.ahead * slope) / size, (end * z * step.out) / size);
          uv.push(u(y), (y - foot) / (this.high - foot));
          if (!r || !c) return;
          const at = from + r * n + c;
          index.push(at - n - 1, at - 1, at, at - n - 1, at, at - n);
        });
      });
    };
    for (const [y0, y1] of strips) put([() => y0, () => y1], (read(profile, y1 - 1e-3) - read(profile, y0 + 1e-3)) / (y1 - y0));
    const level = strips[strips.length - 1][1];
    put([() => level, (back) => (level + this.eave(back)) / 2, (back) => this.eave(back)], (read(profile, this.high) - read(profile, level)) / Math.max(this.high - level, 1e-3));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    return madeUp(g, { nets, play: SKIN });
  }

  /** The middle of a front, from its viewer's right to the left. */
  private front(end: 1 | -1): THREE.BufferGeometry {
    const right = this.steps.slice(0, MIDDLE + 1);
    const at = (step: Step, z: number) => ({ step, z, u: () => 0.5 - (z * step.a) / (2 * this.edge), x: (y: number) => this.plan.length / 2 - read(this.plan.profile, y) - step.back });
    return this.wall([...[...right].reverse().map((s) => at(s, -1)), ...right.slice(1).map((s) => at(s, 1))], end);
  }

  /** A side, with the corners at its ends. */
  private flank(z: 1 | -1): THREE.BufferGeometry {
    const { length, profile, half, eaves } = this.plan;
    const last = length / 2;
    // the way round a corner may be longer than the drawing, beyond whose edge lies another one
    const on = (x: number): number => Math.min(Math.max(z > 0 ? x / length + 0.5 : 0.5 - x / length, 0), 1);
    // the columns of one end from its corner backwards; `turned` as it looks from there, with the other side to its right
    const columns = (end: 1 | -1) => {
      const line = [
        ...this.steps.slice(MIDDLE).map((step) => {
          const x = (y: number): number => length / 2 - read(profile, y) - step.back;
          return { step, z: end * z, x, u: (y: number): number => on(end * (x(y) + this.turn.way - step.way - this.turn.back + step.back)) };
        }),
        ...[...eaves.map(([back]) => back).filter((back) => back > this.turn.back + 2 && back < last), last].map((back) => ({
          step: { a: half, back, way: 0, ahead: 0, out: 1 },
          z: end * z,
          x: () => length / 2 - back,
          u: () => on(end * (length / 2 - back)),
        })),
      ];
      return end * z > 0 ? line : line.reverse();
    };
    return fused(this.wall(columns(1), 1), this.wall(columns(-1), -1));
  }

  /** The line of the eaves round the cab at the front, `to` behind the foremost point on either side, from the left round to the right. */
  private brim(to: number): { at: Spot; ahead: number; out: number }[] {
    const { length, profile, half } = this.plan;
    const flank = [...this.plan.eaves.map(([back]) => back).filter((back) => back > this.turn.back + 0.5 && back < to), to];
    const right = [
      ...this.steps.map(({ a, back, ahead, out }) => ({ at: [length / 2 - read(profile, this.eave(back)) - back, this.eave(back), a] as Spot, ahead, out })),
      ...flank.map((back) => ({ at: [length / 2 - back, this.eave(back), half] as Spot, ahead: 0, out: 1 })),
    ];
    return [...right.slice(1).reverse().map(({ at: [x, y, z], ahead, out }) => ({ at: [x, y, -z] as Spot, ahead, out: -out })), ...right];
  }

  /** A moulding along the eaves round a cab: its section as (outwards, upwards) from the edge of the wall, from the lowest point up. */
  gutter(section: Point[], to: number): THREE.BufferGeometry {
    const line = this.brim(to);
    const { reach } = this.plan;
    return loft(section.map(([off, up]) => line.map(({ at: [x, y, z], ahead, out }): Spot => [x + off * ahead, y + up, Math.max(-reach, Math.min(reach, z + off * out))])), 0.5);
  }

  /** A line of equal height on a hood that ends at `to`, as points off the centre line and back from the front, `more` of them behind its corner. */
  private contour({ half, back, end = half, ...level }: Level, to: number, more: number): Point[] {
    const line = planOf(half, level).map((s): Point => [s.a, back + s.back]);
    const [, last] = line[line.length - 1];
    for (let i = 1; i <= more; i++) line.push([half, last + (Math.max(to - last, 0) * i) / more]);
    // the hood may end before the line is round its corner, so towards the end it widens bit by bit to what the roof has there
    const cut = read(line.map(([a, b]): Point => [b, a]), to);
    return line.map(([a, b]) => {
      const t = Math.min(Math.max((b - to + BLEND) / BLEND, 0), 1);
      return [cut && Math.min(a, cut) * (1 + (end / cut - 1) * t * t * (3 - 2 * t)), Math.min(b, to)];
    });
  }

  /** Points on such a hood: its height `d` back from the front and `a` off the centre line, and how wide it is at such a height. */
  onHood(levels: Level[], to: number): { height(d: number, a: number): number; width(d: number, y: number): number } {
    const lines = levels.map((level) => ({ y: level.y, line: this.contour(level, to, 1) }));
    const wide = (line: Point[]): number => line[line.length - 1][0];
    const last = lines.map(({ y, line }): Point => [-wide(line), y]);
    return {
      height: (d, a) => {
        const passed = lines.filter(({ line }) => wide(line) > Math.abs(a)).map(({ y, line }): Point => [read(line, Math.abs(a)), y]);
        return read([...passed, [to, read(last, -Math.abs(a))]], d);
      },
      width: (d, y) => read(lines.map(({ y: at, line }): Point => [at, read(line.map(([a, b]): Point => [b, a]), d)]), y),
    };
  }

  /** The hood over a cab: from the eaves up through lines of equal height to the crown, as far back as `to` at each height. */
  hood(levels: Level[], to: (y: number) => number): THREE.BufferGeometry {
    const { length } = this.plan;
    const base = this.brim(to(this.eave(1e3)));
    const flank = (base.length + 1) / 2 - this.steps.length;
    const rows = levels.map((level): Spot[] => {
      const right = this.contour(level, to(level.y), flank).map(([a, back]): Spot => [length / 2 - back, level.y, a]);
      return [...right.slice(1).reverse().map(([x, y, z]): Spot => [x, y, -z]), ...right];
    });
    const shape = loft([base.map(({ at }) => at), ...rows], 1.4);
    // at its end it faces the same way as the roof that goes on from there, so that no line is drawn between them
    const { position, normal } = shape.attributes;
    for (let i = 0; i < position.count; i++) {
      if (position.getX(i) > length / 2 - to(position.getY(i)) + 0.001) continue;
      const size = Math.hypot(normal.getY(i), normal.getZ(i));
      normal.setXYZ(i, 0, normal.getY(i) / size, normal.getZ(i) / size);
    }
    return shape;
  }
}
