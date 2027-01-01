import type { Livery } from '../../../../data/trains';
import { box, facePolygon, pipe, rod, shade } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { type Point, SIDES, type Side, drawn } from '../../china/engines';
import { hose } from '../../china/gear';
import { atEnd, onSide, papered, wallOf } from '../../china/modern';
import { Car, FacePen, M, type SidePen, bothSides } from '../../kit';
import { type Coat, GOLD, coatOf } from './croc-coat';
import { CORNER, SHOULDER, crownAt, roof } from './croc-roof';

/**
 * The middle of the Crocodile, where its driver stands: a tall box that rides on the frames of both ends. Distances
 * are from its middle. Its two ends are alike when seen from in front, so that the door in a corner is always on the
 * left of whoever looks out ahead; its two sides are not: only the left one has a window in its middle.
 */

/** The walls stand on the sole, and end at the seam of the roof; a strip covers the joint of their sheets. */
const FLOOR = 9.45;
const SEAM = 21.1;
const JOINT = [15.44, 15.66] as const;
/** Half the width of a corner, and which way it looks. */
const SLANT = Math.hypot(CORNER.front - CORNER.side, CORNER.wide - CORNER.half) / 2;
const TURN = Math.atan2(CORNER.front - CORNER.side, CORNER.wide - CORNER.half);
/** The lowest line of a front that is ever seen over the hood. */
const HOOD = 16.6;

const MAGNET = paint('#b3b1a7');
const PALE = '#d9d2c1';
const PLATE = '#33312e';

type Pen = SidePen | FacePen;

/** The number in brass on a black plate. */
function tablet(pen: Pen, x0: number, x1: number, y0: number, y1: number, number: string): void {
  pen.fill(x0, x1, y0, y1, GOLD);
  pen.fill(x0 + 0.07, x1 - 0.07, y0 + 0.07, y1 - 0.07, PLATE);
  pen.text(number, (x0 + x1) / 2, (y0 + y1) / 2, (y1 - y0) * 0.98, '#e2bd62', (x1 - x0) * 0.94, 'gill');
  pen.quiet(x0, x1, y0, y1);
}

/** The sheets of a wall, with a strip over their joint. */
function sheets(pen: Pen, from: number, to: number, body: string): void {
  pen.fill(from, to, pen.low, pen.high, body);
  pen.fill(from, to, pen.low, pen.low + 0.32, shade(body, 0.9));
  pen.fill(from, to, ...JOINT, shade(body, 0.92));
}

function wall(pen: SidePen, { body, plate }: Coat, number: string): void {
  const X = (e: number): number => e + CORNER.side;
  const [seam, dark] = [shade(body, 0.66), shade(body, 0.78)];
  sheets(pen, 0, pen.width, body);
  for (const way of SIDES) {
    // the doors, whose windows have a blind that is held by a rod
    const span = (from: number, to: number): [number, number] => (way > 0 ? [X(from), X(to)] : [X(-to), X(-from)]);
    pen.seam(...span(11.1, 14.8), 9.9, 21.02, seam, 0.13);
    pen.pane(...span(11.8, 14.35), 15.72, 20.55, 0.62, PALE, 0.2);
    pen.stripe(X(way * 13.07) - 0.1, X(way * 13.07) + 0.1, 15.8, 20.5, PALE);
    pen.stripe(...span(11.3, 14.6), 10.24, 10.42, PALE);
    pen.fill(...span(14.45, 14.62), 14.2, 15.1, dark);
    for (let y = 10.6; y < 20.6; y += 1.3) for (const e of [10.85, 15.35]) pen.disc(X(way * e), y, 0.07, dark);
  }
  for (let e = -9.6; e <= 9.7; e += 1.6) pen.disc(X(e), JOINT[0] + 0.11, 0.06, dark);
  const mark = (text: string, e: number, y: number, size: number): void => pen.text(text, X(e), y, size, GOLD, undefined, 'narrow');
  const named = (y: number): void => {
    mark('Ce', -0.42, y, 0.85);
    mark('6/8', 0.32, y + 0.06, 0.62);
    mark('II', 0.92, y + 0.22, 0.4);
  };
  const maker = (half: number, y0: number, y1: number): void => {
    pen.fill(X(-half), X(half), y0, y1, plate ? PLATE : shade(body, 1.35));
    for (let i = 1; i < 5; i++) pen.stripe(X(-half * (i % 2 ? 0.8 : 0.5)), X(half * (i % 2 ? 0.8 : 0.5)), y1 - i * 0.27 - 0.05, y1 - i * 0.27 + 0.03, plate ? GOLD : shade(body, 0.7));
  };
  if (pen.far) {
    pen.pane(X(-1.95), X(1.95), 15.95, 19.3, 0.4, dark, 0.22);
    tablet(pen, X(-1.8), X(1.8), 13.2, 14.6, number);
    maker(1.33, 11.05, 12.5);
    named(10.35);
    for (const way of SIDES) {
      const [x0, x1] = [X(way * 8.55) - 1.45, X(way * 8.55) + 1.45];
      pen.fill(x0 - 0.16, x1 + 0.16, 10.54, 13.81, shade(body, 0.82));
      pen.louvre(x0, x1, 10.7, 13.65, 9, shade(body, 0.4), shade(body, 1.1));
      pen.quiet(x0 + 0.1, x1 - 0.1, 10.8, 13.55);
    }
  } else {
    tablet(pen, X(-1.89), X(1.71), 17.5, 18.95, number);
    maker(1.4, 11.75, 13.2);
    named(10.72);
    for (const e of [-10.17, 10.17]) {
      pen.disc(X(e), 20, 0.48, GOLD);
      pen.disc(X(e), 20, 0.39, PLATE);
      pen.text('5', X(e), 20, 0.62, GOLD, undefined, 'gill');
    }
    pen.seam(X(-10.8), X(-9.7), 10, 10.72, GOLD, 0.07);
    pen.line([[X(-10.8), 10.36], [X(-9.7), 10.36]], 0.06, GOLD);
    for (const [text, e, y] of [['128 t', -10.25, 10.54], ['2x30 t', -10.25, 10.18], ['P/V 76 t', -8.95, 10.54], ['G/M 70 t', -8.95, 10.18], ['R1 01.03.17', 9.3, 10.2]] as const) mark(text, e, y, 0.34);
  }
}

/** What is seen of a front over the hood: two windows with their wipers, and the number between them. */
function brow(pen: FacePen, { body }: Coat, number: string): void {
  pen.fill(-CORNER.half, CORNER.half, pen.low, pen.high, body);
  for (const s of SIDES) {
    pen.glazed([[s * 1.81, 18.74], [s * 5.59, 18.74], [s * 5.59, 21.5], [s * 1.81, 21.98]], shade(body, 0.72), 0.24);
    pen.line([[s * 3.4, 21.95], [s * 4.9, 19.4]], 0.15, '#3c3936');
  }
  pen.fill(-0.06, 0.06, pen.low, 20.5, shade(body, 0.72));
  tablet(pen, -1.11, 1.11, 20.64, 21.56, number);
}

/** A corner with its window. The one on the left of whoever looks out ahead is a door. */
function slant(pen: FacePen, { body }: Coat, isDoor: boolean): void {
  sheets(pen, -SLANT, SLANT, body);
  const X = (t: number): number => (isDoor ? SLANT - 2 * SLANT * t : 2 * SLANT * t - SLANT);
  const span = (from: number, to: number): [number, number] => (isDoor ? [X(to), X(from)] : [X(from), X(to)]);
  if (isDoor) {
    pen.seam(...span(0.12, 0.94), 9.9, 21.75, shade(body, 0.64), 0.13);
    pen.fill(...span(0.84, 0.9), 13.8, 14.9, shade(body, 0.66));
  }
  const [from, to] = isDoor ? [0.35, 0.76] : [0.36, 0.84];
  pen.pane(...span(from, to), 16.75, 21.15, 0.4, shade(body, 0.74), 0.2);
}

/** The front and the two corners, for the end that faces forwards. */
function front(kit: Car, coat: Coat, number: string): void {
  const { side: ahead, wide, front: tip, half } = CORNER;
  const under = (a: number): number => crownAt(a) - 0.1;
  const pen = new FacePen(half, HOOD, under(0), 20);
  brow(pen, coat, number);
  const arch = [half, half / 2, 0, -half / 2, -half].map((a): Point => [a, under(a)]);
  // seen from above the line of the roof goes over the corners and down to the seam
  const line: Point[] = [...[half, 7.2].map((a): Point => [a, under(a)]), ...[...SHOULDER].reverse()];
  const corners = SIDES.map((side) => {
    const drawing = new FacePen(SLANT, FLOOR, under(half), 20);
    slant(drawing, coat, side < 0);
    const outline = line.map(([a, y]): Point => [side * (((wide - a) / (wide - half)) * 2 - 1) * SLANT, y]);
    if (side < 0) outline.reverse();
    return { side, canvas: drawing.canvas, outline: [[-SLANT, FLOOR], [SLANT, FLOOR], ...outline] as Point[] };
  });
  for (const end of SIDES) {
    kit.paste(pen.canvas, atEnd(end, facePolygon([[-half, HOOD], [half, HOOD], ...arch], tip)));
    kit.add(coat.skin, atEnd(end, facePolygon([[-half, FLOOR], [half, FLOOR], [half, HOOD], [-half, HOOD]], tip)));
    for (const { side, canvas, outline } of corners) {
      kit.paste(canvas, atEnd(end, facePolygon(outline, 0).rotateY(-side * TURN).translate((ahead + tip) / 2, 0, (side * (wide + half)) / 2)));
    }
    // a frame that the end of the hood goes into
    const ring = (wideAt: number, top: number, r: number): Point[] => [[wideAt, FLOOR], [wideAt, top - r], [wideAt - r * 0.3, top - r * 0.3], [wideAt - r, top]];
    const [outer, inner] = [ring(6.02, 18.2, 1.8), ring(5.68, 17.98, 1.7)];
    const over = (points: Point[]): Point[] => [...points, ...points.map(([a, y]): Point => [-a, y]).reverse()];
    kit.add(coat.skin, drawn([...over(outer), ...over(inner).reverse()], end > 0 ? tip - 0.2 : -tip - 0.95, end > 0 ? tip + 0.95 : 0.2 - tip));
  }
}

/** What hangs below the sole: steps under each of the doors, tanks for the brakes, and a magnet close to the rail on either side. */
function below(kit: Car, { iron, deep, rail }: Coat): void {
  kit.add(iron, box(40.6, 0.5, 18, 0, 9.2, 0));
  kit.add(deep, box(7.6, 4.2, 7, 0, 7, 0));
  for (const side of SIDES) {
    for (const end of SIDES) {
      const out = side * 9.6;
      for (const e of [11.07, 15.05]) kit.add(rail, ...pipe([[end * e, 17.7, side * 9], [end * e, 17.8, out], [end * e, 6.5, out], [end * e, 6.4, side * 8.6]], 0.26));
      for (const e of [11.5, 14.75]) kit.add(iron, box(0.2, 6.2, 0.5, end * e, 6, side * 8.75));
      for (const y of [7.95, 5.55, 3.2]) kit.add(iron, box(3.4, 0.16, 0.95, end * 13.12, y, side * 8.95));
      // hoses that go over to the frame of that end
      for (const a of [8.3, 7.4]) kit.add(M.black, ...hose([end * 16.4, 8.9, side * a], [end * 17.9, 5.6, side * a], [end * 19.6, 8.9, side * a], 0.34));
    }
    const tanks: [number, number][] = [[2.9, 2.2], [0.05, 2.5], [-2.75, 2.1]];
    for (const [e, long] of tanks) kit.add(iron, rod(1.12, long, 'x', e, 7.1, side * 7, 16), box(0.4, 1, 0.5, e, 8.55, side * 7));
    kit.add(MAGNET, box(4.4, 0.85, 1.1, 1.3, 0.95, side * 5));
    kit.add(deep, ...[-0.4, 3].map((e) => box(0.24, 4.6, 0.24, e, 3.5, side * 4.7)), box(3.8, 0.4, 1.6, 1.3, 5.6, side * 4));
  }
}

export function cab(livery: Livery): Car {
  const kit = new Car();
  const coat = coatOf(livery.id);
  const number = String(livery.number);
  const [long, half] = [CORNER.side, CORNER.wide];
  const canvases = bothSides(2 * long, FLOOR, SEAM, 20, (pen) => wall(pen, coat, number));
  SIDES.forEach((side: Side, i) => kit.paste(canvases[i], papered(wallOf([[-long, FLOOR], [long, FLOOR], [long, SEAM], [-long, SEAM]], half, side), onSide(2 * long, FLOOR, SEAM, side))));
  front(kit, coat, number);
  below(kit, coat);
  roof(kit, coat);
  return kit;
}
