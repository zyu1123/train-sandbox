import type { Lit } from '../../../../data/trains/kinds';
import { type Assembly, bar, box, facePolygon, rod, shade } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { hose } from '../../china/gear';
import { atEnd, onFace, onSide, papered, wallOf } from '../../china/modern';
import { DOOR_PANE, PANES, furnish, glassOver } from './glacier-inside';
import { type BogieStyle, Car, FacePen, GASKET, M, SidePen, bothSides, cutOut, loft, prism, rounded, slabUp } from '../../kit';

/**
 * The panorama coaches of 2006, whose windows go on over the shoulder into the roof. They are measured from the works'
 * own sheet and from six photographs whose cameras were worked out. The end with the doors leads; x on a side is the
 * distance from the other one, where the lavatory is, or the bar of the coach with the kitchen.
 */

const L = 118;
export type Flat = [number, number];
type Row = [number, number, number][];
/** Heights: the foot of the body, the joint over the strip along it, where the ends begin to lean back, and the edge of the roof. */
const FOOT = 2.41;
const SILL = 5.1;
const BEND = 22.3;
const TOP = 24.3;
const WALL = 8.94;
/** Half the width at a height, from the strip up to the edge of the roof. */
export const SECTION: Flat[] = [[WALL, SILL], [8.95, 10.8], [8.53, 19.7], [8.45, 20.14], [8.24, 20.58], [7.92, 21], [6.71, BEND], [5.15, 23.98], [4.85, TOP]];
/** The roof from its edge to the middle, as (a, y): a rim, and the bow between the two. */
const BOW: Flat[] = [[4.85, TOP], [4.25, 24.38], [2.3, 24.56], [0, 24.63]];
/** The hollows at both ends of the roof for what cools and heats the coach: from and to, and their floor. */
const HOLLOWS = [[1.6, 11], [100.4, 116.4]] as const;
const FLOOR = 23.3;
/** How far a bellows reaches when it is coupled to another one, and folded up. */
const REACH = 2.6;
const FOLDED = 0.8;

const RED = '#b5322f';
const WHITE = '#e3e4de';
const DARK = '#2b3136';
const BAND = '#36414f';
const INK = '#41474b';

const COAT = paint(RED);
const DEEP = paint(shade(RED, 0.62));
const IRON = paint('#4a5053');
const RUBBER = paint('#6d7376');
const LIGHT = paint('#b9bdbb');

// ---------------------------------------------------------------------------
// The drawings

/** What a coach is for: its number, the figure of its class, and where it has windows other than the usual ones. */
interface Kind {
  number: string;
  seats?: '1' | '2';
}
const KINDS: Record<string, Kind> = { class1: { number: 'Ap 1315', seats: '1' }, class2: { number: 'Bp 2534', seats: '2' }, service: { number: 'WRp 3834' } };

/**
 * All that is white leans to the right for whoever stands before it, on either side, so the two sides are not alike: the
 * white round the windows, the big tilted cross over the end with the doors, as (distance from that end, height), and what
 * is missing of the cross of the next coach.
 */
interface Livery {
  white: Flat[];
  cross: Flat[];
  rest: Flat[];
}
const RIGHT: Livery = {
  white: [[0.8, SILL], [6.6, 20], [7, 20.95], [9.2, TOP], [L - 10.69, TOP], [L - 12.7, 20.95], [L - 13.24, 20], [L - 18.87, SILL]],
  cross: [[13.55, 12.16], [11.26, 18.08], [4.74, 17.26], [3.58, 20], [2.32, 22.29], [0, 22.05], [0, 10.71], [0.68, 10.76], [2.84, 5.08], [9.26, 5.76], [7.08, 11.39]],
  rest: [[0, 16.75], [4.1, 16.4], [1.7, 10.2], [0, 10.35]],
};
const LEFT: Livery = {
  white: [[8.82, SILL], [3.03, 20], [2.53, 21.05], [0.68, TOP], [L - 20.3, TOP], [L - 18.1, 20.95], [L - 17.7, 20], [L - 12.1, SILL]],
  cross: [[13.7, 16.05], [11.6, 10.1], [4.75, 10.65], [2.5, 5.1], [0, 5.1], [0, 17.5], [0.3, 19.1], [0.5, 20.5], [2, 22.45], [9.1, 22.1], [8.2, 20.4], [7.8, 19.3], [6.95, 16.65]],
  rest: [[3.45, 12.13], [1.13, 18.08], [0, 17.95], [0, 11.84]],
};

function side(pen: SidePen, { number, seats }: Kind): void {
  const livery = pen.far ? LEFT : RIGHT;
  pen.fill(0, L, FOOT, TOP, RED);
  if (seats) saloon(pen, seats, livery.white);
  else kitchen(pen);
  pen.poly(livery.cross.map(([d, y]): Flat => [L - d, y]), WHITE);
  pen.poly(livery.rest, WHITE);
  if (seats) entrance(pen);
  else if (pen.far) pen.poly([[L - 12.7, 15.7], [L - 11.2, 11.2], [L - 8.3, 11.2], [L - 8.3, 16.1]], '#c3cacc');
  // the joint over the strip, and the one along the shoulder outside the windows
  pen.fill(0, L, SILL - 0.05, SILL + 0.05, shade(RED, 0.66));
  for (const [x0, x1] of [[0, seats ? 14.6 : 9], [seats ? 98.1 : 37.2, L]]) pen.fill(x0, x1, 21, 21.08, 'rgba(60, 30, 30, 0.22)');
  pen.text(number, 30.75, 3.58, 1.02, '#e6d9d4', 3.7, 'latin');
  pen.seam(26.5, 28.6, 3.26, 4.34, '#d9c2bd', 0.07);
  for (const [x0, x1, y] of [[26.8, 28.3, 3.95], [26.8, 27.9, 3.55], [23.6, 25.9, 3.95], [23.6, 26.3, 3.55]]) pen.fill(x0, x1, y - 0.07, y + 0.07, '#d9c2bd');
  pen.quiet(23.4, 28.8, 3.1, 4.5);
  pen.fill(1.4, 2.2, 3.4, 4, '#c9a640');
}

/** Windows side by side, with as many in the roof above them, all in one dark band. */
function panorama(pen: SidePen, from: number, count: number): void {
  const to = from + (count - 1) * 13.67 + 12.4;
  pen.fill(from - 0.8, to + 0.8, 10.8, 24, DARK);
  pen.fill(from - 0.8, to + 0.8, 19.72, 20.9, BAND);
  for (let x = from; x < to; x += 13.67) {
    pen.pane(x, x + 12.4, 11.35, 19.5, 0.62, DARK, 0);
    pen.pane(x, x + 12.4, 21.1, 23.65, 0.4, DARK, 0);
  }
}

function saloon(pen: SidePen, seats: string, white: Flat[]): void {
  pen.poly(white, WHITE);
  panorama(pen, 15.9, 6);
  pen.text(seats, L - 17.45, 15.42, 2.8, '#8e2b2c', 1.6, 'latin');
  pen.fill(75.9, 78.4, 3.16, 4.03, '#8f8a5c');
  if (pen.far) return;
  // the lavatory has a window on one side only
  pen.round(4.73, 9.93, 10.8, 19.73, 0.5, GASKET);
  pen.round(4.9, 9.76, 10.97, 18.2, 0.35, '#8b9a93');
  pen.pane(4.9, 9.76, 18.5, 19.56, 0.2, GASKET, 0);
}

/** The coach with the bar and the kitchen is red, and nobody gets in: its one door is for what is loaded. On the left the staff has a window, which the cross partly covers. */
function kitchen(pen: SidePen): void {
  panorama(pen, 9.95, 2);
  pen.seam(41.7, 47.6, 6.2, 20.15, shade(RED, 0.6), 0.14);
  for (const [x0, x1] of [[58, 70.3], [77.2, 89.2]]) pen.pane(x0, x1, 14.1, 18.65, 0.4, GASKET, 0.16);
  if (pen.far) pen.pane(103.6, 109.7, 11.2, 17.2, 0.3, GASKET, 0.16);
  for (const [x0, x1] of [[42.8, 45.6], [50.5, 52.6]]) pen.fill(x0, x1, 3.2, 4.1, '#4d2a29');
}

/** The door, which slides, and beside it the display that tells where the coach is going. */
function entrance(pen: SidePen): void {
  const X = (d: number): number => L - d;
  pen.line([[X(7.87), FOOT], [X(7.87), 19.34], [X(1.26), 19.34]], 0.14, INK);
  pen.fill(X(1.47), X(1.05), FOOT, 19.4, INK);
  pen.pane(X(6.53), X(2.45), 10.92, 17.4, 0.3, GASKET, 0.16);
  pen.fill(X(2.22), X(1.84), 7.1, 7.9, INK);
  pen.fill(X(0.75), X(0.45), 9.4, 9.8, '#d0a83a');
  pen.fill(X(18.08), X(14.74), 11.1, 12.34, '#23292c');
}

/** An end, with the door to the next coach in a frame of light metal. */
function face(pen: FacePen): void {
  pen.fill(-WALL, WALL, FOOT, 24.63, RED);
  pen.fill(-7.7, 7.7, FOOT, 6.2, '#3b4144');
  pen.round(-3.3, 3.3, 5.8, 21.2, 0.9, '#aeb3b1');
  pen.round(-2.95, 2.95, 6.1, 20.8, 0.6, '#565d60');
  pen.round(-1.95, 1.95, 6.2, 18.85, 0.3, '#b9bebb');
  pen.round(-1.65, 1.65, 6.3, 18.6, 0.2, '#8f9795');
  pen.pane(-1.05, 1.05, 11.4, 17.6, 0.3, GASKET, 0.12);
  // sockets and cocks beside it
  pen.round(-7.75, -6.85, 10.5, 12.9, 0.2, INK);
  pen.fill(-5.15, -4.5, 11.8, 12.6, INK);
  pen.fill(4.7, 5.5, 10.3, 11.2, '#c9ccc8');
  pen.fill(7.05, 7.75, 12.4, 13.2, INK);
  for (const x of [-4.2, 5]) pen.fill(x - 0.3, x + 0.3, 9.1, 9.7, '#c9ccc8');
  for (const s of [-1, 1]) {
    pen.disc(s * 7.6, 8.4, 0.62, INK);
    pen.disc(s * 7.6, 8.4, 0.42, '#7e2f2c');
  }
}

// ---------------------------------------------------------------------------
// The body

/** How far from the middle the ends are at a height. */
const endAt = (y: number): number => L / 2 - Math.max(0, y - BEND) * 0.35;
/** The strip along the foot, which is cut out over the bogies. */
const NOTCH: Flat[] = [[10, FOOT], [11.47, 4.08], [21, 4.08], [22.5, FOOT]];
const STRIP: Flat[] = [[-L / 2, FOOT], ...NOTCH.map(([d, y]): Flat => [d - L / 2, y]), ...[...NOTCH].reverse().map(([d, y]): Flat => [L / 2 - d, y]), [L / 2, FOOT], [L / 2, SILL], [-L / 2, SILL]];

const across = (half: readonly Flat[]): Flat[] => [...half, ...half.slice(0, -1).reverse().map(([a, y]): Flat => [-a, y])];

function shell(kit: Car, kind: Kind, isFine: boolean): void {
  const sides = bothSides(L, FOOT, TOP, 14, (pen) => side(pen, kind));
  const pen = new FacePen(WALL, FOOT, 24.63, 12);
  face(pen);
  for (const s of [1, -1] as const) {
    const on = onSide(L, FOOT, TOP, s);
    const sheet = sides[s > 0 ? 0 : 1];
    const row = (way: number): Row => {
      const line = SECTION.map(([a, y]): Row[number] => [way * endAt(y), y, s * a]);
      return s > 0 ? line : line.reverse();
    };
    const skin = papered(loft([row(-1), row(1)]), on);
    // the windows of a coach that one can look into are holes
    const open = isFine ? PANES[kind.seats ? 'saloon' : 'service'].filter((one) => !one.only || one.only === s) : [];
    kit.paste(sheet, open.reduce((wall, { line }) => cutOut(wall, line, (x, y) => [x + L / 2, y], () => true), skin)).paste(sheet, papered(wallOf(STRIP, WALL, s), on));
    kit.add(DEEP, slabUp(STRIP.map(([x, y]): Flat => [x * 0.998, y]), 0.1, s * (WALL - 0.2)));
  }
  for (const end of [1, -1] as const) {
    const on = onFace(WALL, FOOT, 24.63, end);
    const outline = [[-WALL, FOOT], [WALL, FOOT], ...SECTION.slice(0, 7), ...SECTION.slice(0, 7).reverse().map(([a, y]) => [-a, y])] as Flat[];
    const lean = [across(BOW).map(([a, y]): Row[number] => [endAt(TOP), y, a]), across(BOW).map(([a]): Row[number] => [L / 2, BEND, (a * 6.71) / 4.85])];
    const wall = papered(atEnd(end, facePolygon(outline, L / 2)), on);
    kit.paste(pen.canvas, isFine ? cutOut(wall, DOOR_PANE, (_x, y, z) => [z, y], () => true) : wall).paste(pen.canvas, papered(atEnd(end, loft(lean)), on));
  }
  // the floor, and what fills the room behind the strips
  kit.add(M.dark, box(L - 0.6, 0.3, 17.4, 0, 5, 0), box(72, 2.3, 17.3, 0, 3.8, 0), ...[-1, 1].map((e) => box(9, 2.3, 17.3, e * 54.1, 3.8, 0)));
}

/** The roof with ribs across it, and a hollow at either end. */
function roof(kit: Car): void {
  const pen = new SidePen(L, -4.85, 4.85, false, 10);
  pen.fill(0, L, -4.85, 4.85, shade(RED, 0.94));
  for (let x = 14.2; x < 99; x += 6.86) pen.fill(x, x + 0.6, -4.2, 4.2, shade(RED, 1.3));
  pen.quiet(12, 100, -4.3, 4.3);
  const sheet = (rows: Row[]) => kit.paste(pen.canvas, papered(loft(rows), (x, _y, z) => [x / L + 0.5, z / 9.7 + 0.5]));
  const bow = across(BOW.slice(1));
  const cut = (x: number, line: readonly Flat[]): Row => line.map(([a, y]) => [x, y, a]);
  const x = (from: number): number => from - L / 2;
  const [[rear, r1], [f0, front]] = HOLLOWS;
  sheet([cut(x(r1), bow), cut(x(f0), bow)]);
  sheet([cut(-endAt(TOP), bow), cut(x(rear), bow)]);
  sheet([cut(x(front), bow), cut(endAt(TOP), bow)]);
  for (const s of [1, -1]) {
    const rim = s > 0 ? BOW.slice(0, 2) : BOW.slice(0, 2).reverse().map(([a, y]): Flat => [-a, y]);
    sheet([cut(-endAt(TOP), rim), cut(endAt(TOP), rim)]);
  }
  for (const [from, to] of HOLLOWS) {
    const [x0, x1] = [x(from), x(to)];
    kit.add(DEEP, box(x1 - x0, 0.2, 8.5, (x0 + x1) / 2, FLOOR - 0.1, 0));
    // the end walls of a hollow are cut like the roof, and look into it
    const wall = [[-4.25, FLOOR], [4.25, FLOOR], ...bow] as Flat[];
    kit.add(DEEP, facePolygon(wall, x0), facePolygon(wall, -x1).rotateY(Math.PI));
    for (const s of [1, -1] as const) kit.add(DEEP, wallOf([[x0, FLOOR], [x1, FLOOR], [x1, 24.38], [x0, 24.38]], -4.25, s));
  }
  // the machine that cools the coach, with its two fans, and a smaller one at the other end
  kit.add(COAT, box(9.4, 0.8, 7, x(111), FLOOR + 0.35, 0), box(5.6, 0.7, 6.4, x(6.6), FLOOR + 0.3, 0));
  kit.add(LIGHT, box(0.3, 0.5, 7.4, x(105.9), FLOOR + 0.2, 0));
  for (const s of [1, -1]) kit.add(IRON, rod(1.45, 0.7, 'y', x(103.2), FLOOR + 0.3, s * 1.75, 18)).add(DEEP, rod(0.45, 0.8, 'y', x(103.2), FLOOR + 0.32, s * 1.75, 10));
}

/** The buffer in the middle, the bellows, and the springs that hold them up. The last coach has them folded, its hoses hung up, and its lamps on. */
function ends(kit: Car, lit: Lit): void {
  for (const end of [1, -1] as const) {
    const isTail = end === lit;
    const [x, deep] = [L / 2, isTail ? FOLDED : REACH];
    const put = (coat: Parameters<Car['add']>[0], ...solids: ReturnType<typeof box>[]) => kit.add(coat, ...solids.map((solid) => atEnd(end, solid)));
    put(RUBBER, ...[1, -1].map((s) => box(deep, 14.5, 0.8, x + deep / 2, 13, s * 2.95)), box(deep, 0.85, 6.7, x + deep / 2, 20.6, 0), box(deep, 0.6, 6.7, x + deep / 2, 6, 0));
    for (const s of [1, -1]) put(IRON, bar([x - 0.1, 21.7, s * 3.95], [x + deep * 0.85, 17.2, s * 3.75], 0.24), box(0.3, 0.3, 0.7, x + deep * 0.85, 17.2, s * 3.5));
    put(IRON, rod(0.85, 2.6, 'x', x + 1.2, 3.75, 0, 14), prism(rounded(-1.9, 1.9, 2.6, 4.9, 0.5), x + 2.3, x + 2.6));
    for (const s of [1, -1]) {
      const a = s * 3.4;
      put(IRON, box(0.9, 0.5, 0.5, x + 0.3, 5.3, a));
      put(M.black, ...hose([x + 0.7, 5.2, a], [x + 1.9, 2.2, a], isTail ? [x + 0.4, 3.4, a + s * 1.6] : [x + 2.5, 3.1, a - s * 0.5], 0.34));
    }
    if (isTail) for (const s of [1, -1]) kit.lamp(end > 0 ? 'tail' : 'rear-tail', 0.44, end * (x + 0.12), 8.4, s * 7.6);
  }
}

/** Over the kitchen the roof has a hatch, and out of the hollow by the bar stands a square pipe with a slot in its side. */
function vents(kit: Car): void {
  kit.add(COAT, box(6.4, 0.7, 4.6, -1, 24.75, 0), box(1.9, 2.6, 2.4, 5.9 - L / 2, 24.6, -2.4));
  kit.add(DEEP, box(1.5, 0.4, 0.2, 5.9 - L / 2, 24.95, -3.55));
}

/** What is behind the windows of these is only drawn. */
const DRAWN = '-drawn';

function coach(name: string, lit: Lit): Car {
  const kind = name.replace(DRAWN, '');
  const isFine = kind === name;
  const kit = new Car();
  shell(kit, KINDS[kind], isFine);
  if (isFine) {
    glassOver(kit, kind);
    furnish(kit, kind);
  }
  roof(kit);
  if (kind === 'service') vents(kit);
  ends(kit, lit);
  return kit;
}

export const PANORAMAS = Object.fromEntries(Object.keys(KINDS).flatMap((kind) => [kind, kind + DRAWN]).map((name) => [name, (lit: Lit): Car => coach(name, lit)]));
/** The same coach, whose inside is only drawn, and the one whose drawings it has. */
export const drawnOf = (kind: string): string => kind.replace(/^(class1|class2|service)(?!-drawn)/, `$1${DRAWN}`);

// ---------------------------------------------------------------------------
// The bogie

const FRAME = paint('#4b4f50');
const PART = paint('#5f6464');
const WHEEL = 2.28;
/** Half of the side of its frame, which dips between the axles to carry the bellows of the springs. */
const BEAM: Flat[] = [[0, 1.5], [1.4, 1.5], [2.2, 1.82], [4, 3.33], [6.9, 3.5], [6.9, 4.05], [2.5, 4.15], [1.9, 3], [0, 3]];

function truck(kit: Assembly): void {
  for (const s of [1, -1]) {
    kit.add(FRAME, slabUp([...BEAM, ...BEAM.slice(1, -1).reverse().map(([x, y]): Flat => [-x, y])], 0.35, s * 6.6));
    for (const e of [1, -1]) {
      kit.add(FRAME, box(1.25, 1.2, 1.4, e * 6, WHEEL, s * 6.45), bar([e * 5.6, 2.3, s * 6.9], [e * 3.9, 2.35, s * 6.9], 0.5));
      kit.add(PART, rod(0.6, 0.3, 'z', e * 6, WHEEL, s * 7.25, 12), rod(0.42, 0.8, 'y', e * 6, 3.15, s * 6.6, 10), rod(0.36, 0.4, 'z', e * 4, 2.35, s * 7.2, 10));
      kit.add(PART, bar([e * 2.8, 2.5, s * 7.1], [e * 3.3, 1, s * 7.1], 0.32), box(1.2, 0.8, 0.5, e * 3.05, 3.7, s * 7.1));
    }
    kit.add(PART, rod(0.72, 3.8, 'x', 0.5, 2.05, s * 7.25, 14)).add(FRAME, rod(1.74, 1.25, 'y', 0, 3.6, s * 6.4, 16));
  }
  kit.add(FRAME, box(3, 1.3, 13, 0, 3.3, 0));
}

export const TRUCK_PANORAMA: BogieStyle = { base: 12, wheel: WHEEL, frame: 'none', wheels: ['#a5a299', '#605e59', '#494742'], own: truck };
