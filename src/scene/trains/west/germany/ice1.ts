import type * as THREE from 'three';
import type { Livery } from '../../../../data/trains';
import { bar, box } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { curve, over, st } from '../../bullet';
import { rooted, welled } from '../../china/crh';
import { type Place, onFace, papered } from '../../china/modern';
import { type Car, FacePen, type Hull, M, type SidePen, type Station, buildStreamliner, oval, slab, twin } from '../../kit';
import type { Stock } from '../../stock';
import { checked } from './br103';
import { coach } from './ice1-cars';
import { DECK, roof } from './ice1-roof';
import { BANDS, FINE, GREY, HOLLOW, INK, JOINT, RED, VIOLET, fairing, grating, rubber } from './ice1-shell';
import { TRUCK_401, TRUCK_801 } from './ice1-trucks';

/**
 * The power car of an ICE 1, class 401. Its shape and all that is on its nose are where nine photographs from as many
 * sides agree that they are, among them six of 401 516 in its first year. d is a distance back from the tip.
 */

const L = 126.8;
const FULL = st(40, 24, 1.73, 9.59, 11.25, 4.8, 1.35);
const SHAPE: Station[] = [
  st(0, 5.82, 4.73, 1.7, 5.28, 2.02, 0.92),
  st(0.2, 6.35, 4.71, 2.86, 5.31, 2.09, 1.28),
  st(0.5, 7.14, 4.53, 4.43, 5.37, 2.19, 1.72),
  st(1.1, 8.34, 3.65, 6.78, 5.5, 2.36, 2.25),
  st(2, 9.53, 2.55, 7.2, 5.88, 2.58, 2.7),
  st(3.2, 10.69, 1.68, 7.61, 6.44, 2.82, 3),
  st(5, 12.28, 1.74, 8.2, 7.21, 3.06, 2.66),
  st(8, 14.9, 1.9, 8.75, 8.3, 3.36, 2.16),
  st(11.5, 17.61, 1.83, 9, 9.37, 3.68, 1.83),
  st(15, 20.32, 1.71, 9.47, 10.22, 4.02, 1.58),
  st(18.5, 22.25, 1.66, 9.58, 10.83, 4.32, 1.43),
  st(22.5, 23.45, 1.68, 9.59, 11.2, 4.57, 1.29),
  st(27, 23.9, 1.7, 9.59, 11.25, 4.77, 1.24),
  FULL,
];
/** Between the shoulders of the roof, where the deck lies. */
const sunk = (d: number): Station => ({ ...FULL, d, top: 22.95, e: 5.5 });
/** The apron under the nose is cut off before the first wheel, and behind that a skirt reaches down to here. */
const SKIRT = 4.35;
const STATIONS = welled(
  [...SHAPE, { ...FULL, d: 84 }, sunk(DECK.from - 0.1), sunk(DECK.to - 0.6), sunk(DECK.to - 0.02), { ...FULL, d: DECK.to }, { ...FULL, d: L }],
  [[14.9, 1.7], [15.04, 1.8], [15.66, 2.13], [16.2, 2.81], [16.56, 3.58], [16.7, 4.25], [16.75, SKIRT], [L, SKIRT]],
);

const at: Place = (d, y, a) => [L / 2 - d, y, a];

// ---------------------------------------------------------------------------
// The sides

type Line = ReadonlyArray<readonly [d: number, y: number]>;

/** The upper edge of the red band, the one that it has in common with the violet one, and the lower edge of that. */
const HIGH = curve([[0, 7.08], [0.5, 7.08], [1.15, 7.13], [1.8, 7.24], [3.15, 7.47], [4.4, 7.7], [6.3, 8.14], [8.8, 8.73], [11.3, 9.28], [13.6, 9.72], [15.9, 10.01], [18.2, 10.16], [21, 10.25], [25.5, 10.3]], 3);
const MIDDLE = curve([[0, 6.17], [0.9, 6.2], [1.6, 6.37], [3.15, 6.46], [4.4, 6.54], [6.3, 6.74], [8.8, 7.08], [11.3, 7.46], [13.6, 7.77], [15.9, 8], [18.2, 8.13], [21, 8.2], [25.5, 8.25]], 3);
const LOW = curve([[0, 5.8], [0.85, 5.82], [1.6, 5.9], [3.2, 5.9], [4.4, 5.97], [6.3, 6.13], [8.8, 6.39], [11.2, 6.69], [13.6, 6.98], [15.9, 7.19], [18.1, 7.32], [20.4, 7.41], [25.5, 7.46]], 3);

/** The window beside the driver, and the two panes in it. */
const WINDOW: Line = [[20.4, 19.78], [19.43, 19.78], [14.08, 15.74], [20.34, 15.9]];
const PANES: Line[] = [[[20.03, 19.35], [19.55, 19.35], [17, 17.45], [16.95, 16.03], [19.95, 16.15]], [[16.62, 17.2], [14.75, 15.92], [16.6, 15.97]]];

/** Air is drawn in through pairs of these, before the first door and beside the pantograph. */
function grille(pen: SidePen, x0: number, x1: number): void {
  pen.fill(x0, x1, 16, 20.2, '#4b4f51');
  for (let x = x0 + 0.3; x < x1 - 0.1; x += 0.42) pen.fill(x, x + 0.14, 16.12, 20.08, '#74787a');
  pen.quiet(x0 + 0.12, x1 - 0.12, 16.1, 20.1);
}

function side(pen: SidePen, number: string): void {
  const x = (d: number): number => L - d;
  const line = (points: Line) => points.map(([d, y]) => [x(d), y] as const);
  pen.fill(0, L, pen.low, pen.high, GREY);
  for (const [y0, y1, colour] of BANDS) pen.fill(0, x(25.4), y0, y1, colour);
  pen.poly(line([[25.5, 11.1], [20.6, 10.62], [18.3, 10.32], [16, 10], [25.5, 10.2]]), BANDS[2][2]);
  pen.poly([...line(HIGH), ...line(MIDDLE).reverse()], RED);
  pen.poly([...line(MIDDLE), ...line(LOW).reverse()], VIOLET);

  // the joint over the skirts, those between them, and the screws that hold them
  pen.line(line([[3.2, 5.82], [10, 5.9], [16.5, 5.95], [119.8, 5.95]]), 0.13, JOINT);
  for (const d of [16.65, 22.97, 28.03, 37.86, 49.4, 61.5, 76.3, 90.2]) pen.line(line([[d, 5.95], [d, SKIRT]]), 0.1, d < 50 ? JOINT : FINE);
  for (const [d, y] of [[4.4, 5.54], [9.1, 5.54], [15.1, 5.54], [15.1, 3.67], [18.8, 5.33], [22.3, 5.33], [24, 5.3], [27, 5.3], [29, 5.3], [36.9, 5.3]]) pen.disc(x(d), y, 0.11, JOINT);
  for (const d of [84.2, 84.9, 85.6]) pen.stripe(x(d) - 0.12, x(d) + 0.12, 4.75, 5.45, HOLLOW);

  // the door, what it is opened with, and the steps up to it
  pen.line(line([[41.9, 8.25], [41.9, 19.6], [42.35, 20.05], [44.7, 20.05], [45.15, 19.6], [45.15, 8.25]]), 0.12, JOINT);
  for (const [y0, y1] of [[13.2, 14.6], [9.4, 10.8]]) {
    pen.round(x(42.95), x(42.05), y0, y1, 0.2, '#8d908e');
    pen.quiet(x(43), x(42), y0, y1);
  }
  pen.fill(x(44.6), x(42.45), 6.67, 7.7, HOLLOW);
  pen.fill(x(44.75), x(42.55), 4.6, 5.67, HOLLOW);

  for (const [d0, d1] of [[27.6, 33.85], [34.05, 40.15], [99.4, 105.9], [106.1, 112.7]]) grille(pen, x(d1), x(d0));
  pen.poly(line(WINDOW), '#2b3033');
  for (const pane of PANES) pen.glazed(line(pane), '#2b3033', 0.1);
  pen.text(number, x(31), 6.7, 1.1, INK, 5.55, 'latin');
  pen.quiet(x(34), x(28), 6.2, 7.2);
}

// ---------------------------------------------------------------------------
// The nose. Points seen from in front are (a, y), those of one half of it.

/** The joint behind the hood, the one round the flap over the coupler, and the edge of the panel with the lamps. */
const HOOD: Line = [[0, 10.73], [1, 10.72], [2.2, 10.65], [3.6, 10.5], [4.55, 10.35], [5.45, 10.09], [6.2, 9.67], [6.85, 9], [7.25, 8.42], [7.47, 7.75], [7.58, 6.9], [7.6, 6], [7.47, 5.26], [7.1, 4.3], [6.7, 3.6], [6.2, 2.95], [5.64, 2.4], [5.18, 2.04]];
const FLAP: Line = [[6.09, 7.97], [6.06, 7.1], [5.9, 6.24], [5.77, 5.6], [5.68, 4.95], [5.5, 4.2], [5.3, 3.5], [5.1, 3.27], [2.5, 3.24], [0, 3.24]];
const PANEL: Line = [[6.1, 7.95], [6.12, 9.27], [5.85, 9.46], [5, 9.52], [1.97, 9.47], [1.82, 9.33], [1.47, 8.04], [1.35, 7.95], [0, 7.95]];
const LENS: Line = [[6, 8.02], [6.03, 9.28], [3.5, 9.32], [3.2, 8.04]];
const [OUTER, INNER] = [[5.35, 8.73], [4.12, 8.76]] as const;
/** The slits between the lamps: their heights, half the width of those in the middle, and how far out those beside them reach. */
const SLITS = [[9.07, 8.81, 1.57, 2.06, 2.95], [8.68, 8.45, 1.48, 1.95, 2.85], [8.3, 8.05, 1.4, 1.84, 2.74]] as const;

/** The windscreen, one half of the glass in it, and the third lamp below it. */
const SCREEN = [[-6.4, 15.5], [0, 15.55], [6.4, 15.5], [6.55, 15.62], [6.92, 19.9], [6.75, 20.07], [0, 19.87], [-6.75, 20.07], [-6.92, 19.9], [-6.55, 15.62]] as const;
const PANE = [[0.42, 15.78], [6.28, 15.78], [6.58, 19.68], [0.42, 19.58]] as const;
const SHEET = [7.1, 15.4, 20.2] as const;
const TOP_LAMP = [[-0.5, 13.88], [0.5, 13.88], [0.83, 15.05], [-0.83, 15.05]] as const;

/** An arm of the wipers, and the blade upright beside the bar in the middle of the screen. */
const ARM: Line = [[4, 14.95], [2.6, 16.2], [1.05, 17.4]];
const BLADE: Line = [[0.72, 15.95], [0.88, 17.2], [0.95, 18.6]];

function screen(): HTMLCanvasElement {
  const pen = new FacePen(...SHEET, 16);
  pen.fill(-SHEET[0], SHEET[0], SHEET[1], SHEET[2], '#2b3033');
  for (const s of [-1, 1]) pen.glazed(PANE.map(([a, y]) => [s * a, y] as const), '#2b3033', 0.08);
  return pen.canvas;
}

function face(kit: Car, hull: Hull): void {
  const joint = paint('#5f6364', 'bare');
  const fine = paint('#8d8f8c', 'bare');
  const black = paint('#2c3033', 'bare');
  kit.paste(screen(), papered(over(hull.onFront(SCREEN), 0.1), onFace(...SHEET, 1)));
  kit.add(paint('#7f888b'), hull.onFront(TOP_LAMP)).lens('head', over(hull.onFront(TOP_LAMP.map(([a, y]) => [a * 0.72, 14.5 + (y - 14.5) * 0.72] as const)), 0.06));
  for (const s of [-1, 1] as const) {
    const flip = (points: Line) => points.map(([a, y]) => [s * a, y] as const);
    kit.add(joint, ...rooted(hull.seam(flip(HOOD), 0.09), 0.09), ...rooted(hull.seam(flip(FLAP), 0.08), 0.09)).add(fine, ...rooted(hull.seam(flip(PANEL), 0.08), 0.09));
    kit.add(paint('#a3adb0'), hull.onFront(flip(LENS))).add(fine, hull.onFront(oval(s * 2.5, 3.68, 0.2, 0.2, 12)));
    const lamp = ([a, y]: readonly [number, number], r: number, by: number): THREE.BufferGeometry => over(hull.onFront(oval(s * a, y, r, r, 22)), by);
    kit.lens('head', lamp(OUTER, 0.47, 0.06)).lens('tail', lamp(OUTER, 0.47, 0.12), true);
    kit.add(paint('#d5d8d3'), lamp(INNER, 0.45, 0.05)).add(paint('#8f999b'), lamp(INNER, 0.27, 0.09));
    for (const [y1, y0, , a0, a1] of SLITS) kit.add(black, hull.onFront(flip([[a0, y0], [a1, y0], [a1, y1], [a0, y1]])));
    kit.add(black, over(hull.seam(flip(ARM), 0.22), 0.22), over(hull.seam(flip(BLADE), 0.16), 0.16), over(hull.onFront(oval(s * 4, 14.95, 0.26, 0.26, 10)), 0.1));
  }
  for (const [y1, y0, half] of SLITS) kit.add(black, hull.onFront([[-half, y0], [half, y0], [half, y1], [-half, y1]]));
  // a dark lip under the nose, and what it hangs from
  const lip = twin([[2.9, 0], [3.2, 2], [4.1, 3.6], [5.8, 4.8], [9.5, 5.1]]).map(([d, a]): [number, number] => [L / 2 - d, a]);
  kit.add(paint('#43474a'), slab(lip.reverse(), 1.25, 1.95));
}

/** The rails beside a door that one holds on to, and the step that hangs under it. */
function entrance(kit: Car, hull: Hull): void {
  const rail = paint('#aeb0ab', 'bare');
  for (const s of [1, -1] as const) {
    const spot = (d: number, y: number, out: number): [number, number, number] => hull.flank(d, y, s, out).toArray();
    for (const d of [40.75, 46.1]) {
      kit.add(rail, bar(spot(d, 8.5, 0.34), spot(d, 11.25, 0.34), 0.17), bar(spot(d, 11.25, 0.34), spot(d, 16.1, 0.34), 0.17));
      for (const y of [8.55, 12.3, 16.05]) kit.add(rail, bar(spot(d, y, -0.1), spot(d, y, 0.38), 0.15));
    }
    for (const d of [42.7, 44.6]) kit.add(M.steel, box(0.16, 1.9, 0.5, ...at(d, 3.6, s * 8.55)));
    kit.add(M.steel, box(2.1, 0.16, 0.9, ...at(43.65, 2.7, s * 8.5)));
  }
}

/** The one at the end with the second class has the number of the other without its 500. */
function powerCar(kind: string, { number = 0 }: Livery): Car {
  const own = checked(`401 ${String(kind === 'cab' ? number : number - 500).padStart(3, '0')}`);
  return buildStreamliner({
    length: L,
    stations: STATIONS,
    wells: true,
    endWall: '#4a4d4f',
    side: (pen) => side(pen, own),
    fit: (kit, hull) => {
      const x = (d: number): number => at(d, 0, 0)[0];
      face(kit, hull);
      entrance(kit, hull);
      roof(kit, at, (d, a, out) => hull.crown(d, a, out));
      fairing(kit, x(90.3), x(49.5));
      fairing(kit, x(L), x(121.4));
      for (const s of [1, -1] as const) grating(kit, x(88.6), x(83.4), s, [2.4, 4.2]);
      rubber(kit, { ...FULL, bottom: SKIRT, tuck: 0.71 }, x(L), 0.6);
      // what is dark between the wheels, which one would otherwise look through
      for (const [d0, d1] of [[16.5, 49.6], [90.2, 121.5]]) kit.add(M.black, box(d1 - d0, 2.6, 5.2, ...at((d0 + d1) / 2, 3.4, 0)));
    },
  });
}

/** A power car at either end, and the coaches between them. */
export const ICE_1: Stock = {
  body: (kind, livery) => (kind.startsWith('cab') ? powerCar(kind, livery) : coach(kind)).body(),
  trucks: (kind) => (kind.startsWith('cab') ? [TRUCK_401, TRUCK_401] : [TRUCK_801, TRUCK_801]),
};
