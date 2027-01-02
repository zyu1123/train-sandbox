import * as THREE from 'three';
import { COATS } from '../../../data/trains/hardseat';
import { type Assembly, box, rod, shade } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import type { Room } from '../cabs';
import { SIDES } from './engines';
import { type Car, type Hull, type Outline, cutOut } from '../kit';
import { type Person, person } from '../people';

/**
 * What there is behind the windows of a fast train: rows of two and three
 * seats that all face forwards, a lounge with a few wide ones behind the
 * driver, and the driver's own place under the windscreen. The walls follow
 * the hull from within, so that they fit a nose as well as a plain car.
 *
 * Distances along the car are from the tip of its front, like those of the hull.
 */

export interface Express {
  long: number;
  /** The openings in both sides, or in the right one if there are others on the left: points (d, y). */
  windows: readonly Outline[];
  left?: readonly Outline[];
  /** Rows of seats: where the first stands, how many there are, and how far from each other. In first class there are two on either side of the way. */
  rows: readonly { from: number; count: number; pitch: number; first?: true }[];
  /** What the seats and the walls across look like, if not like those of a CR400AF. */
  look?: Look;
  /** From where to where there is a bar, with its counter at the one end or the other. */
  bar?: { span: readonly [from: number, to: number]; counter: 'front' | 'rear' };
  /** From where to where there is a floor and a ceiling, and the walls right across with a door in them. */
  inside: readonly [from: number, to: number];
  walls: readonly number[];
  /** The wide seats, by where they stand, if there is a lounge. */
  lounge?: readonly number[];
  /** And the wall behind that, if it is not the first one. */
  loungeTo?: number;
}

/** The colours of a train inside: the cloth of its seats in second class and in first, what their backs are made of, and the walls with the doors. */
export interface Look {
  cloth: string;
  first?: string;
  shell?: string;
  wall?: string;
}

export const CABIN = { floor: 8.1, ceiling: 21.3, cushion: 10.9, back: 15.5, rack: 18.5 } as const;
const F = CABIN;
/** How far the lining is from the outside. */
const DEEP = 0.45;
/** The middles of the places across the car, and where the way between them is. */
const PLACES = [-7.95, -4.9, -1.85, 4.9, 7.95] as const;
const WAY = 1.5;
const WIDE = 3.05;
const FIRST = [-7.55, -3.85, 3.85, 7.55] as const;
/** The same in the lounge: one on one side, and two on the other. */
const LARGE = [-7.1, -2.9, 6.7] as const;

const WALL = paint('#e9e7df', 'bare');
const CEILING = paint('#f3f2ec', 'bare');
const FLOOR = paint('#6d7276', 'bare');
const CARPET = paint('#6b4a3c', 'bare');
const FRAME = paint('#a7adaf', 'bare');
const DARK = paint('#33383c', 'bare');
/** Brown with fine stripes, as in the photographs of 2146. */
const OWN: Look = { cloth: '#8d7a66', first: '#85725f' };
const POLE = paint('#c3c8ca', 'bare');
const TOP = paint('#e9e6dc', 'bare');
const CASE = paint('#a9c3c4', 'inner');
const LINEN = paint('#efebe0', 'bare');
/** All round the driver it is dark, so that nothing is mirrored in the glass. */
const SHELL = paint('#d9d2c2', 'bare');
const LEATHER = paint('#a5563a', 'bare');
const TUBE = paint('#ffffff', 'lamp');
const SCREEN = paint('#7fb0c4', 'inner');
const BAGS = ['#7c3f3a', '#31465f', '#5d5346', '#c2a35e', '#3b3d40', '#56724f'].map((colour) => paint(colour, 'bare'));

const xOf = ({ long }: Express, d: number): number => long / 2 - d;

/** Where the lamps are: a strip along either side of the ceiling, and one over every door. */
export function lampsAlong(plan: Express): [x: number, y: number, z: number][] {
  const { inside: [from, to] } = plan;
  const count = Math.round((to - from) / 12);
  return Array.from({ length: count }, (_, i) => xOf(plan, from + ((i + 0.5) * (to - from)) / count)).flatMap((x) => SIDES.map((s): [number, number, number] => [x, F.ceiling - 0.5, s * 4]));
}

interface Row {
  d: number;
  places: readonly number[];
  first: boolean;
}
const rowsOf = ({ rows }: Express): Row[] => rows.flatMap(({ from, count, pitch, first }) => Array.from({ length: count }, (_, i) => ({ d: from + i * pitch, places: first ? FIRST : PLACES, first: !!first })));
/** Where the way is at a place along the car: in the middle in first class, and off it in second. */
const wayAt = (plan: Express, d: number): number => {
  const near = [...rowsOf(plan)].sort((a, b) => Math.abs(a.d - d) - Math.abs(b.d - d))[0];
  return near?.first ? 0 : WAY;
};
/** Whether somebody sits there. About two in five do. */
const isTaken = (row: number, place: number): boolean => (row * 5 + place * 3 + row * place) % 11 < 2;

/** Where one can sit in it: in the middle, where nobody else does, and in every other row, which is the one with the window ahead of it. */
export function seatsAlong(plan: Express): Room {
  const rows = rowsOf(plan);
  const middle = [...rows.keys()].sort((a, b) => Math.abs(a - rows.length / 2) - Math.abs(b - rows.length / 2));
  const free = [0, 1].flatMap((right) => middle.filter((i) => i % 2 && !isTaken(i, right * (rows[i].places.length - 1))).slice(0, 3).map((i) => [xOf(plan, rows[i].d) + 0.7, 16.3, rows[i].places[right * (rows[i].places.length - 1)] + (right ? -0.4 : 0.4)] as const));
  return { seats: free, aisle: { y: 17.9, from: xOf(plan, rows[rows.length - 1].d), to: xOf(plan, rows[0].d), z: wayAt(plan, rows[middle[0]].d) }, pitch: -0.06, yaw: 0.35 };
}

/** Faces through rows of points, every row with as many. They are seen from the side on which the rows run to the left and the points up. */
function net(rows: readonly THREE.Vector3[][]): THREE.BufferGeometry {
  const position: number[] = [];
  for (let r = 1; r < rows.length; r++) for (let i = 1; i < rows[r].length; i++) {
    const [a, b, c, d] = [rows[r - 1][i - 1], rows[r - 1][i], rows[r][i], rows[r][i - 1]];
    for (const p of [a, b, c, a, c, d]) position.push(p.x, p.y, p.z);
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.computeVertexNormals();
  return g;
}

/** A wall right across, as high and as wide as there is room for it, seen from both sides, with a hole in it for the door if there is a `way`. */
function across(kit: Assembly, plan: Express, hull: Hull, d: number, colour: Paint, way?: number, low: number = F.floor): void {
  const heights = [0, 0.4, 0.7, 0.85, 1].map((k) => low + (F.ceiling - low) * k);
  const half = heights.map((y) => hull.flank(d, y, 1, -DEEP).z);
  const x = xOf(plan, d);
  const top = F.floor + 12;
  const part = (from: (i: number) => number, to: (i: number) => number, all = heights): void => {
    const at = (z: (i: number) => number, e: number) => all.map((y, i) => new THREE.Vector3(x + e * 0.15, y, z(i)));
    kit.add(colour, net([at(from, 1), at(to, 1)]), net([at(to, -1), at(from, -1)]));
  };
  if (way === undefined) return part((i) => -half[i], (i) => half[i]);
  part((i) => -half[i], (i) => Math.max(way - 1.7, -half[i]));
  part((i) => Math.min(way + 1.7, half[i]), (i) => half[i]);
  kit.add(colour, box(0.3, F.ceiling - top, 3.4, x, (F.ceiling + top) / 2, way));
  // the door slides into the wall, and has glass in it nearly all over
  for (const e of SIDES) kit.add(FRAME, box(0.24, top - F.floor, 0.2, x, (top + F.floor) / 2, way + e * 1.6));
  kit.add(FRAME, box(0.24, 0.3, 3.4, x, top, way));
}

/** The lining of the sides with the windows cut out of it, the floor and the ceiling. */
function shell(kit: Assembly, plan: Express, hull: Hull): void {
  const { inside: [from, to], windows, left = windows } = plan;
  const steps = Math.max(1, Math.round(Math.min(70 - from, to - from) / 6));
  const along = [...Array.from({ length: steps }, (_, i) => from + (i * (Math.min(70, to) - from)) / steps), ...(to > 70 && from < 70 ? [70] : []), to].filter((d, i, all) => !i || d > all[i - 1]);
  const heights = [F.floor, 11, 14, 17, 19, 20.3, F.ceiling];
  for (const s of SIDES) {
    const rows = along.map((d) => heights.map((y) => hull.flank(d, y, s, -DEEP)));
    const lining = net(s > 0 ? [...rows].reverse() : rows);
    kit.add(WALL, (s > 0 ? windows : left).reduce((wall, line) => cutOut(wall, line, (x, y) => [plan.long / 2 - x, y], () => true), lining));
  }
  const level = (y: number): THREE.Vector3[][] => along.map((d) => {
    const { x, z } = hull.flank(d, y, 1, -DEEP);
    return [new THREE.Vector3(x, y, -z), new THREE.Vector3(x, y, z)];
  });
  kit.add(FLOOR, net([...level(F.floor)].reverse()));
  kit.add(CEILING, net(level(F.ceiling)));
}

/** One of the seats of second class at x, and the one beside it shares the rest for the arm. */
function seat(kit: Assembly, x: number, z: number, first: boolean, { cloth, first: fine = cloth, shell }: Look): void {
  const wide = (first ? 3.5 : WIDE) - 0.4;
  const colour = first ? fine : cloth;
  const [CLOTH, SEAM, BACK] = [paint(colour, 'bare'), paint(shade(colour, 0.8), 'bare'), paint(shell ?? '#a7adaf', 'bare')];
  kit.add(CLOTH, box(2.9, 0.8, wide, x + 0.2, F.cushion - 0.4, z), box(0.55, F.back - F.cushion - 0.6, wide).rotateZ(0.14).translate(x - 1.5, (F.back + F.cushion) / 2 - 0.3, z));
  kit.add(SEAM, box(0.2, 2.6, wide - 0.5).rotateZ(0.14).translate(x - 1.1, F.cushion + 1.7, z));
  kit.add(LINEN, box(0.62, 1.15, wide - 0.3).rotateZ(0.14).translate(x - 1.79, F.back - 0.55, z));
  // the table of whoever sits behind, folded up
  kit.add(BACK, box(0.16, 1.9, wide - 0.6).rotateZ(0.14).translate(x - 1.95, F.back - 2.3, z));
}

function rows(kit: Assembly, plan: Express): void {
  const { look = OWN } = plan;
  for (const { d, places, first } of rowsOf(plan)) {
    const x = xOf(plan, d);
    const each = first ? places[1] - places[0] : WIDE;
    for (const z of places) seat(kit, x, z, first, look);
    for (const group of first ? [[0, 1], [2, 3]] : [[0, 1, 2], [3, 4]]) {
      const [a, b] = [places[group[0]] - each / 2, places[group[group.length - 1]] + each / 2];
      // a handle at the way, by which whoever walks there can steady themselves
      const inner = a < 0 && b < 2 ? b - 0.5 : a + 0.5;
      kit.add(DARK, rod(0.2, 0.8, 'y', x - 1.85, F.back + 0.1, inner, 6));
      for (let z = a; z < b + 0.01; z += each) kit.add(DARK, box(2.3, 0.3, 0.34, x - 0.1, F.cushion + 1.35, z), box(0.3, 1.9, 0.26, x - 1.1, F.cushion + 0.4, z));
      kit.add(DARK, box(1.5, F.cushion - 0.8 - F.floor, 0.5, x, (F.cushion - 0.8 + F.floor) / 2, a + 1.3), box(1.5, F.cushion - 0.8 - F.floor, 0.5, x, (F.cushion - 0.8 + F.floor) / 2, b - 1.3));
    }
  }
}

/** The racks along both sides over some rows, with a strip of light under each, and the lamps along the ceiling. */
/** How far out something up to so high may reach there, or nothing where the nose leaves no room for it. */
function roomFor(hull: Hull, from: number, to: number, high: number): number {
  const out = Math.min(...[from, to].flatMap((d) => [F.rack, high].map((y) => hull.flank(d, y, 1, -DEEP).z)));
  return out > 6.4 && Math.min(...[from, to].map((d) => hull.crown(d, out - 1).y)) > high + DEEP ? out : 0;
}
/** The highest bag on a rack. */
const PILED = F.rack + 2;

function above(kit: Assembly, plan: Express, hull: Hull, from: number, to: number): void {
  const parts = Math.max(1, Math.round((to - from) / 9));
  const long = (to - from) / parts;
  for (let i = 0; i < parts; i++) {
    const d = from + i * long;
    const out = roomFor(hull, d, d + long, PILED);
    if (!out) continue;
    const x = xOf(plan, d + long / 2);
    for (const s of SIDES) kit.add(FRAME, box(long, 0.22, 3, x, F.rack, s * (out - 1.5)), rod(0.16, long, 'x', x, F.rack + 0.35, s * (out - 3), 6));
  }
}

function lights(kit: Assembly, plan: Express): void {
  const { inside: [from, to] } = plan;
  for (const s of SIDES) kit.add(TUBE, box(to - from - 2, 0.16, 0.7, xOf(plan, (from + to) / 2), F.ceiling - 0.1, s * 4));
}

/** A seat in a shell of its own, which can be made into a bed. */
function large(kit: Assembly, x: number, z: number): void {
  kit.add(SHELL, box(0.5, 6.2, 3.9).rotateZ(0.1).translate(x - 2.9, F.floor + 3.5, z), box(5.2, 3.3, 0.36, x - 0.5, F.floor + 1.9, z - 1.95), box(5.2, 3.3, 0.36, x - 0.5, F.floor + 1.9, z + 1.95));
  kit.add(LEATHER, box(3.9, 1, 3.3, x + 0.1, F.cushion - 0.5, z), box(0.8, 4.4, 3.2).rotateZ(0.2).translate(x - 2, F.cushion + 1.9, z), box(1.6, 0.6, 3, x + 3, F.floor + 1.2, z));
  kit.add(LINEN, box(0.5, 1.3, 2.4).rotateZ(0.2).translate(x - 2, F.cushion + 3.6, z));
  kit.add(DARK, box(0.3, 1.5, 2.2, x + 4.4, F.cushion + 2.2, z), rod(0.14, 4, 'y', x + 4.4, F.floor + 2, z, 6));
}

/** Where one buys something to eat: a counter with a glass case beside the way through, and round tables to stand at under the windows. */
function bar(kit: Assembly, plan: Express, hull: Hull, { span: [a, b], counter }: NonNullable<Express['bar']>): void {
  const e = counter === 'front' ? 1 : -1;
  const end = xOf(plan, e > 0 ? a : b);
  const at = (from: number): number => end - e * from;
  const out = hull.flank((a + b) / 2, 11, 1, -DEEP).z;
  // it stands out from the one side as far as the way, and is rounded towards the room
  kit.add(POLE, box(2.2, 4.6, out - 2.2, at(5.4), F.floor + 2.3, -(out + 2.2) / 2 + 0.6), rod(1.1, 4.6, 'y', at(5.4), F.floor + 2.3, -1.6, 14));
  kit.add(paint('#e0b23c', 'bare'), box(2.5, 0.35, out - 2, at(5.4), F.floor + 4.8, -(out + 2.2) / 2 + 0.6), rod(1.25, 0.35, 'y', at(5.4), F.floor + 4.8, -1.6, 14));
  kit.add(CASE, box(1.3, 2.6, 3.4, at(5.3), F.floor + 6.3, -out + 2.4));
  // shelves on the wall behind it
  for (const y of [F.floor + 5.6, F.floor + 7.6, F.floor + 9.6]) {
    kit.add(FRAME, box(0.9, 0.14, out - 3, at(0.8), y, -(out + 2.4) / 2 + 0.2));
    for (let k = 0; k < 6; k++) kit.add(BAGS[(k + Math.round(y)) % BAGS.length], box(0.5, 0.9 + (k % 3) * 0.2, 0.7, at(0.8), y + 0.55, -out + 1.2 + k * 1));
  }
  const room = b - a - 11;
  const many = Math.max(1, Math.floor(room / 7));
  for (let i = 0; i < many; i++) for (const s of SIDES) {
    const x = at(11 + (i + 0.5) * (room / many));
    kit.add(TOP, rod(1.75, 0.25, 'y', x, F.floor + 6.6, s * (out - 2.1), 18)).add(POLE, rod(0.28, 6.5, 'y', x, F.floor + 3.3, s * (out - 2.1), 8), rod(1.1, 0.16, 'y', x, F.floor + 0.1, s * (out - 2.1), 14));
  }
}

/** Put all of it behind the windows of a car. The room is called by its name. */
export function fitOut(kit: Car, hull: Hull, plan: Express, name: string): void {
  kit.room(name, (room) => {
    shell(room, plan, hull);
    const colour = (d: number): Paint => (plan.look?.wall && plan.walls.includes(d) ? paint(plan.look.wall, 'bare') : WALL);
    for (const d of plan.walls) across(room, plan, hull, d, colour(d), wayAt(plan, d));
    for (const d of plan.inside) across(room, plan, hull, d, WALL, 0);
    // a screen that hangs from the ceiling here and there
    const all = rowsOf(plan);
    for (const at of [0.25, 0.75]) {
      const row = all[Math.round(all.length * at)];
      if (row) room.add(DARK, box(0.3, 1.7, 3, xOf(plan, row.d) - 2.6, F.ceiling - 1.3, 0)).add(SCREEN, box(0.1, 1.3, 2.6, xOf(plan, row.d) - 2.8, F.ceiling - 1.3, 0));
    }
    rows(room, plan);
    for (const { from, count, pitch } of plan.rows) above(room, plan, hull, from - 3, from + count * pitch - 3);
    if (plan.bar) bar(room, plan, hull, plan.bar);
    lights(room, plan);
    const { lounge } = plan;
    if (!lounge) return;
    const [a, b] = [plan.inside[0], plan.loungeTo ?? plan.walls[0]];
    room.add(CARPET, box(b - a, 0.1, 17.6, xOf(plan, (a + b) / 2), F.floor + 0.05, 0));
    for (const d of lounge) for (const z of LARGE) large(room, xOf(plan, d), z);
  }).folk((room) => board(room, plan, hull), name);
}

/** Those who travel today. */
const PEOPLE: readonly Omit<Person, 'coat'>[] = [
  { below: '#2f3a52', hair: '#231d1b', does: 'reads' },
  { below: '#3c3f46', hair: '#1f1a19', bob: true },
  { below: '#4a4f5a', hair: '#2b2321' },
  { below: '#39455e', hair: '#3a2f2a', bob: true, does: 'drinks' },
  { below: '#55524a', hair: '#8d8984' },
];

function board(kit: Assembly, plan: Express, hull: Hull): void {
  const who = (n: number): Person => ({ ...PEOPLE[n % PEOPLE.length], coat: COATS[(n * 3) % COATS.length] });
  const high = F.cushion - F.floor;
  const all = rowsOf(plan);
  all.forEach(({ d, places }, i) => {
    places.forEach((z, place) => isTaken(i, place) && person(kit, who(i * 2 + place), [xOf(plan, d) - 0.55, F.cushion, z], 0, high, true));
    // what they have put up on the racks
    for (const s of SIDES) {
      const n = (i * 5 + (s > 0 ? 2 : 0)) % 21;
      const out = roomFor(hull, d - 2.5, d + 2.5, PILED);
      if (n < BAGS.length && out) kit.add(BAGS[n], box(3 + (n % 3) * 0.7, 1.5 + (n % 2) * 0.4, 2.2, xOf(plan, d), F.rack + 0.95 + (n % 2) * 0.2, s * (out - 1.5)));
    }
  });
  if (plan.bar) {
    const { span: [a, b], counter } = plan.bar;
    const e = counter === 'front' ? 1 : -1;
    const end = xOf(plan, e > 0 ? a : b);
    person(kit, { coat: '#3a3f58', below: '#2b2f3e', hair: '#1f1a19', bob: true }, [end - e * 2.4, F.floor, -3.4], e > 0 ? Math.PI : 0, null, true);
    person(kit, { ...who(4), does: 'drinks' }, [xOf(plan, (a + b) / 2) - e * 2, F.floor, 4.2], Math.PI / 2, null, true);
  }
  plan.lounge?.forEach((d, i) => LARGE.forEach((z, k) => (i + k) % 2 && person(kit, who(i + k * 2), [xOf(plan, d) - 0.4, F.cushion, z], 0, high, true)));
}
