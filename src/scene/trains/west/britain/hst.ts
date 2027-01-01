import * as THREE from 'three';
import type { Livery } from '../../../../data/trains';
import { type Point, bar, box, facePolygon, pipe, rod } from '../../../drawing/build';
import { type Paint, paint } from '../../../drawing/ink';
import { onFace, onSide, papered } from '../../china/modern';
import { Car, FacePen, M, SidePen, bothSides, coupler, loft, slab, slabUp } from '../../kit';
import { FOOT, GUTTER, HEM, JOINT, LENGTH, LOWEST, RIM, SECTION, TAIL, flankAt, onNose, onScreen, skinOf } from './hst-skin';

/**
 * The power car of an HST, class 43 of British Rail. Everything on its sides
 * and under its floor is where the drawings of the railway's diagram books
 * have it, what is on the nose where four photographs agree that it is, and
 * the roof after one of 43093 from above. Distances `d` run from the tip
 * backwards.
 */

const BLUE = '#1f5068';
const YELLOW = '#edb62c';
const GREY = '#c4c9c5';
const WHITE = '#ecebe3';
const ORANGE = '#d96a3a';
const CHARCOAL = '#585b60';
const CREAM = '#d2cbb8';
const RED = '#b23a31';
const BLACK = '#25292c';
const RUBBER = '#2f3335';
const ROOF = '#707473';
const HATCH = '#5d6160';
const SLAT = '#b0b6b2';
const SEAM = 'rgba(24, 30, 32, 0.55)';

const x = (d: number): number => LENGTH / 2 - d;

/** Where the panels with slats along the edge of the roof begin and end, and where one of them meets the next. */
const INTAKES = [22.1, 86.7] as const;
const JOINTS = [29.8, 37, 47.6, 55.5, 63, 79];
/** The slats, by their heights, and the first of them that is not painted like the body. */
const SLATS = [20.7, 21.27, 21.87, 22.4, 22.91, 23.42, 23.87];
const PLAIN = 2;

/** What stands on both sides, whatever they are painted like. `coat` is the colour of the body below the roof. */
function fittings(pen: SidePen, coat: string): void {
  const at = (d: number): number => LENGTH - d;
  // the cab: its window, the door, and the joints between its mouldings
  pen.line([[at(JOINT), 9.46], [at(3), 9.46]], 0.1, SEAM);
  pen.line([[at(20.5), FOOT], [at(20.75), 8.7], [at(JOINT), 9.7], [at(JOINT), 23.9]], 0.16, SEAM);
  pen.glazed([[10.24, 15.1], [10.4, 18.3], [12.66, 20.75], [13.75, 20.75], [13.5, 15]].map(([d, y]) => [at(d), y]), RUBBER, 0.2);
  pen.line([[at(16.05), 10.35], [at(16.05), 21], [at(16.5), 21.45], [at(19), 21.45], [at(19.5), 21], [at(19.5), 10.35], [at(16.05), 10.35]], 0.1, SEAM);
  pen.pane(at(19.15), at(16.4), 15.05, 20.55, 0.4, RUBBER, 0.16);
  for (const y of [14.28, 11.5]) pen.fill(at(16.95), at(15.85), y - 0.1, y + 0.1, '#d5d8d4');
  pen.seam(at(18.95), at(18.25), 10.55, 11.9, 'rgba(24, 30, 32, 0.35)', 0.08);
  pen.seam(at(22), at(21.05), 8.75, 10.2, 'rgba(24, 30, 32, 0.4)', 0.08);
  pen.fill(at(27.3), at(26.95), 9.45, 9.85, BLACK);
  // slats along the edge of the roof, behind which the machinery draws its air
  pen.fill(at(INTAKES[1]), at(INTAKES[0]), 20.45, 24.05, BLACK);
  SLATS.forEach((y, i) => pen.fill(at(INTAKES[1]), at(INTAKES[0]), y - 0.11, y + 0.11, i < PLAIN ? coat : SLAT));
  for (const d of JOINTS) pen.fill(at(d) - 0.07, at(d) + 0.07, 20.45, 24.05, BLACK);
  pen.fill(at(71.1), at(70.4), 20.45, GUTTER, HATCH);
  pen.quiet(at(INTAKES[1]), at(INTAKES[0]), 20.6, 24.3);
  // the radiators
  pen.fill(at(86.54), at(70.78), 8.55, 19.85, BLACK);
  for (let i = 0; i < 21; i++) pen.fill(at(86.4), at(70.92), 9 + i * 0.52, 9.15 + i * 0.52, '#87918f');
  for (const d of [74.7, 78.66, 82.6]) pen.fill(at(d) - 0.08, at(d) + 0.08, 8.55, 19.85, BLACK);
  pen.quiet(at(86.4), at(70.92), 8.7, 19.7);
  // the guard's compartment
  pen.seam(at(107.86), at(99.6), 8.07, 21.1, SEAM, 0.12);
  pen.pane(at(106.6), at(100.8), 15.1, 19.3, 0.5, RUBBER, 0.18);
  pen.pane(at(115.75), at(112.65), 14.85, 19.15, 0.45, RUBBER, 0.18);
}

/** What one livery is painted like: the sides and the front. The roof over the cab is yellow in either. */
interface Look {
  side(pen: SidePen, livery: Livery): void;
  face(pen: FacePen, livery: Livery): void;
  /** That of the lowest slats at the edge of the roof. */
  coat: string;
}

/** The colours change along these heights: over the yellow of the front, and under the roof. */
const BORDER = 13.92;
const BROW = 21.62;
/** The yellow runs out along the foot of the body in a bend. */
const WEDGE = [[70.5, 13], [69.8, 12.1], [68.6, 11.2], [67, 10.2], [65.2, 9.3], [63.4, 8.4], [61.6, FOOT], [20, FOOT], [20, HEM], [-1, HEM]] as const;

function yellow(pen: SidePen, border: number): void {
  pen.poly([[-1, border], [70.6, border], ...WEDGE.filter(([, y]) => y < border)].map(([d, y]) => [LENGTH - d, y]), YELLOW);
}

/** The roof, the yellow over the cab and the thin line under both, which are the same in either livery. */
function crown(pen: SidePen): void {
  const at = (d: number): number => LENGTH - d;
  pen.fill(0, at(JOINT), 21.76, GUTTER, ROOF);
  pen.fill(at(INTAKES[1]), at(JOINT), BROW, GUTTER, HATCH);
  pen.fill(at(JOINT), LENGTH, BROW, GUTTER, YELLOW);
  pen.stripe(at(22), LENGTH, BROW - 0.12, BROW + 0.1, ORANGE);
  pen.stripe(0, at(INTAKES[1]), 21.68, 21.88, ORANGE);
}

const INTERCITY: Look = {
  coat: '#3a7288',
  side(pen, { number }) {
    const at = (d: number): number => LENGTH - d;
    pen.fill(0, LENGTH, HEM, GUTTER, BLUE);
    crown(pen);
    yellow(pen, BORDER);
    pen.poly([[0, 14.08], [0, 20.55], [at(91.36), 20.55], [at(86.7), 14.08]], GREY);
    pen.line([[0, 14.08], [at(86.7), 14.08], [at(91.36), 20.55], [0, 20.55]], 0.16, WHITE);
    fittings(pen, this.coat);
    pen.text(`W${number}`, at(96.4), 12.3, 0.8, WHITE, undefined, 'narrow');
    pen.round(at(12.95), at(11.8), 9.5, 10.55, 0.12, '#b4402f');
    pen.disc(at(12.37), 10.03, 0.38, '#a9adab');
  },
  face(pen) {
    pen.fill(-8, 8, HEM, BORDER, YELLOW);
    pen.fill(-8, 8, BORDER, BROW, BLUE);
    pen.text('253 001', 0, 7.25, 1.36, BLACK, undefined, 'latin');
  },
};

/** That of the eighties: dark grey round the windows, and a white band over the yellow; at the rear it goes over into the colours of the coaches. */
const EXECUTIVE: Look = {
  coat: '#74767a',
  side(pen) {
    const at = (d: number): number => LENGTH - d;
    pen.fill(0, LENGTH, HEM, GUTTER, CHARCOAL);
    crown(pen);
    yellow(pen, 13.1);
    pen.fill(at(70.6), LENGTH, 13.1, BORDER, WHITE);
    const slant = (y: number): number => at(86.9 + (y - FOOT) * 0.83);
    for (const [y0, y1, colour] of [[FOOT, 12, CREAM], [12, 13.2, RED], [13.2, 14.05, WHITE]] as const) pen.poly([[0, y0], [0, y1], [slant(y1), y1], [slant(y0), y0]], colour);
    pen.fill(0, at(97.6), 20.55, 21.68, CREAM);
    fittings(pen, this.coat);
  },
  face(pen, { number }) {
    pen.fill(-8, 8, HEM, 13.1, YELLOW);
    pen.fill(-8, 8, 13.1, BORDER, WHITE);
    pen.fill(-8, 8, BORDER, BROW, CHARCOAL);
    pen.text(`${number}`.replace('43', '43 '), 0.4, 14.95, 1.36, WHITE, undefined, 'latin');
  },
};

const LOOKS: Record<string, Look> = { blue: INTERCITY, exec: EXECUTIVE };

/** Where the lamps are on either side: from the middle outwards a headlamp, a red one, and another headlamp. */
const LAMPS = [3.67, 5.11, 6.55];
const LAMPLINE = 11.52;

function front(pen: FacePen): void {
  pen.fill(-8, 8, BROW, GUTTER, YELLOW);
  pen.stripe(-8, 8, BROW - 0.1, BROW + 0.1, ORANGE);
  // the lamps behind one strip of glass, and between them a grille of upright bars before the horns
  pen.round(-7.56, 7.56, 10.72, 12.4, 0.8, '#4d5457');
  for (const s of [1, -1]) for (const a of LAMPS) pen.disc(s * a, LAMPLINE, 0.68, '#8b9294');
  pen.fill(-2.78, 2.78, 10.62, 12.52, '#6c7274');
  pen.fill(-2.62, 2.62, 10.74, 12.42, '#23282a');
  for (let a = -2.4; a < 2.5; a += 0.3) pen.fill(a - 0.05, a + 0.05, 10.74, 12.42, '#5b6264');
  pen.quiet(-2.55, 2.55, 10.8, 12.36);
  // the valance under them is bolted on, with a lid in it over the coupler
  for (const s of [1, -1]) {
    pen.line([[s * 3.95, 10.1], [s * 4.55, 6.2], [s * 5.1, HEM]], 0.1, SEAM);
    pen.line([[s * 4.1, 9.46], [s * 7.75, 9.46]], 0.1, SEAM);
    for (const [a, y] of [[3.8, 9.8], [4.2, 8.6], [4.42, 7.1], [4.75, 5.3], [5.3, 9.2], [6.8, 9.2]]) pen.disc(s * a, y, 0.13, SEAM);
  }
  pen.seam(-2.68, 2.68, 5.3, 9.12, 'rgba(24, 30, 32, 0.4)', 0.08);
  // the windscreen, and the dark ledge at its foot where the nose juts out before it
  pen.fill(-5.72, 5.72, 16.05, 16.32, BLACK);
  pen.round(-5.66, 5.66, 16.5, 21.5, 0.8, BLACK);
  pen.pane(-5.24, 5.24, 16.95, 20.72, 0.6, '#454c4e', 0.1);
}

/** A solid that faces forwards and is put on the skin where a point `a` to the right, at a height, is; `out` in front of it. */
function onto(solid: THREE.BufferGeometry, { at, facing }: ReturnType<typeof onNose>): THREE.BufferGeometry {
  return solid.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), facing)).translate(at.x, at.y, at.z);
}

function nose(kit: Car): void {
  for (const s of [1, -1]) {
    LAMPS.forEach((a, i) => kit.lens(i === 1 ? 'tail' : 'head', onto(rod(0.5, 0.3, 'x', 0, 0, 0, 20), onNose(s * a, LAMPLINE, -0.03))));
  }
  // the wiper lies along the foot of the windscreen
  const wiper = [onScreen(0.1, 16.75, 0.12), onScreen(2.1, 17.45, 0.3), onScreen(4.1, 18.1, 0.12)];
  kit.add(paint(BLACK, 'bare'), ...pipe(wiper, 0.16));
}

/** Rails to hold on to beside the doors, the gutters over these, and a cover on the foot of the body. */
function rails(kit: Car): void {
  const [white, gutter, roof] = [paint(WHITE), paint('#c1942d', 'bare'), paint(ROOF)];
  for (const s of [1, -1]) {
    const spot = (d: number, y: number, out: number): Point => [x(d), y, s * (flankAt(d, y) + out)];
    for (const [d, y0, y1] of [[14.85, 10.55, 19.65], [19.95, 10.55, 19.65], [98.95, 10.8, 19.85]]) {
      kit.add(white, ...pipe([spot(d, y1, 0), spot(d, y1, 0.5), spot(d, y0, 0.5), spot(d, y0, 0)], 0.26));
    }
    kit.add(gutter, ...pipe([[14.3, 21.86], [15.8, 22.02], [17.4, 22.14], [19, 22.2], [20.7, 22.22]].map(([d, y]) => spot(d, y, 0.06)), 0.24));
    kit.add(roof, bar(spot(98.6, 21.98, 0.08), spot(108.9, 21.98, 0.08), 0.22));
    kit.add(paint(YELLOW), slabUp([[x(28.6), 7.6], [x(25.5), 7.6], [x(25.95), 8.42], [x(28.6), 8.42]], 0.4, s * 8.78));
  }
}

/** How high the crown of the roof is, so far from its middle. */
const crownAt = (z: number): number => 25.88 - 0.0425 * z * z;

/** The roof behind the cab seen from above: hatches one behind the other, and last the guard's compartment. */
function plan(pen: SidePen): void {
  const plate = (d0: number, d1: number, half: number, colour: string, from = -half): void => pen.fill(LENGTH - d1, LENGTH - d0, from, half, colour);
  const [edge, light] = ['#34383a', '#666b69'];
  plate(JOINT, 86.7, 6, HATCH);
  plate(86.7, LENGTH, 6, ROOF);
  // the exhaust comes out behind the hood, and all round it there are bolts
  pen.round(LENGTH - 41, LENGTH - 36, -3.1, 3.1, 0.7, '#1f2324');
  for (const s of [1, -1]) for (let i = 0; i < 18; i++) pen.disc(LENGTH - 42.5 - (i % 6) * 1.35, s * (3.5 + Math.floor(i / 6) * 0.62), 0.12, edge);
  // ribs across the next one, and the grille over the fan in the last one with a lid along its middle
  for (const d of [53.5, 57.4, 61.3, 65.3, 69.2]) plate(d - 0.12, d + 0.12, 5.6, edge);
  plate(73.4, 84.3, 5.4, '#2b3032');
  for (let z = 0.4; z < 5.2; z += 0.6) for (const s of [1, -1]) plate(73.6, 84.1, s * z + 0.07, '#4d5355', s * z - 0.07);
  plate(73.4, 84.3, 1.2, light);
  pen.quiet(LENGTH - 84.2, LENGTH - 36.2, -5.3, 5.3);
  for (const d of [50.5, 51.5, 70.4, 71.1, 72.4, 86.5]) plate(d - 0.09, d + 0.09, 6, edge);
}
const PLAN = { long: LENGTH - JOINT, half: 5.9 };

/** A hood that lies on the roof behind the cab: dark where it begins, and bevelled where it ends. */
function hood(kit: Car): void {
  const right: [number, number][] = [[6.2, 0.05], [5.6, 0.6], [4.55, 0.68], [2.84, 0.67], [1.42, 0.65], [0, 0.65]];
  const row = (d: number, on: boolean) => {
    const half = right.map(([z, lift]): [number, number, number] => [x(d), crownAt(z) + (on ? lift : -0.15), z]);
    return [...half, ...half.slice(0, -1).reverse().map(([at, y, z]): [number, number, number] => [at, y, -z])];
  };
  kit.add(paint(HATCH), loft([row(36.5, false), row(35.4, true), row(22.3, true)], 0.4));
  kit.add(paint('#2c3133'), loft([row(22.3, true), row(21.95, false)]));
}

function roof(kit: Car, halves: THREE.BufferGeometry[]): void {
  const pen = new SidePen(PLAN.long, -PLAN.half, PLAN.half, false, 12);
  plan(pen);
  for (const part of halves) kit.paste(pen.canvas, papered(part, (at, _y, z) => [(at + LENGTH / 2) / PLAN.long, 0.5 + z / (2 * PLAN.half)]));
  hood(kit);
  kit.add(paint('#3a3f41'), box(1.3, 0.7, 2.1, x(78.6), 26.1, 0));
  // ribs along the roof of the guard's compartment
  for (const s of [1, -1]) for (const z of [1.7, 3.4, 5.1, 6.7]) kit.add(paint('#5b5f5d', 'bare', 0), box(29.6, 0.14, 0.2, x(102), crownAt(z) + 0.04, s * z));
}

function belly(kit: Car): void {
  // closed from below: the floor of the body, that of the nose, and the back of the nose where the wheels are
  const outline = LOWEST.map(([d, a]) => [x(d) - 0.06, a - 0.06] as const);
  kit.add(M.dark, box(LENGTH - 14.4, 0.3, 17.2, x((LENGTH + 11.8) / 2), FOOT + 0.17, 0));
  kit.add(M.dark, slab([...outline.map(([at, a]) => [at, -Math.max(a, 0)] as const), ...outline.slice(1).reverse()], HEM + 0.04, HEM + 0.2));
  kit.add(M.dark, loft(RIM.map(([d, a, y]) => [[x(d), y, a], [x(d), y, -a]])));
  const [box1, box2] = [paint('#5d5a53'), paint('#6e6a61')];
  const under = (d0: number, d1: number, y0: number, y1: number, half: number, coat: Paint = box1): void => {
    kit.add(coat, box(d1 - d0, y1 - y0, half * 2, x((d0 + d1) / 2), (y0 + y1) / 2, 0));
  };
  // the compressor, a box and a tank beside it, the fuel tank, and the batteries
  under(42, 48.4, 2.1, 6.9, 7.4, box2);
  under(41.8, 48.6, 1.6, 2.2, 7.6);
  under(48.3, 52.5, 6.5, 7.5, 7);
  for (const s of [1, -1]) {
    kit.add(box2, box(1.9, 3, 2.4, x(50.9), 5.7, s * 6.6), rod(0.85, 2.4, 'z', x(50.8), 3.2, s * 6.6, 14), box(0.5, 1.2, 2, x(50.8), 4, s * 6.6));
  }
  under(52.4, 63.5, 2.05, 7.5, 7.9);
  under(63.5, 66, 3, 7.4, 6.6, box2);
  under(66, 78.7, 2.05, 7.4, 7.9);
  for (const s of [1, -1]) {
    kit.add(paint('#4a4843'), box(5.9, 4.6, 0.2, x(69.1), 4.65, s * 7.9), box(5.9, 4.6, 0.2, x(75.6), 4.65, s * 7.9), rod(0.75, 0.3, 'z', x(57.6), 4.45, s * 7.95, 16), rod(0.7, 0.3, 'z', x(53.9), 5.9, s * 7.95, 16));
  }
  // the end sill, and two air tanks across under it
  under(109, LENGTH - 1.4, 5.9, 7.5, 7.9);
  for (const d of [112.05, 115.15]) kit.add(box2, rod(1.46, 13, 'z', x(d), 4.42, 0, 18), box(1.3, 1.1, 12, x(d), 2.5, 0));
  coupler(kit, -LENGTH / 2, -1, 6.6);
}

function tail(kit: Car): void {
  const pen = new FacePen(9.25 * TAIL, FOOT, 25.88, 16);
  pen.fill(-9.25, 9.25, FOOT, 25.88, '#363d40');
  pen.fill(-3.3, 3.3, 8.6, 22.4, '#8d9290');
  pen.line([[0, 8.6], [0, 22.4]], 0.14, RUBBER);
  for (const s of [-1, 1]) pen.pane(s * 1.5 - 0.5, s * 1.5 + 0.5, 17.5, 20.4, 0.4, RUBBER, 0.14);
  const right = SECTION.map(([a, y]) => [a * TAIL, y] as const);
  kit.paste(pen.canvas, facePolygon([...right, ...right.slice(0, -1).reverse().map(([a, y]) => [-a, y] as const)], LENGTH / 2).rotateY(Math.PI));
  // the bellows of the gangway stand round the doors
  for (const s of [1, -1]) kit.add(M.bellows, box(1.5, 14.9, 1.1, -LENGTH / 2 - 0.7, 15.8, s * 3.95));
  kit.add(M.bellows, box(1.5, 1.1, 6.8, -LENGTH / 2 - 0.7, 22.7, 0), box(1.5, 0.7, 6.8, -LENGTH / 2 - 0.7, 8.7, 0));
}

export function powerCar(livery: Livery): Car {
  const kit = new Car();
  const look = LOOKS[livery.id];
  const skin = skinOf();
  const sheets = bothSides(LENGTH, HEM, GUTTER, 14, (pen) => look.side(pen, livery));
  ([1, -1] as const).forEach((side, i) => {
    for (const part of skin.sides[side]) kit.paste(sheets[i], papered(part, onSide(LENGTH, HEM, GUTTER, side)));
  });
  const face = new FacePen(7.75, HEM, GUTTER, 20);
  look.face(face, livery);
  front(face);
  kit.paste(face.canvas, papered(skin.front, onFace(7.75, HEM, GUTTER, 1)));
  kit.add(paint(YELLOW), skin.dome);
  nose(kit);
  rails(kit);
  roof(kit, skin.roof);
  belly(kit);
  tail(kit);
  return kit;
}
