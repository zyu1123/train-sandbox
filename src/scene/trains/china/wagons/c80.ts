import * as THREE from 'three';
import { bar, box, rod, shade } from '../../../drawing/build';
import { type Paint, paint } from '../../../drawing/ink';
import { madeUp } from '../../../drawing/makeup';
import { type BogieStyle, Car, FacePen, M, type SidePen, bothSides, loft, numbered, slab } from '../../kit';
import { type Place, atEnd, hose, knuckle, onSide, papered, pipe, stretched, wallOf } from '../modern';

/**
 * The C80B, a stainless steel wagon with a flat floor, after 414 5288 and 414 5301 of the Hudong wagon depot.
 * It is measured from a photograph of a whole train of them. The paint of its front end is that of the wagons behind
 * HXD1 0016, and the coal lies in it as behind 0218, seen from above.
 * Turned round it is the same wagon again but for that paint, so both sides are told as whoever faces them
 * sees them: u is the distance from the left end, a the one from the middle outwards.
 */
const NUMBER = '5288';
const L = 68.1;
/** Half the width over the posts, the ribs and the top rail, and over the sheets behind them. */
const HALF = 9.95;
const SHEET = 9.4;
/** Where the sheets of the ends stand, how sharply they turn the corners, and where the sheets of the sides begin. */
const BACK = 33.55;
const TURN = 0.55;
const EDGE = 1.1;
/** Half the width inside. */
const WITHIN = 9.2;
/** Heights: the lower edge of the sheets at the ends and between the posts, the feet of the posts, the top rail. */
const LOW = 5.4;
const HEM = 6.65;
const FOOT = 5.5;
const RAIL = 23.31;
const TOP = 23.97;
/** The posts, the bays with a door between two of them, and the ribs round the ends. */
const POSTS = [8.45, 12.6, 18.5, 24.95, 30.8, 37.3, 43.15, 49.6, 55.5, 59.65];
const DOORS = [[18.5, 24.95], [43.15, 49.6]] as const;
const RIBS = [[18.9, 19.85], [14.78, 15.72], [10.57, 11.5]] as const;
/** The posts that reflect the lamps of a train coming up from the left. */
const PLATES = [18.5, L / 2, 49.6];
/** The end bays reach from the end to the near side of the first post. */
const BAY = 8.2;

const SLATE = '#50555d';
const AMBER = '#d99a35';
const WHITE = '#e6e3d8';

/** The paints of an end and of the bays beside it. */
interface Coat {
  sheet: Paint;
  rib: Paint;
  rail: Paint;
  gear: Paint;
}
const DARK: Coat = { sheet: paint(SLATE), rib: paint('#5d6269'), rail: paint('#676c71'), gear: paint('#42464c', 'bare') };
const BRIGHT: Coat = { sheet: paint(AMBER), rib: paint('#c08f4a'), rail: paint('#8f8064'), gear: paint('#a87a34', 'bare') };
const FRAME = paint('#5b5f63');
const BARE = paint('#93918a');
const IRON = paint('#3a3e44', 'bare');
const TAPE = paint(WHITE);

export const BOGIE_C80: BogieStyle = { base: 11.44, wheel: 2.625, frame: 'freight' };

/** Lettering in a box from u0 to u1 and from y0 to y1, each of its characters in a place of its own. */
function write(pen: SidePen, text: string, [u0, u1]: readonly [number, number], [y0, y1]: readonly [number, number], full = 0.86): void {
  const step = (u1 - u0) / text.length;
  // figures and letters fill less of the height that a face is set in than characters do
  const size = (y1 - y0) / (/[\u4e00-\u9fff]/.test(text) ? 0.92 : 0.72);
  [...text].forEach((sign, i) => {
    const u = u0 + (i + 0.5) * step;
    pen.text(sign, pen.far ? L - u : u, (y0 + y1) / 2, size, WHITE, step * full, 'hei');
  });
}

/** Its own number in such a box, which is another one on each of them. */
const counted = (pen: SidePen, [u0, u1]: readonly [number, number], [y0, y1]: readonly [number, number]): void =>
  pen.number(NUMBER, pen.far ? L - (u0 + u1) / 2 : (u0 + u1) / 2, (y0 + y1) / 2, (y1 - y0) / 0.64, WHITE, u1 - u0);

/** The drawing of a side: its sheets, one end bay in the bright paint, and all that is written on it. */
function side(pen: SidePen): void {
  const span = (u0: number, u1: number): [number, number] => (pen.far ? [L - u1, L - u0] : [u0, u1]);
  pen.fill(0, L, LOW, TOP, SLATE);
  // the front end lies to the left on the far side and to the right on the near one
  pen.fill(L - BAY, L, LOW, TOP, AMBER);
  pen.modelling(0.09);
  // the posts are folded from sheet and riveted on by a flange to either side
  for (const u of [...POSTS, L / 2]) {
    for (const flange of [u - 0.5, u + 0.5]) {
      for (let y = u === L / 2 ? 19.3 : 5.8; y < RAIL; y += 1.12) pen.disc(span(flange, flange)[0], y, 0.08, 'rgba(20, 24, 28, 0.5)');
    }
  }
  for (const u of PLATES) pen.fill(...span(u - 0.75, u - 0.2), 21.35, 23.1, WHITE);
  for (const [u0, u1] of DOORS) pen.fill(...span(u0 + 1, u1 - 1), 8.2, 8.3, shade(SLATE, 0.6));
  badge(pen, span(10.5, 10.5)[0], 19.85);
  write(pen, 'C', [14.65, 15.5], [18.8, 20]);
  write(pen, '80B', [15.6, 17.5], [18.8, 19.5]);
  write(pen, '414', [14.75, 17.65], [17.15, 18.3]);
  counted(pen, [19.2, 23.55], [17.1, 18.32]);
  write(pen, '大秦线运', [38.15, 41.75], [18.75, 19.65]);
  write(pen, '煤专用车', [44.45, 48], [18.75, 19.6]);
  write(pen, '配属', [38.05, 39.6], [16.5, 17.45], 0.95);
  write(pen, ':', [39.6, 39.85], [16.5, 17.3]);
  write(pen, '太原局', [39.85, 42.25], [16.5, 17.45], 0.95);
  write(pen, '湖东车辆段', [43.9, 48], [16.55, 17.45], 0.95);
  const table = [['载重', '80t'], ['自重', '20.0t'], ['容积', '84.8m³'], ['', '(10.5x3.0)'], ['换长', '1.1']];
  table.forEach(([what, much], row) => {
    const y: [number, number] = [19.65 - row * 0.61, 20.1 - row * 0.61];
    if (what) write(pen, what, [50.7, 51.75], y);
    write(pen, much, what ? [52.45, 52.45 + much.length * 0.31] : [51.55, 54], y, 1);
  });
  write(pen, 'C', [50.7, 51.25], [6.95, 7.75]);
  write(pen, '80B', [51.3, 52.5], [6.95, 7.4]);
  write(pen, '414', [52.95, 54.7], [6.95, 7.75]);
  counted(pen, [56.35, 58.7], [6.9, 7.7]);
  for (const [u, y] of [[15.3, 8.65], [16.2, 8.65], [15.3, 8.35], [16.2, 8.35], [15.3, 7.95]]) pen.stripe(...span(u, u + 0.75), y, y + 0.18, WHITE);
  for (const u of [10.4, 57.6]) {
    const x = span(u, u)[0];
    pen.poly([[x - 0.2, 5.8], [x + 0.2, 5.8], [x + 0.08, 6.4], [x - 0.08, 6.4]], WHITE);
    pen.seam(...span(u - 0.55, u + 0.5), 8.35, 9.45, shade(SLATE, 0.55), 0.12);
  }
  if (pen.far) return;
  write(pen, '2', [1.35, 1.8], [6.75, 7.4]);
  pen.disc(2.5, 7.08, 0.33, WHITE);
  pen.quiet(2.1, 2.9, 6.7, 7.5);
}

/** The railways' badge, a rail that stands in a ring open at the bottom. */
function badge(pen: SidePen, x: number, y: number): void {
  const ring = Array.from({ length: 23 }, (_, i): [number, number] => {
    const a = ((-48 + i * 12.55) * Math.PI) / 180;
    return [x + 0.74 * Math.cos(a), y + 0.74 * Math.sin(a)];
  });
  pen.line(ring, 0.24, WHITE);
  pen.poly([[-0.27, 0.15], [0.27, 0.15], [0.27, -0.15], [0.1, -0.24], [0.1, -0.74], [0.48, -0.84], [0.48, -0.98], [-0.48, -0.98], [-0.48, -0.84], [-0.1, -0.74], [-0.1, -0.24], [-0.27, -0.15]].map(([dx, dy]) => [x + dx, y + dy] as const), WHITE);
  pen.quiet(x - 0.9, x + 0.9, y - 1.05, y + 0.9);
}

/** The way round an end from one side to the other, `half` to either side and as far out as `reach`, its corners turned in so many steps. */
function round(half: number, reach: number, turn: number, from: number, steps = 6): [number, number][] {
  const corner = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const a = (i * Math.PI) / 2 / steps;
    return [reach - turn + turn * Math.sin(a), half - turn + turn * Math.cos(a)];
  });
  return [[from, half], ...corner, ...[...corner].reverse().map(([x, z]): [number, number] => [x, -z]), [from, -half]];
}

/** One end with the bays beside it. It is told as if it were the front one: x goes outwards, and the ladders are at +z. */
function end(kit: Car, way: 1 | -1, coat: Coat): void {
  const put = (tone: Paint, ...solids: THREE.BufferGeometry[]): void => {
    kit.add(tone, ...solids.map((solid) => atEnd(way, solid)));
  };
  // a sheet turns its corner in one step, so that the pen can follow its edges
  const wall = round(SHEET, BACK, TURN, L / 2 - EDGE, 1);
  put(coat.sheet, loft([RAIL + 0.05, LOW].map((y) => wall.map(([x, z]) => [x, y, z]))));
  const band = (inner: number, reach: number, y0: number, y1: number): THREE.BufferGeometry =>
    slab([...round(HALF, L / 2, 1.4, L / 2 - BAY), ...round(inner, reach, TURN, L / 2 - BAY).reverse()], y0, y1);
  for (const [y0, y1] of RIBS) put(coat.rib, band(SHEET, BACK, y0, y1));
  put(coat.rail, band(WITHIN - 0.05, 33.25, RAIL, TOP));
  put(coat.sheet, slab([[33.2, 9.4], [33.75, 8.85], [33.75, -8.85], [33.2, -9.4]], LOW, 6.57));
  // a gusset under the rail at each corner
  for (const z of [-1, 1]) put(coat.rib, stretched([[z * 9, RAIL], [z * 9.85, RAIL], [z * 9, 22.3]], 33.1, 33.25));
  ladders(put, coat.gear);
  // the lever that opens the coupler ends in a handle at the other corner
  put(IRON, ...pipe([[34.4, 5, -0.6], [34.4, 5, -8.4], [33.1, 5, -9.2], [32.9, 4.4, -9.25], [32.4, 4.25, -9.25]], 0.18));
}

type Put = (tone: Paint, ...solids: THREE.BufferGeometry[]) => void;

/** Four short ladders one above the other, and the step under them. */
function ladders(put: Put, tone: Paint): void {
  const out = SHEET + 0.62;
  for (const [y0, y1] of [[6.7, 9.2], [11.6, 14], [15.75, 18.1], [20, 22.3]]) {
    for (const x of [29.35, 32.2]) {
      put(tone, box(0.3, y1 - y0 + 0.3, 0.14, x, (y0 + y1) / 2, out));
      put(tone, ...[y0 + 0.3, y1 - 0.6].map((y) => box(0.3, 0.16, 0.6, x - 0.1, y, SHEET + 0.3)));
    }
    put(tone, ...[y0, y1 - 0.5, y1].map((y) => box(2.9, 0.15, 0.15, 30.77, y, out)));
  }
  for (const x of [29.95, 31.9]) put(tone, box(0.2, 2.9, 0.4, x, 4.2, SHEET));
  put(tone, box(2, 0.16, 0.4, 30.92, 4.4, SHEET), box(2, 0.4, 0.5, 30.92, 3, SHEET));
}

/** The posts, the doors and the rail between the end bays, on the side s; whoever faces it reads u from the left. */
function flank(kit: Car, s: 1 | -1): void {
  const at: Place = (u, y, a) => [s * (u - L / 2), y, s * a];
  const flat = (tone: Paint, [u0, u1]: readonly [number, number], y0: number, y1: number, a0: number, a1: number): void => {
    kit.add(tone, box(u1 - u0, y1 - y0, a1 - a0, ...at((u0 + u1) / 2, (y0 + y1) / 2, (a0 + a1) / 2)));
  };
  for (const u of [...POSTS, L / 2]) flat(DARK.rib, [u - 0.24, u + 0.24], u === L / 2 ? 18.75 : FOOT, RAIL, SHEET - 0.05, HALF);
  flat(DARK.rail, [BAY, L - BAY], RAIL, TOP, WITHIN - 0.05, HALF);
  flat(DARK.rib, [30.8, 37.3], 18.24, 18.75, SHEET, HALF);
  // the face of the last post that looks into the bright bay is painted with it
  const near = s > 0 ? L - BAY : BAY - 0.04;
  flat(BRIGHT.sheet, [near, near + 0.04], FOOT, RAIL, SHEET, HALF - 0.04);
  for (const u of PLATES) flat(TAPE, [u - 0.28, u - 0.2], 21.35, 23.1, SHEET, HALF - 0.05);
  for (const [u0, u1] of DOORS) door(kit, at, flat, (u0 + u1) / 2);
  // to tie a rope to, for want of an engine
  if (s < 0) kit.add(BRIGHT.gear, box(0.35, 1.5, 0.3, ...at(3.3, 8.15, SHEET + 0.45)), box(0.4, 0.3, 0.6, ...at(3.3, 7.35, SHEET + 0.3)));
  // a pull to let the brake off by
  flat(FRAME, [31.4, 31.85], 4.9, 6.1, 6.9, 7.05);
  kit.add(IRON, ...pipe([at(31.4, 4.9, 7), at(32.8, 4.05, 7), at(32.8, 4.9, 7), at(31.85, 4.9, 7)], 0.14));
}

type Flat = (tone: Paint, u: readonly [number, number], y0: number, y1: number, a0: number, a1: number) => void;

/** A door that swings up from two hinges, pressed into shape, with a latch at each lower corner; above it are two hooks to hang it from. */
function door(kit: Car, at: Place, flat: Flat, u: number): void {
  const leaf = paint('#555a62');
  flat(DARK.rib, [u - 3.23, u + 3.23], 15.21, 15.8, SHEET, HALF);
  flat(leaf, [u - 2.2, u + 2.2], 8.5, 14.5, SHEET, SHEET + 0.14);
  for (const s of [-1, 1]) {
    flat(DARK.rail, [u + s * 1.85 - 0.22, u + s * 1.85 + 0.22], 9.1, 13.9, SHEET + 0.1, SHEET + 0.34);
    kit.add(IRON, rod(0.26, 0.95, 'x', ...at(u + s * 1.35, 14.75, SHEET + 0.35), 8), box(0.34, 1.1, 0.2, ...at(u + s * 1.35, 14.4, SHEET + 0.22)));
    kit.add(IRON, box(0.3, 1.9, 0.24, ...at(u + s * 1.35, 8.35, SHEET + 0.27)), rod(0.24, 1.25, 'x', ...at(u + s * 1.4, 7.75, SHEET + 0.4), 8));
    kit.add(IRON, box(0.5, 0.3, 0.4, ...at(u + s * 1.3, 20.75, SHEET + 0.2)), box(0.15, 1.2, 0.15, ...at(u + s * 1.3, 20.2, SHEET + 0.25)));
  }
  const panel = (half: number, y0: number, y1: number, a: number): [number, number, number][] => [[u - half, y0], [u + half, y0], [u + half, y1], [u - half, y1]].map(([v, y]) => at(v, y, a));
  kit.add(leaf, frustum(panel(1.1, 9.9, 12.95, SHEET + 0.14), panel(0.8, 10.2, 12.6, SHEET + 0.42)));
}

/** A raised panel: from the outline at its foot to the one of its flat top, both counter-clockwise as seen from outside. */
function frustum(foot: [number, number, number][], top: [number, number, number][]): THREE.BufferGeometry {
  const faces = [top, ...foot.map((_, i) => [foot[i], foot[(i + 1) % 4], top[(i + 1) % 4], top[i]])];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(faces.flatMap(([a, b, c, d]) => [a, b, c, a, c, d]).flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(faces.length * 12).fill(0), 2));
  g.computeVertexNormals();
  return madeUp(g, { rings: faces.map((_, i) => [0, 1, 2, 5].map((at) => 6 * i + at)) });
}

/** The brakeman's place at the front end: a wheel high up, and a grating to stand on that one steps over to from the ladders. */
function handBrake(kit: Car): void {
  const { gear, rib } = BRIGHT;
  const wheel = (solid: THREE.BufferGeometry): THREE.BufferGeometry => solid.translate(34.95, 19.9, 5);
  kit.add(gear, wheel(new THREE.TorusGeometry(1.7, 0.13, 6, 24).rotateY(Math.PI / 2)), wheel(rod(0.3, 0.6, 'x')));
  kit.add(gear, ...[0, 60, 120].map((turn) => wheel(box(0.12, 3.4, 0.16).rotateX((turn * Math.PI) / 180))));
  kit.add(rib, box(0.95, 1.9, 1.5, 34.1, 19.6, 5), box(2.8, 0.16, 5.7, 34.95, 13.1, 6.7));
  kit.add(gear, ...[4.6, 7.4].map((z) => bar([35.7, 13, z], [33.6, 11.7, z], 0.18)), rod(0.12, 12.2, 'y', 34.1, 12.6, 5, 6));
}

/** The floor with its beams, and the brake gear under it. */
function under(kit: Car): void {
  const half = round(9.3, 33.45, TURN, 0, 1);
  kit.add(FRAME, slab([...half, ...half.map(([x, z]) => [-x, -z] as const)], 6.65, 6.95), box(L - 1.4, 1.5, 2.4, 0, 5.85, 0));
  for (const u of POSTS.slice(1, -1)) kit.add(FRAME, box(0.5, 1.1, 18.6, u - L / 2, 6.1, 0));
  kit.add(FRAME, ...[-25.62, 25.62].map((x) => box(2.6, 1.3, 15, x, 5.95, 0)));
  // an air reservoir, the brake cylinder with the levers that it moves, and the valve between them
  kit.add(M.dark, rod(0.95, 10.4, 'x', -4.6, 3.95, 3.4, 14), rod(1.05, 4.2, 'x', 7.4, 4.1, -2.2, 14), rod(0.3, 2.6, 'x', 10.6, 4.1, -2.2, 8));
  kit.add(M.dark, box(1.6, 1.5, 1.4, 3.6, 4.4, 4), box(0.3, 0.4, 5.6, 11.8, 4.2, -0.4));
  for (const [x, z] of [[-8, 3.4], [-1.2, 3.4], [3.6, 4], [6, -2.2], [8.8, -2.2]]) kit.add(M.dark, box(0.5, 2.6, 1, x, 5.5, z));
  kit.add(IRON, bar([11.8, 4.2, 2.2], [20.6, 3.6, 0.6], 0.3), bar([-10.8, 4.4, -1.6], [-20.6, 3.6, -0.6], 0.3), bar([-10.8, 4.4, -1.6], [6, 4.4, -1.6], 0.24));
  for (const way of [1, -1] as const) {
    const at: Place = (d, y, a) => [way * (L / 2 - d), y, way * a];
    kit.add(FRAME, box(2.6, 1.5, 1.9, ...at(-1, 5.5, 0)));
    knuckle(kit, way * (L / 2 + 3.5), way, 5.5);
    hose(kit, at, -1.8, 5.2, 1.9, 3, M.black);
    kit.add(M.black, box(0.5, 0.5, 1.3, ...at(-1.6, 5.2, 1.3)));
  }
}

/** How high the coal lies: heaped along the middle, and falling away towards the ends. */
function coalAt(x: number, z: number): number {
  const fall = THREE.MathUtils.smoothstep(BACK - Math.abs(x + 1.5), 1, 15);
  const crest = 23.2 - 3.1 * Math.abs(z / WITHIN) ** 2.3;
  // it was levelled off in passing, which left furrows
  return crest - (1 - fall) * 3.4 + 0.14 * Math.sin(z * 4.1) + 0.12 * Math.sin(x * 1.7 + z) * Math.sin(x * 0.6 - z * 1.3);
}

/** What can be seen inside: bare steel, and the load or the floor. */
function inside(kit: Car, loaded: boolean): void {
  const wall = round(WITHIN, 33.3, 0.9, 0);
  for (const way of [1, -1] as const) kit.add(BARE, atEnd(way, loft([6.95, RAIL + 0.1].map((y) => wall.map(([x, z]) => [x, y, z])))));
  if (!loaded) return;
  const long = 33.35;
  const rows = Array.from({ length: 49 }, (_, i) => long * (i / 24 - 1)).map((x) => {
    const half = Math.min(WITHIN, WITHIN - (Math.abs(x) - 32.4));
    return Array.from({ length: 23 }, (_, j) => half * Math.cos((j * Math.PI) / 22)).map((z): [number, number, number] => [x, coalAt(x, z), z]);
  });
  const pen = new FacePen(long, 0, WITHIN * 2, 14);
  pen.fill(-long, long, 0, WITHIN * 2, '#33363b');
  for (let y = 0.8; y < WITHIN * 2; y += 1.53) pen.fill(-long, long, y, y + 0.6, 'rgba(18, 20, 24, 0.35)');
  // lumps, some of which catch the light
  const chance = (n: number): number => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
  for (let i = 0; i < 2600; i++) {
    const [x, y, r] = [long * (chance(i) * 2 - 1), chance(i + 0.3) * WITHIN * 2, 0.12 + 0.3 * chance(i + 0.6) ** 3];
    const lump = [0, 1, 2, 3, 4].map((k) => [x + r * Math.cos(k * 1.257 + i), y + r * Math.sin(k * 1.257 + i)] as const);
    pen.poly(lump, shade('#464a50', 0.45 + 0.95 * chance(i + 0.8)));
  }
  kit.paste(pen.canvas, loft(rows));
}

/** A wagon for the coal trains from Datong to the harbour of Qinhuangdao, its bright end in front. */
export function c80(loaded = true): Car {
  const kit = new Car();
  // between the posts the sheets end higher than their feet
  const hem: [number, number][] = [[EDGE, LOW], [13.24, LOW], [13.33, 5.97], [13.65, 6.4], [14.3, HEM]];
  for (const u of POSTS.slice(2, 5)) hem.push([u - 0.75, HEM], [u - 0.75, FOOT], [u + 0.75, FOOT], [u + 0.75, HEM]);
  const half = [[EDGE, RAIL + 0.05], ...hem].map(([u, y]) => [u - L / 2, y] as const);
  const outline = [...half, ...[...half].reverse().map(([x, y]) => [-x, y] as const)];
  const sides = bothSides(L, LOW, TOP, 18, (pen) => {
    side(pen);
    numbered(kit, pen, -L / 2, () => (pen.far ? -SHEET : SHEET));
  });
  ([1, -1] as const).forEach((s, i) => {
    kit.paste(sides[i], papered(wallOf(outline, SHEET, s), onSide(L, LOW, TOP, s)));
    flank(kit, s);
    end(kit, s, s > 0 ? BRIGHT : DARK);
  });
  handBrake(kit);
  under(kit);
  inside(kit, loaded);
  return kit;
}
