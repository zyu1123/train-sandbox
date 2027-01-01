import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { Assembly, bar, box, rod, shade } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { type BogieStyle, Car, FacePen, GASKET, M, type SidePen, loft, prism, rounded, slab, slabUp, tapered } from '../kit';
import { FITTINGS, REAR, RED_GLAZE, type Recess, type Row, Skin, type Spot, backAt, belly, coil, cornered, damper, emblem, frontSheet, horn, insulator, knuckle, lid, pantograph, plateNumber, rail, tube, wayAlong } from './shaoshan';

// ---------------------------------------------------------------------------
// SS1, measured through the cameras of four photographs at once: 0681 from the left, 1249, 0675 and 1245 from the right. The two
// paints are those of 1249, whose plates spell the name in characters, and of 0681, which is preserved.

const L = 121.25;
const HALF = 9.5;
/** Heights: the foot of the front, the ledge round it, the gutter, and what the gear on the roof stands on. */
const [LOW, LEDGE, GUTTER, DECK] = [3.66, 9.6, 22.6, 24.55];
/** Radius of the upright corners, and how far the front is bowed. */
const [CORNER, BOW] = [2.2, 0.01];
/** Where the shoe of a pantograph is, back from its end. */
const SHOE = 27.9;

const FRONT: Row[] = [[LOW, 0, HALF], [LEDGE, 0.6, HALF], [GUTTER, 1.64, HALF]];
/** The drawing of the front goes round the corners and a little way along the sides, as the windows do. */
const plan = (half: number): [number, number][] => {
  const line = cornered(CORNER, BOW)(half).map(([a, d]): [number, number] => [a, d]);
  const [a, d] = line[line.length - 1];
  return [...line, [a, d + 0.7]];
};
const EDGE = plan(HALF).at(-1)?.[1] ?? 0;
const GIRTH = wayAlong(plan(HALF)).at(-1) ?? HALF;
/** Where the front is at a height, `a` from its middle. */
const front = (y: number, a = 0): number => L / 2 - backAt(FRONT, y) - BOW * a ** 2;

/** The front seen from above at a height, `out` in front of it, from the right-hand side round to the left. */
function brow(y: number, out: number, r = CORNER + out): [number, number][] {
  const right = cornered(r, BOW)(HALF + out).map(([a, d]): [number, number] => [front(y) + out - d, a]);
  return [...right.slice(1).reverse(), ...right.map(([x, z]): [number, number] => [x, -z])];
}

interface Look {
  upper: string;
  green: string;
  white: string;
  /** The ridges of the big panel and the grooves between them. */
  ridge: string;
  groove: string;
  /** The depot: its two halves on either side of the badge of the railways, and how large they are written. */
  depot: readonly [string, string];
  letters: number;
  /** The ring round the number of the cab: its colour, place and size. */
  ring: readonly [color: string, d: number, y: number, r: number];
  /** The number plates: at the side from where to where, and in front how wide and high, at what height, and how far off the wall. */
  plate: readonly [d0: number, d1: number, y0: number, y1: number];
  shield: readonly [wide: number, high: number, y: number, out: number];
  number: (pen: FacePen | SidePen, livery: Livery, x: number, y: number, size: number) => void;
  /** The warning beside the V: how far out, how high, and how far apart its two lines are. */
  warning: readonly [a: number, y: number, apart: number];
  /** What is written beside the coupler. */
  label: string;
  /** The two wipers seen from in front: where they turn, and the two ends of the blade. */
  wipers: readonly (readonly (readonly [number, number])[])[];
  /** Two panes in the side window, of which one slides. */
  sliding: boolean;
  roof: Paint;
  glaze: Paint;
  rim: Paint;
  rails: Paint;
  /** Slats on the side of a housing on the roof and how high each of them is, and what is on the roof of the cab. */
  slats: readonly [count: number, high: number];
  onCab: (end: Assembly, p: Look) => void;
  /** The middle of the roof: its insulators as distance from cab II, place across, height of the head and radius; the line along them. */
  posts: readonly (readonly [d: number, a: number, head: number, r: number])[];
  wire: readonly (readonly [d: number, y: number, a: number])[];
  /** Whether the bushing of the transformer can be seen, and what type of pantograph the engine has. */
  bushing: boolean;
  arms: Parameters<typeof pantograph>[5];
}

const RED = '#b23a3e';
const digitsOf = (livery: Livery): string => String(livery.number).padStart(4, '0');

const LOOKS: Record<string, Look> = {
  tangshan: {
    upper: '#9fcbbd', green: '#33594f', white: '#e6e5dc', ridge: '#46575a', groove: '#2f4044', depot: ['京局', '唐段'], letters: 1.1,
    ring: ['#bcd6da', 10.3, 12.56, 0.6], plate: [8.2, 12.45, 13.32, 14.6], shield: [6, 1.36, 8.74, 0.25],
    // the name is written in two narrow characters
    number: (pen, livery, x, y, size) => {
      const way = 'far' in pen && pen.far ? -1 : 1;
      const places = [-1.68, -1.04, -0.55, 0, 0.72, 1.5];
      [...'韶山', ...digitsOf(livery)].forEach((c, i) => pen.text(c, x + way * places[i] * size, y, (i < 2 ? 0.92 : 1.12) * size, WHITE, (i < 2 ? 0.62 : 0.72) * size, 'hei'));
    },
    warning: [6.53, 13.5, 0.72], label: '', wipers: [[[-4.2, 22], [-4.78, 20.96], [-7.69, 18.7]], [[4.25, 22], [4.14, 21.65], [5.14, 18.84]]], sliding: true,
    roof: paint('#8d9298'), glaze: RED_GLAZE, rim: paint('#9a9c98'), rails: paint('#4a4f50'), slats: [11, 0.17], onCab: flatCooler,
    posts: [[46.6, -3, 28.1, 0.55], [56.4, -0.3, 27.9, 0.6], [58.5, 0, 28.5, 0.55], [63.6, 0, 29.2, 0.6], [67.4, 0, 27.7, 0.6]],
    wire: [[34, 27.5, 0], [46.6, 28.25, -3], [58.5, 28.65, 0], [63.6, 29.35, 0], [67.4, 27.85, 0], [87.2, 27.5, 0]],
    bushing: false, arms: { ahead: 1.55, lower: 10.4, upper: 12.58, knee: 1.4, strips: 1.85 },
  },
  taiyuan: {
    upper: '#b7c2c7', green: '#3a7f6a', white: '#e9e9e2', ridge: '#79b19c', groove: '#1f5546', depot: ['太局', '太段'], letters: 0.95,
    ring: ['#e9e9e2', 10.1, 11.85, 0.52], plate: [7.7, 12.65, 13.4, 14.64], shield: [6.85, 1.42, 8.78, 0.5],
    number: (pen, livery, x, y, size) => plateNumber(pen, '1', digitsOf(livery), x, y, size * 1.12, size * 0.67, WHITE, 0.08),
    warning: [7.42, 13.9, 1.05], label: '总风管', wipers: [[[-4.2, 21.9], [-4.1, 21.4], [-3.34, 17.4]], [[4.4, 22], [5.45, 20.3], [6.8, 17.6]]], sliding: false,
    roof: paint('#969da3'), glaze: paint('#5a5e61'), rim: paint('#eceae2'), rails: paint('#8f8574'), slats: [14, 0.08], onCab: tallCooler,
    posts: [[49, -3, 27.9, 0.4], [56.9, -0.4, 28.1, 0.72], [58.9, 0, 28.5, 0.58], [76.4, 0, 28.45, 0.74]],
    wire: [[34, 27.5, 0], [41, 28.45, 0], [58.9, 28.65, 0], [76.4, 28.6, 0], [84, 28.4, 0], [87.2, 27.5, 0]],
    bushing: true, arms: { ahead: 1.55, lower: 10.4, upper: 12.603, knee: 1.4, strips: 1, feet: [[4.4, 3.3], [4.4, -3.3], [-0.3, 3.3], [-0.3, -3.3]] },
  },
};

const WHITE = '#efece1';

function side(pen: SidePen, livery: Livery, p: Look): void {
  pen.fill(0, L, LOW, GUTTER, p.upper);
  const ends = [(d: number): number => L - d, (d: number): number => d];
  const field = (line: readonly (readonly [number, number])[], color: string): void =>
    pen.poly([...line.map(([d, y]) => [ends[0](d), y] as const), ...[...line].reverse().map(([d, y]) => [ends[1](d), y] as const)], color);
  // the white band climbs beside the door to the top of the big panel
  field([[-1, LOW], [-1, 16.1], [14.6, 16.1], [19.05, 19.02]], p.white);
  field([[-1, LOW], [-1, 15.2], [14.6, 15.2], [19.07, 18.57]], p.green);
  pen.fill(0, L, 8.3, LEDGE, p.white);
  pen.stripe(0, L, 9.38, 9.45, shade(p.white, 0.82));
  for (const on of ends) {
    const span = (a: number, b: number): [number, number] => [Math.min(on(a), on(b)), Math.max(on(a), on(b))];
    pen.pane(...span(5.6, 8.85), 17, 20.85, 0.4, GASKET, 0.2);
    if (p.sliding) pen.fill(...span(7.1, 7.4), 17, 20.85, GASKET);
    pen.fill(...span(15.05, 17.82), 7.42, 8.2, '#2b3230');
    // the plate of the number, with a white edge
    const [d0, d1, y0, y1] = p.plate;
    pen.fill(...span(d0, d1), y0, y1, p.white);
    pen.fill(...span(d0 + 0.13, d1 - 0.13), y0 + 0.13, y1 - 0.13, RED);
    pen.quiet(...span(d0 - 0.1, d1 + 0.1), y0 - 0.1, y1 + 0.1);
    p.number(pen, livery, on((d0 + d1) / 2), (y0 + y1) / 2, 0.95);
    const [color, d, y, r] = p.ring;
    pen.disc(on(d), y, r, color);
    pen.disc(on(d), y, r * 0.78, p.green);
    pen.text(on(0) ? 'Ⅰ' : 'Ⅱ', on(d), y, r * 1.35, color, undefined, 'song');
    for (const at of [27.3, 37.8]) pen.text('▲', on(at), 6.75, 0.5, p.white, undefined, 'hei');
  }
  for (const x of [-31.7, -19, -6.33, 6.33, 19, 31.7]) pen.pane(L / 2 + x - 1.66, L / 2 + x + 1.66, 20.38, 21.62, 0.5, GASKET, 0.24);
  const way = pen.far ? -1 : 1;
  p.depot.forEach((half, i) => pen.text(half, L / 2 + way * (i * 2 - 1) * p.letters * 1.82, 11.5, p.letters, p.white, undefined, 'hei'));
  emblem(pen, L / 2, 11.48, p.letters * 0.62, p.white, p.green);
  pen.fill(L / 2 - 1.4, L / 2 + 1.4, 6.78, 8.42, p.white);
  pen.fill(L / 2 - 1.28, L / 2 + 1.28, 6.9, 8.3, RED);
  pen.text('韶山1型', L / 2, 7.92, 0.5, WHITE, undefined, 'xing');
  pen.text('电力机车', L / 2, 7.42, 0.36, WHITE, undefined, 'hei');
  pen.text('株洲电力机车工厂', L / 2, 7.08, 0.2, WHITE, undefined, 'hei');
  pen.quiet(L / 2 - 1.5, L / 2 + 1.5, 6.68, 8.5);
}

function face(pen: FacePen, p: Look): void {
  const w = pen.width / 2;
  pen.fill(-w, w, LOW, GUTTER, p.upper);
  // the bands meet in a V under the badge
  const vee = (tip: number, wide: number, top: number): [number, number][] => [[-w, LOW], [-w, top], [-wide, top], [0, tip], [wide, top], [w, top], [w, LOW]];
  pen.poly(vee(11.85, 6.2, 16.1), p.white);
  pen.poly(vee(10.6, 6.6, 15.2), p.green);
  pen.fill(-w, w, 8.3, LEDGE, p.white);
  const [out, y, apart] = p.warning;
  for (const s of [-1, 1]) {
    const span = (a: number, b: number): [number, number] => (s < 0 ? [-b, -a] : [a, b]);
    pen.pane(...span(0.52, 7.99), 17.09, 21.48, 0.7, GASKET, 0.22);
    pen.pane(...span(9.17, 10.8), 17.17, 21.4, 0.55, GASKET, 0.22);
    // seen from in front it always reads: 电化区段 严禁攀登
    ['电化', '区段', '严禁', '攀登'].forEach((words, i) => pen.text(words, s * out + (i % 2 ? 0.62 : -0.62), y + (i < 2 ? apart / 2 : -apart / 2), 0.46, p.white, undefined, 'hei'));
    pen.poly([[0.16, 0.42], [-0.2, -0.04], [0.02, -0.04], [-0.12, -0.42], [0.22, 0.08], [0, 0.08]].map(([a, b]) => [s * out + a, y + b]), p.white);
    pen.quiet(s * out - 0.35, s * out + 0.35, y - 0.5, y + 0.5);
  }
  for (const [hinge, from, to] of p.wipers) {
    pen.line([hinge, from, to], 0.2, '#24292b');
    pen.disc(hinge[0], hinge[1], 0.24, '#24292b');
  }
  pen.fill(-2.45, 2.45, 3.9, 6.2, '#2c3533');
  if (p.label) pen.text(p.label, 2.92, 5.1, 0.36, p.white, undefined, 'hei');
}

/** The same small drawing at several places on both ends, on a flat shape that stands facing forwards. */
function signs(kit: Car, shape: THREE.BufferGeometry, [wide, high]: readonly [number, number], draw: (pen: FacePen) => void, places: readonly Spot[]): void {
  const pen = new FacePen(wide / 2, -high / 2, high / 2, 32);
  draw(pen);
  for (const at of places) {
    for (const turn of [0, Math.PI]) kit.paste(pen.canvas, shape.clone().rotateY(Math.PI / 2).translate(...at).rotateY(turn));
  }
}

/** Badge, number and the faces of the lamps. */
function marks(kit: Car, livery: Livery, p: Look): void {
  signs(kit, new THREE.CircleGeometry(1.5, 28), [3, 3], (pen) => {
    pen.disc(0, 0, 1.5, p.white);
    pen.disc(0, 0, 1.36, RED);
    emblem(pen, 0, 0.02, 0.92, p.white, RED);
  }, [[front(14.53) + 0.52, 14.53, 0]]);
  const [wide, high, y, out] = p.shield;
  signs(kit, new THREE.PlaneGeometry(wide, high), [wide, high], (pen) => {
    pen.fill(-wide / 2, wide / 2, -high / 2, high / 2, RED);
    p.number(pen, livery, 0, 0, 1.4);
  }, [[front(y) + out + 0.05, y, 0]]);
  signs(kit, new THREE.PlaneGeometry(3.15, 1.65), [3.15, 1.65], (pen) => {
    pen.fill(-1.6, 1.6, -0.85, 0.85, '#c6c4b8');
    for (const a of [-1.42, 0.06]) pen.round(a, a + 1.36, -0.68, 0.68, 0.14, '#a19f91');
  }, [-6.775, 6.775].map((z): Spot => [L / 2 - 0.25, 11.775, z]));
}

/** What stands out from the front: the ledge, rails under the windows, the housings of the lamps, badge and number plate. */
function trim(end: Assembly, p: Look): void {
  const ledge = brow(LEDGE, 0.85, 2.6);
  end.add(paint(shade(p.green, 0.9)), slab([[L / 2 - 12.8, HALF - 0.05], ...ledge, [L / 2 - 12.8, 0.05 - HALF]], LEDGE - 0.1, LEDGE + 0.08));
  const [wide, high, y, out] = p.shield;
  end.add(paint(p.white), rod(1.5, 0.5, 'x', front(14.53) + 0.22, 14.53, 0, 28)).add(paint(RED), box(out + 0.3, high, wide, front(y) + out / 2 - 0.15, y, 0));
  for (const z of [-1, 1]) {
    end.add(paint(shade(p.green, 1.05)), box(2.4, 1.65, 3.15, L / 2 - 1.5, 11.775, z * 6.775));
    const [from, to] = [1.6, 7.1].map((a): Spot => [front(16.25, a) + 0.6, 16.25, z * a]);
    end.add(p.rails, bar(from, to, 0.24), ...[from, to].map(([x, up, a]) => box(0.6, 0.2, 0.2, x - 0.28, up, a)));
    // a ledge to lean on under the side window, and the lug by which the engine is lifted
    end.add(p.rails, box(8.2, 0.2, 0.55, L / 2 - 8.2, 16.2, z * (HALF + 0.24)));
    end.add(paint(p.white), rod(0.6, 0.36, 'z', L / 2 - 27.3, 8.5, z * (HALF + 0.12), 16));
  }
}

// ---------------------------------------------------------------------------
// The roof

/** The domed roof of a cab, cut off upright at its back. */
function dome(end: Assembly, p: Look): void {
  const [d, half, back] = [1.88, 9.66, 12.45];
  const levels = [[25.92, 9.6], [25.8, 6.3], [25.5, 4], [25.2, 2.4], [24.95, 1.4], [24.55, 0.75], [24, 0.3], [23.4, 0.05], [22.85, 0]] as const;
  const rings = levels.map(([y, inset]): Spot[] => {
    const right = cornered(Math.max(2.7 - inset, 0.05), BOW)(half - inset).map(([a, b]): Spot => [L / 2 - d - inset - b, y, a]);
    return [[L / 2 - back, y, half - inset], ...right.slice(1).reverse(), ...right.map(([x, , a]): Spot => [x, y, -a]), [L / 2 - back, y, inset - half]];
  });
  const cut = rings.map(([[, y, a]]): [number, number] => [a, y]).reverse();
  end.add(p.roof, loft(rings.map((ring) => ring.map(([x, y, z]): [number, number, number] => [x, y, z]))));
  end.add(p.roof, prism([...cut, ...cut.map(([a, y]): [number, number] => [-a, y]).reverse()], L / 2 - back, L / 2 - back + 0.1));
  end.add(p.roof, rod(1.12, 3, 'x', L / 2 - 2.7, 24.42, 0, 24)).add(p.rim, rod(1.24, 0.34, 'x', L / 2 - 1.2, 24.42, 0, 24));
}

/** On the cab of 1249: a wide cooler with two fans that blow forwards, and a horn on either side. */
function flatCooler(end: Assembly, p: Look): void {
  const at = (d: number): number => L / 2 - d;
  end.add(M.dark, box(3.4, 0.5, 5, at(8.3), 25.95, -0.5)).add(M.light, box(3.3, 1.65, 5, at(8.3), 27, -0.5), box(3.5, 0.12, 5.2, at(8.3), 27.86, -0.5));
  end.add(M.grille, ...[1.3, -0.2].map((z) => rod(0.58, 0.1, 'x', at(6.62), 27, z, 18)), ...[-3.02, 2.02].map((z) => box(2.3, 1.1, 0.08, at(8.5), 27.05, z)));
  end.add(p.roof, box(3.9, 0.4, 2.6, at(4.7), 25.95, 0));
  for (const z of [-4.9, 4.9]) horn(end, at(4.6), 25.8, z, p.roof, 25.2);
}

/** On the cab of 0681: a tall cooler on a stand, two whistles, two horns side by side, and an aerial. */
function tallCooler(end: Assembly, p: Look): void {
  const at = (d: number): number => L / 2 - d;
  end.add(p.roof, box(5, 0.9, 2.9, at(5.4), 25.9, 1.5), box(4.3, 1.95, 1.8, at(6.35), 27.33, 1.85));
  end.add(M.grille, box(3, 1.4, 0.08, at(6.3), 27.3, 0.92), box(0.08, 1.5, 1.4, at(4.17), 27.33, 1.85));
  for (const d of [3.4, 4]) end.add(p.roof, rod(0.24, 1.15, 'y', at(d), 26.9, 0.35, 12), rod(0.36, 0.18, 'y', at(d), 26.45, 0.35, 12));
  for (const [z, y] of [[-3, 25.95], [-4.9, 25.65]]) end.add(p.roof, rod(0.12, 1.7, 'x', at(4.6), y, z, 8), rod(0.13, 0.6, 'x', at(3.6), y, z, 14, 0.42), box(0.7, 0.8, 1, at(5.4), y - 0.2, z)).add(M.grille, rod(0.3, 0.06, 'x', at(3.29), y, z, 12));
  end.add(p.roof, box(1.5, 0.9, 1.5, at(9.9), 26, -2), rod(0.28, 1.9, 'y', at(9.9), 27.3, -2, 12));
  end.add(p.roof, rod(1.05, 0.12, 'y', at(11.3), 28.75, -4.1, 20), rod(0.28, 0.8, 'y', at(11.3), 29.15, -4.1, 12), ...[-0.55, 0.55].map((e) => rod(0.09, 3.1, 'y', at(11.3) + e, 27.2, -4.1, 6)));
}

/** The housing behind a cab, whose sides are full of slats. Air for the machines comes in here. */
function housing(end: Assembly, p: Look): void {
  const at = (d: number): number => L / 2 - d;
  const [mid, top] = [at(19.05), 27.8];
  end.add(M.grille, box(11.5, 3.7, 12, mid, 25.75, 0));
  end.add(p.roof, box(11.9, 0.3, 12.9, mid, top - 0.15, 0), ...[13.22, 24.88].map((d) => box(0.25, 4, 12.9, at(d), 25.75, 0)));
  for (const d of [13.04, 25.06]) end.add(p.roof, box(0.14, 0.24, 9.4, at(d), 26.75, 0));
  const [count, high] = p.slats;
  const slat = paint('#a3a8ab', 'bare');
  for (const s of [-1, 1]) {
    end.add(p.roof, box(11.9, 0.35, 0.5, mid, 24, s * 6.2), box(0.5, 3.6, 0.35, at(18.85), 25.8, s * 6.28));
    for (let i = 0; i < count; i++) end.add(slat, box(11.5, high, 0.3, mid, 24.35 + ((i + 0.5) * 3.25) / count, s * 6.1));
    for (const d of [14.6, 23.4]) end.add(p.roof, box(0.5, 0.55, 0.14, at(d), top + 0.25, s * 4.6));
  }
}

/** The boards on either side of the roof, for the men who look after the gear, and the low railing beside them. */
function walkway(kit: Assembly, p: Look): void {
  const posts = [25.9, 29.4, 33.2, 38, 42.4, 46.9, 51.6, 56.2, 60.6].flatMap((d) => [L / 2 - d, d - L / 2]);
  const long = L - 2 * 25.9;
  for (const s of [-1, 1]) {
    kit.add(p.roof, box(long, 0.24, 0.2, 0, 24.95, s * 8.05));
    for (const x of posts) kit.add(p.roof, box(0.24, 1.2, 0.2, x, 24.35, s * 8.05)).add(M.black, box(0.3, 0.3, 2.7, x, 24.3, s * 6.6));
    for (const z of [5.4, 6.08, 6.76, 7.44]) kit.add(p.roof, box(long, 0.14, 0.5, 0, 24.52, s * z));
    // at its end the railing goes down to the foot of the housing, from where a plate slopes to the gutter
    for (const e of [-1, 1]) {
      const x = e * (L / 2 - 25.9);
      kit.add(p.roof, bar([x, 24.95, s * 8.05], [x + e * 0.9, 24.4, s * 6.5], 0.2), lid([[x + e * 0.9, 24.4, s * 6.45], [x + e * 0.9, 23.15, s * 9.3], [x - e * 2.6, 23.12, s * 9.3]]));
    }
  }
}

/** A place on the middle of the roof: `d` counts from the front of cab II, `a` to the right as one looks from there. */
const aloft = (d: number, y: number, a: number): Spot => [d - L / 2, y, -a];

/** An insulator that does not stand upright but leans over backwards, by `tilt`, from a place on the roof. */
function leaning(kit: Assembly, foot: Spot, long: number, tilt: number, r: number, glaze: Paint): void {
  const upright = new Assembly();
  insulator(upright, 0, 0, 0, long, r, glaze);
  kit.include(upright, new THREE.Matrix4().makeRotationZ(-tilt).setPosition(...foot));
}

/** What stands on the middle of the roof. */
function roofGear(kit: Assembly, p: Look): void {
  for (const [d, a, head, r] of p.posts) insulator(kit, d - L / 2, -a, DECK, head, r, p.glaze);
  p.wire.slice(1).forEach((to, i) => kit.add(M.steel, bar(aloft(...p.wire[i]), aloft(...to), 0.24)));
  // the main switch lies on two posts: an air chamber, and in front of it the drum of its contacts
  leaning(kit, aloft(52.3, 28.05, 0), 3.4, Math.PI / 2, 0.52, p.glaze);
  kit.add(p.roof, rod(0.58, 1.3, 'x', ...aloft(51.9, 28.05, 0), 18), rod(0.4, 0.8, 'x', ...aloft(56, 28.05, 0), 12), box(6.6, 0.3, 2.6, ...aloft(53.8, DECK + 0.05, 0)));
  insulator(kit, 54.6 - L / 2, 0, DECK, 27.7, 0.6, p.glaze);
  if (p.bushing) bushing(kit, p);
  // lids over the engine room
  for (const x of [-29, -10.5, 10.5, 29]) kit.add(p.roof, box(12.5, 0.26, 9, x, 24.4, 0));
}

/** On 0681: the transformer that measures the voltage, in its box, and the bushing of the big transformer below. */
function bushing(kit: Assembly, p: Look): void {
  kit.add(p.roof, box(3, 1.7, 2.4, ...aloft(63.6, 26.85, 0)), box(3.2, 1.6, 2.6, ...aloft(63.6, 25.2, 0)), rod(0.8, 3.6, 'y', ...aloft(66.3, 26.3, 0), 18), rod(0.5, 0.6, 'y', ...aloft(66.3, 28.3, 0), 12), rod(1.5, 2, 'y', ...aloft(68, 25.4, 0), 20));
  leaning(kit, aloft(67.9, 26.7, 0), 3.4, 1.25, 0.75, p.glaze);
}

function roof(kit: Assembly, p: Look): void {
  const rim = brow(GUTTER, 0.32);
  kit.add(p.roof, slab([...rim, ...rim.map(([x, z]): [number, number] => [-x, -z])], GUTTER, GUTTER + 0.3));
  const arch: [number, number][] = [[9.6, 22.85], [8.05, 23.75], [6, 24.1], [0, 24.3]];
  kit.add(p.roof, prism([...arch, ...arch.slice(0, -1).reverse().map(([z, y]): [number, number] => [-z, y])], 12.4 - L / 2, L / 2 - 12.4));
  walkway(kit, p);
  roofGear(kit, p);
  // the knees of both pantographs point to the middle of the engine, and the rear one is up
  const folded = new Assembly();
  pantograph(folded, SHOE - L / 2, DECK, 4.3, p.glaze, p.arms);
  kit.include(folded, REAR);
  pantograph(kit, SHOE - L / 2, DECK, 11.6, p.glaze, p.arms);
}

// ---------------------------------------------------------------------------
// Below

/** The front below the ledge: coupler, hose, the lever that opens the coupler, and the pilot made of tubes. */
function pilot(end: Assembly): void {
  const red = paint('#b8414a');
  const at = (d: number, y: number, a: number): Spot => [L / 2 - d, y, a];
  const pipe = (line: Spot[], metal: Paint, r: number): void => line.slice(1).forEach((to, i) => end.add(metal, tube(line[i], to, r)));
  knuckle(end, L / 2 - 0.2, 3.4, 5.1);
  end.add(red, bar(at(-1.35, 5.2, -2.75), at(-1.45, 4.1, -3.2), 0.2), tube(at(-1.75, 4.1, -2.35), at(-1.85, 3.75, -2.15), 0.27));
  pipe([at(0.2, 4.9, -3), at(-1.3, 4.9, -2.95), at(-1.75, 4.1, -2.35), at(-1.9, 2.7, -1.35), at(-1.8, 1.5, -0.8), at(-1.7, 0.7, -0.3)], M.black, 0.2);
  pipe([at(0.2, 2.5, 7), at(0.1, 4.1, 6.9), at(-0.15, 4.1, 5.8), at(-0.3, 3.75, 1)], M.steel, 0.09);
  end.add(M.dark, box(0.7, 1.3, 0.35, ...at(0.1, 4.85, 5.85)));
  // each tube is bowed like the front and turns back at the corners
  const tubes = [
    [[0.05, 1.5, 0], [0.3, 1.5, 5.2], [1.28, 1.42, 7.93], [3.1, 3.6, 9.1]],
    [[0.13, 2.33, 0], [0.4, 2.33, 5.2], [2.08, 2.33, 8.44]],
    [[0.32, 3.16, 0], [0.57, 3.16, 5.2], [2.8, 3.16, 8.91]],
  ];
  for (const s of [-1, 1]) {
    for (const line of tubes) pipe(line.map(([d, y, a]) => at(d, y, s * a)), red, 0.19);
    end.add(red, box(1, 0.28, 3.05, ...at(-0.2, 1.24, s * 7.2)));
  }
  for (const a of [-5.3, -0.4, 5.3]) end.add(red, tube(at(0.35, 1.2, a), at(0.75, 3.75, a), 0.17));
  // the plate below them, on which two steps lie
  const bowed = (d: number): [number, number][] => [7.6, 5, 2.5, 0, -2.5, -5, -7.6].map((a) => [L / 2 - d - BOW * a ** 2, a]);
  end.add(red, slab([...bowed(-0.45), ...bowed(0.1).reverse()], 0.5, 1.3));
  end.add(M.dark, slab([...brow(LOW, -0.15), [L / 2 - 5.6, 0.15 - HALF], [L / 2 - 5.6, HALF - 0.15]], LOW + 0.1, LOW + 0.3), box(3, 2.2, 5, L / 2 - 2.6, 4.9, 0));
}

/** Beside the front bogie: the box for the sand, which ends below in a funnel, and the ladder under the door. */
function besideBogie(end: Assembly, green: Paint): void {
  const at = (d: number): number => L / 2 - d;
  for (const s of [-1, 1]) {
    const rim = (d0: number, d1: number, a0: number, a1: number): [number, number][] => [[at(d0), s * a0], [at(d1), s * a0], [at(d1), s * a1], [at(d0), s * a1]];
    end.add(FITTINGS, box(3, 1.3, 3.7, at(6.8), 2.9, s * 6.55), tapered(rim(5.2, 6.5, 5.9, 7), rim(5.3, 8.3, 4.7, 8.4), 0.9, 2.25), rod(0.2, 0.5, 'y', at(5.9), 0.75, s * 6.5, 8));
    end.add(FITTINGS, box(3.7, 0.14, 3.8, at(7.05), 3.6, s * 6.55), box(2, 0.22, 1.9, at(7), 3.78, s * 6.6), box(0.9, 1.4, 0.8, at(8.4), 4.35, s * 7.2));
    for (const e of [-1.15, 1.15]) end.add(M.light, box(0.24, 2.1, 0.3, at(16.4) + e, 3.35, s * 9.95)).add(green, box(0.2, 0.9, 0.7, at(16.4) + e, 4.85, s * 9.4), bar([at(16.4) + e, 4.4, s * 9.95], [at(16.4) + e, 5.6, s * 9.4], 0.2));
    for (const y of [2.3, 4.4]) end.add(M.light, box(2.6, 0.2, 0.75, at(16.4), y, s * 9.85));
  }
}

/** Between the bogies: the transformer, and on either side an air tank between two boxes. All of it lies a little towards cab I. */
function underneath(kit: Assembly): void {
  const mid = 1.3;
  kit.add(M.dark, box(25, 3.9, 9, mid, 3.9, 0));
  for (const s of [-1, 1]) {
    kit.add(FITTINGS, rod(1.85, 13, 'x', mid, 3.6, s * 6.4, 24), rod(1.85, 0.8, 'x', mid + 6.9, 3.6, s * 6.4, 24, 1.1), rod(1.1, 0.8, 'x', mid - 6.9, 3.6, s * 6.4, 24, 1.85));
    for (const dx of [-5.5, 5.5]) kit.add(M.dark, rod(1.97, 0.4, 'x', mid + dx, 3.6, s * 6.4, 24), box(0.4, 1, 0.5, mid + dx, 5.7, s * 7));
    for (const [x0, x1] of [[-13.6, -7.6], [8.1, 13.5]]) {
      const [a, b] = [mid + x0, mid + x1];
      kit.add(FITTINGS, slabUp([[b, 4.5], [a, 4.5], [a, 2.3], [a + 1.6, 1.25], [b - 1.6, 1.25], [b, 2.3]], 1.3, s * 7.3), box(b - a + 0.15, 0.18, 2.75, (a + b) / 2, 4.55, s * 7.3), box(1, 0.9, 1, (a + b) / 2, 5.1, s * 7.3));
    }
  }
}

export function ss1(livery: Livery): Car {
  const p = LOOKS[livery.id];
  const kit = new Car();
  const skin = new Skin(kit, L, LOW, GUTTER, (pen) => side(pen, livery, p));
  // the window lies back a little in the wall, the door further
  const opening = (d0: number, d1: number, y0: number, y1: number, r: number, depth: number): Recess => [rounded(d0, d1, y0, y1, r).map(([d, y]): Spot => [d, y, HALF]), depth];
  const hem = [[11.37, 5.55], [9.89, 4.67], [5.36, 4.68], [4.25, LOW]] as const;
  const part = 24;
  skin.corner(
    [...FRONT.map(([y, back]): Spot => [EDGE + back, y, HALF]), [part, GUTTER, HALF], [part, 5.55, HALF], ...hem.map(([d, y]): Spot => [d, y, HALF])],
    [opening(5.15, 9.3, 16.55, 21.3, 0.5, 0.25), opening(14.75, 18.1, 10.5, 21.7, 0.8, 0.5)],
  );
  const span = L / 2 - part;
  skin.wall([[span, 5.55, HALF], [span, GUTTER, HALF], [-span, GUTTER, HALF], [-span, 5.55, HALF]]);
  const drawn = new FacePen(GIRTH, LOW, GUTTER, 24);
  face(drawn, p);
  skin.fronts(drawn.canvas, frontSheet(L / 2, FRONT, plan, undefined, 0.3, true));
  marks(kit, livery, p);

  // the big panel stands proud of the wall in a frame, and is ribbed from end to end
  const [wide, y0, y1] = [L - 2 * 19.8, 13.61, 18.62];
  const ribs = new FacePen(wide / 2, y0, y1, 16);
  ribs.fill(-wide / 2, wide / 2, y0, y1, p.groove);
  for (let x = -wide / 2; x < wide / 2; x += 0.3) ribs.fill(x, x + 0.16, y0, y1, p.ridge);
  ribs.quiet(-wide / 2, wide / 2, y0, y1);
  kit.add(paint(p.green), box(L - 2 * 19.05, 5.77, 2 * (HALF + 0.55), 0, 16.185, 0));
  for (const s of [0, Math.PI]) kit.paste(ribs.canvas, new THREE.PlaneGeometry(wide, y1 - y0).translate(0, (y0 + y1) / 2, HALF + 0.6).rotateY(s));

  const end = new Assembly();
  trim(end, p);
  dome(end, p);
  p.onCab(end, p);
  housing(end, p);
  pilot(end);
  besideBogie(end, paint(p.green));
  for (const d of [13.97, 18.4]) rail(end, L / 2 - d, 8.2, 19.45, HALF, M.bright, 0.73);
  kit.include(end, new THREE.Matrix4()).include(end, REAR);
  roof(kit, p);

  belly(kit, [...[...hem].reverse().map(([d, y]) => [d - L / 2, y] as const), ...hem.map(([d, y]) => [L / 2 - d, y] as const)], HALF - 0.4);
  underneath(kit);
  for (const [name, turn] of [['', 0], ['rear-', Math.PI]] as const) {
    const lens = (r: number, x: number, y: number, z: number): THREE.BufferGeometry => rod(r, 0.2, 'x', L / 2 + x, y, z, 20).rotateY(turn);
    for (const s of [-1, 1]) {
      kit.lens(`${name}head`, lens(0.49, -0.2, 11.7, s * 7.45));
      kit.lens(`${name}tail`, lens(0.49, -0.2, 11.7, s * 6.04));
    }
    kit.lens(`${name}head`, lens(1.02, -1.08, 24.42, 0));
  }
  return kit;
}

// ---------------------------------------------------------------------------
// Its bogie: three axles, each hung in a pair of equalising beams by two coil springs. Everything is given for the front one, whose
// rear half is towards the middle of the engine; `way` turns it round. Nothing outside reaches above the hem of the wall, which it would
// pierce in a curve.

const AXLES = [14.375, 0, -14.375] as const;

function truck(kit: Assembly, way: 1 | -1): void {
  const plate = (line: readonly (readonly [number, number])[], half: number, z: number, metal: Paint = M.bogie) => kit.add(metal, slabUp(line.map(([x, y]) => [x * way, y]), half, z));
  for (const s of [-1, 1]) {
    plate([[18.6, 5.4], [18.6, 4.2], [11, 3.9], [-18.6, 3.9], [-18.6, 5.4]], 0.4, s * 6.3);
    for (const axle of AXLES) {
      plate([[4.8, 1.35], [4.8, 1], [4.4, 0.8], [-4.4, 0.8], [-4.8, 1], [-4.8, 1.35], [-3.2, 1.35], [-1.1, 2.5], [1.1, 2.5], [3.2, 1.35]].map(([x, y]) => [axle + x, y]), 0.3, s * 7.45);
      for (const dx of [-4.35, 4.35]) {
        coil(kit, way * (axle + dx), s * 7.1, 1.4, 3.1, 1.05);
        kit.add(M.bogie, rod(1.1, 0.3, 'y', way * (axle + dx), 3.2, s * 7.1, 16), rod(0.6, 1.6, 'y', way * (axle + dx), 4, s * 7.1, 12));
      }
      // the box of the axle, and the link that holds up the beam
      kit.add(FITTINGS, box(2.5, 2.3, 1.2, way * axle, 4, s * 6.9), rod(0.98, 1, 'z', way * axle, 3.9, s * 7.8, 20), rod(0.4, 0.3, 'z', way * axle, 3.9, s * 8.4, 12));
      plate([[axle + 0.55, 3.4], [axle + 0.3, 1.7], [axle - 0.3, 1.7], [axle - 0.55, 3.4]], 0.22, s * 7.95, FITTINGS);
      kit.add(M.dark, rod(0.3, 0.4, 'z', way * axle, 2.1, s * 8.15, 10), box(0.7, 2.2, 1, way * (axle + (axle > 0 ? -4.4 : 4.4)), 2.8, s * 4.95));
    }
    // the body stands on springs between the first two axles
    for (const x of [8.5, 4.6]) {
      coil(kit, way * x, s * 7.9, 4, 5.5, 0.87);
      kit.add(M.bogie, rod(0.95, 0.9, 'y', way * x, 3.65, s * 7.9, 16, 1.2), box(1.9, 0.3, 1.6, way * x, 3.1, s * 7.2));
    }
    for (const x of [12.85, -13.4]) damper(kit, way * x, s * 8.3, 2.7, 5.5, 0.36);
    kit.add(FITTINGS, rod(0.55, 1.6, 'y', way * 18.75, 2.7, s * 7.9, 12));
    kit.add(FITTINGS, box(2.6, 1.7, 1.4, way * 8, 2.15, s * 6)).add(M.dark, rod(0.7, 1.4, 'x', way * -7.4, 2.9, s * 6.2, 14), box(1.5, 1.2, 0.8, way * -10, 3, s * 6.8));
  }
  // motors and cross beams
  for (const x of [8, -6.4, -20]) kit.add(M.dark, box(6.6, 3.4, 8, way * Math.max(x, -13), 4.2, 0));
  for (const x of [18, 7.2, -7.2, -18]) kit.add(M.bogie, box(0.9, 1.2, 12.4, way * x, 4.9, 0));
}

const TRUCK = { base: 28.75, wheel: 3.9, frame: 'none' } as const;
export const TRUCKS1: BogieStyle[] = [{ ...TRUCK, axles: [...AXLES], own: (kit) => truck(kit, 1) }, { ...TRUCK, axles: [...AXLES], own: (kit) => truck(kit, -1) }];
