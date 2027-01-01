import { box, facePolygon, rod } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { Car, FacePen, M, SidePen, loft, roofAt } from '../../../kit';
import { type Paper, type Point, type Spot, papered } from '../../kit/papered';
import { knuckle } from '../knuckle';
import { DARK, END, HALF, SECTION, boxes, finish } from './lightweight';
import { COAT, LINE, ROOF, STEEL, plate, ribs, steelEnd } from './stainless';

/**
 * The car that closed the train, whose end is half a circle with a lounge behind its windows: one of those that were new in 1937 and 1938. Measured
 * on one that stands in a museum in Colorado. Its round end is the front here, as the coach runs turned round; `t` is a distance back from its tip.
 */

/** Over the coupler that sticks out at the round end and the one at the other. */
const LONG = 151.7;
const TIP = LONG / 2 - 1.7;
const REAR = END - LONG / 2;
/** Where the round end begins, and how long the outline is from there to its tip. */
const TURN = TIP - HALF;
const ARC = (Math.PI / 2) * HALF;
const REACH = ARC + TURN - REAR;

/** The roof comes down over so much of the end, to a moulding above its windows. */
const SLOPE = 16;
const MOULDING = 17.45;

/** How far round the end from its tip a place is, `a` out of the middle. */
const round = (a: number): number => HALF * Math.asin(a / HALF);

/** Half the width of the car at a distance from the tip, and how high its skin is there, `a` out of the middle. */
const widthAt = (t: number): number => (t < HALF ? Math.sqrt(HALF ** 2 - (HALF - t) ** 2) : HALF);
function heightAt(t: number, a: number): number {
  const up = t < SLOPE ? (1 - (1 - t / SLOPE) ** 2) ** 0.405 : 1;
  return MOULDING + (roofAt(SECTION, t > 0 ? (a / widthAt(t)) * HALF : HALF) - MOULDING) * up;
}
/** The places from the tip on where the skin is measured: evenly round the end, and a few more where the roof still rises. */
const STATIONS = [...Array.from({ length: 11 }, (_, i) => HALF * (1 - Math.cos((i / 10) * (Math.PI / 2)))), 12.4, SLOPE, TIP - REAR];

/** One side from the flat end to the tip, flattened out. The other one is the same in a mirror. */
function side(): HTMLCanvasElement {
  const pen = new SidePen(REACH, SECTION.bottom, SECTION.gutter, false, 16);
  const { width, low, high } = pen;
  /** A distance from the tip, along the straight side. */
  const at = (t: number): number => width - ARC - (t - HALF);
  pen.fill(0, width, low, high, STEEL);
  ribs(pen, 0.9, width - 3.3, LINE.foot + 0.1, LINE.sill, 9);
  // the plain sheet at the very end
  pen.line([[width - 3.3, LINE.foot], [width - 3.3, LINE.sill + 0.1]], 0.14, 'rgba(38, 42, 46, 0.6)');
  // above the windows the ribs are finer, and end where the roof comes down round the end
  ribs(pen, 0.9, width - ARC + 1, 17.5, LINE.gutter - 0.1, 7);
  pen.fill(width - ARC + 1, width, 17.3, high, '#b7bab6');
  pen.line([[0, 17.3], [width, 17.3]], 0.26, '#e0e2dd');
  pen.line([[0, 17.12], [width, 17.12]], 0.08, 'rgba(38, 42, 46, 0.5)');
  for (const [t0, t1] of [[13, 22.4], [28.8, 38.5], [41.5, 50.2]]) pen.pane(at(t1), at(t0), 13.4, 16.8, 0.5);
  for (const t of [59, 72.1, 84.8, 97.5, 110.2, 123, 135.7]) pen.pane(at(t) - 2.3, at(t) + 2.3, 13.4, 16.8, 0.5);
  for (const [a0, a1] of [[5.09, 7.78], [8.61, 9.42]]) pen.pane(width - (a1 > 9 ? 13.8 : round(a1)), width - round(a0), 13.5, 16.95, 0.6);
  // half of the window in the middle
  pen.pane(width - 1.84, width + 1, 13.6, 16.85, 0.5, '#dfe1dc', 0.25);
  plate(pen, at(112), 9.6, 9);
  return pen.canvas;
}

/** Points along the outline of the car, from the flat end on the right round to the flat end on the left. */
function outline(high: (t: number) => number): Spot[] {
  const right = STATIONS.map((t): Spot => [TIP - t, high(t), widthAt(t)]);
  return [...right.slice().reverse(), ...right.slice(1).map(([x, y, z]): Spot => [x, y, -z])];
}

function shell(kit: Car): void {
  const sheet = side();
  const at = ([x, y, z]: Spot): Point => {
    const s = x > TURN ? HALF * Math.atan2(Math.abs(z), x - TURN) : ARC + TURN - x;
    return [1 - s / REACH, (y - SECTION.bottom) / (SECTION.gutter - SECTION.bottom)];
  };
  const papers: Paper[] = [{ canvas: sheet, at, shows: (way) => way.z >= 0 }, { canvas: sheet, at, shows: () => true }];
  papered(kit, [outline(() => SECTION.bottom), outline(() => LINE.sill), outline((t) => heightAt(t, widthAt(t)))], papers);
  const across = 16;
  const rows = STATIONS.slice().reverse().map((t) => Array.from({ length: across + 1 }, (_, i): Spot => {
    const z = widthAt(t) * Math.cos((i / across) * Math.PI);
    return [TIP - t, heightAt(t, z), z];
  }));
  kit.add(ROOF, loft(rows, 1.2));
  // the flat end
  const wall = Array.from({ length: 13 }, (_, i): Point => { const a = -HALF * Math.cos((i / 12) * Math.PI); return [a, roofAt(SECTION, a)]; }).reverse();
  const pen = new FacePen(HALF, SECTION.bottom, SECTION.gutter + SECTION.rise, 24);
  steelEnd(pen);
  kit.paste(pen.canvas, facePolygon([[-HALF, SECTION.bottom], [HALF, SECTION.bottom], ...wall], -REAR).rotateY(Math.PI));
  kit.add(M.dark, box(TURN - REAR - 0.4, 0.3, 2 * HALF - 0.4, (TURN + REAR) / 2, SECTION.bottom + 0.2, 0), rod(HALF - 0.2, 0.3, 'y', TURN, SECTION.bottom + 0.2, 0, 24));
}

/** The apron under the round end, open in the middle for the coupler. */
function apron(kit: Car): void {
  for (const s of [1, -1] as const) {
    const row = (y: number, r: number): Spot[] => {
      const line = Array.from({ length: 7 }, (_, i): Spot => {
        const t = 0.3 + (i / 6) * (Math.PI / 2 - 0.3);
        return [TURN + r * Math.cos(t), y, s * r * Math.sin(t)];
      });
      return s > 0 ? line.reverse() : line;
    };
    const rows = [row(6.6, HALF - 0.1), row(5.2, HALF - 0.2), row(3.6, HALF - 0.8)];
    kit.add(COAT, loft(rows, 0.6), loft(rows.map((line) => line.map(([x, y, z]): Spot => [x - 0.3, y, z * 0.97]).reverse()), 0.6));
  }
}

export function observation(): Car {
  const kit = new Car();
  shell(kit);
  apron(kit);
  finish(kit, LONG / 2, -1, COAT, SECTION.bottom);
  knuckle(kit, LONG / 2, 1, SECTION.bottom);
  // a round sign that shone at night
  kit.add(COAT, rod(1.92, 1, 'x', TIP - 0.3, 9.6, 0, 24));
  kit.add(paint('#a99fca'), rod(1.7, 0.4, 'x', TIP + 0.1, 9.6, 0, 24));
  // a lamp on either shoulder, and the red one on the roof that swung to and fro
  for (const s of [1, -1]) {
    kit.add(COAT, box(2.2, 1.9, 1, TIP - 7.6, 19.3, s * 9.35));
    kit.lamp('tail', 0.5, TIP - 6.45, 19.6, s * 9.4);
  }
  kit.add(COAT, rod(0.84, 6.4, 'x', TIP - 3.2, 22.85, 0, 14), rod(0.6, 2, 'y', TIP - 1.5, 22, 0, 10, 0.8));
  kit.lamp('tail', 0.68, TIP + 0.02, 22.85, 0);
  // steps on either side of the round end
  for (const s of [1, -1]) {
    for (const x of [TURN - 1.2, TURN + 1]) kit.add(COAT, box(0.24, 3.4, 0.24, x, 4.9, s * 9.35));
    for (const h of [3.3, 5]) kit.add(COAT, box(2.4, 0.2, 0.7, TURN - 0.1, h, s * 9.2));
  }
  const at = (t: number): number => TIP - t;
  boxes(kit, DARK, at, SECTION.bottom, [[42, 58, 3, 1], [62, 74, 2.9, 1], [46, 66, 3.2, -1], [72, 88, 2.8, -1], [92, 100, 3.6, 0]]);
  for (const t of [40, 70, 100, 130]) kit.add(DARK, box(2.2, 0.6, 1.6, at(t), 25.45, 3.2));
  return kit;
}
