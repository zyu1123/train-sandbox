import type * as THREE from 'three';
import type { Lit } from '../../../../data/trains/kinds';
import { type Assembly, bar, box, facePolygon, pipe, rod, shade } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { atEnd, onFace, onSide, papered, wallOf } from '../../china/modern';
import { type BogieStyle, Car, FacePen, GASKET, M, SidePen, loft, prism } from '../../kit';
import { type Row, checked } from './br103';

/**
 * The coaches of the best trains of the seventies, which had first class only. One with compartments, one with a
 * saloon and one with a dome are built on the same shell of 26.4 m; the dining car is a little longer. They are
 * measured from photographs of coaches that run in these colours to this day. d is a distance from an end of the
 * coach, or from the left end of a drawing, and a is one from its middle.
 */

/** The length of a body. */
export const LONG = 163.1;
/** Heights: the foot of the skirt and of the steps, the top of the lower step, the foot of the sole bar and of a door, where cream begins, the gutter and the top of the side. */
const FOOT = 3.43;
const STEP = 5;
const SOLE = 6.17;
const DOOR = 7.5;
const SEAM = 12.15;
const GUTTER = 19.5;
const TOP = 19.86;
/** Half the width, how far the corners reach that are rounded, and what is left between them. */
export const HALF = 8.83;
const CORNER = 1.5;
const FLAT = HALF - CORNER;
/** How far the roof rises above the sides, how much of that it has at the very end, and where it has all of it. */
const RISE = 5.44;
const DROP = 0.58;
const SLOPE = 7.2;

export const CREAM = '#e4d6b2';
export const RED = '#7a1f2c';
export const INK = '#33373a';
export const LINE = '#e6dab8';
export const HOLLOW = '#1f2325';

export const SILVER = paint('#a9aaa6');
const IRON = paint('#4b5053');
const RUBBER = paint('#45494b');
export const SKIN = paint(LINE);
const TREAD = paint('#a9aba6');

// ---------------------------------------------------------------------------
// The drawings

/** The side of a coach as somebody sees it who stands beside it. `doors` tells at which end there are any, from the left. The number is in the middle, or `about` some other place. */
export function side(length: number, doors: readonly [left: boolean, right: boolean], number: string, draw: (pen: SidePen) => void, about = length / 2): HTMLCanvasElement {
  const pen = new SidePen(length, FOOT, TOP, false, 16);
  pen.fill(0, length, FOOT, TOP, INK);
  pen.fill(0, length, DOOR, SEAM, RED);
  pen.fill(0, length, SEAM, GUTTER, CREAM);
  pen.fill(doors[0] ? 6.8 : 4, length - (doors[1] ? 6.8 : 4), 7.4, 7.68, LINE);
  doors.forEach((is, i) => is && door(pen, (d) => (i ? length - d : d), doors[0] && doors[1]));
  marks(pen, about, number);
  draw(pen);
  return pen.canvas;
}

/** A door that folds as it opens, with the grating of the step below it. Where there is a seat to be had, a lamp, the figure for first class and a notice are beside it. */
function door(pen: SidePen, at: (d: number) => number, seats: boolean): void {
  const span = (d0: number, d1: number, y0: number, y1: number, color: string): void => pen.fill(Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1)), y0, y1, color);
  for (const [y0, y1, color] of [[DOOR, SEAM, shade(RED, 0.72)], [SEAM, 19, shade(CREAM, 0.72)]] as const) for (const d of [0.45, 2.46]) span(d - 0.06, d + 0.06, y0, y1, color);
  span(5.94, 6.41, 7.6, 18.98, INK);
  span(0.3, 6.75, 19, 19.25, shade(CREAM, 0.86));
  pen.pane(Math.min(at(3.03), at(5.5)), Math.max(at(3.03), at(5.5)), 12.72, 18.65, 0.95, GASKET, 0.2);
  span(5.62, 5.8, 10.1, 11.6, '#d5d3c8');
  span(1.8, 6.1, 3.65, 4.85, '#6b7070');
  if (!seats) return;
  pen.disc(at(7.2), 8.44, 0.52, shade(RED, 0.7));
  pen.disc(at(7.2), 8.44, 0.4, LINE);
  pen.text('1', at(7.8), 16.1, 2.3, RED, 1, 'latin');
  pen.stripe(Math.min(at(7.15), at(8.45)), Math.max(at(7.15), at(8.45)), 14.55, 14.85, '#a5473f');
}

/** The number of the coach, and along the sole bar the table of the railways that it may run on, its weights and its lengths. */
function marks(pen: SidePen, c: number, number: string): void {
  pen.text(number, c - 1, 8.74, 0.74, LINE, 7.2, 'narrow');
  pen.stripe(c - 1.9, c + 0.1, 8.1, 8.2, LINE);
  const table = Math.max(c - 29, 15.5);
  pen.seam(table, table + 9.8, 6.42, 7.12, LINE, 0.09);
  for (let i = 0; i < 8; i++) pen.stripe(table + 0.4 + i * 1.18, table + 1.2 + i * 1.18, 6.58, 6.96, shade(LINE, i < 3 ? 1 : 0.8));
  pen.quiet(table - 0.1, table + 9.9, 6.3, 7.2);
  pen.stripe(c - 4.2, c - 2.3, 6.4, 7.1, '#d8c993');
  pen.stripe(c - 1.1, c + 0.3, 6.4, 7.1, '#9fa19b');
  for (const [d, wide, color] of [[2.2, 1.7, LINE], [4.3, 0.6, '#c2932f'], [5.4, 0.6, '#c2932f'], [7.8, 0.9, LINE], [10.9, 1.9, LINE], [14, 1.8, LINE], [18.8, 2.7, LINE]] as const) {
    for (const y of [6.52, 6.84]) pen.stripe(c + d - wide / 2, c + d + wide / 2, y, y + 0.16, shade(color, 0.9));
  }
}

/** How a window is made: half its glass, its foot and its top, and the ring of cream round it. */
interface Pane {
  half: number;
  y?: readonly [number, number];
  ring?: number;
  /** A bar across it, over which it can be opened. */
  bar?: boolean;
  /** Nobody can look through the part below the bar. */
  blind?: boolean;
}

export function window(pen: SidePen, c: number, { half, y: [y0, y1] = [12.93, 18.3], ring = 0.42, bar: has = false, blind = false }: Pane): void {
  pen.round(c - half - ring - 0.07, c + half + ring + 0.07, y0 - ring - 0.07, y1 + ring + 0.07, 1.1, shade(CREAM, 0.76));
  pen.round(c - half - ring, c + half + ring, y0 - ring, y1 + ring, 1.05, shade(CREAM, 1.03));
  pen.pane(c - half, c + half, y0, y1, 0.7, GASKET, 0.1);
  if (blind) pen.fill(c - half + 0.1, c + half - 0.1, y0 + 0.2, 17.1, 'rgba(190, 212, 212, 0.72)');
  if (has) pen.fill(c - half, c + half, 17.02, 17.26, shade(CREAM, 0.94));
}

/** An opening in the skirt, through which something can be reached. */
export function opening(pen: SidePen, x0: number, x1: number, y0: number, y1: number): void {
  pen.round(x0, x1, y0, y1, 0.3, HOLLOW);
}

/** The hollow where a crane takes hold, and the valves of the brake behind an opening of their own. */
export const hollow = (pen: SidePen, x0: number): void => {
  opening(pen, x0, x0 + 2.9, 3.9, 5.5);
  pen.line([[x0 + 0.8, 5.4], [x0 + 0.9, 4.75], [x0 + 1.4, 4.5], [x0 + 1.9, 4.75], [x0 + 2, 5.4]], 0.14, '#9ea2a0');
};
export function valves(pen: SidePen, x0: number, x1: number): void {
  opening(pen, x0, x1, 3.65, 5.85);
  const step = (x1 - x0) / 4;
  pen.stripe(x0 + 0.3, x0 + step, 4.1, 5.3, '#b9b8ac');
  pen.stripe(x0 + step * 1.5, x0 + step * 1.7, 4.1, 5.4, '#8c3a37');
  pen.stripe(x0 + step * 2.4, x1 - 0.4, 4.3, 5.6, '#a9a99f');
  pen.stripe(x0 + step * 2.8, x1 - 0.7, 4.1, 4.3, '#bd9636');
}

/** The drawing of an end: half its width, its foot and its top. */
const FACE = [7.6, 6.2, 23.2] as const;

/** An end with the door to the next coach. The lamps are there on every coach, but only the last one has them on. */
const face = (): HTMLCanvasElement => {
  const pen = new FacePen(...FACE, 12);
  const [w, foot, top] = FACE;
  pen.fill(-w, w, foot, top, '#a9aaa6');
  pen.fill(-w, w, foot, DOOR, INK);
  pen.fill(-w, w, DOOR, SEAM, RED);
  pen.fill(-w, w, SEAM, GUTTER, CREAM);
  pen.fill(-w, w, GUTTER, TOP, INK);
  pen.fill(-4.9, 4.9, 7.6, 21.5, '#2c3032');
  pen.fill(-2.6, 2.6, 7.9, 19.7, shade(RED, 0.8));
  pen.line([[0, 7.9], [0, 19.7]], 0.12, shade(RED, 0.5));
  for (const s of [-1, 1]) pen.pane(s > 0 ? 0.45 : -2.2, s > 0 ? 2.2 : -0.45, 13.6, 18.4, 0.3, GASKET, 0.12);
  for (const s of [-1, 1]) {
    pen.disc(s * 5.8, 12.8, 0.86, INK);
    pen.disc(s * 5.8, 12.8, 0.64, '#7e2f2c');
  }
  return pen.canvas;
};

// ---------------------------------------------------------------------------
// The shell

/** How far out the side is at a distance from the end, and how much of its full height the roof has there. */
const halfAt = (d: number): number => (d < CORNER ? FLAT + Math.sqrt(CORNER ** 2 - (CORNER - d) ** 2) : HALF);
const liftAt = (d: number, full: number): number => (d < SLOPE ? DROP + (full - DROP) * (1 - (1 - d / SLOPE) ** 1.9) ** (1 / 1.9) : full);

/** The roof as it is cut at one place, from the side at +z over to the other. A roof may be lower than the usual one, but for its ends. */
export const arch = (x: number, d: number, full = 1): Row =>
  Array.from({ length: 15 }, (_, i) => {
    const t = (Math.PI * i) / 14;
    const out = Math.cos(t);
    return [x, TOP + liftAt(d, full) * RISE * Math.sin(t) ** 1.031, Math.sign(out) * halfAt(d) * Math.abs(out) ** 0.909];
  });

/** How high the roof is `a` from its middle, away from the ends. */
export const crown = (a: number, full = 1): number => TOP + full * RISE * (1 - (Math.abs(a) / HALF) ** 2.2) ** (1 / 1.94);

/** Where the corner is cut into facets, and the roof above it along with them. */
const TURN = [0, 1, 2, 3].map((i) => CORNER * (1 - Math.cos((i * Math.PI) / 6)));
const CUTS = [...TURN, 2.6, 4.2, SLOPE];

/** The roof from one end of the coach as far as `reach` from it. */
export function roof(length: number, end: 1 | -1, reach: number, full = 1): THREE.BufferGeometry {
  const rows = [...CUTS.filter((d) => d < reach), reach].map((d) => arch(end * (length / 2 - d), d, full));
  return loft(end < 0 ? rows : rows.reverse());
}

/** The roof cut off, `d` from an end and seen from the middle of the coach. */
export const cut = (length: number, end: 1 | -1, d: number, full = 1): THREE.BufferGeometry =>
  atEnd(end < 0 ? 1 : -1, facePolygon(arch(0, d, full).reverse().map(([, y, z]) => [-z, y] as const), d - length / 2));

export interface Shell {
  length: number;
  /** The drawings of the side towards +z and of the other one, each as it is seen from outside. */
  sides: readonly [HTMLCanvasElement, HTMLCanvasElement];
  /** Whether there are doors at the rear end and at the front one. */
  doors: readonly [rear: boolean, front: boolean];
  /** How far from the ends the skirt begins that hangs between the bogies. */
  skirt: number;
  /** Where the sides are lower, because something stands on them. */
  notch?: readonly [x0: number, x1: number, y: number];
  /** It is the last of its train, and nothing is coupled to this end of it. */
  lit: Lit;
}

/** The outline of a side. It ends higher up where the steps are, and has a skirt between the bogies. */
function outline({ length, doors, skirt, notch }: Shell): [number, number][] {
  const x = length / 2;
  const steps: [number, number][] = [[2.5, DOOR], [6.3, DOOR], [6.3, STEP], [CORNER, STEP], [CORNER, FOOT], [6.8, FOOT], [6.8, SOLE], [9.5, SOLE], [9.5, 3.7], [9.9, 3.7], [9.9, SOLE]];
  const foot = (has: boolean): [number, number][] => [...(has ? steps : [[2.5, SOLE] as [number, number]]), [skirt, SOLE], [skirt + 1.6, FOOT]];
  return [
    ...foot(doors[0]).map(([d, y]): [number, number] => [d - x, y]),
    ...foot(doors[1]).reverse().map(([d, y]): [number, number] => [x - d, y]),
    [x - 2.5, TOP],
    ...(notch ? ([[notch[1], TOP], [notch[1], notch[2]], [notch[0], notch[2]], [notch[0], TOP]] as [number, number][]) : []),
    [2.5 - x, TOP],
  ];
}

/** A coach without its roof. */
export function shell(kit: Car, coach: Shell): void {
  const { length, sides, doors, lit } = coach;
  const line = outline(coach);
  const ends = face();
  for (const s of [1, -1] as const) {
    const on = onSide(length, FOOT, TOP, s);
    const sheet = sides[s > 0 ? 0 : 1];
    kit.paste(sheet, papered(wallOf(line, HALF, s), on));
    for (const end of [1, -1] as const) {
      const has = doors[end > 0 ? 1 : 0];
      const upright = (cuts: readonly number[], y0: number, y1: number): THREE.BufferGeometry => {
        const row = (y: number): Row => {
          const points = cuts.map((d): Row[number] => [end * (length / 2 - d), y, s * halfAt(d)]);
          return end * s > 0 ? points.reverse() : points;
        };
        return papered(loft([row(y1), row(y0)]), on);
      };
      kit.paste(sheet, upright([...TURN, 2.5], has ? DOOR : SOLE, TOP));
      if (has) kit.paste(sheet, upright(TURN, FOOT, DOOR));
      if (has) steps(kit, (d) => end * (length / 2 - d), s);
    }
  }
  // it is dark behind the steps
  for (const end of [1, -1] as const) if (doors[end > 0 ? 1 : 0]) kit.add(M.dark, box(5.4, 2.4, 11.8, end * (length / 2 - 3.6), 5, 0));
  const [w, foot, top] = FACE;
  const wall = [[-FLAT, foot], [FLAT, foot], ...arch(0, 0).reverse().map(([, y, z]) => [-z, y])] as [number, number][];
  for (const end of [1, -1] as const) {
    kit.paste(ends, papered(atEnd(end, facePolygon(wall, length / 2)), onFace(w, foot, top, end)));
    gangway(kit, length / 2, end);
    buffers(kit, length / 2, end, lit === end);
  }
  if (lit) tail(kit, length / 2, lit);
  // the floor, which is narrower between the steps, and what fills the room behind the skirts
  const [rear, front] = doors.map((has) => length / 2 - (has ? 7 : 1.6));
  kit.add(M.dark, box(length - 0.4, 1.3, 12.4, 0, 6.85, 0), box(rear + front, 1.1, 17.5, (front - rear) / 2, 6.8, 0), box(length - 2 * skirtEnd(coach), 2.6, 17.3, 0, 4.85, 0));
}

/** Where the bogies leave room for what is behind the skirts. */
const skirtEnd = ({ skirt }: Shell): number => skirt + 7;

/** The treads below a door, the tread for the shunter beside them, and the rail that people hold on to. */
function steps(kit: Car, at: (d: number) => number, s: 1 | -1): void {
  kit.add(TREAD, box(3.5, 0.15, 1.6, at(3.25), 6.4, s * 7.8), box(4.7, 0.15, 1.7, at(3.9), 5.02, s * 7.9), box(3, 0.14, 1.1, at(8.35), 3.74, s * 8.24));
  kit.add(SKIN, box(0.24, 4.87, 0.34, at(6.8), 10.53, s * 8.98));
}

/** Two upright tubes of rubber, and a third one across them. They touch those of the next coach. */
function gangway(kit: Car, x: number, end: 1 | -1): void {
  const bow = [0, 1, 2, 3, 4].map((i) => (i * Math.PI) / 4).map((t): [number, number] => [0.94 * Math.sin(t), 0.95 * Math.cos(t)]);
  const upright = (z: number) => loft([20.4, 7.7].map((y) => bow.map(([out, a]): Row[number] => [x + out, y, z + a])));
  const across = loft(bow.map(([out, up]) => [4.9, -4.9].map((z): Row[number] => [x + out, 20.6 + up, z])));
  kit.add(RUBBER, ...[upright(3.9), upright(-3.9), across, ...([1, -1] as const).map((s) => wallOf(bow.map(([out, up]): [number, number] => [x + out, 20.6 + up]), 4.9, s))].map((solid) => atEnd(end, solid)));
}

/** The plate of a buffer, whose corners are cut off, as (z, y). Between two coaches nobody can tell. */
const PLATE: [number, number][] = [[1.7, -0.55], [1.7, 0.55], [0.95, 1.12], [-0.95, 1.12], [-1.7, 0.55], [-1.7, -0.55], [-0.95, -1.12], [0.95, -1.12]];

function buffers(kit: Car, x: number, end: 1 | -1, seen: boolean): void {
  for (const s of [-1, 1]) {
    kit.add(IRON, box(0.7, 1.2, 1.3, end * (x + 0.3), 6.5, s * 5.47));
    kit.add(IRON, seen ? prism(PLATE.map(([z, y]) => [z + s * 5.47, y + 6.5] as const), end * (x + 0.64), end * (x + 0.94)) : box(0.3, 2.25, 3.4, end * (x + 0.79), 6.5, s * 5.47));
  }
}

/** What can be seen of the last coach only: its lamps, the hook with its links, and the hoses of the brake. */
function tail(kit: Car, x: number, end: 1 | -1): void {
  for (const s of [-1, 1]) {
    kit.lamp(end > 0 ? 'tail' : 'rear-tail', 0.62, end * (x + 0.05), 12.8, s * 5.8);
    kit.add(M.black, ...pipe([[x - 0.05, 6.5, s * 2.2], [x + 0.75, 5.7, s * 2.2], [x + 0.8, 3.8, s * 2.4], [x + 0.2, 2.6, s * 2.9]], 0.32).map((solid) => atEnd(end, solid)));
  }
  const links = [box(1.3, 0.75, 0.6, x + 0.3, 6.3, 0), bar([x + 0.75, 6.2, 0.45], [x + 0.35, 3.8, 0.45], 0.22), bar([x + 0.75, 6.2, -0.45], [x + 0.35, 3.8, -0.45], 0.22), box(0.4, 0.4, 1.4, x + 0.35, 3.7, 0)];
  kit.add(IRON, ...links.map((solid) => atEnd(end, solid)));
}

// ---------------------------------------------------------------------------
// The two coaches that are nothing but a shell

/** Nine compartments, with a window of blind glass at either end. Both its sides are the same, turned end for end. */
const compartments = (): HTMLCanvasElement =>
  side(LONG, [true, true], checked('61 80 19-80 012'), (pen) => {
    for (const c of [11.49, LONG - 11.49]) window(pen, c, { half: 2.31, bar: true, blind: true });
    for (let i = 0; i < 9; i++) window(pen, 22.7 + i * 14.71, { half: 4.16, bar: true });
    for (const d of [33.3, 74.8, 128]) hollow(pen, d);
    opening(pen, 41.5, 43.2, 4, 5.5);
    opening(pen, 62.5, 64.4, 4.2, 5.7);
    valves(pen, 84.7, 91.6);
  });

/** One saloon with sixteen windows, three of which can be opened. */
const saloon = (): HTMLCanvasElement =>
  side(LONG, [true, true], checked('61 80 18-80 008'), (pen) => {
    for (let i = 0; i < 16; i++) window(pen, 26.7 + i * 7.3125, { half: 2.55, y: [13, 18.5], bar: [0, 8, 15].includes(i) });
    pen.louvre(148.3, 152.3, 9.15, 11.3, 7, shade(RED, 0.6), '#8f7d78');
    pen.quiet(148.4, 152.2, 9.2, 11.25);
    for (const d of [33.3, 74.8, 128]) hollow(pen, d);
    valves(pen, 66.5, 71.8);
    pen.louvre(56, 62, 3.9, 5.6, 6, HOLLOW, '#43484a');
    pen.quiet(56, 62, 3.9, 5.6);
    opening(pen, 99.5, 101.2, 4.1, 5.6);
  });

function plain(sheet: HTMLCanvasElement, lit: Lit): Car {
  const kit = new Car();
  shell(kit, { length: LONG, sides: [sheet, sheet], doors: [true, true], skirt: 28.75, lit });
  for (const end of [1, -1] as const) kit.add(SILVER, roof(LONG, end, LONG / 2));
  return kit;
}
export const compartment = (lit: Lit): Car => plain(compartments(), lit);
export const open = (lit: Lit): Car => plain(saloon(), lit);

// ---------------------------------------------------------------------------
// The bogies

const FRAME = paint('#565b5c');
const PART = paint('#74797a');
const DAMPER = paint('#b4b7b2');

/** The usual bogie of German coaches. Coil springs stand on either side of each axle box, and the body rests on two more between the axles. */
function truck(kit: Assembly): void {
  for (const s of [-1, 1]) {
    kit.add(FRAME, box(23.4, 1.05, 0.7, 0, 4.55, s * 6.9), box(6.6, 0.75, 1.5, 0, 1.7, s * 7.2));
    kit.add(PART, rod(0.93, 2.1, 'y', 0, 3.05, s * 7.2, 12));
    for (const e of [-1, 1]) {
      const x = e * 7.81;
      kit.add(FRAME, rod(0.85, 1.7, 'z', x, 2.97, s * 7.05, 12));
      for (const d of [-1.55, 1.55]) kit.add(PART, rod(0.75, 1.5, 'y', x + d, 3.3, s * 6.6, 10));
      kit.add(PART, rod(0.22, 1.6, 'y', x, 4.35, s * 7.55, 8));
      kit.add(FRAME, box(0.4, 2.2, 0.4, e * 2.2, 3.3, s * 7.55));
    }
    // one damper keeps the body from bouncing, and another one the bogie from swaying
    kit.add(DAMPER, rod(0.24, 2.4, 'y', -1.35, 3.6, s * 8, 8), bar([2, 4.95, s * 7.75], [7.1, 4.25, s * 7.75], 0.46));
  }
  kit.add(M.grille, box(4, 1.2, 13, 0, 4.4, 0));
  for (const e of [-1, 1]) kit.add(FRAME, box(0.8, 0.8, 13, e * 11.3, 4.5, 0));
}

export const TRUCK_TEE: BogieStyle = { base: 15.62, wheel: 2.97, frame: 'none', wheels: ['#96938b', '#565450', '#454340'], own: truck };
