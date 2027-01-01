import type { Lit } from '../../../../data/trains/kinds';
import { bar, box, facePolygon, rod, shade } from '../../../drawing/build';
import { type Paint, paint } from '../../../drawing/ink';
import { type Point, type Spot, drawn } from '../../china/engines';
import { atEnd, onSide, papered } from '../../china/modern';
import { Car, M, SidePen, loft, mirrored, slabUp } from '../../kit';
import { BLUE } from './a4-casing';
import { coupling, tailLamp } from './teak';

/**
 * The coaches of the streamlined train that ran between London and Edinburgh from 1937 on, in the two blues of the
 * coronation of that year. Two bodies at a time rest on three bogies, and three such pairs were behind number 4468 on
 * 3 July 1938. A body is drawn with the end that is coupled to other coaches in front, and with its rear end over the
 * bogie that it shares. Where the doors and windows of the first pair are has been read off a photograph of the train
 * behind number 4490, with a camera fitted to that engine. The open coach has a window for each of its six bays of seats
 * and is otherwise like the others.
 */

const SIDES = [1, -1] as const;
const LONG = 115.6;
const END = LONG / 2;
/** The foot of the walls, where the darker blue ends, and where the roof begins. */
const [FOOT, WAIST, EAVES] = [8.05, 13.65, 21.2];
/** Half the width at a height. */
const WALL: Point[] = [[8.9, FOOT], [9.2, 9.6], [9.42, 11.4], [9.52, WAIST], [9.5, 17], [9.4, EAVES]];
/** From the eaves up to the ridge. */
const RISE = Array.from({ length: 9 }, (_, i): Point => {
  const part = Math.cos((Math.PI * i) / 16);
  return [9.4 * part, EAVES + 5 * (1 - part ** 2.3) ** (1 / 2.3)];
});
/** What one sees of it from in front, or what lies inside of that by so much. */
const section = (by = 0, foot = FOOT): Point[] => mirrored([...WALL.map(([a, y], i): Point => [a - by, i ? y : foot]), ...RISE.slice(1).map(([a, y]): Point => [a * (1 - by / 9.4), y - by])]);

const PALE = '#84b4e4';
const STEEL = '#dde5ea'; // it does not rust, and nobody painted it

/** What is in a side, by the distance from its rear end: wide windows whose upper parts slide, doors by their rear edge, small windows under the roof, and the joints between plates. */
interface Look {
  windows: readonly Point[];
  doors: readonly number[];
  high?: readonly Point[];
  joints: readonly number[];
}
const DOOR = 4.2;
const bays = (count: number): Point[] => Array.from({ length: count }, (_, i) => [2.9 + i * 13.5, 11.3 + i * 13.5]);
const LOOKS: Record<string, Look> = {
  /** Third class, and the room of the guard. */
  brake: { windows: [...bays(5), [78.5, 83]], doors: [70.4, 104.5], joints: [87.4, 93.5, 99.7, 103.1] },
  /** Two bays of third class; the kitchen has only small windows. */
  kitchen: {
    windows: [...bays(2), [29.8, 35.2]],
    doors: [39.7, 85.3],
    high: [[50, 54.1], [63.7, 67.7], [75.6, 79.6], [95.8, 99.9], [108.2, 112.4]],
    joints: [48.4, 57.4, 61.2, 69.8, 73.7, 93.6, 102.6, 106.2],
  },
  open: { windows: [...bays(6), [92, 96.4]], doors: [83.4, 104.5], joints: [99.7, 103.1] },
};

/** One drawing for both sides: there is nothing to read on them. */
function drawSide({ windows, doors, high = [], joints }: Look): HTMLCanvasElement {
  const pen = new SidePen(LONG, FOOT, EAVES, false, 15);
  pen.fill(0, LONG, FOOT, WAIST, BLUE);
  pen.fill(0, LONG, WAIST, EAVES, PALE);
  for (const x of joints) pen.fill(x - 0.05, x + 0.05, WAIST, 20.5, shade(PALE, 0.74));
  pen.quiet(0, LONG, FOOT, EAVES);
  for (const [y0, y1] of [[FOOT, 8.5], [WAIST - 0.28, WAIST + 0.28], [20.5, 21]]) pen.stripe(0, LONG, y0, y1, STEEL);
  for (const [x0, x1] of windows) {
    pen.pane(x0, x1, 14.45, 20.1, 0.35, STEEL, 0.3);
    pen.fill(x0, x1, 17.75, 18, STEEL);
    pen.fill((x0 + x1) / 2 - 0.1, (x0 + x1) / 2 + 0.1, 18, 20.1, STEEL);
  }
  for (const [x0, x1] of high) {
    pen.pane(x0, x1, 18, 20.1, 0.2, STEEL, 0.26);
    pen.fill((x0 + x1) / 2 - 0.1, (x0 + x1) / 2 + 0.1, 18, 20.1, STEEL);
  }
  for (const x of doors) {
    for (const edge of [x, x + DOOR]) {
      pen.fill(edge - 0.17, edge + 0.17, FOOT + 0.45, 20.5, STEEL);
      pen.fill(edge - 0.04, edge + 0.04, FOOT, 20.5, '#5d6b74');
    }
    pen.pane(x + 0.7, x + DOOR - 0.7, 14.4, 20.1, 0.2, STEEL, 0.24);
    pen.fill(x + 0.75, x + 1.35, 12.5, 12.75, STEEL);
  }
  return pen.canvas;
}

/** Between the bogies nothing can be seen of what hangs under the floor. */
function underneath(kit: Car, blue: Paint): void {
  kit.add(M.dark, box(LONG - 0.8, 0.6, 17, 0, 7.8, 0));
  const [x0, x1] = [15.5 - END, 82 - END];
  for (const side of SIDES) {
    kit.add(blue, slabUp([[x0 + 1.6, 3.2], [x1 - 1.6, 3.2], [x1 - 0.4, 3.7], [x1, 4.9], [x1, 8.3], [x0, 8.3], [x0, 4.9], [x0 + 0.4, 3.7]], 0.14, side * 8.68));
    kit.add(M.dark, box(LONG - 1.6, 1.1, 0.4, 0, 7.1, side * 8.2));
  }
  kit.add(M.black, box(46, 3.6, 13.6, (x0 + x1) / 2, 5.75, 0));
}

/** An end: over the joint between two bodies a sheet of rubber goes from one to the other. */
function ends(kit: Car, blue: Paint): void {
  for (const end of SIDES) {
    const add = (coating: Paint, ...solids: Parameters<Car['add']>[1][]): unknown => kit.add(coating, ...solids.map((solid) => atEnd(end, solid)));
    add(blue, facePolygon(section(), END));
    add(paint(PALE), box(0.24, 12.6, 5, END, 14.9, 0));
    add(M.black, drawn(section(0.12), END - 0.1, END + 1.2, [section(1.5, FOOT + 1)]));
    coupling(kit, end, END, end > 0);
  }
}

/** On the roof there is little to see: a rim over either end, and the air that goes in and out. */
function roof(kit: Car, kind: string): void {
  const row = (x: number, by = 0): Spot[] => mirrored(RISE.map(([a, y]): Point => [a * (1 + by / 9.4), y + by])).map(([z, y]): Spot => [x, y, z]);
  const silver = paint('#cdd0cc');
  kit.add(silver, loft([row(-END), row(END)], 0.9));
  for (const end of SIDES) kit.add(silver, loft([row(end * END - 0.45, -0.02), row(end * END - 0.45, 0.14), row(end * END + 0.45, 0.14), row(end * END + 0.45, -0.3)], 0.5));
  for (const side of SIDES) kit.add(paint('#a9afae', 'bare'), bar([-END, EAVES + 0.12, side * 9.42], [END, EAVES + 0.12, side * 9.42], 0.26));
  const at = kind === 'kitchen' ? [-41, -30, -3, 8, 19, 30, 42] : [-41, -14, 13, 40];
  for (const x of at) kit.add(M.light, rod(1.15, 0.5, 'y', x, 26.35, 0, 12), rod(0.8, 0.3, 'y', x, 26.72, 0, 12));
}

/** One body of a pair. The last one of a train shows its lamp. */
export function coronation(kind: string, lit: Lit): Car {
  const kit = new Car();
  const blue = paint(BLUE);
  const sheet = drawSide(LOOKS[kind]);
  for (const side of SIDES) {
    const wall = loft([...WALL].reverse().map(([a, y]): Spot[] => [[-side * END, y, side * a], [side * END, y, side * a]]), 1.2);
    kit.paste(sheet, papered(wall, onSide(LONG, FOOT, EAVES, 1)));
  }
  roof(kit, kind);
  ends(kit, blue);
  underneath(kit, blue);
  if (lit) tailLamp(kit, END, lit);
  return kit;
}
