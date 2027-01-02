import type * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { bar, box, facePolygon, rod, shade, skin } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import {
  type Car,
  type FacePen,
  GASKET,
  M,
  SASH,
  type Shape,
  type SidePen,
  buildCar,
  buildStreamliner,
  coupler,
  crown,
  hung,
  plainEnd,
  roofAt,
  tank,
} from '../kit';
import { further } from './coaches';

/**
 * The 24 series, which most of the blue trains were made up of, as three of
 * them had it. Distances along the sides are from the end that leads.
 */

const S24: Shape = { half: 9.67, bottom: 6.6, gutter: 22.6, rise: 3, flat: 2.6, tuck: 0.5, waist: 10 };
const LENGTH = 138.7;
const GOLD = '#d3a63c';
const SILVER = '#d9dcd6';
const YELLOW = '#e8c52c';
const GILT = '#dcbb6a';
const GLASS = paint('#77827f');

/** How a train is painted. */
interface Look {
  /** The lines along the sides, as heights from and to, and their colour. */
  lines: [number, number][];
  line: string;
  letters: string;
  /** Lower and upper edge of an ordinary window. */
  glass: [number, number];
  cooler: Paint;
  /** Numbers of coaches that differ from those in the table. */
  names?: Record<string, string>;
  /** The lit sign on the last coach, on a pen as wide and as high as it is. */
  sign(pen: FacePen): void;
}

const LOOKS: Record<string, Look> = {
  blue: {
    lines: [[12.4, 13], [7.3, 7.8]],
    line: SILVER,
    letters: SILVER,
    glass: [13.4, 17.5],
    cooler: M.dark,
    sign: (pen) => {
      pen.fill(-1.8, 1.8, 0, 2.8, '#f2efe2');
      pen.poly([[-1.5, 0.3], [1.5, 0.3], [1.5, 1.3], [-0.2, 2.1], [-1.5, 1.2]], '#2f6fae');
      pen.text('はやぶさ', 0, 2.3, 0.72, '#a8322a');
    },
  },
  hokutosei: {
    lines: [[21.05, 21.4], [12.3, 12.85], [7.4, 7.75]],
    line: GOLD,
    letters: '#e3cf94',
    glass: [13.5, 19],
    cooler: paint('#8b8a84'),
    sign: (pen) => {
      pen.fill(-1.8, 1.8, 0, 2.8, '#2b51a8');
      for (const [a, y] of [[-0.9, 2.4], [-0.1, 2.5], [0.5, 2.2], [1, 2.45], [1.4, 1.9]]) pen.disc(a, y, 0.09, '#f3dc8a');
      pen.text('北斗星', 0.1, 1.35, 1.05, '#f7f7f2');
      pen.line([[-1.2, 0.5], [0.4, 0.5]], 0.12, '#f3dc8a');
    },
  },
  twilight: {
    lines: [[11, 11.5]],
    line: YELLOW,
    letters: '#e6e8e0',
    glass: [13.2, 18.7],
    cooler: paint('#9b9a94'),
    names: { power: 'カニ24 14' },
    sign: (pen) => {
      pen.fill(-1.8, 1.8, 0, 2.8, '#c8466f');
      pen.fill(-1.8, 1.8, 0, 0.95, '#6b4a94');
      for (const y of [0.4, 0.75]) pen.line([[-1.8, y], [-0.9, y + 0.12], [0, y], [0.9, y + 0.12], [1.8, y]], 0.1, '#f1eee6');
      pen.poly([[-0.6, 1.9], [0.3, 2.05], [0, 2.35], [0.9, 2.3], [1.3, 2], [0.7, 1.8]], '#ecd58a');
      pen.text('Twilight Express', 0, 1.4, 0.42, '#3a2036', 3.2);
    },
  },
};

/** A window: from, to, and its lower and upper edges where those are not the usual ones. */
type Opening = [d0: number, d1: number, y0?: number, y1?: number];

const row = (from: number, count: number, each: number, pitch: number, y0?: number, y1?: number): Opening[] =>
  Array.from({ length: count }, (_, i) => [from + i * pitch, from + i * pitch + each, y0, y1]);

interface Coach {
  /** Type and number, and how far along they are painted. */
  name: string;
  at: number;
  length?: number;
  /** Middle of the passengers' folding door. */
  door?: number;
  windows: Opening[];
  /** Small panes of frosted glass, and slats over an intake. */
  frosted?: Opening[];
  louvres?: [d0: number, d1: number, y0: number, y1: number][];
  /** Windows that go on over the shoulder of the roof, and how near the middle of it they come. */
  sky?: { panes: [d0: number, d1: number][]; to: number; far?: boolean };
  /** Whatever else is painted on the sides. */
  more?(pen: SidePen, at: (d: number) => number, body: string): void;
  /** What is on the roof instead of an air conditioner at each end. */
  roof?(kit: Car, look: Look, body: string): void;
  /** The end that leads, if there is no way through it, and the lamps on it. */
  face?(pen: FacePen, body: string, look: Look): void;
  lamps?: [y: number, z: number, size: number | [number, number]];
}

/** The gangway at the end of a train, with its door shut and a lamp and a window either side of it. */
function doorEnd(pen: FacePen, body: string, look: Look): void {
  pen.fill(-9.8, 9.8, pen.low, pen.high, body);
  pen.modelling(0.1);
  for (const [y0, y1] of look.lines) if (y0 > 9) pen.stripe(-9.8, 9.8, y0, y1, look.line);
  pen.round(-3.4, 3.4, 6.7, 21.9, 1, '#2c3036');
  pen.round(-2.75, 2.75, 7.4, 20.9, 0.3, shade(body, 0.92));
  pen.pane(-2.1, 2.1, 14.9, 19.7, 0.5, SASH, 0.18);
  for (const s of [-1, 1]) {
    pen.pane(...((s < 0 ? [-8.5, -3.95] : [3.95, 8.5]) as [number, number]), 15.1, 20.2, 0.7, SASH, 0.25);
    pen.fill(s * 7.9 - 0.6, s * 7.9 + 0.6, 9.2, 10.1, shade(body, 0.85));
  }
  pen.fill(-2, 2, 7.6, 9.4, shade(body, 0.8));
}

/** The power car has three windows there and no way through. */
function shutEnd(pen: FacePen, body: string, look: Look): void {
  pen.fill(-9.8, 9.8, pen.low, pen.high, body);
  pen.modelling(0.1);
  for (const [y0, y1] of look.lines) if (y0 > 9) pen.stripe(-9.8, 9.8, y0, y1, look.line);
  for (const s of [-1, 1]) pen.poly([[s * 2.3, 11.2], [s * 2.3, 11.8], [s * 6.9, 11.8], [s * 6.4, 11.2]], look.line);
  for (const [a0, a1] of [[-8.3, -3.4], [-2.2, 2.2], [3.4, 8.3]]) pen.pane(a0, a1, 14.8, 19.6, 0.7, GASKET, 0.25);
  pen.round(-2.3, 2.3, 9.9, 13.8, 0.6, '#f0eee6');
}

/** The last suite of the Twilight Express looks out over the track behind through three large windows. */
function suiteEnd(pen: FacePen, body: string, look: Look): void {
  const dark = shade(body, 0.5);
  pen.fill(-9.8, 9.8, pen.low, pen.high, body);
  pen.modelling(0.1);
  pen.stripe(-9.8, 9.8, 11, 11.5, look.line);
  pen.line([[-9.1, 12.6], [-9.1, 20], [9.1, 20], [9.1, 12.6]], 0.16, dark);
  for (const [a0, a1] of [[-8.5, -3.9], [-2.95, 2.95], [3.9, 8.5]]) pen.pane(a0, a1, 13.4, 19.5, 0.25, dark, 0.2);
  for (const s of [-1, 1]) pen.fill(s * 7.1 - 0.75, s * 7.1 + 0.75, 9.4, 12.5, shade(body, 0.7));
  pen.fill(-2.1, 2.1, 9.8, 12.9, shade(body, 0.8));
}

/** The gilded wings of the Twilight Express. */
function wings(pen: SidePen, x: number, y: number): void {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) pen.line([[x + s * 1.3, y + 0.5 + i * 0.3], [x + s * (3.4 + i * 0.35), y + 0.75 + i * 0.38]], 0.24, GILT);
    for (let i = 0; i < 3; i++) pen.line([[x + s * 1.1, y - 0.2 - i * 0.45], [x + s * (3.6 + i * 0.7), y - 0.3 - i * 0.45]], 0.2, GILT);
  }
  pen.line([[x - 1.1, y + 0.6], [x - 0.9, y - 0.8], [x, y - 1.4], [x + 0.9, y - 0.8], [x + 1.1, y + 0.6]], 0.2, GILT);
  pen.quiet(x - 5.4, x + 5.4, y - 1.7, y + 2);
}

/** The letters of the railway company, `h` high, with their lower left corner at (x, y). */
function jr(pen: SidePen, x: number, y: number, h: number, colour: string): void {
  const w = h * 2.05;
  const line = (points: [number, number][]): void =>
    pen.line(points.map(([a, b]) => [x + (pen.far ? 1 - a : a) * w, y + b * h] as const), h * 0.17, colour);
  line([[0.04, 0.42], [0.04, 0.24], [0.1, 0.1], [0.2, 0.07], [0.3, 0.1], [0.36, 0.24], [0.36, 0.92], [0.8, 0.92], [0.92, 0.85], [0.96, 0.7], [0.92, 0.54], [0.8, 0.47], [0.52, 0.47]]);
  line([[0.72, 0.47], [0.95, 0.06]]);
  pen.quiet(x, x + w, y, y + h);
}

// a pair of windows to every two compartments, and the washrooms at the other end
const BERTHS = row(21.4, 8, 8, 13.13);
const WASHROOMS: Opening[] = [[125, 129.2, 15.6, 17.4], [132.8, 137, 15.6, 17.4]];

const COACHES: Record<string, Coach> = {
  // オハネ25 118
  sleeper: { name: 'オハネ25 118', at: 74, door: 3.2, windows: [[12.9, 16.5], ...BERTHS], frosted: WASHROOMS, louvres: [[6.5, 10, 7.9, 10.2]] },
  // オハネフ25 211 and オハネフ25 2, with the guard's room at the end
  'sleeper-tail': {
    name: 'オハネフ25 211',
    at: 66,
    door: 13.8,
    windows: [[2.9, 6.6, 14.6, 20], ...BERTHS],
    frosted: WASHROOMS,
    louvres: [[17.6, 20.6, 9.6, 11.9]],
    face: doorEnd,
    lamps: [10.4, 6.6, 0.66],
  },
  // カニ24 104, with the generators that light and heat the train
  power: {
    name: 'カニ24 104',
    at: 58,
    length: 130,
    windows: [[24.3, 27.6], [29.5, 32.7], [56.7, 60], [62, 65.3], [116, 120]].map(([a, b]): Opening => [a, b, 13.3, 19.6]),
    more: (pen, at, body) => {
      const dark = shade(body, 0.45);
      for (const [d0, d1] of [[3.4, 6.3], [98.6, 104.4], [125.4, 129.4]]) {
        pen.seam(at(d1), at(d0), 7.2, 20.6, dark, 0.2);
        pen.pane(at(d1 - 0.5), at(d1 - 0.5 - Math.min(d1 - d0 - 1, 2.6)), 13.6, 19.6, 0.4, SASH, 0.18);
      }
      for (const d of [19, 40.3, 50.6, 73.4]) pen.louvre(at(d + 3.7), at(d), 13.2, 19.7, 13, shade(body, 0.6), shade(body, 1.12));
      jr(pen, at(94.8), 13.1, 6, '#f0f0ea');
    },
    face: shutEnd,
    lamps: [10.2, 6.6, 0.66],
  },
  // マニ24 502, rebuilt from a mail van
  'power-500': {
    name: 'マニ24 502',
    at: 83,
    length: 130,
    windows: [[9.1, 14.5], [33.8, 39], [42.7, 47.8], [75.5, 80.2], [83.8, 87.9], [112.1, 116.5], [119.1, 123.8]].map(([a, b]): Opening => [a, b, 13.7, 18.6]),
    more: (pen, at, body) => {
      const dark = shade(body, 0.45);
      for (const [d0, d1] of [[0.9, 5.1], [99.3, 105.6]]) {
        pen.seam(at(d1), at(d0), 7.2, 20.4, dark, 0.2);
        pen.pane(at(d1 - 0.9), at(d0 + 0.9), 14, 19.2, 0.6, SASH, 0.18);
      }
      jr(pen, at(30.3), 13.5, 5.6, '#f0f0ea');
    },
    face: shutEnd,
    lamps: [10.2, 6.6, 0.66],
  },
  // スハネ25 501: rooms for one, half of them up under the roof, and a lounge
  lobby: {
    name: 'スハネ25 501',
    at: 71,
    door: 3.6,
    windows: [...row(19.2, 4, 4.5, 12.55, 13.2, 16.6), [65.1, 69.6, 13.3, 18.6], [74.8, 82.5, 13.3, 18.6], [88, 95.8, 13.3, 18.6], [100.9, 105.5, 13.3, 18.6]],
    sky: { panes: [[12.3, 18.4], [25, 31.1], [37.5, 43.6], [50.1, 56.1]], to: 6.3 },
    more: (pen, at) => {
      pen.poly([[at(123), 13.8], [at(127.4), 13.8], [at(127), 15.4], [at(126.2), 17], [at(125.2), 17.8], [at(124.2), 17], [at(123.4), 15.4]], '#e4cf9a');
      pen.round(at(136.6), at(132.8), 18.4, 20, 0.2, '#f1efe4');
    },
  },
  // オハネ25 521: a sofa by the lower window turns into one bed, and the other is up by the one in the roof
  twin: {
    name: 'オハネ25 521',
    at: 11.5,
    door: 3.9,
    windows: row(12.6, 10, 8, 10.6, 12.9, 16.9),
    louvres: [[7.2, 11.2, 21.4, 22.4]],
    sky: { panes: row(11.9, 7, 9.2, 10.55).map(([a, b]) => [a, b]), to: 6.3 },
    more: (pen, at) => wings(pen, at(76), 9.6),
  },
  // オハ25 552, the "Salon du Nord"
  salon: {
    name: 'オハ25 552',
    at: 11,
    door: 3.5,
    windows: row(56.2, 5, 10.2, 11.75, 14.1, 22.6),
    frosted: [[133.2, 137.2, 17.2, 18.9], [133.2, 137.2, 19.6, 21.3]],
    louvres: [[6.9, 10.7, 21.6, 22.5], [14.4, 16.9, 16, 17.8]],
    sky: { panes: row(56.2, 5, 10.2, 11.75).map(([a, b]) => [a, b]), to: 6.2 },
    more: (pen, at) => {
      wings(pen, at(36), 17.6);
      pen.text('Salon du Nord', at(36), 17.4, 0.7, GILT, 3);
    },
  },
  // オハネフ25 502
  guard: {
    name: 'オハネフ25 502',
    at: 18.6,
    door: 11.8,
    windows: [[1.1, 5, 13.9, 19.5], [23.1, 27.1], ...row(32.5, 7, 8, 13.6)],
    louvres: [[15.4, 19.6, 21.4, 22.4]],
    more: (pen, at) => wings(pen, at(70.5), 9.6),
    face: doorEnd,
    lamps: [10.4, 6.6, 0.66],
  },
  // スロネ25 503, one large room and four small ones, each with a bath
  suite: {
    name: 'スロネ25 503',
    at: 10.4,
    door: 4.4,
    windows: [[13.2, 20.7], [40.7, 48.3], [67.3, 74.8], [92.7, 100.3], [121.5, 129.2]],
    more: (pen, at) => wings(pen, at(70), 9.6),
  },
  // スロネフ25 501: the suite with a window on the track behind
  'suite-tail': {
    name: 'スロネフ25 501',
    at: 128,
    door: 123,
    windows: [[2.5, 10.3, 13.3, 19.6], [38.9, 48.4, 13.9, 19.9], [65.6, 75.2], [79.9, 89.7], [107.3, 117.1], [132.5, 135.7, 14, 18.6]],
    louvres: [34, 59, 100.5].map((d) => [d, d + 1.6, 19.7, 21.3]),
    more: (pen, at) => wings(pen, at(24.8), 16.6),
    face: suiteEnd,
    lamps: [10.9, 7.1, [0.9, 2.6]],
  },
};

function side24(pen: SidePen, livery: Livery, look: Look, kind: string): void {
  const coach = COACHES[kind];
  const at = (d: number): number => pen.width - d;
  const { body } = livery;
  const dark = shade(body, 0.45);
  pen.fill(0, pen.width, pen.low, pen.high, body);
  pen.modelling(0.12);
  pen.fill(0, pen.width, 22, 22.6, shade(body, 0.72));
  for (const [y0, y1] of look.lines) pen.stripe(0, pen.width, y0, y1, look.line);
  if (coach.door !== undefined) {
    const d = at(coach.door);
    pen.fill(d - 2.6, d + 2.6, pen.low, 20.6, body);
    pen.seam(d - 2.6, d + 2.6, pen.low, 20.6, dark, 0.2);
    if (look === LOOKS.twilight) {
      pen.stripe(d - 2.5, d + 2.5, 11, 11.5, look.line);
      pen.pane(d - 1.6, d + 1.6, 13.8, 18.8, 0.6, dark, 0.15);
    } else {
      pen.line([[d, pen.low], [d, 20.6]], 0.16, dark);
      pen.pane(d - 1.9, d - 0.45, 13.6, 19.2, 0.6);
      pen.pane(d + 0.45, d + 1.9, 13.6, 19.2, 0.6);
    }
    pen.round(d - 1.5, d + 1.5, 20.9, 21.8, 0.2, '#f1efe4');
    pen.text('寝台', d, 21.34, 0.62, '#23366a');
  }
  for (const [d0, d1, y0, y1] of coach.windows) pen.pane(at(d1), at(d0), y0 ?? look.glass[0], y1 ?? look.glass[1], 0.55, SASH, 0.2);
  for (const [d0, d1, y0 = 0, y1 = 0] of coach.frosted ?? []) pen.pane(at(d1), at(d0), y0, y1, 0.35, '#e4e2d6', 0.2);
  for (const [d0, d1, y0, y1] of coach.louvres ?? []) pen.louvre(at(d1), at(d0), y0, y1, Math.round((y1 - y0) / 0.42), dark, shade(body, 1.15));
  coach.more?.(pen, at, body);
  pen.text(further(look.names?.[kind] ?? coach.name, livery.nth), at(coach.at), 9.3, 0.95, look.letters);
}

/** An air conditioner on the roof: arched, upright at its outer end x and sloping down to the roof at the other. */
function cooler(kit: Car, coat: Paint, x: number, long: number, s: 1 | -1): void {
  const [half, top] = [6.8, crown(S24) + 1.6];
  const base = roofAt(S24, half) - 0.3;
  const arch = Array.from({ length: 17 }, (_, i): [number, number] => {
    const a = (Math.PI * i) / 16;
    return [half * Math.cos(a), base + (top - base) * Math.sin(a) ** 0.8];
  });
  const slope = (_z: number, y: number): number => x - s * (long - (y - base) * 1.7);
  kit.add(coat, s > 0 ? skin(arch, slope, x) : skin(arch, x, slope));
  const outer = facePolygon(arch, s * x);
  const inner = facePolygon(arch, 0);
  (s > 0 ? inner : outer).rotateY(Math.PI);
  const p = inner.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, slope(0, p.getY(i)));
  inner.computeVertexNormals();
  kit.add(coat, outer, inner);
  for (const z of [-2, 2]) kit.add(M.grille, box(5, 0.16, 2.8, x - s * 5, top - 0.02, z));
}

/** The roof stands higher over the engines of a power car, for `bays` lengths from x0, with grilles on its shoulders. */
function overEngines(kit: Car, x0: number, bays: number): void {
  const bay = 16.2;
  const rise = (z: number): number => 22.9 + 4.1 * Math.sqrt(Math.max(1 - (z / 9.4) ** 2, 0));
  const hump = Array.from({ length: 21 }, (_, i): [number, number] => {
    const z = 9.35 * Math.cos((Math.PI * i) / 20);
    return [z, rise(z)];
  });
  const x1 = x0 + bays * bay;
  kit.add(paint('#aaa69a'), skin(hump, x0, x1), facePolygon(hump, x1), facePolygon(hump, -x0).rotateY(Math.PI));
  const shoulder = Array.from({ length: 6 }, (_, i): [number, number] => [7.9 - i * 0.8, rise(7.9 - i * 0.8) + 0.08]);
  const other = shoulder.map(([z, y]): [number, number] => [-z, y]).reverse();
  for (let i = 0; i < bays; i++) {
    const from = x0 + i * bay;
    for (const x of [from + 1.6, from + 6.9]) kit.add(M.grille, skin(shoulder, x, x + 4.8), skin(other, x, x + 4.8));
    kit.add(M.bogie, skin(hump.map(([z, y]): [number, number] => [z * 1.004, y + 0.06]), from - 0.15, from + 0.15));
  }
}

/** Something laid on the shoulders of the roof from x0 to x1, from the gutter to `to` off the middle, `lift` clear of it. */
function shoulders(x0: number, x1: number, to: number, lift: number): THREE.BufferGeometry[] {
  const right = Array.from({ length: 9 }, (_, i): [number, number] => {
    const z = to + (S24.half - to) * Math.cos((Math.PI * i) / 16);
    return [z + lift, roofAt(S24, z) + lift];
  });
  return [skin(right, x0, x1), skin(right.map(([z, y]): [number, number] => [-z, y]).reverse(), x0, x1)];
}

/** The lamps of one that has none of its own and is the last of a train, at the end that leads, as it runs turned round. */
function lanterns(kit: Car, L: number): void {
  for (const z of [-7.2, 7.2]) kit.add(M.dark, rod(0.75, 0.5, 'x', L / 2 + 0.2, 9.6, z, 16)).lamp('tail', 0.5, L / 2 + 0.5, 9.6, z);
}

export function sleeper(kind: string, livery: Livery, last = false): Car {
  if (kind === 'diner') return diner(livery, last);
  const look = LOOKS[livery.id];
  const coach = COACHES[kind];
  const { length: L = LENGTH, face, lamps, sky } = coach;
  const body = paint(livery.body);
  return buildCar({
    length: L,
    shape: S24,
    roof: paint('#aaa69a'),
    side: (pen) => side24(pen, livery, look, kind),
    face: face && ((pen) => face(pen, livery.body, look)),
    front: { knee: 22.2, lean: 1.1, bow: 1.8, flat: 8 },
    end: (pen) => plainEnd(pen, livery.body),
    gangways: { front: !face, rear: true },
    fit: (kit, nose) => {
      if (kind === 'power') overEngines(kit, L / 2 - 80, 4);
      else if (kind === 'power-500') overEngines(kit, -L / 2 + 6, 7);
      else for (const s of [-1, 1] as const) cooler(kit, look.cooler, s * (L / 2 - 2.4), 15, s);
      if (sky) {
        const wall = sky.panes[0][0] < 40;
        const [first, last] = [sky.panes[0][0] - 1.2, sky.panes[sky.panes.length - 1][1] + 1.2];
        if (wall && kind === 'lobby') kit.add(body, ...shoulders(L / 2 - last, L / 2 - first, sky.to - 0.5, 0.06));
        for (const [d0, d1] of sky.panes) {
          kit.add(M.grille, ...shoulders(L / 2 - d1 - 0.2, L / 2 - d0 + 0.2, sky.to - 0.25, 0.1));
          kit.add(GLASS, ...shoulders(L / 2 - d1, L / 2 - d0, sky.to, 0.16));
        }
      }
      // the floor is a step lower where the doors are
      if (coach.door !== undefined) kit.add(body, box(6.3, 1, 18.4, L / 2 - coach.door - 0.05, 6.3, 0));
      kit.add(M.dark, box(L - 20, 0.8, 5, 0, 7.4, 0), hung(-20, 11, 5, 4.4, 4.6, 7.4), hung(-4, 9, 5, 4.4, 4.2, 7.4), hung(8, 8, 5, 4.4, 4.6, 7.4));
      kit.add(M.dark, tank(24, 14, 5, 1.6), hung(-14, 13, -5, 4.4, 4.6, 7.4), hung(6, 11, -5, 4.4, 4.2, 7.4), tank(25, 13, -5, 1.6));
      coupler(kit, -L / 2, -1);
      coupler(kit, L / 2, 1);
      if (last && !face) lanterns(kit, L);
      if (!face || !lamps) return;
      const [y, across, size] = lamps;
      const x = nose(y, across);
      for (const z of [-across, across]) {
        if (typeof size === 'number') kit.add(body, rod(size * 1.4, 0.4, 'x', x + 0.1, y, z, 20));
        kit.lamp('tail', size, x + 0.25, y, z);
        // the cables that hang beside the coupling
        for (const dz of [-1.8, 0, 1.8]) kit.add(M.dark, box(1.9, 2.1, 1.1, L / 2 - 1.5, 6.1, z + dz));
        kit.add(M.steel, bar([L / 2 - 0.8, 5.4, z], [L / 2 - 0.6, 3.6, z * 0.72], 0.3));
      }
      const flat = nose(11.8);
      kit.sign(3.6, 2.8, look.sign, (board) => board.translate(flat + 0.12, 11.85, 0));
    },
  });
}

/**
 * スシ24. The dining cars had been those of electric expresses, and kept their
 * rounder and lower bodies. The kitchen is at the end that leads.
 */
function diner(livery: Livery, last: boolean): Car {
  const L = 133.3;
  const look = LOOKS[livery.id];
  const { body } = livery;
  const twilight = look === LOOKS.twilight;
  const lines = twilight ? look.lines : [[19.9, 20.25], [11.9, 12.45], [7.1, 7.45]];
  const tables = row(63.9, 5, 9.4, 12.46, 13.8, twilight ? 17.9 : 18.2);
  return buildStreamliner({
    length: L,
    px: 14,
    endWall: body,
    stations: [{ d: 0, top: 23.2, bottom: 6.3, half: 9.83, belt: 11.5, e: 3.2, tuck: 1 }],
    side: (pen) => {
      const at = (d: number): number => L - d;
      const dark = shade(body, 0.45);
      pen.fill(0, L, pen.low, pen.high, body);
      pen.modelling(0.1);
      pen.fill(0, L, 20.9, pen.high, '#94918a');
      pen.fill(0, L, 20.6, 20.9, shade(body, 0.6));
      for (const [y0, y1] of lines) pen.stripe(0, L, y0, y1, look.line);
      const windows: Opening[] = pen.far
        ? [[5, 9.1, 15.3, 18.9], ...row(12.6, 5, 8.2, 9.76, 15.4, 19.4), ...tables] // the corridor past the kitchen
        : [[27.5, 34, 15.2, 18.2], [36.5, 43.2, 15.2, 18.2], [55.1, 61.5, 13.8, 18.2], ...tables, [127.3, 131.4, 13.8, 18.2]];
      for (const [d0, d1, y0 = 0, y1 = 0] of windows) pen.pane(at(d1), at(d0), y0, y1, 0.6, SASH, 0.2);
      if (pen.far) {
        pen.seam(at(10.1), at(4.2), 7.2, 20.2, dark, 0.18);
        pen.louvre(at(63), at(60.9), 13.6, 16.4, 6, dark, shade(body, 1.2));
      } else {
        pen.seam(at(25.4), at(19.7), 7.4, 19.4, dark, 0.18);
        pen.pane(at(24.4), at(21.4), 15, 18.2, 0.4);
      }
      pen.text(further(twilight ? 'スシ24 2' : 'スシ24 504', livery.nth), at(pen.far ? 72 : 54), 9.2, 0.95, look.letters);
      if (twilight) wings(pen, at(pen.far ? 129 : 12), 16);
      else pen.text('GRAND CHARIOT', at(10), 16.2, 0.9, GOLD, 9);
    },
    fit: (kit) => {
      for (const x of [-52, -32, -12, 8, 28, 48]) {
        // on the twilight's cars they are the older round ones
        if (twilight) kit.add(M.light, rod(5, 2, 'y', x, 23.8, 0, 26, 4.2), box(9, 1.2, 5, x, 23.5, 0));
        else kit.add(M.light, box(8.4, 1.5, 8.4, x, 23.6, 0), box(7.6, 0.5, 7, x, 24.5, 0));
        for (const z of [-4.25, 4.25]) kit.add(M.grille, box(4.4, 0.9, 0.12, x, 23.7, twilight ? z * 1.12 : z));
      }
      for (const z of [-5.2, 5.2]) kit.add(M.dark, hung(-22, 14, z, 4.4, 4.8, 7.4), tank(-3, 16, z, 1.7), tank(15, 15, z, 1.7), hung(30, 9, z, 4.2, 4.2, 7.4));
      kit.add(M.dark, box(L - 14, 0.8, 5, 0, 7.4, 0));
      coupler(kit, -L / 2, -1);
      coupler(kit, L / 2, 1);
      if (last) lanterns(kit, L);
    },
  });
}
