import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { Assembly, bar, box, rod, shade } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { type BogieStyle, Car, FacePen, GASKET, M, type SidePen, slabUp, tapered } from '../kit';
import { FITTINGS, REAR, type Row, Skin, type Spot, backAt, belly, coil, cornered, damper, emblem, frontSheet, grab, hose, insulator, jumper, knuckle, lid, WIRE, pantograph, plateNumber, rail, steps } from './shaoshan';

// ---------------------------------------------------------------------------
// SS9G, measured through the cameras of six photographs at once: 0203 from the left, 0119 from the right, 0099 from in front, 0186
// and 0171 from above on either side, and a close view of the bogie of 0192. The caps on the roof are those of 0113 and 0067, both
// seen from above. The paint is that of 0119, which has lost its caps, and of 0196, which still wears them.

const L = 136.33;
const HALF = 9.69;
/** Heights: the foot of the skirt under a cab, of the red band, of the slanting roof, and of the flat part of the roof. */
const [FOOT, HEM, GUTTER, ROOF] = [3.94, 7.47, 22.49, 25.14];
/** The slanting roof is carried up beside the ends of the engine as a parapet with a hollow between. */
const PARAPET = 27.95;
const [TOP, CREST] = [8.12, 6.77];
/** Radius of the upright corners, and how far the front is bowed. */
const [CORNER, BOW] = [2, 0.0078];
/** Where the shoe of a pantograph is, back from its end. */
const SHOE = 33.17;

const WHITE = '#e6e5dc';

interface Look {
  red: string;
  skirt: string;
  /** Whether the caps over the hollows behind the fronts are still there. All engines have lost them since. */
  capped: boolean;
  /** The name of the depot: how far apart its characters stand, how high, and their size. */
  depot: readonly [step: number, y: number, size: number];
  /** On the front, seen from there: the badge, and the middle of the number and how far apart its characters stand. */
  badge: readonly [y: number, r: number];
  figures: readonly [x: number, y: number, step: number];
  /** On the side: the number, and the mark of the cab below it, both counted from the end. */
  aside: readonly [d: number, y: number, step: number];
  cab: readonly [d: number, y: number, size: number];
  /** Whether a sign below that warns of the wire. */
  warned: boolean;
  /** Ends of the rail to hold on to at the corner. */
  grab: readonly [low: number, high: number];
  /** The maker's plate: its rim, its ground and its letters. */
  plate: readonly [string, string, string];
}

const LOOKS: Record<string, Look> = {
  guangzhou: {
    red: '#bb3a3b', skirt: '#454a50', capped: true, depot: [1.66, 10.69, 1.04], badge: [14.3, 0.84], figures: [0.05, 8.47, 0.86],
    aside: [8.6, 14.95, 0.86], cab: [8.58, 13.2, 1], warned: true, grab: [9.1, 14.2], plate: ['#a8a28c', '#686c60', '#cfcbb7'],
  },
  shenyang: {
    red: '#c5433c', skirt: '#515c65', capped: false, depot: [1.14, 10.6, 1.14], badge: [14.8, 0.88], figures: [0.35, 8.36, 0.81],
    aside: [9.17, 14.95, 0.92], cab: [9.23, 13.38, 0.85], warned: false, grab: [8.5, 13.6], plate: ['#d3b173', '#9c2f2b', '#e6cf98'],
  },
};

/** The front leans back in a curve above the lamps, and back below them. */
const FRONT: Row[] = [
  [FOOT, 2.6, HALF], [5.8, 1.85, HALF], [HEM, 1.27, HALF], [8.6, 0.68, HALF], [9.62, 0.24, HALF], [10.4, 0.04, HALF], [11.2, 0, HALF], [12.5, 0.14, HALF], [13.6, 0.5, HALF],
  [14.8, 1, HALF], [15.8, 1.46, HALF], [16.67, 1.91, HALF], [19.2, 3.49, HALF], [21.78, 5.11, HALF], [GUTTER, 5.6, HALF], [23, 6.05, 9.39], [ROOF, 8.05, TOP], [PARAPET, 10.85, CREST],
];
const CAP = paint('#c23a34', 'bare');
const bowed = cornered(CORNER, BOW);
/** Where the side begins behind the middle of the front, which depends on the width there. */
const behind = (half: number): number => bowed(half).at(-1)?.[1] ?? 0;

/** The crest of a cap, and how far back its sides and the wall behind it stand. */
const RIDGE: Row = [29.6, 15.69, 4.3];
const [REACH, SCREEN] = [18.24, 16.4];

const numberOf = (livery: Livery): string => String(livery.number).padStart(4, '0');

function side(pen: SidePen, livery: Livery, p: Look): void {
  const seam = shade(p.red, 0.42);
  const way = pen.far ? -1 : 1; // the drawing of the far side runs from right to left
  pen.fill(0, L, FOOT, PARAPET, p.red);
  const ends = [(d: number): number => L - d, (d: number): number => d];
  // the light field dips to a lower edge under the windows of the cabs
  const field = [
    [8.6, GUTTER], [8, 21.63], [7.2, 20.77], [6.45, 19.95], [5.3, 18.3], [4.6, 17.05], [3.45, 14.8], [2.85, 13.2], [2.53, 11.9], [2.53, 11], [2.78, 9.81], [13.67, 9.81], [15.71, 12.12],
  ] as const;
  pen.poly([...field.map(([d, y]) => [ends[0](d), y] as const), ...[...field].reverse().map(([d, y]) => [ends[1](d), y] as const)], WHITE);
  for (const on of ends) {
    const span = (a: number, b: number): [number, number] => [Math.min(on(a), on(b)), Math.max(on(a), on(b))];
    const path = (line: readonly (readonly [number, number])[]) => line.map(([d, y]): [number, number] => [on(d), y]);
    pen.fill(...span(0, 12), FOOT, HEM, p.skirt);
    // the door
    pen.line(path([[13.8, 11.1], [13.8, 20.8], [14, 21.35], [14.6, 21.57], [16.1, 21.57], [16.7, 21.35], [16.91, 20.8], [16.91, 11.1], [13.8, 11.1]]), 0.13, '#9a9f9c');
    for (const y of [12.2, 17.24]) pen.fill(...span(13.95, 14.3), y - 0.45, y + 0.45, '#5d625f');
    // two windows: one that slants with the front, and one to open
    pen.poly(path([[7.5, 20.33], [9, 20.33], [9, 16.96], [6.3, 16.96]]), GASKET);
    pen.poly(path([[7.62, 20.05], [8.72, 20.05], [8.72, 17.24], [6.7, 17.24]]), '#5c6864');
    pen.lit();
    pen.round(...span(9.46, 12.8), 16.59, 20.62, 0.85, GASKET);
    pen.pane(...span(10.05, 12.21), 17.2, 20.02, 0.3, WHITE, 0.27);
    // the hollow above the steps
    pen.round(...span(14.25, 17.03), 8.2, 9.04, 0.42, '#3b2224');
    // openings for the air that cools the cab, under the parapet
    for (let i = 0; i < 6; i++) pen.fill(...span(12.75 + i * 0.466, 17.2), 24.28 + i * 0.386, 24.53 + i * 0.386, '#5b2b2a');
    plateNumber(pen, '9', numberOf(livery), on(p.aside[0]), p.aside[1], 1.5, p.aside[2], '#b5322f', 0.1);
    pen.text(on === ends[1] ? 'Ⅱ' : 'Ⅰ', on(p.cab[0]), p.cab[1], p.cab[2], '#8f3a36', undefined, 'song');
    if (p.warned) warning(pen, on(8.58), 11.17, way);
    pen.text('▲', on(40.9), 7.98, 0.55, WHITE, undefined, 'hei');
    // the parts that are lifted off the roof, and the seams between them
    pen.fill(...span(18.5, L / 2), 23.55, PARAPET, shade(p.red, 0.92));
    pen.fill(...span(18.38, 18.6), 23.45, PARAPET, seam);
    pen.fill(...span(53, 53.2), 23.45, ROOF, seam);
    pen.fill(...span(18.5, L / 2), 23.45, 23.65, seam);
    if (p.capped) pen.fill(...span(10, 18.5), PARAPET - 0.13, PARAPET, seam);
  }
  // two pairs of louvres, both nearer to the end on the left as one looks at a side
  for (const from of [23.74, 32.4, 60.22, 68.8]) {
    const [x0, x1] = pen.far ? [L - from - 7.45, L - from] : [from, from + 7.45];
    pen.seam(x0, x1, 13.87, 21.38, '#a5a9a3', 0.13);
    pen.fill(x0 + 0.35, x1 - 0.35, 14.7, 21.05, '#b5b1a1');
    for (let x = x0 + 0.5; x < x1 - 0.5; x += 0.44) pen.fill(x, x + 0.17, 14.7, 21.05, '#817d70');
    pen.quiet(x0 + 0.5, x1 - 0.5, 14.8, 20.95);
    pen.fill(x0 + 0.6, x1 - 0.6, 14.2, 14.32, '#8d918b');
  }
  const [step, y, size] = p.depot;
  [...(livery.depot ?? '')].forEach((c, i, { length }) => pen.text(c, L / 2 + way * (i - (length - 1) / 2) * step, y, size, WHITE, undefined, 'hei'));
  const [rim, ground, letters] = p.plate;
  pen.fill(L / 2 - 1.45, L / 2 + 1.45, 7.88, 8.94, rim);
  pen.fill(L / 2 - 1.33, L / 2 + 1.33, 8, 8.82, ground);
  pen.text('株洲电力机车厂', L / 2, 8.41, 0.42, letters, undefined, 'song');
}

/** Under the mark of a cab: 电化区段 严禁攀顶, not to climb the roof below the wire, round a bolt. */
function warning(pen: SidePen, x: number, y: number, way: 1 | -1): void {
  const color = '#a8413c';
  ['电化', '区段', '严禁', '攀顶'].forEach((words, i) => pen.text(words, x + way * (i % 2 ? 0.74 : -0.74), y + (i < 2 ? 0.41 : -0.41), 0.42, color, undefined, 'hei'));
  pen.poly([[-0.09, 0.36], [-0.23, -0.06], [0.04, -0.05], [0.11, -0.34], [0.23, 0.07], [-0.04, 0.05]].map(([a, b]) => [x + way * a, y + b]), color);
  pen.quiet(x - 1.25, x + 1.25, y - 0.7, y + 0.7);
}

function face(pen: FacePen, livery: Livery, p: Look): void {
  const w = pen.width / 2;
  pen.fill(-w, w, FOOT, PARAPET, p.red);
  pen.fill(-w, w, FOOT, HEM, shade(p.skirt, 0.86));
  pen.fill(-8.28, 8.28, 9.62, 12.51, WHITE);
  for (const s of [-1, 1]) {
    const span = (a: number, b: number): [number, number] => (s < 0 ? [-b, -a] : [a, b]);
    pen.pane(...span(0.72, 7.17), 17.03, 21.4, 0.05, '#373f42', 0.38);
    // two lamps behind glass: the white one outside, the red one inside
    pen.fill(...span(4.33, 7.62), 10.12, 11.96, '#4d5250');
    pen.fill(...span(4.58, 7.37), 10.36, 11.72, '#8b8c83');
    for (const a of [4.78, 5.75]) pen.disc(s * a, 8.95, 0.42, '#5b5450');
    pen.text('列车供电', s * 5.44, 7.02, 0.4, '#dfe3e2', undefined, 'hei');
  }
  pen.seam(-2.45, 2.45, 10.12, 11.95, '#a9aaa2', 0.1);
  for (let i = 0; i < 7; i++) pen.fill(-2.2, 2.2, 10.36 + i * 0.205, 10.45 + i * 0.205, '#6d6c65');
  pen.quiet(-2.25, 2.25, 10.3, 11.8);
  pen.fill(-1.14, 1.14, 22.99, 25.3, '#373f42');
  pen.fill(-0.95, 0.95, 23.2, 25.1, '#7d8782');
  if (p.capped) pen.fill(-w, w, PARAPET - 0.13, PARAPET, shade(p.red, 0.42));
  emblem(pen, 0, p.badge[0], p.badge[1], WHITE, p.red);
  plateNumber(pen, '9', numberOf(livery), p.figures[0], p.figures[1], 1.3, p.figures[2], WHITE, 0.1);
}

/** The front seen from behind, where it stands up over the hollow in the roof. */
function lining(end: Assembly): void {
  const back = frontSheet(L / 2 - 0.22, FRONT.slice(-2), bowed);
  const { position, normal } = back.attributes;
  for (let i = 0; i < position.count; i += 3) {
    const [x, y, z] = [position.getX(i + 1), position.getY(i + 1), position.getZ(i + 1)];
    position.setXYZ(i + 1, position.getX(i + 2), position.getY(i + 2), position.getZ(i + 2));
    position.setXYZ(i + 2, x, y, z);
  }
  back.computeVertexNormals();
  normal.needsUpdate = true;
  end.add(INSIDE, back);
}

const INSIDE = paint('#8c3f3b');
const DECK = paint('#aa716c');
const GEAR = paint('#b94a40');

/** A box on the roof whose outer side slants and is full of slats, between two places along the engine; `s` is the side it stands on. */
function vent(kit: Assembly, x0: number, x1: number, s: 1 | -1, panels: number): void {
  const plan = (out: number): [number, number][] => [[x0, s * 2], [x1, s * 2], [x1, s * out], [x0, s * out]];
  kit.add(GEAR, tapered(plan(8.1), plan(6.33), ROOF, 28.3));
  const each = (x1 - x0) / panels;
  for (let k = 0; k < panels; k++) {
    const x = x0 + (k + 0.5) * each;
    kit.add(M.grille, box(each - 1.1, 3.05, 0.12).rotateX(-s * 0.515).translate(x, ROOF + 1.62, s * 7.27));
    for (let i = 0; i < 8; i++) {
      const t = (i + 0.5) / 8;
      kit.add(GEAR, box(each - 1.1, 0.16, 0.34, x, ROOF + 0.28 + t * 2.75, s * (8.04 - t * 1.55)));
      if (panels > 1) kit.add(GEAR, box(each - 1.1, 0.16, 0.3, x, ROOF + 0.35 + t * 2.7, s * 1.95));
    }
    if (panels > 1) kit.add(M.grille, box(each - 1.1, 2.75, 0.08, x, ROOF + 1.7, s * 1.98));
  }
}

/** What stands on the roof between the pantographs. `front` is towards cab I, and z to the right of it. */
function roofGear(kit: Assembly): void {
  vent(kit, 15.55, 25.35, 1, 2);
  vent(kit, -25.35, -15.55, -1, 2);
  vent(kit, 17, 21.8, -1, 1);
  kit.add(M.dark, box(0.1, 2.6, 3.6, 21.85, ROOF + 1.5, -4.2));
  const near = [[-37.4, 5.7], [-19.4, 4.4], [-13.3, 2.9], [-5.6, 4.4], [5.6, 2.3], [17, -0.8], [23.8, -1]] as const;
  const far = [[37.4, -5.7], [28.2, -4.35], [15, -4.8], [0.06, -5.2], [-12.5, -3.9]] as const;
  for (const [x, z] of [...near, ...far, [-13.1, 0.65], [25.4, -1.8]]) {
    kit.add(GEAR, box(1.9, 0.35, 1.6, x, ROOF + 0.17, z));
    insulator(kit, x, z, ROOF + 0.35, ROOF + 3.4, 0.52);
  }
  const wire = (line: Spot[]) => line.slice(1).forEach((to, i) => kit.add(GEAR, bar(line[i], to, 0.26)));
  const high = ROOF + 3.5;
  const up = ([x, z]: readonly [number, number]): Spot => [x, high, z];
  wire([[-40.5, high - 0.3, 5.7], up(near[0]), [-35.5, high - 0.6, 4.7], [-31, high - 0.6, 4.7], ...near.slice(1).map(up)]);
  wire([[40.5, high - 0.3, -5.7], up(far[0]), [35.5, high - 0.6, -4.7], [31, high - 0.6, -4.7], ...far.slice(1).map(up)]);
  wire([up([-13.3, 2.9]), up([-13.1, 0.65]), up([-12.5, -3.9])]);
  wire([up([23.8, -1]), up([25.4, -1.8]), up([28.2, -4.35])]);
  // the bushing of the main transformer, a voltage transformer beside its insulator, and an arrester
  insulator(kit, -9.7, 4.4, ROOF + 0.5, ROOF + 3.4, 0.78);
  kit.add(M.light, rod(2.4, 0.3, 'y', -9.7, ROOF + 0.2, 4.4, 24)).add(GEAR, rod(0.7, 0.55, 'y', -9.7, ROOF + 3.65, 4.4, 14), rod(1.2, 0.3, 'y', -9.7, ROOF + 0.4, 4.4, 18));
  kit.add(paint('#7c878b'), box(3, 2.3, 2.7, -1.75, ROOF + 1.6, 0.3), box(3.6, 0.28, 3.2, -1.75, ROOF + 2.75, 0.3), box(2.7, 0.85, 2.3, -1.75, ROOF + 3.3, 0.3)).add(M.dark, box(2.4, 0.5, 2.2, -1.75, ROOF + 0.25, 0.3));
  insulator(kit, 11.5, 0, ROOF + 0.3, ROOF + 3.9, 0.85);
  kit.add(M.light, rod(0.75, 0.4, 'y', 11.5, ROOF + 4.1, 0, 14)).add(GEAR, box(4.6, 0.3, 3, 11.8, ROOF + 0.15, 0.2));
  // the main switch lies across the roof on two insulators
  kit.add(GEAR, rod(1.05, 3.2, 'z', 3.6, ROOF + 3, -0.4, 20), rod(0.7, 0.5, 'z', 3.6, ROOF + 3, 1.4, 16), rod(0.5, 2.2, 'z', 3.6, ROOF + 3, -3, 12), box(2.2, 0.35, 5.4, 3.6, ROOF + 0.17, -1));
  for (const z of [-3.7, -3.2, -2.7, -2.2]) kit.add(GEAR, rod(0.78, 0.2, 'z', 3.6, ROOF + 3, z, 14));
  for (const z of [-2.2, 0.3]) insulator(kit, 3.6, z, ROOF + 0.3, ROOF + 2.2, 0.72);
}

/**
 * The cap over the hollow behind a front. It carries the slope of the front on up to a crest and leans in from the sides as well;
 * behind the crest a wall goes down to the deck, between sides that reach a little further back.
 */
function cap(end: Assembly, red: Paint): void {
  const at = (d: number): number => L / 2 - d;
  const [y, back, half] = RIDGE;
  const foot = FRONT[FRONT.length - 1];
  // the corners are sharper at the crest
  const plan = (wide: number) => cornered(wide < CREST ? 0.6 : CORNER, BOW)(wide);
  end.add(red, frontSheet(L / 2, [foot, RIDGE], plan));
  const edge = plan(half).map(([a, b]): Spot => [at(back + b), y, a]);
  end.add(red, lid([...edge.slice(1).reverse().map(([x, h, z]): Spot => [x, h, -z]), ...edge, [at(SCREEN), y, half], [at(SCREEN), y, -half]]));
  for (const s of [-1, 1]) {
    const strip = (x: number, out: number): [number, number][] => [[x, s * out], [at(REACH), s * out], [at(REACH), s * (out - 0.14)], [x, s * (out - 0.14)]];
    end.add(red, tapered(strip(at(foot[1] + behind(CREST)), CREST), strip(edge[edge.length - 1][0], half), PARAPET, y));
  }
  const line = [[TOP - 0.1, ROOF], [CREST - 0.14, PARAPET], [half - 0.14, y - 0.02]];
  const wall = [...line, ...[...line].reverse().map(([a, h]) => [-a, h])].map(([a, h]): [number, number] => [a, h]);
  end.add(paint('#93625f'), slabUp(wall, 0.06).rotateY(Math.PI / 2).translate(at(SCREEN) + 0.06, 0, 0));
  end.add(M.dark, box(0.3, 0.32, 11, at(SCREEN) - 0.1, ROOF + 0.16, 0));
}

/** The parapet beside a cab with its dark inner side, and what stands in the hollow behind a front without a cap. */
function hollow(end: Assembly, open: boolean): void {
  const at = (d: number): number => L / 2 - d;
  const outline: [number, number][] = [[at(10.7), ROOF], [at(13.2), PARAPET - 0.06], [at(18.3), PARAPET - 0.06], [at(34.1), ROOF]];
  const fall = (TOP - CREST) / (PARAPET - ROOF);
  for (const s of [-1, 1]) {
    // upright at first, then leant against the slanting outside
    const lean = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, -s * fall, 1, s * (TOP - 0.13 + ROOF * fall), 0, 0, 0, 1);
    end.add(INSIDE, slabUp(outline, 0.11).applyMatrix4(lean));
    for (const d of [20, 25]) end.add(INSIDE, box(0.18, 1.2, 0.5, at(d), ROOF + 0.6, s * 7.2));
  }
  if (!open) return;
  lining(end);
  end.add(M.light, box(3.8, 1.7, 7.2, at(13.3), ROOF + 0.95, 0)).add(M.grille, rod(1.2, 0.1, 'y', at(13.3), ROOF + 1.85, 1.75, 20), rod(1.2, 0.1, 'y', at(13.3), ROOF + 1.85, -1.75, 20));
}

/** The front as it is below the red: coupler, hoses, sockets, hand rails and the plough. */
function beam(end: Assembly, p: Look): void {
  const x = L / 2 - 2;
  const [plate, red] = [paint(shade(p.skirt, 0.86)), paint('#c23a34')];
  end.add(plate, box(1.6, 1.05, 5.7, x + 0.3, 6.25, 0));
  knuckle(end, x, 3.65, 5.35);
  for (const z of [-1, 1]) {
    jumper(end, x - 0.15, 5.8, z * 5.44, red, red);
    // a tread at the corner for the shunter
    end.add(paint(p.skirt), box(2.3, 0.25, 1, L / 2 - 5.9, FOOT + 0.05, z * 9.35));
    hose(end, x, 5.75, z * 3.1, 4, red);
    end.add(M.bright, box(11.2, 0.2, 0.34, L / 2 - 14, 22, z * (HALF + 0.12)));
  }
  end.add(plate, rod(0.62, 0.7, 'x', x + 0.05, 6.15, 7.35, 16));
  grab(end, L / 2 - 5.36, p.grab[0], p.grab[1], HALF, M.bright);
  for (const d of [13.35, 17.44]) rail(end, L / 2 - d, 9.3, 18.55, HALF);
  steps(end, L / 2 - 16.05, 1.95, 2.26, 7.8, 9.1);
  // the plough, narrower towards the rail
  const foot = (a: number): number => 0.93 + Math.max(a - 6.9, 0) * 0.72;
  end.add(paint(shade(p.skirt, 1.5)), frontSheet(L / 2, [[0.93, 3.02, 9.3], [2.4, 2.86, 9.3], [FOOT + 0.02, 2.66, 9.3]], bowed, foot));
  end.add(M.dark, slabUp([[x - 1.6, 5.4], [x - 5.2, 5.4], [x - 4.6, 3.4], [x - 1.7, 1.2]], 6.6), box(1.4, 4, 13, x - 2.4, 6, 0));
}

/** Between the bogies: the foot of the main transformer, an air tank on either side, pipes. */
function underneath(kit: Assembly): void {
  kit.add(M.dark, box(17.4, 5.9, 8.4, 0, 4.6, 0), box(18.4, 0.35, 9.6, 0, 1.75, 0));
  for (const s of [-1, 1]) {
    const [mid, z] = [s * 2.85, s * 6.15];
    kit.add(FITTINGS, rod(1.72, 12.6, 'x', mid, 5.05, z, 24), rod(1.5, 1, 'x', mid + 6.75, 5.05, z, 24, 0.9), rod(0.9, 1, 'x', mid - 6.75, 5.05, z, 24, 1.5));
    for (const dx of [-5.35, 5.35]) kit.add(M.dark, rod(1.82, 0.32, 'x', mid + dx, 5.05, z, 24), box(0.3, 1.1, 0.3, mid + dx, 7, z));
    const pipe: Spot[] = [[mid - s * 8.6, 7.4, z * 1.1], [mid - s * 8.6, 4.2, z * 1.1], [mid - s * 7.4, 3.8, z]];
    pipe.slice(1).forEach((to, i) => kit.add(M.steel, bar(pipe[i], to, 0.32)));
  }
}

export function ss9(livery: Livery): Car {
  const p = LOOKS[livery.id] ?? LOOKS.guangzhou;
  const kit = new Car();
  const skin = new Skin(kit, L, FOOT, PARAPET, (pen) => side(pen, livery, p));
  const edges = FRONT.map(([y, back, half]): Spot => [back + behind(half), y, half]);
  const upTo = (y: number): number => FRONT.findIndex(([top]) => top === y);
  const part = 20;
  skin.corner([...edges.slice(0, upTo(GUTTER) + 1), [part, GUTTER, HALF], [part, HEM, HALF], [11.3, HEM, HALF], [6.9, FOOT, HALF]]);
  skin.corner([...edges.slice(upTo(GUTTER), upTo(ROOF) + 1), [part, ROOF, TOP], [part, GUTTER, HALF]]);
  skin.corner([...edges.slice(upTo(ROOF)), [18.2, PARAPET, CREST], [34.4, ROOF, TOP]]);
  const span = L / 2 - part;
  skin.wall([[span, HEM, HALF], [span, GUTTER, HALF], [-span, GUTTER, HALF], [-span, HEM, HALF]]).wall([[span, GUTTER, HALF], [span, ROOF, TOP], [-span, ROOF, TOP], [-span, GUTTER, HALF]]);
  const drawn = new FacePen(HALF, FOOT, PARAPET, 24, true);
  face(drawn, livery, p);
  skin.fronts(drawn.canvas, frontSheet(L / 2, FRONT, bowed));

  // the flat roof reaches to the front, whose curve it follows
  const rim = bowed(TOP - 0.06).map(([a, d]): Spot => [L / 2 - 8.12 - d, ROOF, a]);
  const half = [...rim.slice(1).reverse().map(([x, y, z]): Spot => [x, y, -z]), ...rim];
  kit.add(DECK, lid([...half, ...half.map(([x, y, z]): Spot => [-x, y, -z])]));
  const end = new Assembly();
  hollow(end, !p.capped);
  if (p.capped) cap(end, paint(p.red));
  beam(end, p);
  kit.include(end, new THREE.Matrix4()).include(end, REAR);
  // the one further back is up, whichever way it goes
  for (const end of [1, -1] as const) {
    pantograph(kit, end > 0 ? 'back' : 'ahead', L / 2 - SHOE, ROOF, WIRE, 4.7, end < 0);
  }
  roofGear(kit);
  for (const x of [-56, -38, -20, 0, 20, 38, 56]) kit.add(GEAR, ...[-7.6, 7.6].map((z) => box(0.4, 0.45, 0.2, x, ROOF + 0.2, z)));

  belly(kit, [[-L / 2 + 3.9, FOOT], [-L / 2 + 6.9, FOOT], [-L / 2 + 11.3, HEM], [L / 2 - 11.3, HEM], [L / 2 - 6.9, FOOT], [L / 2 - 3.9, FOOT]], 9.1);
  underneath(kit);
  for (const [name, turn] of [['', 0], ['rear-', Math.PI]] as const) {
    // a lamp lies on the front, `tilt` leaning back
    const lens = (r: number, tilt: number, out: number, y: number, z: number): THREE.BufferGeometry =>
      rod(r, 0.24, 'x', 0, 0, 0, 20).rotateZ(tilt).translate(L / 2 - backAt(FRONT, y) - BOW * z ** 2 + out, y, z).rotateY(turn);
    for (const z of [-1, 1]) {
      kit.lens(`${name}head`, lens(0.6, 0, 0.02, 11.04, z * 6.7));
      kit.lens(`${name}tail`, lens(0.6, 0, 0.02, 11.04, z * 5.18));
      // the two sockets for the cables below them have red caps, which are no lamps
      for (const at of [4.78, 5.75]) kit.add(CAP, lens(0.27, -0.45, 0.2, 8.95, z * at));
    }
    kit.lens(`${name}head`, lens(0.8, 0.75, 0.04, 24.15, 0));
  }
  return kit;
}

// ---------------------------------------------------------------------------
// Its bogie, after a close view of the one of 0192. Everything is given for the front one, whose rear half is towards the middle of
// the engine; `way` turns it round.

const AXLES = [13.44, 0, -13.44] as const;

function truck(kit: Assembly, way: 1 | -1): void {
  const X = (line: readonly (readonly [number, number])[]): [number, number][] => line.map(([x, y]) => [x * way, y]);
  const plate = (line: readonly (readonly [number, number])[], half: number, z: number, metal: Paint = M.bogie) => kit.add(metal, slabUp(X(line), half, z));
  // the side beam is deep between the axles
  const frame = [
    [17.6, 7.2], [17.6, 5.75], [10.9, 5.7], [10.3, 3.7], [3.3, 3.7], [2.8, 5.7], [-2.8, 5.7], [-3.3, 3.7], [-10.3, 3.7], [-10.9, 5.7], [-17.6, 5.75], [-17.6, 7.2],
  ] as const;
  for (const s of [-1, 1]) {
    plate(frame, 0.35, s * 6.5);
    for (const axle of AXLES) {
      const out = Math.sign(axle) || 1;
      const lift = axle ? 0.95 : 0; // the inner springs of the outer axles stand higher
      plate([[axle + out * 2.8, 2.4], [axle + out * 2.8, 2], [axle + out * 1.3, 1.65], [axle - out * 1.3, 1.65 + lift * 0.4], [axle - out * 2.8, 2.2 + lift], [axle - out * 2.8, 2.6 + lift], [axle, 3]], 0.5, s * 6.95);
      kit.add(FITTINGS, rod(1.25, 1.2, 'z', way * axle, 3.75, s * 6.95, 18), rod(0.95, 0.5, 'z', way * axle, 3.75, s * 7.75, 18));
      if (axle) kit.add(M.dark, rod(0.45, 0.3, 'z', way * axle, 3.75, s * 8.1, 12));
      coil(kit, way * (axle + out * 2.05), s * 7, 2.4, 5, 0.68);
      coil(kit, way * (axle - out * 2.05), s * 7, 2.6 + lift, 5.5, 0.68);
      // the brake block
      kit.add(M.dark, box(0.7, 2.1, 1, way * (axle - out * 4.25), 2.7, s * 4.95));
    }
    for (const x of [12.2, -12.2]) {
      damper(kit, way * x, s * 8, 2, 5.9, 0.38);
      kit.add(M.bogie, box(1.1, 0.3, 1.5, way * x, 5.85, s * 7.4), box(1.1, 0.3, 1.5, way * x, 2.05, s * 7.4));
    }
    // upright dampers of the body on brackets, and one that lies against an arm of the body
    for (const x of [9.1, -7.3]) {
      damper(kit, way * x, s * 8.4, 3.95, 7.3, 0.36);
      kit.add(M.bogie, box(1.8, 0.16, 1.7, way * (x - 0.3), 3.85, s * 7.9), bar([way * (x + 0.55), 5.4, s * 6.9], [way * (x + 0.4), 3.9, s * 8.5], 0.18));
    }
    kit.add(FITTINGS, rod(0.38, 3.5, 'x', way * 5.2, 4.6, s * 8.15, 12), rod(0.18, 5.4, 'x', way * 5.6, 4.6, s * 8.15, 8), box(0.7, 0.9, 1.2, way * 8.1, 4.6, s * 7.8));
    plate([[4.3, 7.3], [1.4, 7.3], [2.45, 4.3], [3.2, 4.3]], 0.3, s * 8.55, FITTINGS);
    // a long rod pulls the body, from a pin on the frame to a tapered arm of the body
    plate([[10.6, 3.6], [10.3, 2.3], [7.8, 2.15], [6.9, 2.5], [6.9, 3.7]], 0.5, s * 6.9);
    kit.add(FITTINGS, rod(0.64, 1.1, 'y', way * 7.35, 2.65, s * 8, 16), box(2.2, 0.35, 1.4, way * 8, 3.3, s * 7.7), box(2.2, 0.35, 1.4, way * 8, 2, s * 7.7));
    kit.add(FITTINGS, bar([way * 6.9, 2.66, s * 8.1], [way * -2.2, 2.5, s * 8.1], 0.52), rod(0.52, 0.6, 'x', way * -1.95, 2.5, s * 8.1, 12));
    plate([[-1.35, 7.3], [-5.9, 7.3], [-4.05, 4.1], [-2.3, 4.1]], 0.35, s * 8.4, FITTINGS);
    kit.add(FITTINGS, box(3.1, 0.28, 1.5, way * -2.95, 3.95, s * 8.1));
    plate([[-1.95, 3.8], [-4.4, 3.8], [-4.1, 2.1], [-2.35, 2.1]], 0.55, s * 8.1, FITTINGS);
    // an air filter, the lid on the brake gear, the maker's plate, and the nozzle that greases the flanges
    kit.add(FITTINGS, rod(0.47, 1.3, 'y', way * 10.7, 4.75, s * 7.8, 14), rod(0.52, 0.2, 'z', way * 4.9, 5.6, s * 6.95, 16)).add(M.dark, rod(0.18, 0.5, 'y', way * 10.7, 3.9, s * 7.8, 8));
    kit.add(paint('#dcd9cc'), box(1.6, 0.8, 0.06, way * 7, 5.4, s * 6.88)).add(M.dark, rod(0.24, 3, 'y', way * -8.2, 2.4, s * 6, 10), rod(0.34, 0.8, 'y', way * -8.2, 1, s * 6, 10));
    // sand boxes at both ends, the hinder one on an arm of the beam
    kit.add(M.bogie, box(3.8, 1.2, 0.7, way * -18.9, 6.5, s * 6.5));
    for (const [x, wide] of [[19.45, 3.35], [-21.15, 3.4]]) {
      kit.add(FITTINGS, box(wide, 2.4, 1.8, way * x, 4.35, s * 7.5), box(wide + 0.15, 0.16, 1.9, way * x, 5.65, s * 7.5));
      kit.add(M.dark, box(0.4, 1.4, 1.2, way * (x - Math.sign(x) * 0.4), 6.4, s * 6.9), bar([way * x, 3.2, s * 6.6], [way * (x - Math.sign(x) * 2.2), 0.6, s * 5], 0.3));
    }
  }
  // motors and cross beams
  for (const x of [7.4, -6.9]) kit.add(M.dark, box(9.4, 4, 8, way * x, 4.4, 0));
  for (const x of [17.4, -17.4]) kit.add(M.dark, box(3.6, 2.6, 8, way * x, 5.2, 0));
  for (const x of [17.2, 6.7, -6.7, -17.2]) kit.add(M.bogie, box(0.9, 1.1, 12.6, way * x, 6.3, 0));
}

const TRUCK = { base: 26.88, wheel: 3.75, frame: 'none', axles: [...AXLES] } as const;
export const TRUCKS9: BogieStyle[] = [{ ...TRUCK, axles: [...AXLES], own: (kit) => truck(kit, 1) }, { ...TRUCK, axles: [...AXLES], own: (kit) => truck(kit, -1) }];
