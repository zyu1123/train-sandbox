import * as THREE from 'three';
import { type Livery, isLong, plainModel } from '../../../data/trains';
import { bar, box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { curve, cutaway, openAt, over, st } from '../bullet';
import { type Car, type Hull, M, type Outline, type SidePen, type Station, buildStreamliner, cutOut, singleArm, slab, slabUp, twin } from '../kit';
import type { Room } from '../cabs';
import { LOOKS, type Look, type Painted } from './cr400af-looks';
import { FUXING_MIDDLE } from './cr400bf';
import { type Express, fitOut, lampsAlong, seatsAlong } from './express';

/**
 * CR400AF. Everything on its sides was measured on a scan of a whole train
 * that has no perspective in it; its nose is where five photographs from in
 * front, from a platform and from above agree with that scan. What it is
 * painted like is in `cr400af-looks`.
 */

const HALF = 10.5;
/** The number of a train of sixteen, which is of another batch. */
const LONG = 2072;
const FRAME = '#74797c';

const FULL = st(66, 25.3, 1.4, HALF, 10.5, 3.3, 2.3);
const SHAPE: Station[] = [
  st(0, 6.85, 5.1, 1.5, 5.84, 1.63, 0.5),
  st(0.8, 7.49, 4.3, 2.54, 5.94, 1.64, 1.3),
  st(2.5, 8.68, 3.5, 4.01, 6.16, 1.68, 1.8),
  st(5, 9.93, 2.65, 5.53, 6.46, 1.73, 2.2),
  st(9, 11.54, 2, 6.94, 6.89, 1.77, 2.3),
  st(14, 13.48, 1.7, 8.18, 7.43, 1.91, 2.3),
  st(20, 16.08, 1.6, 8.74, 8.09, 2.14, 2.3),
  st(27, 18.68, 1.5, 9.45, 8.85, 2.37, 2.3),
  st(35, 21.39, 1.4, 9.87, 9.56, 2.43, 2.3),
  st(44, 23.72, 1.4, 10.02, 10.1, 2.41, 2.3),
  st(54, 24.98, 1.4, 10.42, 10.42, 2.71, 2.3),
  FULL,
];

const CAB = 170.8;
const past = (pivot: number) => [[pivot - 12.8, 1.4], [pivot - 11.9, 3.95], [pivot + 12.7, 3.95], [pivot + 13.3, 1.4]] as const;
const NOSE = cutaway([...SHAPE, { ...FULL, d: 168 }], [[24.6, 1.5], [25.2, 2.4], [26.4, 3.3], [27.7, 3.95], [49.1, 3.95], [49.8, 1.4], ...past(147.85)]);
const BODY = cutaway([{ ...FULL, d: 0 }, { ...FULL, d: FUXING_MIDDLE }], [...past(23), ...past(FUXING_MIDDLE - 23)]);

/** On the flank, as distances from the tip and heights. */
const CAB_WINDOW = [[24.5, 16.02], [24.9, 16.24], [26.1, 16.64], [28.2, 17.25], [31.7, 18.2], [36.1, 19.32], [40, 20.18], [41.2, 20.32], [41.35, 20.15], [39.7, 19.22], [38.1, 18.25], [36.4, 17.28], [34.4, 16.76], [32, 16.3], [29.9, 16], [27.3, 15.96], [25, 15.94]] as const;
/**
 * The lamps seen from the side. Each has five corners: one in front, one at
 * the red line, one at the rear, a bend in the lower edge, and the edge next
 * to the red line is the longest. There is a clear cover over all that is in
 * there, with a silver edge as thin as a line, and a joint round that.
 */
/** The corners of the cover. */
const [TIP, UPPER, REAR, BEND] = [[17, 13.04], [22.75, 15.12], [26.3, 15.2], [20.75, 13.58]] as const;
const LAMP_GLASS = [TIP, [18.7, 13.72], [20, 14.28], [21.5, 14.8], UPPER, [24.6, 15.22], REAR, [24.3, 14.57], [22.45, 14.02], BEND, [18.7, 13.25]] as const;
/** An outline that goes round another one, so far from it everywhere. */
const round = (line: Outline, by: number): Outline => {
  const turns = Math.sign(line.reduce((sum, [d, y], i) => sum + d * line[(i + 1) % line.length][1] - line[(i + 1) % line.length][0] * y, 0));
  const out = ([a, b]: readonly [number, number], [c, d]: readonly [number, number]): [number, number] => [(turns * (d - b)) / Math.hypot(c - a, d - b), (-turns * (c - a)) / Math.hypot(c - a, d - b)];
  return line.map((p, i) => {
    const [[a, b], [c, d]] = [out(line.at(i - 1)!, p), out(p, line[(i + 1) % line.length])];
    // at a sharp corner it is cut off before it gets too long
    const far = by / Math.max((1 + a * c + b * d) / 2, 0.45) / 2;
    return [p[0] + (a + c) * far, p[1] + (b + d) * far];
  });
};

/** The windscreen, half of it seen from above. */
const GLASS = [
  ...curve([[16.9, 0], [17, 1.2], [17.4, 2.5], [18, 3.3], [19.2, 3.85], [21, 4.1], [24.1, 4.35], [27.5, 4.6], [29.7, 4.6], [31.3, 4.2], [32.6, 3.35], [33.4, 2.2], [33.7, 0.8], [33.7, 0]], 2),
] as const;
/** The small window beside the driver, without its frame. */
const BESIDE = CAB_WINDOW;
/** The large windows: where the first begins, how many there are, and how far from each other. */
const PANES = [32.5, 9, 12.26] as const;
const PANE = { wide: 8.9, low: 12.2, high: 16.55 } as const;
/** And the doors. */
const DOOR = [2.1, 8.6] as const;
const CAB_DOOR = [77.6, 84.3] as const;

/** An opening with round corners, so much smaller than the window that the frame stays. */
const rounded = (d0: number, d1: number, y0: number, y1: number, r: number, rim = 0.14): Outline =>
  [[d1 - r, y1 - r, 0], [d0 + r, y1 - r, 90], [d0 + r, y0 + r, 180], [d1 - r, y0 + r, 270]].flatMap(([d, y, from]) =>
    [0, 30, 60, 90].map((more): [number, number] => {
      const a = ((from + more) * Math.PI) / 180;
      return [d + (r - rim) * Math.cos(a), y + (r - rim) * Math.sin(a)];
    }));
/** The same of any other outline: every corner goes towards the middle. */
const within = (line: Outline, by = 0.16): Outline => {
  const [d, y] = [0, 1].map((k) => line.reduce((sum, p) => sum + p[k], 0) / line.length);
  return line.map(([a, b]) => {
    const far = Math.hypot(a - d, b - y);
    return [d + (a - d) * (1 - by / far), y + (b - y) * (1 - (1.5 * by) / far)];
  });
};
const panes = ([from, count, pitch]: readonly [number, number, number], wide: number = PANE.wide): Outline[] => Array.from({ length: count }, (_, i) => rounded(from + i * pitch, from + i * pitch + wide, PANE.low, PANE.high, 0.8));
const doorPane = ([d0, d1]: readonly [number, number]): Outline => rounded((d0 + d1) / 2 - 1.55, (d0 + d1) / 2 + 1.55, 13.5, 18.4, 1.55, 0.16);

/** What is behind them: eighteen rows of seats in a car between two others, and eight in one with a cab, where there are five wide seats behind the driver. */
const MID_ROOM: Express = {
  long: FUXING_MIDDLE,
  windows: [...panes(PANES), doorPane(DOOR), doorPane([FUXING_MIDDLE - DOOR[1], FUXING_MIDDLE - DOOR[0]])],
  rows: { from: 34.1, count: 18, pitch: PANES[2] / 2 },
  inside: [0.6, FUXING_MIDDLE - 0.6],
  walls: [9.3, 30.2, 143, FUXING_MIDDLE - 9.3],
};
const cabRoom = ({ rising, blind, row: [from, count, wide, pitch], half }: Look): Express => ({
  long: CAB,
  windows: [
    ...rising.slice(blind ? 1 : 0).map((line) => within(line)),
    ...panes([from, count, pitch], wide),
    ...(half ? panes([half, 1, 0], pitch / 2 - 0.4) : []),
    doorPane(CAB_DOOR),
  ],
  rows: { from: 99, count: 8, pitch: 6.425 },
  inside: [45.2, CAB - 0.6],
  walls: [76.6, 85.3, 95, 149.6],
  lounge: [53.5, 67],
  nose: { from: 15.6, to: 45, screen: GLASS, beside: BESIDE, seat: 37 },
});
/** The same behind the windows of every livery. */
const CAB_ROOMS: Record<string, Express> = Object.fromEntries(Object.entries(LOOKS).map(([id, look]) => [id, cabRoom(look)]));
const CAB_ROOM = CAB_ROOMS.red;

function side(pen: SidePen, look: Look, car: Painted): void {

  const L = pen.width;
  const at = (d: number): number => L - d;
  const line = (points: ReadonlyArray<readonly [number, number]>) => points.map(([d, y]) => [at(d), y] as const);
  look.ground(pen, car);

  const windows = (d0: number, count: number, wide: number, pitch: number): void => {
    for (let i = 0; i < count; i++) pen.pane(at(d0 + i * pitch + wide), at(d0 + i * pitch), PANE.low, PANE.high, 0.8, FRAME, 0.14);
  };
  const entry = (d0: number, d1: number): void => {
    const mid = at((d0 + d1) / 2);
    pen.seam(at(d1), at(d0), 7.2, 20.5, '#3d4246', 0.24);
    pen.pane(mid - 1.55, mid + 1.55, 13.5, 18.4, 1.55, FRAME, 0.16);
    pen.fill(at(d1 + 0.5), at(d0 - 0.4), 21.05, 21.2, look.seam);
  };
  const display = (d: number): void => pen.fill(at(d + 4.2), at(d), 18.3, 19.35, '#2c2f31');
  const outlet = (d0: number): void => {
    pen.fill(at(d0 + 6.4), at(d0), 21.4, 22.9, '#dedcd4');
    pen.louvre(at(d0 + 6.1), at(d0 + 0.3), 21.75, 22.6, 3, '#4b4a45', '#8a8578');
  };
  const grilles = (spans: ReadonlyArray<readonly [number, number]>): void => {
    for (const [from, to] of spans) {
      pen.fill(at(to), at(from), 2.3, 4, '#4f4e49');
      for (let d = from + 0.5; d < to - 0.2; d += 0.7) pen.line([[at(d), 2.4], [at(d), 3.9]], 0.16, '#98968d');
    }
  };
  const [hem, edge] = look.skirt;
  const panels = (seams: number[]): void => seams.forEach((d) => pen.line([[at(d), pen.low], [at(d), hem]], 0.1, '#55544f'));
  const slot = (d: number): void => pen.fill(at(d + 1.9), at(d), 5.45, 5.8, '#33373a');

  if (car.cab) {
    look.rising.forEach((window, i) => {
      if (i || !look.blind) return pen.glazed(line(window), FRAME, 0.16);
      pen.poly(line(window), '#262c31');
      pen.line([...line(window), ...line(window.slice(0, 1))], 0.16, FRAME);
    });
    entry(...CAB_DOOR);
    display(97.6);
    windows(...look.row);
    if (look.half) windows(look.half, 1, look.row[2] / 2 - 0.4, 0);
    outlet(152.2);
    look.words(pen, car);
    slot(35.8);
    slot(147.4);
    if (look.hatch) {
      pen.seam(at(22.95), at(21), 5, 7, look.seam, 0.12);
      pen.seam(at(22.5), at(21.4), 5.5, 6.3, look.seam, 0.12);
    }
    pen.seam(at(82.4), at(81.3), 5.8, 6.4, look.seam, 0.1);
    pen.fill(at(81.7), at(80.7), 3.1, 3.9, '#2f3234');
    panels([19.2, 56.1, 72.4, 79.6, 86.8, 95, 102.9, 110, 117.9, 125.4]);
    grilles([[73.2, 78.8], [87.9, 93.7], [98.8, 101.7]]);
    pen.line([[0, hem], [at(49.5), hem], [at(24), hem - 0.08]], 0.1, edge);
    return;
  }
  pen.line([[0, hem], [L, hem]], 0.1, edge);
  // a door at either end, and a window to every two rows of seats between them
  entry(...DOOR);
  entry(L - DOOR[1], L - DOOR[0]);
  windows(PANES[0], PANES[1], PANE.wide, PANES[2]);
  display(32.5);
  display(L - 17.7);
  outlet(16.8);
  look.words(pen, car);
  slot(20.6);
  slot(L - 21);
  panels([36, 45, 52.2, 64.7, 72.8, 80.7, 88.4, 95.8, 104.1, 114.2]);
  grilles([[38.5, 44], [45.8, 51.3], [66, 71.6], [74, 79.5], [81.7, 87.3], [89.3, 94.9], [106.4, 111.9], [116.8, 119.5]]);
}

/** Half the cover over the coupler, seen from in front, from the top down. */
const COVER = curve([[0, 9.05], [1.2, 8.95], [2.35, 8.75], [3, 8.55], [3.75, 8.1], [4.25, 7.55], [4.75, 6.75], [5, 6.2], [4.9, 5.5], [4.6, 4.85], [4.15, 4.35], [3.5, 3.98], [2.7, 3.78], [1.5, 3.64], [0, 3.6]], 3);

/** How far the floor of a lamp is under its cover. */
const SUNK = 0.55;
/** The rows of small lights, which make an E of it that lies on its back: along the lower edge from end to end, along the upper one at the rear, and between the two large lamps. Each goes from one point to another and has so many. */
const LIGHTS: readonly (readonly [from: readonly [number, number], to: readonly [number, number], count: number])[] = [
  [[17.25, 13.15], [20.7, 13.72], 7], [[20.95, 13.76], [25.9, 15.12], 8], [[25.5, 15.12], [22.9, 15.02], 4], [[22, 13.99], [19.85, 13.99], 4],
];
/** The two headlights between them: where they are, and how large. */
const BULBS = [[22.9, 14.56, 0.4], [20.1, 13.72, 0.27]] as const;

/** A lamp on one side: a hole with a thin silver edge and a joint round it, two headlights down in there, and the rows of small lights, which are white in front of a train and red behind it. */
function lampHouse(kit: Car, hull: Hull, s: 1 | -1): void {
  const on = (d: number, y: number, by: number): THREE.Vector3 => hull.flank(d, y, s, by);
  const shift = on(21, 14.2, 1).sub(on(21, 14.2, 0));
  const lifted = (line: Outline, by: number): THREE.BufferGeometry => hull.onSide(line, s).translate(shift.x * by, shift.y * by, shift.z * by);
  const holed = (g: THREE.BufferGeometry): THREE.BufferGeometry => cutOut(g, LAMP_GLASS, (x, y) => [CAB / 2 - x, y], () => true);
  /** So far outside the cover as it is measured on the skin, which lies almost flat above the lamp: from the side a narrow edge would look like a broad one there. */
  const rim = (by: number): Outline =>
    round(LAMP_GLASS, by).map(([d, y], i) => {
      const [d0, y0] = LAMP_GLASS[i];
      const part = Math.min(Math.hypot(d - d0, y - y0) / on(d, y, 0).distanceTo(on(d0, y0, 0)), 1);
      return [d0 + (d - d0) * part, y0 + (y - y0) * part];
    });
  kit.add(paint('#4a5055'), holed(lifted(rim(0.075), 0.02)));
  kit.add(paint('#c6c9c9'), holed(lifted(rim(0.035), 0.05)));
  /** Flat pieces with four corners, which are seen from outside. */
  const faces = (corners: THREE.Vector3[][]): THREE.BufferGeometry => {
    const g = new THREE.BufferGeometry().setFromPoints(corners.flatMap(([a, b, c, d]) => (b.clone().sub(a).cross(c.clone().sub(a)).dot(shift) > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c])));
    g.computeVertexNormals();
    return g;
  };
  kit.add(paint('#59636a', 'bare'), lifted(LAMP_GLASS, -SUNK));
  // the walls of the hole, which look towards the middle of it
  const ring: (readonly [number, number])[] = [...LAMP_GLASS, LAMP_GLASS[0]];
  const middle = on(21.4, 14.3, 0);
  const wall = ring.slice(1).flatMap(([d, y], i) => {
    const [a, b] = [on(ring[i][0], ring[i][1], 0.05), on(d, y, 0.05)];
    const [c, e] = [on(d, y, -SUNK - 0.1), on(ring[i][0], ring[i][1], -SUNK - 0.1)];
    return b.clone().sub(a).cross(c.clone().sub(a)).dot(middle.clone().sub(a)) > 0 ? [a, b, c, a, c, e] : [a, c, b, a, e, c];
  });
  const walls = new THREE.BufferGeometry().setFromPoints(wall);
  walls.computeVertexNormals();
  kit.add(paint('#4d565c', 'bare'), walls);
  kit.lens('glass', lifted(LAMP_GLASS, 0));
  for (const [d, y, r] of BULBS) {
    const bowl = lifted(Array.from({ length: 20 }, (_, i) => [d + 2.3 * r * Math.cos((i * Math.PI) / 10), y + (0.8 * r * Math.cos((i * Math.PI) / 10)) + r * 0.62 * Math.sin((i * Math.PI) / 10)] as const), -SUNK + 0.1);
    kit.add(paint('#c9d1d2', 'bare'), bowl);
    const at = on(d, y, -SUNK + 0.1);
    const ahead = new THREE.SphereGeometry(r, 18, 10).scale(1, 0.72, 0.9).translate(at.x, at.y, at.z);
    kit.lens('head', ahead);
  }
  const blocks: THREE.Vector3[][] = [];
  const grounds: THREE.Vector3[][] = [];
  // the shine goes along the rows, or it would look like a bulb in the middle of them
  const shine: THREE.Vector3[] = [];
  for (const [from, to, count] of LIGHTS) {
    const [dd, dy] = [(to[0] - from[0]) / count, (to[1] - from[1]) / count];
    const long = Math.hypot(dd, dy);
    // across the row, and towards the middle of the lamp
    const [nd, ny] = [-dy / long, dd / long].map((v) => v * 0.13);
    for (let i = 0; i < count; i++) {
      const [d, y] = [from[0] + dd * (i + 0.5), from[1] + dy * (i + 0.5)];
      const quad = (share: number, thick: number, by: number): THREE.Vector3[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => on(d + a * dd * share + b * nd * thick, y + a * dy * share + b * ny * thick, by));
      grounds.push(quad(0.42, 1, -0.3));
      blocks.push(quad(0.4, 0.92, -0.22));
      if (i % 2 === 0) shine.push(on(d, y, -0.1));
    }
  }
  kit.add(paint('#e8ecea', 'bare'), faces(grounds));
  kit.lens('head', faces(blocks), true);
  kit.lens('tail', faces(blocks), true, shine);
}

function face(kit: Car, hull: Hull, look: Look, open: boolean, fine: boolean): void {
  const rise = look.rise ?? 0;
  look.nose(kit, hull, fine ? twin(GLASS) : undefined);
  if (fine) kit.lens('glass', over(hull.onTop(twin(GLASS)), 0.02));
  else kit.add(paint('#53666f'), over(hull.onTop(twin(GLASS)), 0.1 + rise));
  const [black, rubber] = [paint('#171b1f'), paint('#2a2d30', 'bare')];
  const out = (points: Outline, s: 1 | -1, by: number) => hull.onSide(points, s).translate(0, 0.5 * by, s * by);
  for (const s of [1, -1] as const) {
    if (fine) kit.lens('glass', out(BESIDE, s, 0.02));
    else kit.add(paint(look.pane), out(CAB_WINDOW, s, 0.14));
    lampHouse(kit, hull, s);
    if (!open) kit.add(rubber, hull.seam(COVER.map(([a, y]) => [s * a, y] as const), 0.13));
  }
  // the cover over the coupler opens down the middle
  if (!open) kit.add(paint('#6b6a64', 'bare'), hull.seam([[0, 8.95], [0, 8], [0, 7], [0, 6.8], [0, 5.2], [0, 4.4], [0, 3.65]], 0.1));
  // there is one large wiper: an arm whose foot is in the middle, and a long blade up one side of the glass
  const above = (d: number, a: number, by: number): [number, number, number] => hull.crown(d, a, by).toArray();
  const thin = (points: ReadonlyArray<readonly [number, number, number]>, wide: number): void => {
    points.slice(1).forEach((q, i) => kit.add(black, bar(above(...points[i]), above(...q), wide)));
  };
  thin([[16.2, -0.1, 0.15], [18.4, -1.2, 0.5], [20.4, -2.3, 0.55], [23.4, -2.85, 0.45]], 0.24);
  thin([[18.3, -3.15, 0.15], [20.8, -3.1, 0.25], [23.4, -2.95, 0.3], [26.4, -2.65, 0.25], [29.2, -2.25, 0.15]], 0.2);
  // the plough under the nose
  const x = (d: number): number => CAB / 2 - d;
  const plough = [[20, 8.3], [14, 7.4], [9.5, 5.6], [6.4, 3.3], [6.2, 0]] as const;
  kit.add(paint('#97958c'), slab([...plough.map(([d, a]) => [x(d), a] as const), ...[...plough].reverse().slice(1).map(([d, a]) => [x(d), -a] as const)], 0.95, 2.1));
}

/** What the rooms are called, and where the lamps are in each. Under the windscreen there is only what comes from the instruments. */
const ROOM = { mid: 'china-cr400af-mid', cab: 'china-cr400af-cab' } as const;
export const ROOMS_AF: readonly { name: string; lamps: [x: number, y: number, z: number][] }[] = [
  { name: ROOM.mid, lamps: lampsAlong(MID_ROOM) },
  { name: ROOM.cab, lamps: lampsAlong(CAB_ROOM) },
  { name: `${ROOM.cab}-nose`, lamps: [[CAB / 2 - 31, 15, 0]] },
];
const SEATS: Record<keyof typeof ROOM, Room> = { mid: seatsAlong(MID_ROOM), cab: seatsAlong(CAB_ROOM) };
export const seatsOfAF = (model: string): Room => SEATS[plainModel(model) === 'cab' ? 'cab' : 'mid'];

export function cr400af(model: string, livery: Livery): Car {
  const fine = !model.endsWith('-drawn');
  const named = model.replace('-drawn', '');
  const kind = plainModel(named);
  const cab = kind === 'cab';
  const open = openAt('cr400af', named);
  const inside = cab ? CAB_ROOMS[livery.id] ?? CAB_ROOM : MID_ROOM;
  const L = cab ? CAB : FUXING_MIDDLE;
  const look = LOOKS[livery.id];
  const long = isLong(named);
  return buildStreamliner({
    length: L,
    stations: cab ? NOSE : BODY,
    wells: true,
    hood: look.hood,
    px: cab ? 16 : 12,
    open,
    openings: { sides: [...(cab ? [LAMP_GLASS] : []), ...(fine ? inside.windows : []), ...(fine && cab ? [BESIDE] : [])], ...(fine && cab && { top: GLASS }) },
    side: (pen) => side(pen, look, { cab, long, pan: kind === 'pan', number: long ? LONG : livery.number! }),
    fit: (kit, hull) => {
      if (fine) {
        for (const line of inside.windows) for (const s of [1, -1] as const) kit.lens('glass', hull.onSide(line, s).translate(0, 0, -0.2 * s));
        fitOut(kit, hull, inside, cab ? ROOM.cab : ROOM.mid);
      }
      const [plate, dark, middle, tan] = look.roof.map((colour) => paint(colour));
      const x = (d: number): number => L / 2 - d;
      const strip = (from: number, to: number, y: number, wide: number, z = 0, colour = plate): void => {
        kit.add(colour, box(to - from, 0.34, wide, x((from + to) / 2), y, z));
      };
      /** The air conditioning, by the end of a car. */
      const unit = (from: number, to: number, towards: 1 | -1): void => {
        const mid = (from + to) / 2;
        strip(from, to, 25.2, 11);
        strip(mid + towards * 4 - 4, mid + towards * 4 + 4, 25.32, 4.4, 0, dark);
        strip(mid - towards * 5.6 - 3, mid - towards * 5.6 + 3, 25.32, 5.2, 0, middle);
        for (const z of [-4.2, 4.2]) for (let i = 0; i < 5; i++) kit.add(tan, box(1.3, 0.34, 1.7, x(mid + towards * (i * 2 - 0.4)), 25.32, z));
      };
      // from the middle of the roof outwards: grey, a dark trough, and a paler strip down to the dark shoulder
      const [from, to] = cab ? [75, 148.6] : [27, L - 5];
      if (kind !== 'pan') {
        strip(from, to, 25.2, 5, 0, middle);
        for (const z of [-3.4, 3.4]) strip(from, to, 25.16, 1.8, z, dark);
      }
      // dampers between the cars, low on both sides
      const damper = (end: 1 | -1): void => {
        for (const z of [-9.5, 9.5]) kit.add(M.dark, rod(0.75, 2.6, 'x', end * (L / 2 + 0.2), 5.5, z, 12));
      };
      damper(-1);
      if (cab) {
        unit(149.4, 169.6, 1);
        for (const d of [77.7, 83.9, 93.2, 102.8, 109.3, 115.2, 131.1, 146.7]) kit.add(plate, slabUp([[x(d) - 0.9, 25.3], [x(d) + 0.9, 25.3], [x(d) - 0.5, 26.1]], 0.14));
        face(kit, hull, look, !!open, fine);
        return;
      }
      damper(1);
      unit(4.8, 25.6, -1);
      if (kind !== 'pan') return;
      // the pantograph lies in a tray, from where a cable runs along the roof and over to the next car
      const seat = L - 38;
      kit.add(plate, box(44, 0.5, 12, x(seat), 25.12, 0));
      for (const z of [-6.2, 6.2]) kit.add(paint(look.body), slabUp([[x(seat) - 22, 24.4], [x(seat) - 20, 25.9], [x(seat) + 19, 25.9], [x(seat) + 23, 24.4]], 0.2, z));
      singleArm(kit, x(seat), 25.3, 1, 4.9);
      kit.add(dark, box(seat - 44, 0.7, 0.9, x((seat + 12) / 2), 25.5, 1.6));
      for (const d of [seat - 16, seat - 12, seat + 14]) kit.add(M.insulator, rod(0.6, 1.6, 'y', x(d), 25.9, 1.6, 10));
      kit.add(M.steel, bar([x(seat - 16), 26.7, 1.6], [x(seat - 3.4), 26.4, 1.6], 0.3), bar([x(seat + 14), 26.7, 1.6], [x(L - 3), 26.9, 1.6], 0.3), bar([x(L - 3), 26.9, 1.6], [x(L), 26, 1.6], 0.3));
    },
  });
}
