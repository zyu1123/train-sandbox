import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { SNUG, cells, madeUp } from '../../../drawing/makeup';

/**
 * The skin of a class 43, all of it one net of rows that run level round the
 * nose, from the crown down to the hem under the lamps. The side, the plan and
 * the section are those of British Rail's own diagram books; laid over four
 * photographs of 43002 and of one in service, no line is further off than its
 * own thickness. Distances `d` are from the tip backwards.
 */

export const LENGTH = 118.77;
/** Where the moulded cab ends and the steel body begins. */
export const JOINT = 20.84;
/** The lower edge of the body, and how far back the nose reaches down below it. */
export const FOOT = 7.55;
const ARCH = 13.08;
/** Where the drawing of a side, and that of the front, give way to the roof. */
export const GUTTER = 24.51;
export const HEM = 3.84;

/** One of the rows: its foremost point, half the width of the body there, over what length it bends round, and how square it does so. */
interface Level {
  y: number;
  tip: number;
  half: number;
  long: number;
  square?: number;
  /** Below the body it ends where the opening for the wheels begins. */
  arch?: number;
}

const LEVELS: Level[] = [
  { y: 25.88, tip: 18.47, half: 0, long: 2.37, square: 2.2 },
  { y: 25.8, tip: 17.55, half: 1.42, long: 3.29, square: 2.2 },
  { y: 25.54, tip: 16.15, half: 2.84, long: 4.69, square: 2.2 },
  { y: 25, tip: 14.19, half: 4.55, long: 6.65, square: 2.3 },
  { y: GUTTER, tip: 13.21, half: 5.74, long: 7.63, square: 2.45 },
  { y: 23.85, tip: 12.26, half: 6.86, long: 8.58, square: 2.65 },
  { y: 22.97, tip: 11.45, half: 8.07, long: 9.39, square: 2.85 },
  { y: 22.23, tip: 10.74, half: 8.68, long: 10.1 },
  { y: 21.62, tip: 10.1, half: 8.91, long: 10.74 },
  { y: 20.84, tip: 9.43, half: 8.95, long: 10.95 },
  { y: 16.28, tip: 5.14, half: 9.16, long: 11.15 },
  { y: 16.11, tip: 4.97, half: 9.16, long: 11.15 },
  { y: 12.9, tip: 2.27, half: 9.25, long: 10.85 },
  { y: 10.27, tip: 0, half: 9.17, long: 10.5 },
  { y: 9.46, tip: 0.74, half: 9.09, long: 10.45 },
  { y: 8.5, tip: 1.24, half: 8.97, long: 10.2 },
  { y: FOOT, tip: 1.93, half: 8.72, long: 9.6, arch: ARCH },
  { y: 6.76, tip: 2.6, half: 8.34, long: 9, arch: 11.9 },
  { y: 4.95, tip: 4.4, half: 7.2, long: 7.05, arch: 10.72 },
  { y: HEM, tip: 5.53, half: 6.49, long: 5.74, arch: 10.19 },
];
/** The rows between which the windscreen stands: it is flat, and so the nose, which is bowed, juts out before the foot of it. */
const SCREEN = [20.84, 16.28];

/** The columns on one half of the front, by the angle round the bend, and where those on the flank are between the last of them and the joint. */
const BEND = [0, 15, 30, 40, 50, 60].map((a) => (a * Math.PI) / 180);
const EDGE = 2;
const FLANK = [0.245, 0.4963, 0.75, 1];
/** The corners at the rear are cut off: how far before the end that begins, and what is left of the width there. */
const BEVEL = 1.3;
export const TAIL = 0.92;

type Place = readonly [d: number, a: number];

const power = (level: Level): number => level.square ?? 3.05;

function bent(level: Level, angle: number): Place {
  const to = 2 / power(level);
  return [level.tip + level.long * (1 - Math.cos(angle) ** to), level.half * Math.sin(angle) ** to];
}

/** Half the width of a row, so far behind the tip of the nose. */
function halfOf(level: Level, d: number): number {
  const n = power(level);
  const left = 1 - Math.min(Math.max(d - level.tip, 0) / level.long, 1);
  return level.half * (1 - left ** n) ** (1 / n);
}

/** One half of a row, from the middle of the front to the rear end of the car. */
function halfRow(level: Level): Place[] {
  const front = BEND.map((angle) => bent(level, angle));
  if (SCREEN.includes(level.y)) for (let i = 0; i < EDGE; i++) front[i] = [front[EDGE][0], front[i][1]];
  const [from] = front[front.length - 1];
  const arch = level.y === FOOT ? undefined : level.arch;
  const flank = FLANK.map((part, i): number => {
    if (arch === undefined) return from + (JOINT - from) * part;
    return i ? arch : (from + arch) / 2;
  });
  const rear: Place[] = arch === undefined ? [[LENGTH - BEVEL, level.half], [LENGTH, level.half * TAIL]] : [arch, arch].map((d) => [d, halfOf(level, d)]);
  return [...front, ...flank.map((d): Place => [d, halfOf(level, d)]), ...rear];
}

/** The level line at any height, between two of the rows. */
function levelAt(y: number): Level {
  const i = Math.max(1, LEVELS.findIndex((level) => level.y <= y));
  const [upper, lower] = [LEVELS[i - 1], LEVELS[i]];
  const t = (y - lower.y) / (upper.y - lower.y);
  const mix = (a: number, b: number): number => b + (a - b) * t;
  return { y, tip: mix(upper.tip, lower.tip), half: mix(upper.half, lower.half), long: mix(upper.long, lower.long), square: mix(power(upper), power(lower)) };
}

/** Half the width of the car at a height, so far behind the tip. */
export const flankAt = (d: number, y: number): number => halfOf(levelAt(y), d);

/** A place on the front, and which way it faces. */
export interface Set {
  at: THREE.Vector3;
  facing: THREE.Vector3;
}

/** The place on the nose that is `a` to the right of the middle at a height, or `out` before it. */
export function onNose(a: number, y: number, out = 0): Set {
  const point = (z: number, h: number): THREE.Vector3 => {
    const level = levelAt(h);
    const n = power(level);
    return new THREE.Vector3(LENGTH / 2 - level.tip - level.long * (1 - (1 - Math.min(Math.abs(z) / level.half, 1) ** n) ** (1 / n)), h, z);
  };
  const [across, up] = [point(a + 0.05, y).sub(point(a - 0.05, y)), point(a, y + 0.05).sub(point(a, y - 0.05))];
  const facing = up.cross(across).normalize();
  return { at: point(a, y).addScaledVector(facing, out), facing };
}

/** The same on the windscreen, which is flat. */
export function onScreen(a: number, y: number, out = 0): [number, number, number] {
  const [top, foot] = SCREEN;
  const [above, below] = SCREEN.map((at) => bent(LEVELS.find((level) => level.y === at)!, BEND[EDGE])[0]);
  const lean = Math.hypot(above - below, top - foot);
  const d = below + ((above - below) * (y - foot)) / (top - foot);
  return [LENGTH / 2 - d + (out * (top - foot)) / lean, y + (out * (above - below)) / lean, a];
}

/** The outline of the car's section: points (half width, height) from the foot up to the crown. */
export const SECTION: [number, number][] = LEVELS.filter(({ y }) => y >= FOOT).reverse().map(({ half, y }) => [half, y]);

/** The rim of the opening for the wheels, from the hem up to the foot of the body: points (d, half width, height). */
export const RIM: [number, number, number][] = LEVELS.filter(({ arch }) => arch).reverse().map((level) => [level.arch!, halfOf(level, level.arch!), level.y]);
/** The lower edge of the nose, seen from below, from the middle round to that opening. */
export const LOWEST: Place[] = halfRow(LEVELS[LEVELS.length - 1]).slice(0, BEND.length + 2);

type Cut = readonly [row0: number, row1: number, column0: number, column1: number];

/** One surface through rows of points, as a `loft` has them, cut up into parts for paint of different kinds, while the light runs on from one to the next. */
export function cutUp(rows: [number, number, number][][], cuts: readonly Cut[], crease: number): THREE.BufferGeometry[] {
  const across = rows[0].length;
  const index: number[] = [];
  for (let r = 1; r < rows.length; r++) {
    for (let c = 1; c < across; c++) {
      const at = r * across + c;
      index.push(at - across - 1, at - 1, at, at - across - 1, at, at - across);
    }
  }
  const whole = new THREE.BufferGeometry();
  whole.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3));
  whole.setIndex(index);
  const { position, normal } = toCreasedNormals(whole, crease).attributes;
  return cuts.map(([row0, row1, column0, column1]) => {
    const part = new THREE.BufferGeometry();
    const wide = 18 * (column1 - column0);
    for (const [name, { array }] of [['position', position], ['normal', normal]] as const) {
      const own = new Float32Array(wide * (row1 - row0));
      for (let r = row0; r < row1; r++) {
        const from = 18 * (r * (across - 1) + column0);
        own.set(array.slice(from, from + wide), (r - row0) * wide);
      }
      part.setAttribute(name, new THREE.BufferAttribute(own, 3));
    }
    return madeUp(part, { nets: [cells(0, row1 - row0, column1 - column0, [0, 1, 2, 5])], play: SNUG });
  });
}

/** The parts of the skin: what the drawing of the front goes on, those of either side, the roof of the cab and both halves of that behind it. */
export interface Skin {
  front: THREE.BufferGeometry;
  sides: Record<'1' | '-1', THREE.BufferGeometry[]>;
  dome: THREE.BufferGeometry;
  roof: THREE.BufferGeometry[];
}

export function skinOf(): Skin {
  const rows = LEVELS.map((level) => {
    const half = halfRow(level);
    const point = (s: 1 | -1) => ([d, a]: Place): [number, number, number] => [LENGTH / 2 - d, level.y, s * a];
    return [...half.slice(1).reverse().map(point(1)), ...half.map(point(-1))];
  });
  const [last, ends] = [rows.length - 1, rows[0].length - 1];
  const gutter = LEVELS.findIndex(({ y }) => y === GUTTER);
  const foot = LEVELS.findIndex(({ y }) => y === FOOT);
  // the front is drawn from the middle to the fifth column on either side, the opening for the wheels is by the eighth, and the joint by the tenth
  const [middle, corner, rim] = [ends / 2, 4, 7];
  const [front, right, below, left, under, dome, ...roof] = cutUp(rows, [
    [gutter, last, middle - corner, middle + corner],
    [gutter, foot, 0, middle - corner],
    [foot, last, middle - rim, middle - corner],
    [gutter, foot, middle + corner, ends],
    [foot, last, middle + corner, middle + rim],
    [0, gutter, 2, ends - 2],
    [0, gutter, 0, 2],
    [0, gutter, ends - 2, ends],
  ], 0.45);
  return { front, sides: { 1: [right, below], [-1]: [left, under] }, dome, roof };
}
