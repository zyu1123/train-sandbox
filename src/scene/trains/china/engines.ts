import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { Assembly, bar, box, rod } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { madeUp } from '../../drawing/makeup';
import { BACK, type Car, type Cut, type FacePen, M, SidePen, belt, cast, cut, loft, opening, slabUp, spoked, spun } from '../kit';
import type { Gear, Reach } from '../rods';

export { belt, type Cut };

/**
 * What the big steam engines on tracks of the standard gauge have in common. Places are (x, y, z) in an
 * engine's own frame; `side` is 1 on its right-hand side and -1 on its left.
 */

export type Point = [number, number];
export type Spot = [x: number, y: number, z: number];
export type Side = 1 | -1;
export const SIDES: readonly Side[] = [1, -1];

export const IRON = M.black;
export const BLACK = '#615d57'; // the same, for what is drawn
export const RED = '#a83f33';
export const WHITE = '#f1eee5';
export const GOLD = '#d0a548';
export const SCARLET = paint(RED);
export const CHALK = paint(WHITE, 'bare');
export const GILT = paint(GOLD, 'bare');
export const ROPE = paint('#8f8778', 'bare'); // what pipes are wound with against the cold
const GLASS = paint('#6f7c79', 'bare');
export const DARK = paint('#3d3a36', 'bare'); // what lies deep inside

// ---------------------------------------------------------------------------
// Solids

/** A round bar from one point to another, which may taper. */
export function stick(from: Spot, to: Spot, r: number, sides = 12, rTo = r): THREE.BufferGeometry {
  const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
  const g = new THREE.CylinderGeometry(rTo, r, a.distanceTo(b), sides);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

/** A pipe bent at each of the points that it runs through. */
export const pipe = (thick: number, ...points: Spot[]): THREE.BufferGeometry[] =>
  points.slice(1).map((to, i) => {
    // its pieces reach a little into each other, so that no gap shows on the outside of a bend
    const [a, b] = [new THREE.Vector3(...points[i]), new THREE.Vector3(...to)];
    const more = b.clone().sub(a).normalize().multiplyScalar(thick * 0.2);
    if (i) a.sub(more);
    if (i < points.length - 2) b.add(more);
    return stick([a.x, a.y, a.z], [b.x, b.y, b.z], thick / 2, 8);
  });

/** The same points with every corner between them rounded off, as far as there is room for it. A pipe is bent, not broken. */
export function rounded(r: number, ...points: Spot[]): Spot[] {
  const at = points.map((p) => new THREE.Vector3(...p));
  return points.flatMap((p, i): Spot[] => {
    if (!i || i === points.length - 1) return [p];
    const [back, on] = [at[i - 1].clone().sub(at[i]), at[i + 1].clone().sub(at[i])];
    const turn = Math.PI - back.angleTo(on);
    if (turn < 0.12) return [p];
    const cut = Math.min(r * Math.tan(turn / 2), 0.48 * back.length(), 0.48 * on.length());
    const [a, b] = [at[i].clone().add(back.setLength(cut)), at[i].clone().add(on.setLength(cut))];
    const steps = turn > 1 ? 6 : 3;
    return Array.from({ length: steps + 1 }, (_, k): Spot => {
      const u = k / steps;
      const q = a.clone().multiplyScalar((1 - u) ** 2).addScaledVector(at[i], 2 * u * (1 - u)).addScaledVector(b, u * u);
      return [q.x, q.y, q.z];
    });
  });
}

/** A pipe with round bends. */
export const bent = (thick: number, r: number, ...points: Spot[]): THREE.BufferGeometry[] => pipe(thick, ...rounded(r, ...points));

/** The same on the other side of the engine if `side` says so. */
export const over = (side: Side, ...points: Spot[]): Spot[] => points.map(([x, y, z]) => [x, y, side * z]);

/** A strip along a line of (x, y) points, `high` and reaching across from z0 to z1. */
export const strip = (points: Point[], high: number, z0: number, z1: number): THREE.BufferGeometry[] =>
  points.slice(1).map(([x1, y1], i) => {
    const [x0, y0] = points[i];
    const t = high / 2;
    return slabUp([[x0, y0 - t], [x1, y1 - t], [x1, y1 + t], [x0, y0 + t]], Math.abs(z1 - z0) / 2, (z0 + z1) / 2);
  });

/** A solid turned about a line along the engine at (y, z): points are (radius, x), from the front backwards on the outside. */
export function turned(points: [r: number, x: number][], y: number, z = 0, sides = 48): THREE.BufferGeometry {
  // a lathe wants its points upwards to face outwards
  const line = [...points].reverse().map(([r, x]) => new THREE.Vector2(r, x));
  return spun(line, sides).rotateZ(-Math.PI / 2).translate(0, y, z);
}

/** An outline of (z, y) points, perhaps with openings in it, stretched along x and rounded where it bends only a little. */
export function drawn(outline: Point[], x0: number, x1: number, holes: Point[][] = []): THREE.BufferGeometry {
  const seen = (points: Point[]): Point[] => points.map(([z, y]) => [-z, y]);
  const g = new THREE.ExtrudeGeometry(cut(seen(outline), holes.map(seen)), { depth: x1 - x0, bevelEnabled: false });
  return toCreasedNormals(g, 0.6).rotateY(Math.PI / 2).translate(x0, 0, 0);
}

/** An outline of (x, y) points with openings in it, standing upright lengthwise and `half` thick to either side of z. */
export const pierced = (outline: Point[], holes: Point[][], half: number, z = 0): THREE.BufferGeometry =>
  new THREE.ExtrudeGeometry(cut(outline, holes), { depth: half * 2, bevelEnabled: false }).translate(0, 0, z - half);

/** A thin star with its points `r` from its middle, seen from the right-hand side. */
export function star(r: number): THREE.BufferGeometry {
  const tips = Array.from({ length: 10 }, (_, i): Point => {
    const a = (i * Math.PI) / 5;
    return [(i % 2 ? 0.4 : 1) * r * Math.sin(a), (i % 2 ? 0.4 : 1) * r * Math.cos(a)];
  });
  return pierced(tips, [], 0.05);
}

/** One line along a sheet of metal: its height, where it begins and ends, and how far out it is. */
export type Line = [y: number, rear: number, front: number, out: number];

/** A sheet standing lengthwise and bent about lines along the engine, given from the lowest to the highest. */
export function sheet(lines: Line[], side: Side, thick = 0.24): THREE.BufferGeometry {
  const row = ([y, rear, front, out]: Line, t: number): Spot[] => {
    const [outer, inner] = [side * (out + t / 2), side * (out - t / 2)];
    const round: Spot[] = [[front, y, outer], [rear, y, outer], [rear, y, inner], [front, y, inner], [front, y, outer]];
    return side > 0 ? round : round.reverse();
  };
  const [first, last] = [lines[0], lines[lines.length - 1]];
  return loft([row(first, 0), ...lines.map((line) => row(line, thick)), row(last, 0)]);
}

/** Something flat and round lying against a surface at `at` that faces `out`. */
export function button(at: Spot, out: Spot, r: number, thick: number, sides = 14): THREE.BufferGeometry {
  const n = new THREE.Vector3(...out).normalize().multiplyScalar(thick);
  return stick(at, [at[0] + n.x, at[1] + n.y, at[2] + n.z], r, sides);
}

/** A solid turned about an upright line through (x, z): points are (radius, y), from the foot upwards on the outside. */
export const lathed = (points: [r: number, y: number][], x: number, z = 0, sides = 24): THREE.BufferGeometry =>
  spun(points.map(([r, y]) => new THREE.Vector2(r, y)), sides).translate(x, 0, z);

/** How to lay things against the cladding of a boiler of radius `r` round a line at height `axis`. */
export function cladding(axis: number, r: number) {
  /** A point at x and height y on one side, `off` its surface. */
  const on = (x: number, y: number, side: Side, off = 0.12): Spot => [x, y, side * Math.sqrt(Math.max((r + off) ** 2 - (y - axis) ** 2, 0))];
  /** A pipe laid down its flank through (x, y) points. */
  const clinging = (thick: number, side: Side, ...points: Point[]): THREE.BufferGeometry[] => {
    const fine = points.slice(1).flatMap(([x1, y1], i): Spot[] => {
      const [x0, y0] = points[i];
      return Array.from({ length: 4 }, (_, k) => on(x0 + ((x1 - x0) * k) / 4, y0 + ((y1 - y0) * k) / 4, side, thick / 2));
    });
    const [x, y] = points[points.length - 1];
    return pipe(thick, ...fine, on(x, y, side, thick / 2));
  };
  return { on, clinging };
}

/** Coal lying `high(x, z)` above the rail between two places along a tender and `half` to either side. */
export function coal(kit: Car, x0: number, x1: number, half: number, high: (x: number, z: number) => number): void {
  const coating = paint('#353638', 'stones');
  const [across, along] = [Math.round(half), Math.round((x1 - x0) / 2)];
  const spot = (i: number, j: number): Point => [x0 + ((x1 - x0) * i) / along, -half + (2 * half * j) / across];
  // small coal fills the gaps between the lumps
  const bed = Array.from({ length: along + 1 }, (_, i) =>
    Array.from({ length: across + 1 }, (_, j): Spot => {
      const [x, z] = spot(i, across - j);
      return [x, high(x, z) - 0.5, z];
    }),
  );
  kit.add(coating, loft(bed));
  for (let i = 0; i <= along; i++) {
    for (let j = 0; j <= across; j++) {
      const stir = (n: number): number => (((i * 7 + j * 13) * n) % 11) / 11 - 0.5;
      const [x, z] = spot(i, j).map((at, k) => at + stir(k ? 5 : 3));
      const lump = new THREE.IcosahedronGeometry(1.5 + stir(2) * 0.5, 0).rotateY(i + j * 2).scale(1, 0.75, 1);
      kit.add(coating, lump.translate(x, high(x, z) - 0.7 + stir(7) * 0.5, z));
    }
  }
}

// ---------------------------------------------------------------------------
// Drawings

/** Part of a side: from its rear to its front end, and from its lower to its upper edge. */
type Area = [x0: number, x1: number, y0: number, y1: number];

/** The badge of the railways, the front of an engine round the section of a rail: `r` is the radius of its ring, whose middle is at (x, y). */
export function badge(pen: FacePen | SidePen, x: number, y: number, r: number, color: string): void {
  const ring = Array.from({ length: 33 }, (_, i): Point => {
    const t = ((-52 + (284 * i) / 32) * Math.PI) / 180;
    return [x + r * Math.cos(t), y + r * Math.sin(t)];
  });
  pen.line(ring, r * 0.29, color);
  pen.fill(x - r * 0.2, x + r * 0.2, y + r, y + r * 1.3, color);
  const right: Point[] = [[0.42, 0.22], [0.42, -0.1], [0.16, -0.24], [0.16, -1.02], [0.34, -1.18], [0.82, -1.26], [0.82, -1.5]];
  pen.poly([...right, ...right.map(([a, b]): Point => [-a, b]).reverse()].map(([a, b]): Point => [x + a * r, y + b * r]), color);
}

/** A plate on one side of an engine, between two places along it and two heights and `out` from the middle. It is drawn as its viewer sees it, from its rear end on. */
export function plate(kit: Car, side: Side, [x0, x1, y0, y1]: Area, out: number, draw: (pen: SidePen) => void, px = 24): void {
  const pen = new SidePen(x1 - x0, y0, y1, side < 0, px);
  draw(pen);
  const board = new THREE.PlaneGeometry(x1 - x0, y1 - y0).rotateY(side > 0 ? 0 : Math.PI);
  kit.paste(pen.canvas, board.translate((x0 + x1) / 2, (y0 + y1) / 2, side * out));
}

/** Paste a drawing of a side on a flat outline of (x, y) points standing at z. The drawing covers x0 to x1 and y0 to y1. There may be openings in it. */
export function papered(kit: Car, drawing: HTMLCanvasElement, outline: Point[], [x0, x1, y0, y1]: Area, z: number, holes: Point[][] = []): void {
  const seen = (points: Point[]): THREE.Vector2[] => points.map(([x, y]) => new THREE.Vector2(z > 0 ? x : -x, y));
  const shape = new THREE.Shape(seen(outline));
  shape.holes.push(...holes.map((hole) => new THREE.Path(seen(hole))));
  const g = new THREE.ShapeGeometry(shape);
  const { position, uv } = g.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = z > 0 ? position.getX(i) : -position.getX(i);
    const u = (x - x0) / (x1 - x0);
    uv.setXY(i, z > 0 ? u : 1 - u, (position.getY(i) - y0) / (y1 - y0));
  }
  kit.paste(drawing, (z > 0 ? g : g.rotateY(Math.PI)).translate(0, 0, z));
}

// ---------------------------------------------------------------------------
// Wheels and rods

/** A coupling or main rod: how high it is, how much of that is a channel along it, the radius of its eyes if they are round, and the oil cups on them. */
interface Bar {
  high: number;
  channel: number;
  eye?: number;
  cup?: readonly [wide: number, high: number];
}

/** A balance weight: the radius that it reaches out to, and its inner edge from one end to the other, seen on the right-hand side with the crank pin at angle 0. */
export interface Weight {
  rim: number;
  edge: Point[];
}

/** The same weight so many degrees further round, seen from the right-hand side. */
export const shifted = ({ rim, edge }: Weight, degrees: number): Weight => {
  const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  return { rim, edge: edge.map(([x, y]): Point => [x * c - y * s, x * s + y * c]) };
};

/** A weight whose inner edge is part of a circle of radius `bow` and comes no nearer to the axle than `from`. */
export function bowed(from: number, bow: number, rim: number): Weight {
  const middle = bow - from;
  const spread = Math.acos((bow ** 2 - middle ** 2 - rim ** 2) / (2 * middle * rim));
  const half = Math.asin((rim * Math.sin(spread)) / bow);
  return { rim, edge: Array.from({ length: 13 }, (_, i) => Math.PI - half + (half * i) / 6).map((a) => [middle + bow * Math.cos(a), bow * Math.sin(a)]) };
}

/** One that is given as no more than how near to the axle it comes. */
function plainWeight(from: number, { wheel, bow }: Pick<Works, 'wheel' | 'bow'>): Weight {
  const rim = wheel * 0.87;
  if (bow) return bowed(from, bow, rim);
  const half = Math.sqrt(rim ** 2 - from ** 2);
  return { rim, edge: [[-from, half], [-from, -half]] };
}

/** An engine's gear, with what the eye can tell apart on it. */
export interface Works extends Omit<Gear, 'holes'> {
  reach: Reach;
  cuts: Cut[];
  /** How many thin spokes its wheels have, if they are not discs with openings. */
  spokes?: number;
  /** Where the tyre of such a wheel begins, as a part of its radius. */
  rim?: number;
  /** Those of the wheel that the main rod turns, if its weight leaves less room for them. */
  mainCuts?: Cut[];
  /** Balance weights opposite the crank, on the wheel that the main rod turns, on the others, and on the last one if it has another. */
  weights: [main: Weight | number, others: Weight | number, last?: Weight | number];
  /** The radius of the circle that their inner edges are a part of, if they are given as no more than how near to the axle these come. Without it those are straight. */
  bow?: number;
  hub: number;
  bars: { coupling: Bar; main: Bar };
  /** Where the coupling rods are jointed, as places along the engine with the cranks at their height, and the radius of the joints. */
  joints: { at: number[]; size: number };
  /** Height of a second bar for the crosshead to slide on, below it. */
  low?: number;
  colours: { disc: string; tyre: string; hub: string; rods: string; /** The groove along the main rod. */ groove: string; /** The crosshead, if it is painted. */ cross?: string };
}

/** How far out the disc of a driver is: it stands out at the hub and falls away to the rim like a flat cone, where it lies a little deeper than the tyre. */
const [AT_HUB, AT_RIM] = [0.8, 0.27];
/** The same for the face of the tyre. */
const FACE = 0.45;

/** A wheel of cast steel with a painted tyre, its crank pin at angle 0. The main one carries the return crank as well. */
function driver(g: Works, side: Side, main: boolean, weight: Weight): THREE.Mesh {
  const { wheel: r, crank, hub, colours, reach } = g;
  const { out } = reach;
  const kit = new Assembly();
  const disc = (coating: Paint, x: number, y: number, size: number, z0: number, z1: number, sides = 16): void => {
    kit.add(coating, rod(size, z1 - z0, 'z', x, y, (side * (z0 + z1)) / 2, sides));
  };
  const [red, steel] = [paint(colours.disc), paint(colours.rods, 'bare')];
  // what weighs against the rods of one side also makes up a little for those of the other, whose crank is a quarter turn behind here and ahead there
  const other = ([x, y]: Point): Point => [x, side * y];
  if (g.spokes) spoked(kit, { r, spokes: g.spokes, hub: hub * 1.1, thin: 0.19, rim: g.rim }, [colours.tyre, colours.disc], side);
  else {
    /** Turned about the axle: points are (radius, how far out), from the outside inwards. */
    const round = (coating: Paint, ...line: Point[]): void => {
      kit.add(coating, spun(line.map(([at, z]) => new THREE.Vector2(at, z)), 44).rotateX((side * Math.PI) / 2));
    };
    const [foot, edge] = [hub * 1.3, r * 0.855];
    const deep = (at: number): number => AT_HUB + (AT_RIM - AT_HUB) * THREE.MathUtils.clamp((at - foot) / (edge - foot), 0, 1);
    round(M.tyre, [r * 0.896, FACE - 0.05], [r * 0.896, -0.45], [r, -0.45], [r, FACE - 0.05], [r * 0.985, FACE - 0.05]);
    round(paint(colours.tyre, 'bare'), [r * 0.985, 0.19], [r * 0.985, FACE], [r * 0.895, FACE], [r * 0.895, 0.19]);
    // a lip inside the tyre, and from its foot the cone up to the hub
    round(red, [r * 0.896, 0.19], [r * 0.896, FACE + 0.03], [r * 0.868, FACE + 0.03], [edge, AT_RIM]);
    const holes = ((main && g.mainCuts) || g.cuts).map((one) => opening({ ...one, angle: side * one.angle }));
    kit.add(red, cast(foot * 0.97, edge * 1.01, holes, side, deep));
    disc(red, 0, 0, foot, -0.45, AT_HUB - 0.02, 44);
  }
  // the weight fills the rim on the far side from the crank. It is thick, but the rods have to pass it
  const top = Math.min(0.95, out.coupling - out.wheel - 0.26);
  const inside = weight.edge;
  const [first, last] = [inside[0], inside[inside.length - 1]].map(([x, y]) => (Math.atan2(y, x) + 2 * Math.PI) % (2 * Math.PI));
  const outside = Array.from({ length: 25 }, (_, i) => last + ((first - last) * i) / 24).map((a): Point => [weight.rim * Math.cos(a), weight.rim * Math.sin(a)]);
  const shape = cut([...inside, ...outside].map(other), []);
  const block = new THREE.ExtrudeGeometry(shape, { depth: top - BACK - 0.02, bevelEnabled: false });
  kit.add(red, toCreasedNormals(block, 0.6).translate(0, 0, side > 0 ? BACK + 0.02 : -top));
  disc(red, 0, 0, hub * 1.14, 0.4, 0.84, 26);
  disc(paint(colours.hub, 'bare'), 0, 0, hub, 0.6, 0.95, 24);
  disc(red, crank, 0, 1.05, BACK + 0.02, 0.85, 20);
  const pin = (main ? out.eccentric : out.coupling + 0.25) - out.wheel;
  disc(steel, crank, 0, 0.5, 0.4, pin, 14);
  if (main) {
    const [a, b] = [reach.back * Math.cos(reach.trail), reach.back * Math.sin(reach.trail)];
    const z = side * (pin - 0.12);
    kit.add(steel, bar([crank, 0, z], [a, b, z], 0.55), rod(0.72, 0.36, 'z', crank, 0, z, 8), rod(0.55, 0.55, 'z', a, b, z, 14));
  }
  return kit.mesh();
}

/** The parts of the gear that move, by the names that rods.ts knows them by. */
export function fitRods(engine: THREE.Group, g: Works): void {
  const { reach, crank, axles, main, bars, joints, colours } = g;
  const { union, out } = reach;
  const [steel, groove, cross] = [colours.rods, colours.groove, colours.cross ?? colours.rods].map((color) => paint(color, 'bare'));
  const add = (name: string, side: Side, draw: (kit: Assembly) => void): void => {
    const kit = new Assembly();
    draw(kit);
    const part = kit.mesh();
    part.name = `${name}:${side}`;
    engine.add(part);
  };
  for (const side of SIDES) {
    const [heavy, usual, light = usual] = g.weights.map((one) => (typeof one === 'number' ? plainWeight(one, g) : one)) as [Weight, Weight, Weight?];
    const plain = driver(g, side, false, usual);
    axles.forEach((x, i) => {
      const wheel = i === main ? driver(g, side, true, heavy) : i === axles.length - 1 && light !== usual ? driver(g, side, false, light) : plain.clone();
      wheel.position.set(x, g.wheel, side * out.wheel);
      wheel.name = `wheel:${i}:${side}`;
      engine.add(wheel);
    });
    const eye = (kit: Assembly, x: number, size: number, thick: number, cup?: Bar['cup']): void => {
      kit.add(steel, rod(size, thick, 'z', x, 0, 0, 20));
      if (cup) kit.add(steel, box(...cup, 0.34, x, size + cup[1] / 2 - 0.12, 0));
    };
    add('coupling', side, (kit) => {
      const { high, channel, eye: size = 0, cup } = bars.coupling;
      const stops = [...axles, ...joints.at].sort((a, b) => a - b);
      stops.slice(1).forEach((x, i) => {
        const [long, middle] = [x - stops[i], (x + stops[i]) / 2];
        kit.add(steel, box(long, high, 0.3, middle, 0, 0));
        if (channel) kit.add(groove, box(long - 2 * size - 0.5, channel, 0.36, middle, 0, 0));
      });
      for (const x of axles) eye(kit, x, size, 0.44, cup);
      for (const x of axles.filter((_, i) => i !== main)) kit.add(M.bogie, rod(size * 0.4, 0.62, 'z', x, 0, 0, 12));
      for (const x of joints.at) kit.add(steel, rod(joints.size, 0.5, 'z', x, 0, 0, 16)).add(M.bogie, rod(joints.size / 2, 0.62, 'z', x, 0, 0, 12));
    });
    add('main', side, (kit) => {
      const { high, channel, eye: size, cup } = bars.main;
      kit.add(steel, box(g.rod - 1.5, high, 0.34, 0.15, 0, 0));
      kit.add(groove, box(g.rod - 2.3, channel, 0.4, 0.15, 0, 0));
      if (size) eye(kit, -g.rod / 2, size, 0.5, cup);
      else kit.add(steel, box(2, 1.7, 0.5, -g.rod / 2, 0, 0));
      eye(kit, g.rod / 2, 0.8, 0.5);
      kit.add(M.bogie, rod(0.42, 0.6, 'z', g.rod / 2, 0, 0, 12));
    });
    // the crosshead under its bar with the piston rod in front of it, and what takes its movement to the combination lever
    const up = g.slide - g.bore;
    add('cross', side, (kit) => {
      kit.add(M.bright, rod(0.36, crank * 2 + 5, 'x', crank + 3.5, 0, 0, 12));
      if (g.low === undefined) {
        kit.add(steel, box(3.6, 0.5, 1.5, 0, up - 0.72, 0));
        kit.add(cross, box(2.5, up + 0.9, 0.95, 0.2, (up - 0.9) / 2, 0), box(0.8, 1.6, 0.5, union[0] * 0.3, union[1] + 0.6, side * 0.75));
      } else {
        const down = g.low - g.bore;
        kit.add(steel, box(3.4, 0.45, 1.3, 0, up - 0.52, 0), box(3.4, 0.45, 1.3, 0, down + 0.58, 0));
        kit.add(cross, box(2.2, up - down - 1.2, 0.9, 0, (up + down) / 2, 0), bar([0.4, 0, side * 0.7], [union[0] * 0.35, union[1], side * 0.7], 0.6));
      }
      const z = side * (out.lever - out.cross - 0.35);
      kit.add(steel, ...pipe(0.36, [union[0] * 0.3, union[1], z], [union[0], union[1], z]));
    });
    add('eccentric', side, (kit) => {
      kit.add(steel, box(g.eccentric, 0.5, 0.26), rod(0.6, 0.38, 'z', -g.eccentric / 2, 0, 0, 14), rod(0.48, 0.38, 'z', g.eccentric / 2, 0, 0, 12));
    });
    // a slotted link, longer below its pivot than above
    add('link', side, (kit) => {
      for (const x of [-0.42, 0.42]) kit.add(steel, box(0.3, 4.9, 0.42, x, 0.1, 0));
      kit.add(steel, rod(0.57, 0.42, 'z', 0, 2.55, 0, 14), rod(0.57, 0.42, 'z', 0, -2.35, 0, 14), box(0.42, reach.foot - 2.35, 0.4, 0, -(reach.foot + 2.35) / 2, 0));
      kit.add(IRON, rod(0.62, 0.8, 'z', 0, 0, 0, 16));
    });
    const drop = g.spindle[1] - g.bore - union[1];
    add('lever', side, (kit) => {
      kit.add(steel, box(0.5, drop + 0.5, 0.26, 0, -drop / 2, 0), rod(0.36, 0.36, 'z', 0, -drop, 0, 12), rod(0.36, 0.36, 'z', 0, 0, 0, 12));
    });
    // the rod that the link moves, and the valve's own in front of it
    add('valve', side, (kit) => {
      const [x, y] = g.spindle;
      const z = side * (out.lever - 0.3);
      kit.add(steel, bar([g.link[0] - 0.2, y + 0.25, z], [x + 0.5, y + 0.1, z], 0.5), rod(0.3, g.cylinder[0] - x, 'x', (g.cylinder[0] + x) / 2, y, z, 10));
    });
  }
}

// ---------------------------------------------------------------------------
// The front

/** A headlamp whose glass is at x, with a peak over it against the snow, and perhaps with a painted rim. */
export function headlamp(kit: Car, x: number, y: number, z = 0, r = 1.05, long = 2.9, rim = IRON): void {
  if (rim !== IRON) kit.add(rim, turned([[r * 0.88, x + 0.05], [r * 1.14, x + 0.05], [r * 1.14, x - 0.2], [r * 0.88, x - 0.2]], y, z, 28));
  kit.add(IRON, turned([[r * 0.88, x], [r * 1.12, x], [r * 1.12, x - 0.35], [r, x - 0.4], [r, x - long + 0.7], [r * 0.6, x - long], [0, x - long]], y, z, 24));
  kit.lamp('head', r * 0.92, x + 0.02, y, z);
  const rows = Array.from({ length: 13 }, (_, i): Spot[] => {
    const a = (((i - 6) * 13) / 180) * Math.PI;
    const tip = x + 0.15 + 1.25 * Math.max(Math.cos(a * 1.15), 0);
    const spot = (at: number, size: number): Spot => [at, y + size * Math.cos(a), z - size * Math.sin(a)];
    return [spot(tip, r * 1.24), spot(x - 0.5, r * 1.18), spot(x - 0.5, r * 1.08), spot(tip, r * 1.14), spot(tip, r * 1.24)];
  });
  kit.add(IRON, loft(rows));
}

/** An American coupler with its face at x, in a pocket on the beam behind it: seen from inside the engine, its knuckle is on the right. */
export function buckeye(kit: Car, x: number, y: number, end: Side, beam: number, pocket: [high: number, wide: number] = [3.6, 4.1]): void {
  kit.add(M.dark, box(0.6, ...pocket, beam + end * 0.1, y - 0.15, 0), box(Math.abs(x - beam) - 1, 1.2, 1.4, (beam + x) / 2, y, 0));
  const head: Point[] = [[-2.4, 0.65], [-1.8, 1.15], [-0.7, 1.3], [0, 1.05], [0.05, 0.3], [-0.5, 0.15], [-0.7, -0.3], [-0.3, -0.8], [0.05, -1.25], [-0.6, -1.4], [-1.8, -0.95], [-2.4, -0.65]];
  const shape = new THREE.Shape(head.map(([along, right]) => new THREE.Vector2(x + end * along, -end * right)));
  kit.add(M.dark, new THREE.ExtrudeGeometry(shape, { depth: 1.8, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y - 0.9, 0));
}

/** Where the front of a plough is, as (z, x) from the middle to its corner: along its foot at y0 and along its top at y1. */
export interface Plough {
  foot: Point[];
  top: Point[];
  y0: number;
  y1: number;
  /** The slots cut into it, by how far out they are and between which heights, and the opening in each of its wings. */
  slots: [z: number, low: number, high: number][];
  wing: Point[];
}

export function pilot(kit: Car, { foot, top, y0, y1, slots, wing }: Plough, coating: Paint): void {
  const read = (line: Point[], z: number): number => {
    const i = Math.min(Math.max(line.findIndex(([at]) => at >= Math.abs(z)), 1), line.length - 1);
    const [[z0, x0], [z1, x1]] = [line[i - 1], line[i]];
    return x0 + ((x1 - x0) * (Math.abs(z) - z0)) / (z1 - z0);
  };
  const at = (z: number, y: number, off = 0): Spot => {
    const t = (y - y0) / (y1 - y0);
    return [read(foot, z) * (1 - t) + read(top, z) * t + off, y, z];
  };
  for (const side of SIDES) {
    // from the middle outwards, once at the foot and once at the top
    const rows = [foot, top].map((line, i) => line.map(([z, x]): Spot => [x, i ? y1 : y0, side * z]));
    const behind = rows.map((row) => row.map(([x, y, z]): Spot => [x - 0.5, y, z]));
    const rim = [behind[0], rows[0], rows[1], behind[1]];
    kit.add(coating, loft(side > 0 ? rim : rim.map((row) => [...row].reverse()), 0.4));
    kit.add(coating, ...pipe(0.6, ...rows[0].map(([x, y, z]): Spot => [x - 0.1, y - 0.1, z])));
    const opening = wing.map(([z, y]) => at(side * z, y, 0.06));
    kit.add(DARK, drape(side > 0 ? opening : opening.reverse()));
  }
  for (const [z, low, high] of slots) kit.add(DARK, drape([at(z - 0.19, low, 0.06), at(z + 0.19, low, 0.06), at(z + 0.19, high, 0.06), at(z - 0.19, high, 0.06)]));
}

/** A flat piece with these corners, which run anticlockwise for somebody looking forwards from behind it, so that it faces forwards. */
export function drape(corners: Spot[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const fan = corners.slice(2).flatMap((corner, i) => [corners[0], corner, corners[i + 1]]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(fan.flat(), 3));
  g.computeVertexNormals();
  return madeUp(g, { rings: [[0, 2, ...corners.slice(2).map((_, i) => 3 * i + 1)]] });
}

/** The boiler front of a cab with its two tall windows, at x. */
export function lookouts(kit: Car, x: number, [z0, z1]: Point, [y0, y1]: Point): void {
  for (const side of SIDES) {
    const [y, z] = [(y0 + y1) / 2, (side * (z0 + z1)) / 2];
    const [high, wide] = [(y1 - y0) / 2, (z1 - z0) / 2];
    const frame = (more: number): Point[] => [[z - wide - more, y - high - more], [z + wide + more, y - high - more], [z + wide + more, y + high + more], [z - wide - more, y + high + more]];
    kit.add(IRON, drawn(frame(0.25), x - 0.12, x + 0.12, [frame(0).reverse()]));
    // whoever is inside looks through it
    kit.add(GLASS, new THREE.PlaneGeometry(z1 - z0, y1 - y0).rotateY(Math.PI / 2).translate(x + 0.05, y, z));
  }
}

// ---------------------------------------------------------------------------
// The far end of a tender

/** A manhole for the water, on top of a tank at y. */
export const manhole = (x: number, y: number): THREE.BufferGeometry => lathed([[1.7, y], [1.7, y + 0.55], [1.85, y + 0.6], [1.85, y + 0.8], [0, y + 0.9]], x);

/**
 * What is fixed to a tank that ends at x and is `top` high: a ladder with hoops to hold on to at its left-hand corner,
 * a lamp for running backwards over the other one, and a red lamp and a hose on the beam below, whose face is at `beam`.
 */
export function tenderEnd(kit: Car, x: number, top: number, beam: Point): void {
  const [z0, z1] = [-8.8, -6.4];
  const y = top - 0.02;
  for (const z of [z0, z1]) {
    kit.add(IRON, bar([x - 0.6, 7.6, z], [x - 0.6, y, z], 0.26), bar([x - 0.6, y, z], [x + 0.6, y, z], 0.26));
    const hoop = Array.from({ length: 7 }, (_, i): Spot => [x + 1.3 + 0.65 * Math.cos((Math.PI * i) / 6), top + 0.78 + 0.65 * Math.sin((Math.PI * i) / 6), z]);
    kit.add(IRON, ...pipe(0.24, [hoop[0][0], y, z], ...hoop, [hoop[6][0], y, z]));
  }
  for (let rung = 9.4; rung < top - 0.7; rung += 1.85) kit.add(IRON, box(0.24, 0.24, z1 - z0, x - 0.6, rung, (z0 + z1) / 2));
  kit.add(CHALK, ...pipe(0.28, [x, 9.4, 8.9], [x - 0.6, 9.7, 8.9], [x - 0.6, top - 3.8, 8.9], [x, top - 3.5, 8.9]));
  const lamp = [top + 2, 6.4] as const;
  kit.add(IRON, box(1.6, 1, 1.6, x + 1.1, top + 0.5, lamp[1]), rod(1.12, 1.9, 'x', x + 1.1, ...lamp, 22, 0.8), rod(1.25, 0.3, 'x', x + 0.1, ...lamp, 22));
  kit.lamp('rear-head', 1.02, x, ...lamp);
  const [face, high] = beam;
  kit.add(CHALK, rod(0.72, 0.1, 'x', face, high, -7.4, 20));
  kit.lamp('rear-tail', 0.45, face, high, -7.4);
  kit.add(M.steel, ...pipe(0.5, [face, high - 0.9, 3], [face - 1, high - 2.5, 3.2], [face - 1.6, high - 4.1, 2.6]));
}
