import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { Assembly, bar, box, rod, shade } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { type BogieStyle, Car, FacePen, GASKET, M, type SidePen, prism, slabUp, tapered } from '../kit';
import { FITTINGS, REAR, type Row, Skin, type Spot, belly, coil, cornered, damper, emblem, frontSheet, grab, horn, hose, insulator, jumper, knuckle, lid, pantograph, plateNumber, rail, steps } from './shaoshan';

// ---------------------------------------------------------------------------
// SS8, measured from 0041 at Beijing West, 0001, 2001 and 0156 through the cameras of four photographs at once. The roof is after
// 0077 from the side and 0001 from above, the bogie after a close view of the one of 0169.

const L = 104.3;
const HALF = 9.69;
const [LOW, GUTTER, EDGE, ROOF] = [4.1, 21.85, 23.7, 24.5];
/** Radius of the upright corners of the cab. */
const CORNER = 1.05;
/** Half the width of the flat roof, and how far from the ends its removable covers begin. */
const [TOP, COVER] = [8.1, 15.2];
/** Where the shoe of a pantograph is, back from its end. */
const SHOE = 27.8;

/** The front leans back above the crease and in below it. The walls of the cab draw together from the door to the front. */
const cab = (d: number): number => HALF - 0.066 * Math.max(10.4 - d, 0);
const row = (y: number, back: number, half = cab(back + CORNER)): Row => [y, back, half];
const FRONT: Row[] = [row(LOW, 1.2), row(9.41, 1.27), row(13.33, 0), row(GUTTER, 4.17), row(EDGE, 5.08, TOP)];

interface Look {
  sky: string;
  cream: string;
  navy: string;
  /** Beside the stripes of the plough. */
  apron: string;
  /** The slats of the big panel, which soon gather dust. */
  slats: string;
  depot: string;
  /** How far the name of the depot is from the middle of the engine, towards cab I. */
  mid: number;
  /** Size of the front number, how far apart its characters stand and how much bolder it is; then the size of the badge above it. */
  figures: readonly [size: number, step: number, bold: number];
  /** What is written above the sockets for the coaches, and how high. */
  sockets: readonly [string, number];
  /** The number on the side: how far back it stands, its height over the rail, and the same three sizes. */
  aside: readonly [d: number, y: number, size: number, step: number, bold: number];
  /** The number of the cab below it. */
  cab: readonly [d: number, color: string];
  badge: number;
  /** On the roof: its paint over the cabs, the cooler, the transformer, the housing of the resistors, and the horns. */
  deck: string;
  cooler: Paint;
  tank: Paint;
  housing: Paint;
  horns: Paint;
  taps: Paint;
  /** Where the blades of the two wipers end on the front, and what the frames under the sockets are painted. */
  wipers: readonly [left: readonly [number, number], right: readonly [number, number]];
  frames: Paint;
}

const LOOKS: Record<string, Look> = {
  beijing: {
    sky: '#55a3d3', cream: '#ece1a9', navy: '#1f5798', apron: '#3f79b4', slats: '#2f6190', depot: '京局京段', mid: 3.85, figures: [1.27, 0.99, 0.06], badge: 1.4, sockets: ['供电插座', 6.78],
    aside: [6.62, 13.97, 1.27, 0.97, 0.07], cab: [5.5, '#7c4a8c'],
    deck: '#4f97c2', cooler: paint('#807d74'), tank: paint('#8a8478'), housing: paint('#7f7c76'), horns: paint('#4f97c2'), taps: paint('#b5382f'),
    wipers: [[-3.3, 17.8], [7.2, 18.4]], frames: paint('#d9dedb'),
  },
  guangzhou: {
    sky: '#74c0e8', cream: '#ece7d6', navy: '#1c4f9f', apron: '#2f6fc6', slats: '#2268ae', depot: '广铁广段', mid: 1.1, figures: [1.5, 0.86, 0.1], badge: 1.02, sockets: ['列车供电', 7.03],
    aside: [7.02, 13.95, 1.5, 0.855, 0.1], cab: [6.8, '#1c4f9f'],
    deck: '#66605b', cooler: paint('#5f636b'), tank: paint('#8ea3b4'), housing: paint('#8a3a30'), horns: M.brass, taps: paint('#d3a531'),
    wipers: [[-7, 18.2], [1.7, 18]], frames: paint('#b5382f'),
  },
};

const RED = '#b5382f';
const numberOf = (livery: Livery): string => String(livery.number).padStart(4, '0');

function side(pen: SidePen, livery: Livery, p: Look): void {
  const dark = shade(p.navy, 0.5);
  pen.fill(0, L, LOW, ROOF, p.sky);
  pen.fill(0, L, 12.75, 21.9, p.cream);
  pen.fill(COVER, L - COVER, 22.85, ROOF, '#6f7176');
  const X = (flip: boolean) => ([d, y]: readonly [number, number]): [number, number] => [flip ? d : L - d, y];
  const both = [false, true].map(X);
  const field = (d0: number, d1: number, top: number, color: string): void => pen.poly([both[0]([d0, 12.75]), both[0]([d1, top]), both[1]([d1, top]), both[1]([d0, 12.75])], color);
  field(15.05, 18.2, 19.15, p.sky);
  field(15.8, 18.95, 18.35, p.navy);
  for (const on of both) {
    const span = (a: number, b: number): [number, number] => [Math.min(on([a, 0])[0], on([b, 0])[0]), Math.max(on([a, 0])[0], on([b, 0])[0])];
    pen.poly([[-1, 15.3], [11.1, 15.3], [11.1, 16.1], [14.45, 21.9], [-1, 21.9]].map(([d, y]) => on([d, y])), p.sky);
    // the door, whose upper corner is round
    pen.line([[11.15, 10.45], [14.4, 10.45], [14.4, 20.5], [14.15, 21.15], [13.5, 21.43], [11.4, 21.43]].map(([d, y]) => on([d, y])), 0.16, shade(p.sky, 0.35));
    // the slanting window of the cab, in two panes
    pen.poly([[10.17, 21.1], [5.26, 21.1], [2.78, 16.06], [10.17, 16.06]].map(([d, y]) => on([d, y])), p.cream);
    pen.poly([[9.85, 20.76], [5.5, 20.76], [3.3, 16.42], [9.85, 16.42]].map(([d, y]) => on([d, y])), '#596461');
    pen.line([[8.1, 20.8], [5.95, 16.4]].map(([d, y]) => on([d, y])), 0.3, p.cream);
    // the hollow above the steps, and the lid with a handle
    pen.round(...span(11.55, 14.1), 7.65, 8.67, 0.45, '#2b3336');
    pen.disc(on([4.35, 0])[0], 8.55, 0.9, dark);
    pen.disc(on([4.35, 0])[0], 8.55, 0.7, p.navy);
    pen.line([on([3.4, 8.55]), on([5.3, 8.55])], 0.16, dark);
    const [d, y, size, step, bold] = p.aside;
    plateNumber(pen, '8', numberOf(livery), on([d, 0])[0], y, size, step, RED, bold);
    pen.text('电化 区段', on([5.35, 0])[0], 10.55, 0.44, RED, undefined, 'hei');
    pen.text('严禁 攀登', on([5.35, 0])[0], 9.75, 0.44, RED, undefined, 'hei');
    for (const d of [18.35, 34.6]) pen.text('▲', on([d, 0])[0], 7.6, 0.6, '#dfe5e6', undefined, 'hei');
  }
  pen.text('Ⅰ', L - p.cab[0], 12.18, 0.85, p.cab[1], undefined, 'hei');
  pen.text('Ⅱ', p.cab[0], 12.18, 0.85, p.cab[1], undefined, 'hei');
  pen.fill(0, L, 11.02, 11.75, p.navy);
  pen.fill(0, L, LOW, 9.41, p.navy);
  for (const x of [-29, -16.1, -3.33, 3.33, 16.1, 29]) pen.pane(L / 2 + x - 1.72, L / 2 + x + 1.72, 19.55, 20.78, 0.55, GASKET, 0.17);
  const mid = L / 2 + p.mid;
  pen.text(p.depot, mid, 10.1, 1.15, '#b23a4c', undefined, 'song');
  if (livery.number === 1) {
    // the plate that 0001 has carried since its fast run
    pen.round(mid - 1.65, mid + 1.65, 7.85, 9.2, 0.08, '#e8e3d6');
    pen.text('创240km/h', mid, 8.75, 0.62, RED, undefined, 'hei');
    pen.text('1998.6.24', mid, 8.15, 0.42, '#5b3530', undefined, 'hei');
  } else {
    pen.fill(mid - 2.75, mid + 2.75, 7.25, 8.3, '#a8382f');
    pen.text('株洲电力机车厂', mid, 7.78, 0.55, '#ead9a4', undefined, 'song');
  }
}

function face(pen: FacePen, livery: Livery, p: Look): void {
  const w = pen.width / 2;
  pen.fill(-w, w, LOW, EDGE, p.sky);
  const half = [[w, 15.3], [8.85, 15.28], [2.66, 13.33]] as const;
  const under = [[1.72, 9.41], [2.25, 10.54], [8.1, 12.66], [w, 12.8]] as const;
  const left = (line: readonly (readonly [number, number])[]): [number, number][] => line.map(([x, y]): [number, number] => [-x, y]).reverse();
  pen.poly([...half, ...left(half), ...left(under), ...under], p.cream);
  pen.fill(-w, w, LOW, 9.41, p.navy);
  for (const s of [-1, 1]) {
    const span = (a: number, b: number): [number, number] => (s < 0 ? [-b, -a] : [a, b]);
    pen.fill(...span(7.9, w), 11.02, 11.75, p.navy);
    pen.round(...span(4.52, 8.1), 10.42, 12.3, 0.5, shade(p.sky, 0.45));
    pen.round(...span(4.6, 8.02), 10.5, 12.22, 0.42, shade(p.sky, 0.93));
    pen.round(...span(4.85, 7.78), 10.74, 12, 0.2, '#4b4943');
    pen.pane(...span(1.49, 7.3), 16.98, 20.87, 0.1, p.cream, 0.33);
    pen.text(p.sockets[0], s * 5.35 + 0.25, p.sockets[1], 0.32, '#e3e9ea', undefined, 'hei');
  }
  p.wipers.forEach((tip, i) => pen.line([[i ? 4.1 : -4.3, 21.6], tip], 0.26, '#2a2f30'));
  emblem(pen, 0, p.badge > 1.2 ? 11.45 : 11.62, p.badge, RED, p.cream);
  const [size, step, bold] = p.figures;
  plateNumber(pen, '8', numberOf(livery), 0, 8.35, size, step, '#e6ebec', bold);
  pen.text('供风管', 3.65, 5.98, 0.32, '#e3e9ea', undefined, 'hei');
  pen.text('列车管', 3.65, 4.9, 0.32, '#e3e9ea', undefined, 'hei');
}

/** The plough under the buffer beam, with a fan of slanting stripes. */
function apron(end: Assembly, p: Look): void {
  const pen = new FacePen(8.72, 1.07, 3.9, 24);
  pen.fill(-9, 9, 1, 4, p.cream);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const at = 1.25 + i * 1.95;
      pen.poly([[s * at, 1], [s * (at + 0.97), 1], [s * (at - 0.35), 4], [s * (at - 1.25), 4]], RED);
    }
    pen.poly([[s * 8.05, 1], [s * 8.05, 1.2], [s * 1.6, 3.9], [s * 9, 3.9], [s * 9, 1]], p.apron);
  }
  pen.poly([[-0.55, 1], [0.55, 1], [0, 2.1]], RED);
  const foot = (a: number): number => 1.07 + Math.max(a - 7.3, 0) * 0.8;
  end.paste(pen.canvas, frontSheet(L / 2, [[1.07, 0.95, 8.72], [2.4, 1.23, 8.72], [3.9, 1.55, 8.72]], cornered(1), foot));
  const x = L / 2;
  end.add(M.dark, slabUp([[x - 2.6, 4.3], [x - 7.2, 4.3], [x - 6.8, 3.75], [x - 2, 2], [x - 1.2, 1.2]], 8.3), box(6, 2.2, 12.6, x - 6.4, 3.4, 0));
  for (const s of [-1, 1]) {
    end.add(paint(p.apron), slabUp([[x - 2.5, 3.9], [x - 7.3, 4.2], [x - 6.8, 3.7], [x - 1.95, 2.2]], 0.3, s * 8.42));
    end.add(M.grille, box(1.7, 0.85, 0.12, x - 3.7, 3.3, s * 8.72));
  }
}

/** What is on the roof of a cab: headlight, horns, pipes and, on its deck, the air conditioner. */
function cabRoof(end: Assembly, p: Look): void {
  const at = (d: number): number => L / 2 - d;
  const [sky, deck] = [paint(p.sky), paint(p.deck)];
  end.add(deck, tapered([[at(6.6), 6.2], [at(COVER - 0.1), 6.2], [at(COVER - 0.1), -6.2], [at(6.6), -6.2]], [[at(6.6), 6.2], [at(COVER - 0.1), 6.2], [at(COVER - 0.1), -6.2], [at(6.6), -6.2]], 23.6, 24.75));
  // the cooler: upright behind, rounded in front, with two grilles beside the headlight
  const hood = [[13, 24.6], [13, 27.05], [12.3, 27.32], [11.3, 27.2], [10.35, 26.75], [9.7, 26.1], [9.45, 25.4], [9.6, 24.6]].map(([d, y]) => [at(d), y] as const);
  end.add(p.cooler, slabUp(hood, 5.2), box(3.9, 0.16, 10.7, at(11.25), 25.45, 0));
  for (const [d, y, tilt] of [[9.5, 25.05, 0.1], [9.68, 26.05, -0.75]]) end.add(M.grille, box(0.1, 0.62, 4.3).rotateZ(-tilt).translate(at(d) + 0.06, y, 2.7));
  for (const z of [-5.22, 5.22]) end.add(M.grille, box(2, 1.4, 0.08, at(11.4), 26.25, z));
  for (const z of [-1, 1]) horn(end, at(7), 24.7, z * (p.horns === M.brass ? 4.5 : 6), p.horns, 23.7);
  // the headlight stands in a shield that carries on the slope of the front
  end.add(sky, tapered([[at(4.95), 1.74], [at(7.4), 1.62], [at(7.4), -1.62], [at(4.95), -1.74]], [[at(5.82), 1.5], [at(7.2), 1.4], [at(7.2), -1.4], [at(5.82), -1.5]], 23.45, 25.2));
  end.add(M.grille, rod(1.32, 0.24, 'x', 0, 0, 0, 24).rotateZ(0.455).translate(at(5.08), 23.68, 0));
  end.add(deck, box(0.9, 0.75, 0.9, at(7.6), 25.1, 1.3), rod(0.2, 2.6, 'y', at(6.6), 25.6, 0.75, 8), rod(0.2, 1.5, 'y', at(6.9), 25.4, -1.4, 8), bar([at(6.9), 26.1, -1.4], [at(8), 25.8, -2.1], 0.4));
}

/** The front as it is below the windscreens: coupler, hoses, sockets and hand rails. */
function beam(end: Assembly, p: Look): void {
  const x = L / 2 - 1.2;
  const navy = paint(p.navy);
  end.add(navy, box(1, 0.85, 5.1, x + 0.4, 6.45, 0), box(0.5, 1.9, 5.2, x + 0.1, 5.1, 0));
  knuckle(end, x, 4.1, 5.35);
  for (const z of [-1, 1]) {
    jumper(end, x, 5.85, z * 5.35 - 0.25, paint(RED), p.frames);
    hose(end, x, 5.75, z * 2.95, 3.9, p.taps);
    end.add(navy, rod(0.42, 0.5, 'x', x + 0.2, 8.55, z * 5.6, 12)).add(M.grille, rod(0.26, 0.3, 'x', x + 0.5, 8.55, z * 5.6, 10));
    // the lip that keeps the rain off the window and the door
    const lip: Spot[] = [[3.7, 21.05], [4.8, 21.75], [14.4, 21.85], [15.4, 21.1]].map(([d, y]) => [L / 2 - d, y, z * (cab(d) + 0.2)]);
    lip.slice(1).forEach((to, i) => end.add(paint(shade(p.sky, 0.8)), bar(lip[i], to, 0.34)));
    end.add(paint(p.sky), box(2, 0.5, 0.3, L / 2 - 4.6, 15.65, z * (cab(4.6) + 0.1)));
  }
  grab(end, L / 2 - 3.85, 9.45, 12.5, cab(3.85), navy);
  // a step to fold out, under the lamps on the right
  end.add(M.bright, box(0.4, 0.45, 1.1, x + 0.3, 10.05, 7), ...[-0.5, 0.5].map((dz) => bar([x + 0.3, 9.9, 7 + dz], [x + 0.95, 9.4, 7 + dz], 0.14)), box(0.14, 0.14, 1.1, x + 0.95, 9.4, 7));
}

/** The middle of the roof: the transformer for measuring, the main switch, the bar that joins them, and the resistors. */
function midRoof(kit: Car, p: Look): void {
  const at = (d: number): number => L / 2 - d;
  kit.add(p.tank, box(1.9, 3.3, 2.6, at(36.6), ROOF + 1.95, 0), box(2.3, 0.25, 3, at(36.6), ROOF + 3.65, 0), rod(0.45, 1.8, 'y', at(38), ROOF + 1.9, -0.6, 10));
  const posts = [[44.1, 2, 2.9, 0.52], [43.9, -1, 2.9, 0.52], [47.1, -1, 3.2, 0.52], [49.8, 0.5, 4, 0.95], [52.2, -0.4, 3.7, 0.85], [53.6, -1.9, 2.9, 0.52], [55.8, -1.8, 2.9, 0.52], [59.2, 1.2, 2.9, 0.52], [59.4, -2, 2.9, 0.52]];
  for (const [d, z, high, r] of posts) insulator(kit, at(d), z, ROOF, ROOF + high, r);
  insulator(kit, at(22.7), 5, ROOF, ROOF + 2.2);
  // a breaker lies across the big post
  for (let i = 0; i < 6; i++) kit.add(paint('#a2503f'), rod(0.55, 0.28, 'z', at(49.8), ROOF + 4.1, 0.4 + i * 0.5, 12));
  kit.add(M.dark, rod(0.36, 4.4, 'z', at(49.8), ROOF + 4.1, 1.4, 10), rod(1.9, 0.3, 'y', at(51.4), ROOF + 0.15, 0, 20));
  const wire: Spot[] = [[31, 3.4, -0.9], [47.1, 3.35, -1], [49.8, 4, -0.2], [52.2, 3.9, -0.4], [53.6, 3, -1.9], [55.8, 3.05, -1.8], [59.4, 3, -2], [73, 3.4, -0.9]].map(([d, y, z]) => [at(d), ROOF + y, z]);
  wire.slice(1).forEach((to, i) => kit.add(M.steel, bar(wire[i], to, 0.26)));
  // the housing of the resistors is on the left, with slats on its outer side
  const [low, high] = [[61.6, 72.1, -0.5, -6.7], [61.8, 71.9, -0.7, -6.25]].map(([d0, d1, z0, z1]): [number, number][] => [[at(d0), z0], [at(d1), z0], [at(d1), z1], [at(d0), z1]]);
  kit.add(p.housing, tapered(low, high, ROOF, ROOF + 2.9), box(10.3, 0.2, 5.8, at(66.85), ROOF + 2.98, -3.5), box(13.8, 0.3, 6.4, at(65.3), ROOF + 0.1, -3.6));
  for (let i = 0; i < 8; i++) {
    const y = ROOF + 0.45 + i * 0.3;
    for (const d of [64.25, 69.45]) kit.add(p.housing, box(4.8, 0.14, 0.3, at(d), y, -6.75 + (y - ROOF) * 0.155));
  }
  for (const d of [61.75, 66.85, 71.95]) kit.add(p.housing, box(0.3, 2.9, 0.34, at(d), ROOF + 1.5, -6.55));
}

function underneath(kit: Car): void {
  const at = (d: number): number => L / 2 - d;
  for (const s of [-1, 1]) {
    // lids and all, from the front: an air bottle, a battery box, the big box, a cupboard, a battery box
    kit.add(FITTINGS, box(1.3, 1.1, 1.2, at(37.4), 6, s * 8.4), box(3.9, 2.2, 1.6, at(40.95), 4.4, s * 8), box(10, 4.4, 2, at(49.4), 4.2, s * 8.1), box(11.6, 0.3, 2.3, at(49.3), 6.5, s * 8.1));
    kit.add(FITTINGS, box(5.8, 4.5, 2.1, at(58.4), 3.95, s * 7.15), box(3.7, 2.35, 1.6, at(64.2), 4.45, s * 8));
    // what does not lean against the case of the transformer hangs from the floor
    kit.add(M.dark, ...[39.8, 42.1, 63.1, 65.3].map((d) => box(0.5, 1.8, 1.2, at(d), 6.3, s * 8)));
    kit.add(M.grille, ...[46, 49.4, 52.8].map((d) => box(0.35, 0.6, 0.12, at(d), 2.5, s * 9.14)));
  }
  kit.add(M.dark, box(29, 3.6, 12.4, at(51.5), 4.9, 0));
}

export function ss8(livery: Livery): Car {
  const p = LOOKS[livery.id];
  const kit = new Car();
  const skin = new Skin(kit, L, LOW, ROOF, (pen) => side(pen, livery, p));
  const [edge, door, foot] = [10.4, 41.75, 36.85];
  skin.corner([...FRONT.slice(0, 4).map(([y, back, half]): Spot => [back + CORNER, y, half]), [edge, GUTTER, HALF], [edge, 5.18, HALF], [8, 4.35, cab(8)], [4.2, 4.15, cab(4.2)]]);
  skin.wall([[door, 5.18, HALF], [door, GUTTER, HALF], [-door, GUTTER, HALF], [-door, 5.18, HALF], [-foot, 6.87, HALF], [foot, 6.87, HALF]]);
  skin.corner([[4.17 + CORNER, GUTTER, cab(5.22)], [edge, GUTTER, HALF], [COVER, GUTTER, HALF], [COVER, ROOF, TOP], [5.08 + CORNER, EDGE, TOP]]);
  const span = L / 2 - COVER;
  skin.wall([[span, GUTTER, HALF], [span, ROOF, TOP], [-span, ROOF, TOP], [-span, GUTTER, HALF]]);
  const drawn = new FacePen(Math.max(...FRONT.map(([, , half]) => half)), LOW, EDGE, 24);
  face(drawn, livery, p);
  skin.fronts(drawn.canvas, frontSheet(L / 2, FRONT, cornered(CORNER)));

  // the slats of the big panel stand a little proud of the wall
  const [wide, y0, y1] = [64.7, 12.7, 18.5];
  const slats = new FacePen(wide / 2, y0, y1, 14);
  slats.fill(-wide / 2, wide / 2, y0, y1, p.slats);
  for (let x = 0.3 - wide / 2; x < wide / 2 - 0.3; x += 0.46) slats.fill(x, x + 0.17, y0 + 0.4, y1 - 0.75, shade(p.slats, 0.62));
  slats.quiet(-wide / 2, wide / 2, y0 + 0.3, y1 - 0.65);
  kit.add(paint(p.navy), box(wide, y1 - y0, 2 * HALF + 0.5, 0, (y0 + y1) / 2, 0), box(wide, 0.3, 2 * HALF + 0.8, 0, y1 + 0.05, 0));
  if (livery.number === 1) kit.add(paint(p.navy), box(1.5, 6.3, 0.5, L / 2 - 19, 15.45, -HALF));
  for (const s of [1, -1]) kit.paste(slats.canvas, new THREE.PlaneGeometry(wide, y1 - y0).translate(0, (y0 + y1) / 2, HALF + 0.27).rotateY(s > 0 ? 0 : Math.PI));

  // three covers, which are lifted off to get at the engine room
  const cover = (out: number): [number, number][] => [[9, 22.7 + out], [9.24 + out, 22.85], [8.2 + out, 24.6 + out], [-8.2 - out, 24.6 + out], [-9.24 - out, 22.85], [-9, 22.7 + out]];
  kit.add(paint('#83868b'), prism(cover(0), -span, span));
  for (const x of [0.08 - span, L / 2 - 60.6, L / 2 - 43, span - 0.08]) kit.add(paint('#4d5157', 'bare'), prism(cover(0.04), x - 0.12, x + 0.12));
  for (const d of [19.7, 37.4, 48.1, 56.1, 66.5, 84.3]) kit.add(M.roof, ...[-7.7, 7.7].map((z) => box(0.9, 0.55, 0.35, L / 2 - d, ROOF + 0.3, z)));

  const end = new Assembly();
  const top = cornered(CORNER)(TOP);
  const brow = [...[...top].reverse(), ...top.slice(1).map(([a, b]) => [-a, b])].map(([a, b]): Spot => [L / 2 - 5.08 - b, EDGE, a]);
  end.add(paint(p.deck), lid([...brow, [span, ROOF, -TOP], [span, ROOF, TOP]]));
  apron(end, p);
  cabRoof(end, p);
  beam(end, p);
  for (const d of [10.75, 15.3]) rail(end, L / 2 - d, 8.91, 18.05, HALF);
  steps(end, L / 2 - 12.9, 1.95, 2.2, 6.4, 9.1);
  kit.include(end, new THREE.Matrix4()).include(end, REAR);
  // one of the two pantographs is up
  const raised = new Assembly();
  pantograph(raised, L / 2 - SHOE, ROOF, 11.6);
  kit.include(raised, REAR);
  pantograph(kit, L / 2 - SHOE, ROOF, 4.7);
  midRoof(kit, p);

  belly(kit, [[-L / 2 + 2, 4.1], [-L / 2 + 8, 4.35], [-foot, 6.87], [foot, 6.87], [L / 2 - 8, 4.35], [L / 2 - 2, 4.1]], 9.1);
  underneath(kit);
  for (const [name, turn] of [['', 0], ['rear-', Math.PI]] as const) {
    const lens = (r: number, tilt: number, d: number, y: number, z: number): THREE.BufferGeometry => rod(r, 0.24, 'x', 0, 0, 0, 20).rotateZ(tilt).translate(L / 2 - d, y, z).rotateY(turn);
    for (const z of [-1, 1]) {
      kit.lens(`${name}head`, lens(0.57, -0.31, 0.6, 11.4, z * 7.1));
      kit.lens(`${name}tail`, lens(0.46, -0.31, 0.6, 11.4, z * 5.65));
    }
    kit.lens(`${name}head`, lens(1.13, 0.455, 4.98, 23.7, 0));
  }
  return kit;
}

// ---------------------------------------------------------------------------
// Its bogie. Everything is given for the front one, whose rear half is towards the middle of the engine; `way` turns it round.

function truck(kit: Assembly, way: 1 | -1): void {
  const X = (line: readonly (readonly [number, number])[]): [number, number][] => (way > 0 ? line : [...line].reverse()).map(([x, y]) => [x * way, y]);
  const plate = (line: readonly (readonly [number, number])[], half: number, z: number, metal: Paint = M.bogie) => kit.add(metal, slabUp(X(line), half, z));
  const frame = [
    [13.2, 6.5], [13.2, 5.4], [6.9, 5.4], [5.9, 4.9], [5.6, 4.2], [5.85, 3.2], [6.4, 2.9], [6.4, 2.2], [5.5, 2.2], [4.5, 2.95],
    [-4.5, 2.95], [-5.5, 2.2], [-6.4, 2.2], [-6.4, 2.9], [-5.85, 3.2], [-5.6, 4.2], [-5.9, 4.9], [-6.9, 5.4], [-12.6, 5.4], [-12.6, 6.5],
  ] as const;
  for (const s of [-1, 1]) {
    plate(frame, 0.35, s * 6.5);
    for (const axle of [9.06, -9.06]) {
      // the axle box carries a spring on either side of the axle
      plate([[axle + 2.7, 2.35], [axle + 2.7, 2.05], [axle + 1.5, 1.6], [axle - 1.5, 1.6], [axle - 2.7, 2.05], [axle - 2.7, 2.35]], 0.55, s * 7);
      kit.add(FITTINGS, box(2.4, 2.4, 1.1, way * axle, 3.2, s * 6.9), rod(1.12, 1.1, 'z', way * axle, 3.75, s * 7.1, 18), rod(0.5, 0.36, 'z', way * axle, 3.75, s * 7.8, 12));
      for (const dx of [-2.05, 2.05]) coil(kit, way * (axle + dx), s * 7, 2.35, 5.1, 0.72);
      damper(kit, way * (axle > 0 ? 7.8 : -7.5), s * 8, 1.7, 5.7);
      // the brake block, and the post that carries the sand pipe
      kit.add(M.dark, box(0.8, 2, 1, way * (axle > 0 ? 4.9 : -4.9), 2.6, s * 4.95), box(0.8, 4.2, 0.5, way * (axle > 0 ? 13.6 : -12.4), 3.3, s * 6.6));
      kit.add(M.steel, bar([way * (axle > 0 ? 13.6 : -12.4), 1.4, s * 6.4], [way * (axle > 0 ? 12.2 : -11.6), 0.5, s * 5.2], 0.3));
    }
    // brake cylinder
    kit.add(FITTINGS, rod(0.8, 1.3, 'x', way * 4.2, 3.55, s * 7.5, 16), rod(0.6, 0.7, 'x', way * 3.2, 3.5, s * 7.5, 14));
    kit.add(M.dark, rod(0.36, 1.3, 'x', way * 2.2, 3.5, s * 7.5, 10), box(1, 2.2, 0.8, way * 0.2, 2.3, s * 6));
    // the upright damper of the body on its bracket, and the one that lies between the bogie and an arm of the body
    damper(kit, way * -0.13, s * 8.3, 3.2, 6.6);
    kit.add(M.bogie, box(1.8, 0.16, 1.6, way * -0.45, 3.1, s * 7.7), bar([way * 1.35, 4.9, s * 6.9], [way * 0.3, 3.1, s * 8.3], 0.2));
    kit.add(FITTINGS, rod(0.42, 3.3, 'x', way * -3.55, 4, s * 7.9, 12), rod(0.2, 4.9, 'x', way * -3.6, 4, s * 7.9, 6), rod(0.4, 0.9, 'y', way * -4.75, 4.6, s * 7.9, 12), box(0.7, 0.9, 1.9, way * -1.4, 4, s * 7.3));
    plate([[-5.25, 6.8], [-6.8, 6.8], [-6.5, 3.3], [-6.1, 3.3]], 0.32, s * 8.4, FITTINGS);
    kit.add(paint('#b5382f'), box(1.5, 0.8, 0.06, way * -4.05, 5.6, s * 6.88));
  }
  // motors and cross beams
  kit.add(M.dark, box(4.2, 3, 8.4, 4.6, 4, 0), box(4.2, 3, 8.4, -4.6, 4, 0), box(2.4, 2.2, 12.6, 0, 5, 0));
  for (const x of [12.9, -12.3]) kit.add(M.bogie, box(0.8, 1, 12.6, way * x, 5.9, 0));
}

const TRUCK = { base: 18.125, wheel: 3.75, frame: 'none' } as const;
export const TRUCKS8: BogieStyle[] = [{ ...TRUCK, own: (kit) => truck(kit, 1) }, { ...TRUCK, own: (kit) => truck(kit, -1) }];
