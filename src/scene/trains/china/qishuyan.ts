import * as THREE from 'three';
import { bar, box, rod, shade } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { type Car, FacePen, M, type SidePen, loft, prism, slabUp } from '../kit';
import { type Point, type Section, type Spot, read } from './shell';
import { grip, pipe } from './gear';

/**
 * What the express diesels of Qishuyan have in common: DF11 and DF11G run on
 * the same bogies with the same engine, under almost the same roof. `x` runs
 * forwards from the middle of the engine.
 */

/** What is given for their bodies is so much smaller in truth; `hangers` are told in true millimetres. */
export const TRUE: Section = { y: 0.975, z: 0.97 };

/** Holes into which hardly any light falls. */
const HOLE = paint('#322f2c', 'bare');

/** The other half of an outline that is given for the right side, from the lowest point up. */
export const whole = (right: readonly Point[]): Point[] => [...right, ...right.filter(([z]) => z > 0).map(([z, y]): Point => [-z, y]).reverse()];

/** The shoulder of the roof, from the gutter to the lip of the deck on it. */
export const SHOULDER: Point[] = [[10.325, 22.87], [10.31, 23.4], [10.28, 24], [10.15, 24.9], [9.98, 25.4], [9.77, 25.85], [9.53, 26.2], [9.25, 26.55], [8.95, 26.86], [8.6, 27.18], [8.1, 27.6]];
/** The deck: all of it can be lifted off to get at the engine. */
const DECK: Point[] = [[8.15, 27.55], [8.15, 27.92], [7.3, 28.02], [6, 28.42], [4.7, 28.78], [2.6, 29.08], [0, 29.2]];
const LEVEL = DECK.slice(1).reverse();

/** Height of the deck, z off the middle. */
export const deckAt = (z: number): number => read(LEVEL, Math.abs(z));

/** The section where the hood of a cab ends: the shoulder, and what lies under the deck. */
export const END: Point[] = [...SHOULDER, [6.9, 27.93], [5.5, 28.33], [4.55, 28.56], [3.2, 28.76], [0, 28.88]];

/** Half the width of that section, by its height. */
export const wide = (y: number): number => read(END.map(([z, h]): Point => [h, z]), y);

/** The round shoulders of the roof, as smooth sheets. */
export const shoulders = (x0: number, x1: number): THREE.BufferGeometry => {
  const row = (x: number): Spot[] => whole(END).map(([z, y]) => [x, y, z]);
  return loft([row(x0), row(x1)], 0.5);
};

export const deck = (x0: number, x1: number): THREE.BufferGeometry => prism(whole(DECK), x0, x1);

/** A plate that lies on the deck, `half` wide to either side and `thick`. */
const plate = (x0: number, x1: number, half: number, thick: number): THREE.BufferGeometry =>
  prism(whole([[half, deckAt(half) - 0.1], ...[half, ...LEVEL.map(([z]) => z).filter((z) => z < half).reverse()].map((z): Point => [z, deckAt(z) + thick])]), x0, x1);

/** The dark holes and pale edges of slats that run along the engine, as a drawing for a sheet `long` by `wide`. */
export function slatting(long: number, wide: number, count: number, dark: string, lit: string): HTMLCanvasElement {
  const pen = new FacePen(long / 2, 0, wide, 18);
  pen.louvre(-long / 2, long / 2, 0, wide, count, dark, lit);
  pen.quiet(-long / 2, long / 2, 0, wide);
  return pen.canvas;
}

/** Slats in the shoulders of the roof from one height to another, in a frame of the same paint as the roof if there is one. */
export function vent(kit: Car, x0: number, x1: number, from: number, to: number, count: number, dark: string, lit: string, frame?: Paint): void {
  const at = (y: number): Point => [read(SHOULDER.map(([z, h]): Point => [h, z]), y), y];
  const sheet = (a: number, b: number, low: number, high: number, off: number, s: number): THREE.BufferGeometry => {
    const part = [at(low), ...SHOULDER.filter(([, y]) => y > low + 0.1 && y < high - 0.1), at(high)];
    const row = (x: number): Spot[] => part.map(([z, y]) => [x, y + off * 0.7, s * (z + off)]);
    return loft([row(a), row(b)].map((r) => (s > 0 ? r : r.reverse())), 0.5);
  };
  const drawing = slatting(x1 - x0, to - from, count, dark, lit);
  for (const s of [1, -1]) {
    if (frame) kit.add(frame, sheet(x0 - 0.28, x1 + 0.28, from - 0.22, to + 0.22, 0.05, s));
    kit.paste(drawing, sheet(x0, x1, from, to, 0.1, s));
  }
}

/** One of the big grilles on the sides: slats in a frame that is held by bolts. The paint of the side runs on over them. `open` is how much of it are gaps. */
export function grille(pen: SidePen, x0: number, x1: number, y0: number, y1: number, slats: number, open = 0.5): void {
  pen.seam(x0 - 0.45, x1 + 0.45, y0 - 0.3, y1 + 0.35, 'rgba(38, 42, 46, 0.2)', 0.09);
  const step = (y1 - y0) / slats;
  for (let i = 0; i < slats; i++) pen.fill(x0, x1, y0 + i * step, y0 + (i + open) * step, '#282d33');
  pen.quiet(x0, x1, y0, y1);
  for (const x of [x0 - 0.24, x1 + 0.24]) for (const t of [0.04, 0.36, 0.67, 0.97]) pen.disc(x, y0 + (y1 - y0) * t, 0.08, '#4c4a45');
}

/** The covers over the engine, which lie side by side on the deck between clamps. */
export function covers(kit: Car, coat: Paint, ...spans: Point[]): void {
  const half = 7.4;
  for (const [x0, x1] of spans) {
    kit.add(coat, plate(x0, x1, half, 0.14));
    kit.add(M.grille, plate(x1 + 0.08, x1 + 0.3, half - 0.15, 0.2));
    for (const z of [half + 0.05, -half - 0.05]) for (const x of [x0 + 0.5, x1 - 0.5]) kit.add(M.steel, box(0.3, 0.22, 0.4, x, deckAt(z) + 0.1, z));
  }
}

/** A low lid on the deck. */
export const lid = (x0: number, x1: number, half: number): THREE.BufferGeometry => plate(x0, x1, half, 0.3);

/** A pair of outlets that lean outwards, each a square pipe that is cut off, on a plate over the engine. Those that are black with soot have `cheeks` of bare iron. */
export function outlets(kit: Car, x: number, cheeks?: Paint): void {
  kit.add(M.black, box(7.4, 0.4, 2.4, x + 1.1, 29.3, 0));
  for (const s of [1, -1]) {
    const lean = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateX(-s * 0.68).translate(x, 30.05, s * 0.8);
    kit.add(cheeks ? M.grille : paint('#a07c55'), lean(box(2.15, 0.74, 1.2)));
    kit.add(HOLE, lean(box(2.15, 0.74, 0.08, 0, 0, s * 0.63)));
    if (cheeks) for (const end of [-1.08, 1.08]) kit.add(cheeks, lean(box(0.06, 0.74, 1.2, end, 0, 0)));
  }
}

/** The silencer in front of the outlets at x: a flat tub with round ends, wider and higher towards the cab, that stands clear of the deck on a foot. */
export function tub(kit: Car, x: number, long: number): void {
  const coat = paint('#4f4a48');
  const rings = [[0, 0.001, 30.1], [0.02, 0.45, 30.2], [0.05, 0.85, 30.32], [0.13, 1.2, 30.42], [0.27, 1.4, 30.5], [0.55, 1.58, 30.6], [0.78, 1.6, 30.62], [0.89, 1.42, 30.6], [0.955, 1.08, 30.55], [0.99, 0.6, 30.45], [1, 0.001, 30.3]];
  kit.add(coat, loft(rings.map(([t, w, y]) =>
    whole([[0.001, 29.68], [w * 0.86, 29.68], [w, 29.86], [w, y - 0.32], [w * 0.88, y - 0.1], [w * 0.55, y], [0, y]]).map(([z, high]): Spot => [x + 0.45 + t * (long - 0.45), high, z])), 0.5));
  kit.add(coat, box(long * 0.5, 0.7, 1.7, x + long * 0.42, 29.4, 0));
}

/** A pipe on short posts along the ridge. */
export const ridge = (kit: Car, x0: number, x1: number, posts: number[]): Car =>
  kit.add(M.steel, bar([x0, 29.5, 0.2], [x1, 29.5, 0.2], 0.16), ...posts.map((x) => box(0.4, 0.5, 0.4, x, 29.42, 0.2)));

/** Height of the shutters over the fans of a DF11 while they are shut, z off the middle. */
const shut = (z: number): number => 29.5 - 0.55 * (z / 6.4) ** 2;

/**
 * One of the two big fans of a DF11 in its frame. Four rows of shutters lie over each quarter of it: shut like a sheet, or turned
 * up by an angle that depends on how much air is let through.
 */
export function cooler(kit: Car, coat: Paint, x: number, slat: Paint, open: number): void {
  const [long, half] = [10.4, 6.5];
  if (open) {
    const pen = new FacePen(long / 2, -half, half, 14);
    pen.fill(-long / 2, long / 2, -half, half, '#464a4b');
    pen.disc(0, 0, 5, '#2f3131');
    for (let i = 0; i < 8; i++) {
      const at = (d: number, t: number): Point => [d * Math.cos(t), d * Math.sin(t)];
      const from = (i * Math.PI) / 4;
      pen.poly([at(1, from), at(4.75, from + 0.1), at(4.75, from + 0.5), at(1, from + 0.55)], '#6d7172');
    }
    pen.disc(0, 0, 1.1, '#8b9091');
    kit.paste(pen.canvas, new THREE.PlaneGeometry(long, half * 2).rotateX(-Math.PI / 2).translate(x, 28.5, 0));
  }
  const arc = whole([[half, 27.8], ...[1, 0.75, 0.5, 0.25, 0].map((t): Point => [t * half, shut(t * half) - 0.06])]);
  kit.add(coat, ...[-0.5, 0, 0.5].map((t) => prism(arc, x + t * long - 0.15, x + t * long + 0.15)), box(long, 0.7, 0.36, x, 29.1, 0));
  for (const s of [1, -1]) {
    kit.add(coat, box(long + 0.3, 1.1, 0.28, x, 28.35, s * half));
    for (const at of [-0.36, 0.14]) kit.add(M.steel, grip(x + at * long, 28.88, s * half));
    for (const t of [-1, 1]) for (let i = 0; i < 4; i++) {
      const z = 0.95 + i * 1.5;
      const shutter = box(4.8, 0.09, 1.44, 0, 0, 0).rotateX(s * (open + Math.atan(0.027 * z)));
      kit.add(slat, shutter.translate(x + (t * long) / 4, shut(z), s * z));
    }
  }
}

/** How long the slats of the resistors are up the shoulder, from the gutter to the lid. */
export const SLOPE = 6.2;

/** The section of the lid over the resistors, a low gable that is cut off at its edges. */
const LID: Point[] = [[6.3, 28.78], [6.3, 29.04], [4.1, 29.7], [2.2, 30.2], [0, 30.42]];

/** Where the resistors turn the power of the braking wheels into heat: slats up both shoulders between ribs, and the lid. */
export function resistors(kit: Car, coat: Paint, x0: number, x1: number, slats: HTMLCanvasElement, frame: Paint, ribs: number[]): void {
  const arc: Point[] = [[10.33, 23.3], [10.27, 24.2], [10.04, 25.15], [9.6, 26.05], [9, 26.85], [8.3, 27.58], [7.6, 28.2]];
  const row = (x: number, s: number): Spot[] => arc.map(([z, y]) => [x, y + 0.08, s * (z + 0.14)]);
  for (const s of [1, -1]) {
    const sheet = loft([row(x0 + 0.25, s), row(x1 - 0.25, s)].map((r) => (s > 0 ? r : r.reverse())), 0.5);
    // on the left the sheet runs down from the lid
    const uv = sheet.attributes.uv;
    if (s < 0) for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    kit.paste(slats, sheet);
  }
  const rib = [...arc.map(([z, y]): Point => [z + 0.22, y + 0.12]), ...[...arc].reverse()];
  for (const x of ribs) kit.add(frame, prism(rib, x, x + 0.25), prism(rib.map(([z, y]): Point => [-z, y]).reverse(), x, x + 0.25));
  kit.add(coat, prism(whole([[7.7, 28], [7.7, 28.3], [6.1, 28.7], [6.1, 28.95]]), x0, x1), prism(whole(LID), x0, x1));
}

/** A sheet that slopes from the lid down to the deck, where it is `half` wide to either side. */
export function slope(from: number, to: number, half: number): THREE.BufferGeometry {
  const ridge = LID.slice(2);
  const [[edge]] = ridge;
  const top = whole([[edge, 28.4], ...ridge]).map(([z, y]): Spot => [from, y, z]);
  const foot = whole([[half, 28.4], ...ridge.map(([z]): Point => [(z * half) / edge, deckAt((z * half) / edge) + 0.02])]).map(([z, y]): Spot => [to, y, z]);
  return loft(from < to ? [top, foot] : [foot, top], 0.12);
}

/** The handles by which the parts of the roof are lifted off, at (x, z) and on the other side. */
export function handles(kit: Car, onDeck: Point[], onLid: Point[]): void {
  for (const s of [1, -1]) {
    kit.add(M.steel, ...onDeck.map(([x, z]) => grip(x, deckAt(z) + (z < 3 ? 0.12 : -0.02), s * z)), ...onLid.map(([x, z]) => grip(x, read([...LID].reverse(), z) - 0.02, s * z)));
  }
}

/**
 * What hangs from the floor over a truck whose middle is at x: the bracket to lift the engine by, that of the damper against yawing,
 * and the inner sand box with its pipe, which would swing too far if it went round curves with the truck. `e` is the way to the cab.
 */
export function hangers(kit: Car, coat: Paint, x: number, e: 1 | -1, hopper = false): void {
  for (const s of [1, -1]) {
    const plate = (line: Point[], a0: number, a1: number): THREE.BufferGeometry => slabUp(line.map(([v, h]): Point => [x + e * v, h]), (a1 - a0) / 2, (s * (a0 + a1)) / 2);
    kit.add(coat, plate([[2.3, 7.6], [-2.7, 7.6], [-2.7, 6.95], [-1.2, 5.25], [1.6, 5.25], [2.4, 6.9]], 8.9, 9.85));
    kit.add(coat, plate([[1.17, 5.3], [-1.27, 5.3], [-0.63, 4.39], [-0.66, 3.96], [0.43, 3.96], [0.47, 4.32]], 9.3, 9.6), rod(0.55, 0.8, 'y', x - e * 0.1, 4.65, s * 9.45, 14));
    kit.add(coat, rod(0.58, 0.14, 'z', x, 6.6, s * 9.9, 20)).add(HOLE, rod(0.42, 0.04, 'z', x, 6.6, s * 10, 18));
    kit.add(coat, plate([[-8.62, 7.6], [-10.74, 7.6], [-10.79, 5.82], [-9.79, 5.84], [-8.68, 6.94]], 9.35, 9.75));
    if (hopper) {
      const at = (v: number, h: number, a: number): Spot => [x + e * v, h, s * a];
      kit.add(coat, plate([[-18.1, 5.3], [-18.1, 4.05], [-18.85, 3.1], [-19.75, 3.1], [-20.5, 4.05], [-20.5, 5.3]], 7, 8.8), rod(0.55, 0.3, 'y', ...at(-19.3, 5.45, 7.9), 14), ...[-18.5, -20.1].map((v) => box(0.24, 2.4, 0.3, ...at(v, 6.4, 7.2))));
      kit.add(M.bogie, ...pipe(0.28, at(-19.3, 3.2, 7.9), at(-19, 2.2, 7.6), at(-16.6, 1.05, 5.7), at(-16, 0.7, 5)));
    } else sandbox(kit, coat, x - e * 19.05, 2.2, s, x - e * 16);
  }
}

/** Signs over a truck: where the engine may be lifted by a chain, and where by a jack. */
export function hoisting(pen: SidePen, chain: number, jack: number, color: string): void {
  for (let i = 0; i < 3; i++) pen.round(chain - 0.11, chain + 0.11, 7.86 + i * 0.28, 8.1 + i * 0.28, 0.1, color);
  for (const [half, y0, y1] of [[0.22, 7.84, 7.92], [0.16, 7.92, 8.32], [0.08, 8.32, 8.48]]) pen.fill(jack - half, jack + half, y0, y1, color);
  pen.fill(jack - 0.07, jack + 0.07, 7.98, 8.16, '#4a6350');
  for (const x of [chain, jack]) pen.quiet(x - 0.4, x + 0.4, 7.7, 8.85);
}

/** A square sand box with a lid, whose middle is at x, on two straps under the floor, and the pipe from its funnel to the wheel at `to`. */
export function sandbox(kit: Car, coat: Paint, x: number, long: number, s: number, to: number): void {
  const at = (t: number, h: number, a: number): Spot => [x + (to - x) * t, h, s * a];
  kit.add(coat, ...[-0.36, 0.36].map((t) => box(0.24, 3, 0.3, x + t * long, 6.1, s * 7.2)));
  kit.add(coat, box(long, 1.24, 1.85, x, 4.04, s * 7.9), box(long + 0.16, 0.12, 2, x, 4.7, s * 7.9), rod(0.6, 0.2, 'y', x, 4.86, s * 7.9, 14), rod(0.28, 0.7, 'y', x, 3.08, s * 7.9, 10, 0.7));
  kit.add(M.bogie, ...pipe(0.22, at(0, 2.8, 7.9), at(0.3, 2.3, 7.7), at(0.87, 1.3, 5.9), at(1, 0.7, 5)));
}

/** The steps under the door of a cab, whose middle is at x: two treads between cheeks. */
export function steps(kit: Car, coat: Paint, x: number, s: number): void {
  const cheek: Point[] = [[9.65, 2.9], [9.5, 3.05], [9.12, 3.25], [9, 3.45], [9, 5.75], [7.6, 5.75], [7.6, 2.9]];
  kit.add(coat, box(2.55, 0.14, 1.9, x, 5.79, s * 8.55), box(2.45, 0.14, 2.13, x, 2.85, s * 8.67));
  for (const side of [-1.15, 1.15]) kit.add(coat, prism(s > 0 ? cheek : cheek.map(([z, y]): Point => [-z, y]).reverse(), x + side - 0.06, x + side + 0.06));
}

/** The fuel tank between the trucks, with batteries behind doors along its sides. */
export interface Tank {
  coat: string;
  long: number;
  /** Heights of its foot, of both edges of its sides, and of the top of its lid. */
  foot: number;
  low: number;
  high: number;
  top: number;
  /** Along its side, as parts of the length: the doors, the gauge and a hole with a lid; and how high above its edge the last two are. */
  doors: Point[];
  gauge: Point;
  hole: Point;
  /** What closes the hole. */
  lid: string;
  /** Whether the gauge is a dial or two tubes behind glass, and whether something is written on the doors. */
  dial: boolean;
  words: boolean;
}

/** One side of such a tank, whose middle is at x. */
export function tank(kit: Car, { coat, long, foot, low, high, top, doors, gauge, hole, lid, dial, words }: Tank, x: number, s: number): void {
  const pen = new FacePen(long / 2, low, high, 16);
  const [dark, pale] = [shade(coat, 0.5), '#dfe0da'];
  pen.fill(-long / 2, long / 2, low, high, coat);
  const at = (t: number): number => (t - 0.5) * long;
  const door = high - 0.1;
  for (const [a, b] of doors) {
    const mid = at((a + b) / 2);
    pen.seam(at(a), at(b), low + 0.05, door, dark, 0.13);
    pen.seam(at(a) + 0.35, at(b) - 0.35, low + 0.4, door - 0.35, shade(coat, 0.8), 0.1);
    pen.fill(mid - 0.11, mid + 0.11, door - 0.62, door - 0.08, '#b13a30');
    if (words) for (const y of [2.1, 2.32, 2.54]) pen.stripe(mid - 0.36, mid + 0.36, low + y, low + y + 0.12, pale);
  }
  const [level, across] = [low + gauge[1], at(gauge[0])];
  if (dial) {
    pen.disc(across, level, 0.7, dark);
    pen.disc(across, level, 0.53, '#d5d5cd');
    pen.line([[across, level], [across + 0.25, level + 0.3]], 0.08, dark);
  } else for (const [d, y] of [[-0.3, 1.05], [0.3, 2.6]]) {
    pen.fill(across + d - 0.24, across + d + 0.24, low + y - 1.05, low + y + 1.05, pale);
    pen.fill(across + d - 0.12, across + d + 0.12, low + y - 0.9, low + y + 0.9, dark);
  }
  pen.disc(at(hole[0]), low + hole[1], 0.6, dark);
  pen.disc(at(hole[0]), low + hole[1], 0.48, lid);
  const board = new THREE.PlaneGeometry(long, high - low);
  if (s < 0) board.rotateY(Math.PI);
  kit.paste(pen.canvas, board.translate(x, (low + high) / 2, s * 10));
  const half: Point[] = [[7.4, foot], [9.95, low], [9.95, high], [0, high], [0, foot]];
  kit.add(paint(coat), prism(s > 0 ? half : half.map(([z, y]): Point => [-z, y]).reverse(), x - long / 2, x + long / 2), box(long + 0.2, top - high + 0.05, 0.3, x, (top + high - 0.05) / 2, s * 9.95));
}

/** A tank for air across the engine at x, from near its middle to a domed end on one side, in two straps. */
export function airTank(kit: Car, coat: Paint, x: number, y: number, r: number, s: number): void {
  const part = (a0: number, a1: number, r0: number, r1: number): THREE.BufferGeometry => rod(s > 0 ? r0 : r1, a1 - a0, 'z', x, y, (s * (a0 + a1)) / 2, 22, s > 0 ? r1 : r0);
  kit.add(coat, ...[3.4, 7.4].map((a) => box(0.6, 1.4, 0.6, x, y + r + 0.45, s * a)));
  kit.add(coat, part(2, 8.9, r, r), part(8.9, 9.35, r, r * 0.88), part(9.35, 9.62, r * 0.88, r * 0.55), part(9.6, 9.72, 0.72, 0.72));
}
