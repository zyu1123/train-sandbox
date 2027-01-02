import * as THREE from 'three';
import { COATS } from '../../../data/trains/hardseat';
import { type Assembly, box, rod } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import type { Room } from '../cabs';
import { SIDES } from './engines';
import { type Car, type Hull, type Outline, cutOut } from '../kit';
import { CREW, type Person, person } from '../people';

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
  /** The openings in both sides: points (d, y). */
  windows: readonly Outline[];
  /** Rows of seats: where the first stands, how many there are, and how far from each other. */
  rows: { from: number; count: number; pitch: number };
  /** From where to where there is a floor and a ceiling, and the walls right across with a door in them. */
  inside: readonly [from: number, to: number];
  walls: readonly number[];
  /** The wide seats, by where they stand, if there is a lounge. */
  lounge?: readonly number[];
  /** What the driver sits in, and the glass in front as half of an outline seen from above, with the small window beside it seen from the side. */
  nose?: { from: number; to: number; screen: Outline; beside: Outline; seat: number };
}

export const CABIN = { floor: 8.1, ceiling: 21.3, cushion: 10.9, back: 15.5, rack: 18.5 } as const;
const F = CABIN;
/** How far the lining is from the outside. */
const DEEP = 0.45;
/** The middles of the places across the car, and where the way between them is. */
const PLACES = [-7.95, -4.9, -1.85, 4.9, 7.95] as const;
const WAY = 1.5;
const WIDE = 3.05;
/** The same in the lounge: one on one side, and two on the other. */
const LARGE = [-7.1, -2.9, 6.7] as const;

const WALL = paint('#e9e7df', 'bare');
const CEILING = paint('#f3f2ec', 'bare');
const FLOOR = paint('#6d7276', 'bare');
const CARPET = paint('#6b4a3c', 'bare');
const FRAME = paint('#a7adaf', 'bare');
const DARK = paint('#33383c', 'bare');
const CLOTH = paint('#45698f', 'bare');
const SEAM = paint('#38597c', 'bare');
const LINEN = paint('#efebe0', 'bare');
/** All round the driver it is dark, so that nothing is mirrored in the glass. */
const LINING = paint('#4c5155', 'bare');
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

const rowsOf = ({ rows: { from, count, pitch } }: Express): number[] => Array.from({ length: count }, (_, i) => from + i * pitch);
/** Whether somebody sits there. About two in five do. */
const isTaken = (row: number, place: number): boolean => (row * 5 + place * 3 + row * place) % 7 < 3;

/** Where one can sit in it: in the middle, where nobody else does, and in every other row, which is the one with the window ahead of it. */
export function seatsAlong(plan: Express): Room {
  const rows = rowsOf(plan);
  const middle = [...rows.keys()].sort((a, b) => Math.abs(a - rows.length / 2) - Math.abs(b - rows.length / 2));
  const free = [0, 4].flatMap((place) => middle.filter((i) => i % 2 && !isTaken(i, place)).slice(0, 3).map((i) => [xOf(plan, rows[i]) + 0.7, 16.3, PLACES[place] + (place ? -0.4 : 0.4)] as const));
  return { seats: free, aisle: { y: 17.9, from: xOf(plan, rows[rows.length - 1]), to: xOf(plan, rows[0]), z: WAY }, pitch: -0.06, yaw: 0.35 };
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
  const { inside: [from, to], windows } = plan;
  const steps = Math.max(1, Math.round(Math.min(70 - from, to - from) / 6));
  const along = [...Array.from({ length: steps }, (_, i) => from + (i * (Math.min(70, to) - from)) / steps), ...(to > 70 && from < 70 ? [70] : []), to].filter((d, i, all) => !i || d > all[i - 1]);
  const heights = [F.floor, 11, 14, 17, 19, 20.3, F.ceiling];
  for (const s of SIDES) {
    const rows = along.map((d) => heights.map((y) => hull.flank(d, y, s, -DEEP)));
    const lining = net(s > 0 ? [...rows].reverse() : rows);
    kit.add(WALL, windows.reduce((wall, line) => cutOut(wall, line, (x, y) => [plan.long / 2 - x, y], () => true), lining));
  }
  const level = (y: number): THREE.Vector3[][] => along.map((d) => {
    const { x, z } = hull.flank(d, y, 1, -DEEP);
    return [new THREE.Vector3(x, y, -z), new THREE.Vector3(x, y, z)];
  });
  kit.add(FLOOR, net([...level(F.floor)].reverse()));
  kit.add(CEILING, net(level(F.ceiling)));
}

/** One of the seats of second class at x, and the one beside it shares the rest for the arm. */
function seat(kit: Assembly, x: number, z: number): void {
  const wide = WIDE - 0.4;
  kit.add(CLOTH, box(2.9, 0.8, wide, x + 0.2, F.cushion - 0.4, z), box(0.55, F.back - F.cushion - 0.6, wide).rotateZ(0.14).translate(x - 1.5, (F.back + F.cushion) / 2 - 0.3, z));
  kit.add(SEAM, box(0.2, 2.6, wide - 0.5).rotateZ(0.14).translate(x - 1.1, F.cushion + 1.7, z));
  kit.add(LINEN, box(0.62, 1.15, wide - 0.3).rotateZ(0.14).translate(x - 1.79, F.back - 0.55, z));
  // the table of whoever sits behind, folded up
  kit.add(FRAME, box(0.16, 1.9, wide - 0.6).rotateZ(0.14).translate(x - 1.95, F.back - 2.3, z));
}

function rows(kit: Assembly, plan: Express): void {
  for (const d of rowsOf(plan)) {
    const x = xOf(plan, d);
    for (const z of PLACES) seat(kit, x, z);
    for (const group of [[0, 1, 2], [3, 4]]) {
      const [a, b] = [PLACES[group[0]] - WIDE / 2, PLACES[group[group.length - 1]] + WIDE / 2];
      for (let z = a; z < b + 0.01; z += WIDE) kit.add(DARK, box(2.3, 0.3, 0.34, x - 0.1, F.cushion + 1.35, z), box(0.3, 1.9, 0.26, x - 1.1, F.cushion + 0.4, z));
      kit.add(DARK, box(1.5, F.cushion - 0.8 - F.floor, 0.5, x, (F.cushion - 0.8 + F.floor) / 2, a + 1.3), box(1.5, F.cushion - 0.8 - F.floor, 0.5, x, (F.cushion - 0.8 + F.floor) / 2, b - 1.3));
    }
  }
}

/** The racks along both sides over some rows, with a strip of light under each, and the lamps along the ceiling. */
function above(kit: Assembly, plan: Express, hull: Hull, from: number, to: number): void {
  const [x, long] = [xOf(plan, (from + to) / 2), to - from];
  for (const s of SIDES) {
    const out = hull.flank((from + to) / 2, F.rack, 1, -DEEP).z;
    kit.add(FRAME, box(long, 0.22, 3, x, F.rack, s * (out - 1.5)), rod(0.16, long, 'x', x, F.rack + 0.35, s * (out - 3), 6));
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

/** The driver's place: the lining of the nose with the glass cut out of it, a desk with screens, and a seat. */
function nose(kit: Assembly, plan: Express, hull: Hull): void {
  const { from, to, screen, beside, seat: at } = plan.nose!;
  const floor = 10;
  const rows = Array.from({ length: 22 }, (_, i) => {
    const d = from + ((to - from) * i) / 21;
    const edge = hull.flank(d, floor + 0.05, 1).z * 0.995;
    return Array.from({ length: 25 }, (_, k) => hull.crown(d, edge * Math.sin(((k - 12) / 12) * (Math.PI / 2)), -0.3));
  });
  const holes: [Outline, (x: number, y: number, z: number) => readonly [number, number]][] = [[screen, (x, _, z) => [plan.long / 2 - x, Math.abs(z)]], [beside, (x, y) => [plan.long / 2 - x, y]]];
  const lining = net(rows);
  const toLeft = net([...rows].reverse());
  // whichever way round it is made, the side of it that one sees is the inner one
  const inner = lining.attributes.normal.getY(12 * 6) < 0 ? lining : toLeft;
  kit.add(LINING, holes.reduce((skin, [line, seen]) => cutOut(skin, line, seen, () => true), inner));
  const wide = (d: number, y: number): number => hull.flank(d, y, 1, -0.4).z;
  const level = (ds: readonly (readonly [d: number, y: number])[]): THREE.BufferGeometry => net([...ds].reverse().map(([d, y]) => [new THREE.Vector3(xOf(plan, d), y, -wide(d, y)), new THREE.Vector3(xOf(plan, d), y, wide(d, y))]));
  kit.add(FLOOR, level([[from + 8, floor], [to, floor]]));
  // the desk fills the front under the glass, and rises to the screens
  const desk = at - 4.6;
  kit.add(DARK, level([[from + 1, 13.2], [desk - 4.5, 14.3]]));
  kit.add(paint('#4a5054', 'bare'), level([[desk - 4.5, 14.3], [desk - 3.4, 13.1], [desk, 12.7]]));
  kit.add(DARK, net([[floor, 12.7].map((y) => new THREE.Vector3(xOf(plan, desk), y, 6.4)), [floor, 12.7].map((y) => new THREE.Vector3(xOf(plan, desk), y, -6.4))]));
  for (const z of [-4.1, -1.4, 1.4, 4.1]) kit.add(SCREEN, box(0.12, 1.15, 2.2).rotateZ(-0.75).translate(xOf(plan, desk - 3.95) - 0.08, 13.85, z));
  for (const z of [-2.6, 2.6]) kit.add(FRAME, rod(0.2, 1, 'y', xOf(plan, desk - 1.2), 13.3, z, 8));
  const x = xOf(plan, at);
  kit.add(DARK, box(2.9, 0.8, 3, x, 12.4, 0), box(0.7, 4.6, 2.9).rotateZ(0.12).translate(x - 1.6, 14.8, 0), rod(0.5, 2.1, 'y', x, 11.1, 0, 10));
  // the wall behind it
  const ring = Array.from({ length: 25 }, (_, k) => hull.crown(to, hull.flank(to, floor, 1).z * 0.99 * Math.sin(((k - 12) / 12) * (Math.PI / 2)), -0.3));
  const back = ring.slice(1).flatMap((p, i) => [new THREE.Vector3(p.x, floor, 0), p, ring[i]]);
  const g = new THREE.BufferGeometry().setFromPoints(back);
  g.computeVertexNormals();
  if (g.attributes.normal.getX(12 * 3) < 0) {
    const turned = new THREE.BufferGeometry().setFromPoints(back.flatMap((_, i) => (i % 3 ? [] : [back[i], back[i + 2], back[i + 1]])));
    turned.computeVertexNormals();
    kit.add(LINING, turned);
  } else kit.add(LINING, g);
}

/** Put all of it behind the windows of a car. The room is called by its name, and that under the windscreen after it. */
export function fitOut(kit: Car, hull: Hull, plan: Express, name: string): void {
  kit.room(name, (room) => {
    shell(room, plan, hull);
    for (const d of plan.walls) across(room, plan, hull, d, WALL, WAY);
    for (const d of plan.inside) across(room, plan, hull, d, WALL, d === plan.inside[0] && plan.nose ? undefined : WAY);
    rows(room, plan);
    const { from, count, pitch } = plan.rows;
    above(room, plan, hull, from - 3, from + count * pitch - 3);
    lights(room, plan);
    const { lounge } = plan;
    if (!lounge) return;
    const [a, b] = [plan.inside[0], plan.walls[0]];
    room.add(CARPET, box(b - a, 0.1, 17.6, xOf(plan, (a + b) / 2), F.floor + 0.05, 0));
    for (const d of lounge) for (const z of LARGE) large(room, xOf(plan, d), z);
  }).folk((room) => board(room, plan), name);
  if (!plan.nose) return;
  kit.room(`${name}-nose`, (room) => nose(room, plan, hull));
  kit.driver((room) => person(room, { ...CREW.driver, moustache: false, coat: '#2b3656', below: '#2b3656', hat: { kind: 'peaked', colour: '#2b3656' } }, [xOf(plan, plan.nose!.seat), 12.8, 0], 0, 2.8, true));
}

/** Those who travel today. */
const PEOPLE: readonly Omit<Person, 'coat'>[] = [
  { below: '#2f3a52', hair: '#231d1b', does: 'reads' },
  { below: '#3c3f46', hair: '#1f1a19', bob: true },
  { below: '#4a4f5a', hair: '#2b2321' },
  { below: '#39455e', hair: '#3a2f2a', bob: true, does: 'drinks' },
  { below: '#55524a', hair: '#8d8984' },
];

function board(kit: Assembly, plan: Express): void {
  const who = (n: number): Person => ({ ...PEOPLE[n % PEOPLE.length], coat: COATS[(n * 3) % COATS.length] });
  const high = F.cushion - F.floor;
  const all = rowsOf(plan);
  all.forEach((d, i) => {
    PLACES.forEach((z, place) => isTaken(i, place) && person(kit, who(i * 2 + place), [xOf(plan, d) - 0.55, F.cushion, z], 0, high, true));
    // what they have put up on the racks
    for (const s of SIDES) {
      const n = (i * 5 + (s > 0 ? 2 : 0)) % 9;
      if (n < BAGS.length) kit.add(BAGS[n], box(3 + (n % 3) * 0.7, 1.5 + (n % 2) * 0.4, 2.2, xOf(plan, d), F.rack + 0.95 + (n % 2) * 0.2, s * 7.9));
    }
  });
  plan.lounge?.forEach((d, i) => LARGE.forEach((z, k) => (i + k) % 2 && person(kit, who(i + k * 2), [xOf(plan, d) - 0.4, F.cushion, z], 0, high, true)));
}
