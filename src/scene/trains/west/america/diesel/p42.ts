import * as THREE from 'three';
import type { Livery } from '../../../../../data/trains';
import { bar, box, pipe, rod } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { GLASS, over } from '../../../bullet';
import { type Car, FacePen, M, type Outline, laidOn, oval, rounded, slabUp, tapered } from '../../../kit';
import { type Rib, type Shell, type Spot, buildShell } from '../../kit/shell';
import { knuckle } from '../knuckle';
import { LENGTH, coatOf, flank } from './p42-paint';
import { tanks } from './p42-truck';

/**
 * The P42 that has pulled the long-distance trains of America since the nineties. Its body is one stiff box of flat panels, with a nose that is folded
 * like paper. The nose is where photographs of the numbers 39, 88, 9, 6 and 41 agree, the sides follow 41 taken square on, the rear end follows 95.
 * `d` is a distance back from the tip of the nose, `a` one to the right of the middle, and `h` a height above the rails.
 */

const X = (d: number): number => LENGTH / 2 - d;
const DARK = paint('#40464a');
const PALE = paint('#d3d5cf');

// ---------------------------------------------------------------------------
// The body

const mix = (from: Spot, to: Spot, t: number): Spot => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t];

/** Half of the roof, and how far back each of its points is where the slope in front has rounded over into it. */
const ROOF: Outline = [[8.05, 25.75], [7, 26.25], [5.3, 26.8], [3.6, 27.15], [1.8, 27.37], [0, 27.45]];
const BEHIND = [10.4, 11, 12, 12.9, 13.3, 13.5];
/** How far out these points are, as parts of the way to the edge. Those on the slope are placed in the same way. */
const PARTS = ROOF.map(([a]) => a / 8.48);
/** Where the edges of the slope end, high up beside the windscreens. */
const EDGE = 7.8;

/** The edge between the upright front and the slope with the windscreens, and where that slope begins to round over. */
const foot = (a: number): Spot => [a, 13.38 + 0.205 * a, 0.1 + 0.25 * a];
function head(a: number): Spot {
  const h = 24.4 + 1.07 * (a / EDGE) ** 8;
  return [a, h, 0.1 + 0.69 * (h - 13.38) + 0.0135 * a * a];
}
/** The slope from its edge to its middle, the way `t` up from its foot, where it is so wide. */
const slope = (wide: number, t: number): Spot[] => [1, ...PARTS].map((part) => mix(foot(wide * part), head(EDGE * part), t));
const rolled = (t: number): Spot[] =>
  ROOF.map(([a, h], i) => {
    const [from, to]: Spot[] = [head(EDGE * PARTS[i]), [a, h, BEHIND[i]]];
    const corner: Spot = [(from[0] + a) / 2, h, 9.8];
    return mix(mix(from, corner, t), mix(corner, to, t), t);
  });

/** The lower half of a rib: the middle of the floor, the foot of the flank, and the crease where that meets the panel above it. */
const wall = (out: number, back: number, crease: Spot): Spot[] => [[0, 7.3, back], [out - 0.1, 7.3, back], [out, 7.55, back], crease];
/** How high that crease is along the nose. */
const CREASE: Outline = [[2.6, 15.4], [4.4, 16.95], [6.56, 18.6], [8.36, 20.1]];

const LAST_FOLD = wall(9.525, 9.8, [9.43, 21.2, 9.8]);
const NOSE: Rib[] = [
  // two ribs close together keep the fold down the middle of the front crisp
  ...[0, 0.08].map((a): Rib => [...wall(a + (a && 0.1), 0.1 + 0.25 * a, [a, 12.9, 0.1 + 0.25 * a]), ...slope(a, 0)].map(([out, up, back]): Spot => [a ? out : 0, up, back])),
  [...wall(6.6, 1.75, [6.6, 14.3, 1.75]), ...slope(6.6, 0)],
  [...wall(7.3, 2.12, [7.3, 14.75, 2.12]), ...slope(7.3, 0.025)],
  ...CREASE.map(([d, h], i): Rib => {
    const out = 7.72 + 0.25 * (d - 2.57);
    return [...wall(out, d, [out, h, d]), ...slope(7.72, [0.072, 0.304, 0.582, 0.814][i])];
  }),
  [...LAST_FOLD, ...slope(7.72, 1)],
  ...[0.3, 0.6, 1].map((t): Rib => [...LAST_FOLD, head(EDGE), ...rolled(t)]),
];

/** A section behind the nose, with its flank at one distance and its roof at others. */
const section = (d: number, roof: (a: number) => number): Rib => [...wall(9.525, d, [9.525, 20.84, d]), [8.48, 25.2, d], ...ROOF.map(([a, h]): Spot => [a, h, roof(a)])];

/** The rear end wall is folded down the middle like the front, but not so deep, and its corners are round. */
const REAR = 130.1;
const FOLD = 0.23;
const TAIL: Rib[] = [
  section(127.1, (a) => REAR - 0.7 - FOLD * a),
  [...wall(9.42, 127.5, [9.42, 20.86, 127.5]), [8.35, 25.17, 127.6], ...ROOF.map(([a, h]): Spot => [a * 0.99, h - 0.02, REAR - 0.35 - FOLD * a])],
  [...wall(9.15, 127.82, [9.15, 20.87, 127.82]), [8.08, 25.12, 127.95], ...ROOF.map(([a, h]): Spot => [a * 0.96, h - 0.06, REAR - 0.12 - FOLD * a])],
  ...[1, 0].map((side): Rib => ([[0, 7.3], [8.6, 7.3], [8.7, 7.55], [8.7, 20.88], [7.7, 25], ...ROOF.map(([a, h]) => [a * 0.92, h - 0.15] as const)] as Outline).map(([a, h]): Spot => [a * side, h, REAR - FOLD * a * side])),
];

const RIBS: Rib[] = [...NOSE, section(10.7, () => 14.5), ...TAIL];

// ---------------------------------------------------------------------------
// The front

const flipped = (outline: Outline): [number, number][] => [...outline].reverse().map(([a, h]) => [-a, h]);
const SCREEN: Outline = [[0.58, 21.68], [7.23, 21.63], [7.28, 24.4], [0.52, 24.35]];

function front(kit: Car, shell: Shell, livery: Livery): void {
  const seam = paint('#5b6064', 'bare');
  for (const s of [1, -1] as const) {
    const turned = (outline: Outline): Outline => (s > 0 ? outline : flipped(outline));
    const glass = turned(SCREEN);
    kit.add(GLASS, over(shell.onFront(glass), 0.02));
    kit.add(paint('#33393c'), over(shell.seam('front', [...glass, glass[0]], 1, 0.36), 0.08));
    // the lamps for the ditch, and red ones on the slope
    kit.add(DARK, over(shell.onFront(oval(s * 5.24, 12.67, 0.8, 0.8, 22)), 0.04), shell.onFront(oval(s * 4.84, 15.14, 0.64, 0.54, 20)));
    kit.add(PALE, over(shell.onFront(oval(s * 5.24, 12.67, 0.56, 0.56, 18)), 0.1));
    kit.lens('head', over(shell.onFront(oval(s * 5.24, 12.67, 0.47, 0.47, 16)), 0.18));
    kit.lens('tail', over(shell.onFront(oval(s * 4.84, 15.14, 0.42, 0.36, 16)), 0.07));
    // openings with sockets for the cables that tie two engines together, and one with a hose
    kit.add(DARK, shell.onFront(rounded(s * 5.25 - 1.2, s * 5.25 + 1.2, 9.43, 11.36, 0.25)), shell.onFront(rounded(s * 6.09 - 0.54, s * 6.09 + 0.54, 7.5, 8.95, 0.2)));
    kit.add(paint('#4078a8'), over(shell.onFront(oval(s * 5.8, 10.3, 0.46, 0.5, 16))));
    kit.add(paint('#6d7374'), over(shell.onFront(oval(s * 4.72, 10.3, 0.46, 0.5, 16))));
    kit.add(seam, shell.seam('front', turned([[5.43, 17.5], [7.02, 17.5], [6.95, 19.3], [5.43, 19.3], [5.43, 17.5]]), 1, 0.09));
    wiper(kit, shell, s);
    mirror(kit, s);
  }
  // the two big lamps behind one glass
  kit.add(DARK, shell.onFront(rounded(-1.85, 1.85, 14.2, 16.08, 0.8)));
  for (const a of [0.92, -0.92]) {
    kit.add(paint('#8d9392'), over(shell.onFront(oval(a, 15.14, 0.72, 0.6, 20))));
    kit.lens('head', over(shell.onFront(oval(a, 15.14, 0.54, 0.45, 18)), 0.12));
  }
  kit.add(DARK, shell.onFront([[-2.5, 7.42], [2.5, 7.42], [2.35, 8.33], [-2.35, 8.33]]));

  board(kit, shell, livery);
}

/** The board with the number, which is let into the slope and bent with it. */
function board(kit: Car, shell: Shell, { number }: Livery): void {
  const [half, low, high] = [2.2, 19.28, 20.74];
  kit.add(DARK, shell.onFront(rounded(-half - 0.18, half + 0.18, low - 0.16, high + 0.16, 0.1)));
  // as tall as it is on the slope
  const tall = (high - low) * Math.hypot(1, 0.69);
  const pen = new FacePen(half, 0, tall, 32);
  pen.fill(-half, half, 0, tall, '#46596a');
  pen.text(`${number ?? ''}`, 0, tall / 2 - 0.03, 1.5, '#e4e6e0', undefined, 'latin');
  const plane = new THREE.PlaneGeometry(2 * half, high - low, 4, 1);
  const { position } = plane.attributes;
  for (let i = 0; i < position.count; i++) {
    const a = position.getX(i);
    const p = shell.spot('front', Math.abs(a), (low + high) / 2 + position.getY(i), 1, 0.24);
    position.setXYZ(i, p.x, p.y, -Math.sign(a) * p.z);
  }
  plane.computeVertexNormals();
  kit.paste(pen.canvas, plane);
}

function wiper(kit: Car, shell: Shell, s: 1 | -1): void {
  const at = (a: number, h: number, out: number): [number, number, number] => {
    const p = shell.spot('front', a, h, 1, out);
    return [p.x, p.y, s * -p.z];
  };
  kit.add(M.steel, bar(at(5.22, 20.6, 0.05), at(6.3, 21.9, 0.3), 0.13), bar(at(6.3, 21.9, 0.3), at(6.75, 23.6, 0.2), 0.1), box(0.45, 0.4, 0.45, ...at(5.22, 20.6, 0.05)));
}

/** A mirror beside the front window of the cab. */
function mirror(kit: Car, s: 1 | -1): void {
  kit.add(PALE, box(0.18, 3, 0.86).rotateY(-0.6 * s).rotateX(-0.23 * s).translate(X(10.56), 22.9, s * 9.42));
  for (const [h, a] of [[21.7, 9.35], [24, 8.8]]) kit.add(M.steel, box(0.22, 0.2, 0.9, X(10.6), h, s * a));
}

// ---------------------------------------------------------------------------
// The rear end

function behind(kit: Car, livery: Livery): void {
  const lay = (outline: Outline, out = 0.08): THREE.BufferGeometry => {
    const g = laidOn((a, h) => [X(REAR) + FOLD * Math.abs(a) - out, h, a], outline);
    g.computeVertexNormals();
    return g;
  };
  const slab = (d: number, wide: number, y0: number, y1: number): THREE.BufferGeometry => box(1, y1 - y0, wide, X(d) + 0.5, (y0 + y1) / 2, 0);
  const { body, letters } = coatOf(livery);
  // boards over the door and under the roof, the door itself, and its sill
  kit.add(DARK, slab(130.12, 6.7, 20.95, 22.95), slab(130.12, 6.7, 25.6, 26.6), slab(130.14, 3.5, 9.7, 20.4), slab(130.32, 6.4, 9.2, 10));
  kit.add(paint(body), slab(130.22, 3, 10, 20.1));
  kit.add(GLASS, slab(130.28, 1.7, 15.4, 18.9));
  kit.add(DARK, slab(130.13, 3.1, 23.1, 24.66), lay([[-1.75, 7.36], [1.75, 7.36], [1.75, 8.95], [-1.75, 8.95]]));
  for (const s of [1, -1]) {
    const part = (a0: number, a1: number, y0: number, y1: number, r = 0.15): Outline => rounded(Math.min(s * a0, s * a1), Math.max(s * a0, s * a1), y0, y1, r);
    kit.lens('rear-head', rod(0.6, 0.2, 'x', X(130.16), 23.86, s * 0.72, 18));
    kit.add(DARK, lay(part(5.57, 6.9, 23.23, 24.58)), lay(part(6.83, 8.15, 17.86, 20.5)), lay(part(4.18, 7.3, 7.36, 8.97)));
    kit.add(GLASS, lay(part(6.95, 8.03, 18, 20.36), 0.13));
    kit.lens('rear-tail', rod(0.5, 0.3, 'x', X(REAR) + FOLD * 6.25 - 0.12, 23.9, s * 6.25, 16));
    // a rail for whoever stands on the step below
    kit.add(M.bright, ...pipe([[128.6, 7.2, 7.4], [129, 7.3, 6.5], [128.9, 8.2, 5.2], [127.2, 8.2, 4.4]].map(([d, a, h]) => [X(d), h, s * a] as const), 0.2));
  }
  const [w, tall] = [2.4, 1.4];
  for (const s of [1, -1]) {
    kit.sign(w, tall, (pen) => {
      pen.fill(-w / 2, w / 2, 0, tall, body);
      pen.text(`${livery.number ?? ''}`, 0, tall / 2, 1.45, letters, undefined, 'latin');
    }, (board) => board.rotateY(Math.PI + s * Math.atan(FOLD)).translate(X(REAR) + FOLD * 6.2 - 0.1, 21.95, s * 6.2));
  }
}

// ---------------------------------------------------------------------------
// The roof

function roof(kit: Car, livery: Livery): void {
  const { roof: colour } = coatOf(livery);
  const [coat, vent, black] = [paint(colour), paint('#5c6162'), paint('#3f4344', 'bare')];
  // hoops that the engine is lifted by, and aerials on a plate behind them
  for (const s of [1, -1]) kit.add(DARK, ...pipe([[13.1, 26.9], [13.6, 27.55], [15.9, 27.55], [16.4, 26.9]].map(([d, h]) => [X(d), h, s * 3.9] as const), 0.2));
  kit.add(PALE, box(3, 0.5, 2.3, X(20.1), 27.5, 0));
  kit.add(coat, rod(0.18, 0.7, 'y', X(17.7), 27.65, 0.6, 8));
  for (const [d, a] of [[19.6, 0.5], [20.4, -0.5]]) kit.add(PALE, rod(0.32, 0.4, 'y', X(d), 27.9, a, 10, 0.2));

  // in the well: the five bells of the horn, and a white dome
  kit.add(vent, box(2.4, 0.5, 4.4, X(51.3), 27.35, 0.6));
  for (const [i, a] of [2.5, 1.6, 0.7, -0.2, -1.1].entries()) {
    const long = 1.5 + 0.25 * i;
    kit.add(vent, rod(0.12, long, 'x', X(51.3) + 0.2, 27.75, a, 8, 0.36), rod(0.3, 0.3, 'x', X(51.3) + 0.2 - long / 2, 27.75, a, 10));
  }
  kit.add(PALE, rod(0.95, 0.55, 'y', X(49.4), 27.25, -3.1, 16), rod(0.95, 0.4, 'y', X(49.4), 27.72, -3.1, 16, 0.45));

  // the exhaust, which flares upwards, and the big fan in its low frame with a hood behind
  const plate = (d0: number, d1: number, half: number, cut = 0): [number, number][] => [[X(d0), cut - half], [X(d0 + cut), -half], [X(d1 - cut), -half], [X(d1), cut - half], [X(d1), half - cut], [X(d1 - cut), half], [X(d0 + cut), half], [X(d0), half - cut]];
  kit.add(vent, tapered(plate(82.6, 88.3, 4.5, 0.01), plate(81.6, 89, 4.8, 0.01), 26.5, 28.05));
  kit.add(black, box(6.2, 0.1, 8.6, X(85.3), 28.03, 0));
  kit.add(coat, tapered(plate(104.2, 120.4, 6.6, 2.6), plate(105, 119.2, 5.9, 2.6), 26, 27.75));
  kit.add(vent, rod(5.8, 0.3, 'y', X(111.6), 27.75, 0, 32));
  kit.add(black, rod(5.35, 0.1, 'y', X(111.6), 27.92, 0, 32));
  for (let i = 0; i < 4; i++) kit.add(vent, box(11, 0.16, 0.22).rotateY((i * Math.PI) / 4).translate(X(111.6), 27.97, 0));
  kit.add(vent, rod(1.1, 0.2, 'y', X(111.6), 28.02, 0, 16));
}

// ---------------------------------------------------------------------------
// What hangs below

/** An upright sheet of steel. Its outline is given by how far along it and how high, from the place (d, a) on, and it runs (back, outwards). */
function sheet([d, a]: readonly [number, number], [back, out]: readonly [number, number], s: number, outline: Outline): THREE.BufferGeometry {
  return slabUp(outline, 0.12).rotateY(Math.atan2(-s * out, -back)).translate(X(d), 0, s * a);
}

function below(kit: Car, livery: Livery): void {
  const { low } = coatOf(livery);
  const [skirt, plough] = [paint(low), paint('#5a5c5b')];
  const reach = 66.3;
  knuckle(kit, reach, 1, 7.45);
  knuckle(kit, -reach, -1, 7.45);
  // it is dark behind the couplers
  kit.add(M.black, box(0.3, 5.8, 9, X(3.2), 4.5, 0), box(0.3, 3.6, 7, X(126.8), 5.6, 0));
  for (const s of [1, -1]) {
    kit.add(skirt, sheet([2.5, 7.45], [1, 0.25], s, [[0, 7.4], [0, 2.6], [3.4, 2.65], [7.4, 3.75], [7.4, 7.4]]));
    kit.add(plough, sheet([0.45, 0], [0.2, 1], s, [[0, 0.8], [5.5, 0.8], [6.4, 1.15], [7.4, 2.35], [8.35, 4], [8.05, 6.3], [3.26, 5.36], [3.16, 3.2], [0, 3.2]]));
    kit.add(DARK, box(2.3, 3.2, 0.5, X(2.6), 5.85, s * 5.6), box(1.4, 1.2, 0.5, X(1.7), 2.4, s * 2.6), box(0.5, 5, 0.5, X(2.6), 4.9, s * 2.8));
    // rails to hold on to, and a hose that hangs over the plough
    kit.add(M.bright, ...pipe([[2.2, 7.7, 7.35], [1.7, 7.7, 6.95], [1.35, 5.9, 6.95], [1.8, 5.9, 7.35]].map(([d, a, h]) => [X(d), h, s * a] as const), 0.2));
    kit.add(M.bright, ...pipe([[1.75, 6.5, 5.7], [1.5, 6.4, 6.5], [0.95, 3.9, 6], [1.2, 3.8, 5.3]].map(([d, a, h]) => [X(d), h, s * a] as const), 0.17));
    kit.add(M.black, ...pipe([[1.8, 6, 8], [0.95, 5.7, 7.7], [0.6, 4.7, 6.9], [0.7, 3.6, 5.6], [1.3, 2.9, 4.4], [2.8, 2.6, 3.9]].map(([d, a, h]) => [X(d), h, s * a] as const), 0.26));
    // ladders below the doors, and the plate before the rear coupler
    for (const [d0, d1] of [[19.82, 22.77], [121.1, 123.9]]) {
      for (const d of [d0, d1]) kit.add(skirt, box(0.24, 4.6, 0.4, X(d), 5.2, s * 9.2));
      for (const h of [6.3, 4.6, 3.1]) kit.add(skirt, box(d1 - d0, 0.2, 0.9, X((d0 + d1) / 2), h, s * 9));
    }
    kit.add(skirt, box(0.3, 4.2, 5, X(127.2), 5.3, s * 6));
    // rails in the slots beside the doors
    for (const d of [18.7, 23.45]) kit.add(M.bright, ...pipe([[9.4, 10.3], [9.68, 10.6], [9.68, 20.7], [9.3, 21.9]].map(([a, h]) => [X(d), h, s * a] as const), 0.24));
    for (const d of [119.5, 124.98]) kit.add(M.bright, ...pipe([[9.4, 10.2], [9.68, 10.5], [9.68, 17.6], [9.4, 17.9]].map(([a, h]) => [X(d), h, s * a] as const), 0.24));
  }
  tanks(kit, X, low);
}

export const p42 = (livery: Livery): Car =>
  buildShell({
    length: LENGTH,
    ribs: RIBS,
    folds: [3, 4],
    side: (pen) => flank(pen, livery),
    floor: '#5f625f',
    end: coatOf(livery).body,
    fit(kit, shell) {
      front(kit, shell, livery);
      behind(kit, livery);
      roof(kit, livery);
      below(kit, livery);
    },
  });
