import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { type Assembly, bar, box, rod, shade, skin } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import {
  type Car,
  type FacePen,
  type Front,
  GASKET,
  M,
  SASH,
  type Shape,
  type SidePen,
  buildCar,
  coupler,
  crown,
  hoodOver,
  hung,
  plainEnd,
  prism,
  roofAt,
  rounded,
  tank,
  tapered,
} from '../kit';

/** Trains that carry their engines under the floor. */

const COOLER = paint('#a2a49f');

type Row = readonly (readonly [x: number, length: number, height: number])[];

/** Boxes under the floor of one side: where each begins, how long it is and how far down it hangs. */
function slung(kit: Assembly, side: 1 | -1, floor: number, boxes: Row): void {
  for (const [x, length, height] of boxes) kit.add(M.dark, hung(x + length / 2, length, side * 5.3, 4.2, height, floor));
}

/** A cooler on the middle of the roof: one smooth housing with a grille in each side. */
function cooler(kit: Assembly, x: number, y: number): void {
  const outline: [number, number][] = [[3.7, y - 0.8], [3.5, y + 1.5], [2.7, y + 2.15], [-2.7, y + 2.15], [-3.5, y + 1.5], [-3.7, y - 0.8]];
  kit.add(COOLER, prism(outline, x - 5.7, x + 5.7));
  for (const z of [-3.56, 3.56]) kit.add(M.grille, box(4, 1.3, 0.16, x + 2.6, y + 0.65, z));
}

/** A big ventilator at the edge of the roof, open to the front and to the rear. */
function scoop(kit: Assembly, x: number, y: number, z: number): void {
  const plan = (length: number, half: number): [number, number][] => [[length, half], [length, -half], [-length, -half], [-length, half]];
  kit.add(M.dark, tapered(plan(1.5, 1.2), plan(2.1, 1.2), y - 0.4, y + 1.7).translate(x, 0, z));
  for (const s of [-1.3, 1.3]) kit.add(M.roof, tapered(plan(1.6, 0.12), plan(2.3, 0.12), y - 0.4, y + 1.7).translate(x, 0, z + s));
  kit.add(M.roof, box(4.7, 0.3, 2.84, x, y + 1.8, z));
}

// ---------------------------------------------------------------------------
// JNR KiHa 58 series, the express diesel. Front and side are measured from a
// photograph of the "Ashizuri" at Susaki, checked against KiHa 28 2346. Its
// ten windows are 1,470 mm apart, which gives the scale of everything else.

const S58: Shape = { half: 9.67, bottom: 6.7, gutter: 21, rise: 3.4, flat: 2.4, tuck: 0.5, waist: 10.5 };
const CREAM58 = '#e8d5aa';
/** Where the gutter lies on the shoulder of the roof. */
const GUTTER58 = 8.05;

const numberOf = (kind: string, livery: Livery): number | undefined => (kind === '28' ? 2346 : livery.number);

function side58(pen: SidePen, livery: Livery, kind: string): void {
  const L = pen.width;
  const red = livery.body;
  const at = (d: number): number => L - d;
  const seam = shade(CREAM58, 0.6);
  pen.fill(0, L, 6.7, 21, CREAM58);
  pen.modelling(0.1);
  pen.fill(0, L, 6.7, 7.7, red);
  pen.fill(0, at(8.9), 12.6, 19.3, red); // round the passengers' windows
  pen.fill(at(4.4), L, 14.8, 21, red); // round the cab, which is higher

  const door = (d: number, window: [number, number]): void => {
    pen.seam(at(d + 5.7), at(d), 6.8, 20.2, shade(CREAM58, 0.5), 0.2);
    pen.pane(at(d + 4.3), at(d + 1.4), window[0], window[1], 0.5, GASKET, 0.2);
    for (const x of [d - 0.7, d + 6.4]) pen.fill(at(x) - 0.1, at(x) + 0.1, 8.6, 12, SASH);
  };
  door(11, [13.7, 18.3]);
  door(131.8, [13.7, 18.3]);
  pen.pane(at(23), at(18.4), 13.5, 18.7, 0.9, '#a9aba4', 0.25); // where the door slides in
  for (let i = 0; i < 10; i++) {
    const d = 25.7 + i * 9.8;
    pen.pane(at(d + 6.5), at(d), 13.3, 18.7, 0.4, shade(red, 0.62), 0.22);
    pen.fill(at(d + 6.5), at(d), 13.3, 13.62, SASH);
  }
  pen.pane(at(130.1), at(127), 14.2, 17.8, 0.5, '#a9aba4', 0.2);
  pen.fill(at(130.1), at(127), 14.2, 17.8, '#d9ddd6'); // frosted: the washroom

  pen.seam(at(8.2), at(4.7), 8.3, 20.3, seam, 0.18);
  pen.pane(at(7.5), at(5.4), 15.3, 19.6, 0.25);
  pen.pane(at(3.9), at(1.7), 15.9, 20, 0.3, shade(red, 0.62), 0.2);
  for (const d of [4.45, 8.5]) pen.fill(at(d) - 0.09, at(d) + 0.09, 9.6, 16, SASH);
  pen.text(`キハ${kind} ${numberOf(kind, livery)}`, at(74), 9.4, 1, red);
}

function face58(pen: FacePen, livery: Livery, kind: string): void {
  const red = livery.body;
  const seam = shade(CREAM58, 0.58);
  pen.fill(-9.7, 9.7, 6.7, pen.high, CREAM58);
  pen.fill(-9.7, 9.7, 14.8, 21.3, red);
  pen.fill(-9.7, 9.7, 6.7, 7.7, red);
  pen.modelling(0.1);
  // the door in its frame, red above and cream below like the wall
  const frame = (a: number, low: number, high: number, r: number, k: number): void => {
    pen.round(-a, a, low, high, r, shade(CREAM58, k));
    pen.fill(-a, a, 14.8, high - r, shade(red, k));
    pen.round(-a, a, 14.8, high, r, shade(red, k));
    pen.fill(-a, a, 14.8, 15.8, shade(red, k));
  };
  frame(2.98, 7.2, 21.2, 1.7, 0.62);
  frame(2.8, 7.4, 21.02, 1.6, 0.98);
  frame(2.15, 8.4, 20.35, 1.1, 0.55);
  frame(2, 8.55, 20.2, 1, 1);
  pen.pane(-1.24, 1.24, 16.15, 19.7, 0.65, '#8f989b', 0.22);
  pen.fill(-1.8, -1, 13.75, 13.95, GASKET);
  pen.poly([[-1.9, 8.7], [-1.55, 9.9], [-0.9, 10.5], [0.9, 10.5], [1.55, 9.9], [1.9, 8.7]], shade(CREAM58, 0.9));
  pen.text(`キハ${kind} ${numberOf(kind, livery)}`, 0, 9.5, 0.62, '#a8322a');
  for (const s of [-1, 1]) {
    const span = (a: number, b: number): [number, number] => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
    pen.pane(...span(3.3, 8.95), 16.15, 19.72, 0.4, '#8f989b', 0.22);
    pen.fill(...span(3.15, 9.67), 20.15, 20.32, shade(red, 0.55)); // drip over the windows
    pen.fill(...span(4, 8.4), 15.3, 15.44, shade(red, 0.55));
    pen.fill(...span(3.9, 5), 12.9, 13.03, seam);
    pen.disc(s * 6.05, 8.95, 0.96, seam); // horn behind a round lid
    pen.disc(s * 6.05, 8.95, 0.8, CREAM58);
    pen.fill(s * 6.05 - 0.07, s * 6.05 + 0.07, 8.2, 9.7, seam);
    pen.fill(...span(5.4, 6.5), 9.98, 10.35, shade(CREAM58, 0.82));
    pen.fill(...span(7.05, 7.95), 12.3, 12.6, shade(CREAM58, 0.8)); // where a tail disc hangs
    pen.fill(...span(7.36, 7.64), 12.6, 13.7, shade(CREAM58, 0.86));
  }
}

export function kiha58(kind: string, livery: Livery): Car {
  const L = 138.7;
  const x = L / 2;
  const top = crown(S58);
  const cream = paint(CREAM58);
  const red = paint(livery.body);
  return buildCar({
    length: L,
    shape: S58,
    roof: cream,
    side: (pen) => side58(pen, livery, kind),
    face: (pen) => face58(pen, livery, kind),
    front: { knee: 14.8, lean: 0.8, bow: 1.1, flat: 6, brow: 22, over: 1.1 },
    end: (pen) => plainEnd(pen, CREAM58),
    fit: (kit, nose) => {
      // the sides reach up to a gutter on the shoulder; the roof between the gutters is grey
      const line = Array.from({ length: 17 }, (_, i): [number, number] => {
        const z = GUTTER58 * Math.cos((Math.PI * i) / 16);
        return [z, roofAt(S58, z) + 0.1];
      });
      kit.add(M.roof, skin(line, () => 0.2 - x, (z, y) => nose(y, z) - 1.6));
      for (const s of [-1, 1]) kit.add(red, box(L - 4.4, 0.4, 0.45, -1.4, roofAt(S58, GUTTER58) + 0.12, s * GUTTER58));

      for (let i = 0; i < 7; i++) cooler(kit, 48.6 - i * 14.2, top);
      for (const d of [18, 48, 93, 125]) for (const s of [-1, 1]) scoop(kit, x - d, roofAt(S58, 5.8), s * 5.8);
      kit.add(M.dark, rod(0.62, 1.5, 'y', x - 17.4, top - 0.1, 6, 12));
      if (kind === '58') kit.add(M.dark, rod(0.62, 1.5, 'y', 11 - x, top - 0.1, 6, 12));

      // engines, radiators, tanks
      kit.add(M.dark, box(L - 14, 0.8, 5, 0, 7.4, 0));
      const engines = kind === '58' ? [-22, 18] : [-20];
      for (const at of engines) kit.add(M.dark, hung(at, 19, 0, 13, 4.6, 7.4));
      slung(kit, 1, 7.4, kind === '58' ? [[-8, 8, 4.8], [30, 9, 4.6]] : [[-6, 14, 5], [12, 18, 5.2], [33, 6, 4]]);
      slung(kit, -1, 7.4, kind === '58' ? [[-6, 11, 4.4], [30, 7, 4.8]] : [[-7, 9, 4.6], [6, 16, 5], [26, 10, 4.6]]);
      kit.add(M.dark, tank(3, 9, 5.2, 1.5, 4.9), tank(-37, 7, -5.2, 1.4, 5));
      for (const at of engines) for (const z of [-6.6, 6.6]) kit.add(M.grille, box(7, 2.6, 0.15, at, 5.2, z));
      coupler(kit, -x, -1);

      // steps hang below the doors
      for (const s of [-1, 1]) {
        for (const d of [13.9, 134.6]) kit.add(red, box(d < 20 ? 8 : 7.4, 1.2, 0.8, x - d, 6.3, s * 8.95));
      }
      // the lamps, each side of a box with the kind of train on it
      kit.add(cream, box(1.7, 2.4, 5.7, nose(22.4) - 0.5, 22.5, 0));
      const blind = (pen: FacePen): void => {
        pen.round(-2.35, 2.35, 0, 1.65, 0.4, '#8f989b');
        pen.round(-2.15, 2.15, 0.2, 1.45, 0.25, '#e9efe4');
        pen.text(livery.blind ?? '', 0, 0.82, 1.15, '#a5322b');
        pen.backlit(-2.15, 2.15, 0.2, 1.45);
      };
      kit.sign(4.7, 1.65, blind, (board) => board.translate(nose(22.4) + 0.42, 22.5, 0));
      for (const s of [-1, 1]) {
        const lamp = nose(22.4, 6.7);
        kit.add(cream, rod(0.95, 1.7, 'x', lamp - 0.2, 22.45, s * 6.7, 22));
        kit.lamp('head', 0.7, lamp + 0.6, 22.45, s * 6.7);
        kit.add(cream, rod(0.62, 0.6, 'x', nose(10.7, 7.5) + 0.1, 10.7, s * 7.5, 18));
        kit.lamp('tail', 0.4, nose(10.7, 7.5) + 0.35, 10.7, s * 7.5);
        kit.add(M.steel, box(0.5, 4, 0.5, x - 3.4, 5, s * 5.8));
      }
      kit.add(M.dark, box(0.5, 1.4, 14.6, x - 3, 2.7, 0));
      // jumper cable, coupler
      for (const [z, y] of [[-4.8, 11], [7.5, 8.9]]) {
        const plug = nose(y, Math.abs(z)) + 0.35;
        kit.add(cream, box(0.9, 1.5, 1.15, plug, y, z));
        kit.add(M.steel, rod(0.17, y - 5, 'y', plug + 0.3, (y + 3.6) / 2, z, 6), rod(0.17, 2.2, 'z', plug + 0.2, 4.3, z - Math.sign(z), 6));
      }
      coupler(kit, x, 1);
    },
  });
}

/** Where its engines breathe out: at the front, and at the rear as well if there are two of them. */
export const stacks58 = (kind: string): [number, number, number][] => {
  const y = crown(S58) + 1;
  const front: [number, number, number] = [138.7 / 2 - 17.4, y, 6];
  return kind === '58' ? [front, [11 - 138.7 / 2, y, 6]] : [front];
};

// ---------------------------------------------------------------------------
// JR Central KiHa 85 series, the "Hida". Its two fronts, one of a single sheet
// of glass and one with a gangway through it, are measured with cameras fitted
// to photographs of KiHa 85-7 and 85-1117, the sides from those and KiHa 84-2.
// The stainless steel is ribbed below the stripes; the fronts are painted
// plates as far back as the first windows.

const S85: Shape = { half: 9.67, bottom: 6.7, gutter: 20.25, rise: 4.22, flat: 2.4, tuck: 0.45, waist: 11 };
const STEEL85 = '#b0aba1';
const WHITE85 = '#f0ede6';
const BAND85 = '#6d6864';
const SCREEN85 = '#343a3d';
/** Where the painted front ends. */
const HOOD85 = 17.5;

const WIDE85: Front = {
  bow: 3.6,
  flat: 5,
  soft: true,
  profile: [
    [6.7, 1.5], [7.5, 1.2], [8.3, 0.75], [9.3, 0.3], [10.4, 0], [11.2, 0.15], [12.4, 0.75], [13.2, 1.3], [15.1, 2.6], [17, 3.85], [18.3, 4.85],
    [19.25, 5.9], [19.8, 6.6], [20.85, 8.6], [21.8, 10.6], [22.7, 12.7], [23.6, 15.1], [24.15, 16.7], [24.47, 17.7],
  ],
};
const DOOR85: Front = {
  bow: 3.6,
  flat: 5,
  soft: true,
  profile: [
    [6.7, 3.95], [7.6, 3.68], [9, 3.4], [10.7, 3.3], [12.4, 3.5], [14.1, 3.73], [15.8, 3.97], [17.5, 4.34], [19.2, 4.77], [20.3, 5.2],
    [21, 6.2], [22, 8.2], [22.8, 10.5], [23.5, 13], [24, 15], [24.3, 16.6], [24.47, 17.7],
  ],
};

function stripes85(pen: SidePen | FacePen, x0: number, x1: number, orange: string): void {
  pen.fill(x0, x1, 10.87, 12.42, WHITE85);
  pen.fill(x0, x1, 11, 11.2, orange);
  pen.fill(x0, x1, 11.31, 12.19, orange);
  pen.fill(x0, x1, 12.42, 20, BAND85);
}

function side85(pen: SidePen, livery: Livery, kind: string): void {
  const L = pen.width;
  const cab = kind !== 'mid';
  // distances are from the driving end, and from the door of a car without one
  const at = (d: number): number => (cab ? L - d : d);
  const span = (a: number, b: number): [number, number] => [Math.min(at(a), at(b)), Math.max(at(a), at(b))];
  const seam = shade(BAND85, 0.62);
  pen.fill(0, L, 6.7, 20.25, STEEL85);
  pen.modelling(0.14);
  const ribs = (a: number, b: number): void => {
    for (const y of [7.9, 8.9, 9.8]) {
      pen.fill(...span(a, b), y - 0.16, y, shade(STEEL85, 0.72));
      pen.fill(...span(a, b), y, y + 0.14, '#e9e6dd');
    }
  };
  const door = kind === 'wide' ? 123.9 : kind === 'door' ? 123.4 : 2.2;
  if (cab) {
    ribs(HOOD85, 62);
    ribs(63, 75.2);
    ribs(76.3, door - 0.5);
    ribs(door + 5.5, L - 0.5);
    pen.fill(...span(0, HOOD85), 6.7, 20.25, WHITE85);
  } else {
    ribs(7.7, 63);
    ribs(64, 77.4);
    ribs(78.4, L - 0.5);
  }
  stripes85(pen, 0, L, livery.body);
  pen.quiet(0, L, 6.7, 11.33);
  pen.fill(0, L, 20, 20.25, '#e7e4dc');
  const name = { wide: `キハ85-${livery.number}`, door: `キハ85-${1100 + (livery.number ?? 1)}`, mid: `キハ84-${livery.number}` }[kind] ?? '';
  pen.text(name, at(cab ? 69 : 70.8), 8.4, 0.85, '#4f4b45');

  // the windows are one strip, behind which the walls between the seats show dark
  const [from, to, post] = cab ? [20, 118.4, 32.8] : [22.3, 135.5, 34.2];
  pen.pane(...span(from, to), 13.2, 19.5, 0.9, '#cfccc3', 0.28);
  for (let d = post; d < to - 3; d += 13.333) pen.fill(...span(d - 1.2, d + 1.2), 13.2, 19.5, '#3b4041');
  if (!cab) {
    pen.pane(...span(12.85, 16.2), 15.95, 19.25, 0.35, '#cfccc3', 0.16);
    pen.fill(...span(12.85, 16.2), 15.95, 17.35, '#23282a');
    pen.fill(...span(13.05, 16), 17.75, 19.05, '#dfe3d2');
    pen.text(livery.blind ?? '', at(14.5), 18.4, 0.85, '#3a4642');
    pen.backlit(...span(13.05, 16), 17.75, 19.05);
  }
  pen.seam(...span(door, door + 5.07), 7.47, 19.75, seam, 0.18);
  pen.fill(...span(door + 0.1, door + 4.97), 7.47, 7.62, '#e9e6dd');
  pen.pane(...span(door + 1.05, door + 4.05), 13.1, 18.6, 0.4, '#a9a69e', 0.15);
  if (!cab) return;

  pen.seam(...span(9.7, 13.3), 8.05, 19.85, seam, 0.18);
  pen.pane(...span(10.55, 12.75), 14.4, 19.1, 0.4, '#a9a69e', 0.15);
  for (const d of [9.35, 13.65]) pen.fill(...span(d - 0.1, d + 0.1), 8.7, 16.7, '#d8d6cf');
  // the front window comes round the corner
  if (kind === 'wide') pen.pane(at(8.65), L, 13.25, 19.4, 0.5, SCREEN85, 0.3);
  else pen.pane(at(7.9), L, 13.35, 19.7, 0.6, SCREEN85, 0.45);
}

/** Headlamp and tail lamp of one side behind a common cover, from `inner` to `outer`. */
function lamps85(pen: FacePen, s: number, inner: number, outer: number, y0: number, y1: number): void {
  const span = (a: number, b: number): [number, number] => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
  const w = outer - inner;
  pen.round(...span(inner, outer), y0, y1, 0.32, GASKET);
  pen.round(...span(inner + 0.12, outer - 0.12), y0 + 0.12, y1 - 0.12, 0.24, '#a8aca9');
  pen.fill(...span(inner + w * 0.56, outer - w * 0.08), y0 + 0.22, y1 - 0.22, '#3b3735');
}

function sign85(pen: FacePen, livery: Livery, x0: number, x1: number, y0: number, y1: number): void {
  pen.round(x0, x1, y0, y1, 0.3, GASKET);
  pen.round(x0 + 0.14, x1 - 0.14, y0 + 0.14, y1 - 0.14, 0.2, '#b4d99c');
  pen.text(livery.blind ?? '', (x0 + x1) / 2, (y0 + y1) / 2, Math.min((y1 - y0) * 0.62, 0.8), '#3d5145', x1 - x0 - 0.5);
  pen.backlit(x0 + 0.14, x1 - 0.14, y0 + 0.14, y1 - 0.14);
}

function faceWide85(pen: FacePen, livery: Livery): void {
  pen.fill(-9.7, 9.7, 6.7, pen.high, WHITE85);
  stripes85(pen, -9.7, 9.7, livery.body);
  pen.quiet(-9.7, 9.7, 10.9, 11.3);
  pen.fill(-8.7, 8.7, 12.85, 19.85, SCREEN85);
  pen.pane(-7.5, 7.5, 13.25, 19.65, 0.3, SCREEN85, 0);
  for (const s of [-1, 1]) {
    pen.pane(s > 0 ? 8.1 : -10.6, s > 0 ? 10.6 : -8.1, 13.25, 19.4, 0.3, SCREEN85, 0.25);
    lamps85(pen, s, 3.4, 7.05, 7.97, 9.25);
  }
  // a window over the front seats, looking up through the slope of the roof
  pen.poly([[-5.75, 20.8], [5.75, 20.8], [5.35, 22.75], [-5.35, 22.75]], SCREEN85);
  pen.poly([[-5.5, 20.95], [5.5, 20.95], [5.15, 22.6], [-5.15, 22.6]], '#66788a');
  sign85(pen, livery, 3.3, 7, 10.67, 11.72);
}

function faceDoor85(pen: FacePen, livery: Livery): void {
  pen.fill(-9.7, 9.7, 6.7, pen.high, WHITE85);
  stripes85(pen, -9.7, 9.7, livery.body);
  pen.fill(-9.7, 9.7, 20, 20.3, BAND85);
  pen.quiet(-9.7, 9.7, 10.9, 11.3);
  for (const s of [-1, 1]) {
    pen.pane(s > 0 ? 3.75 : -10.6, s > 0 ? 10.6 : -3.75, 13.35, 19.7, 0.35, SCREEN85, 0.42);
    lamps85(pen, s, 3.9, 7.57, 10.04, 11.3);
    // the jamb of the door, deep in the shade of the bellows
    pen.fill(s > 0 ? 2.3 : -2.7, s > 0 ? 2.7 : -2.3, 7.8, 20.6, shade(BAND85, 0.72));
  }
  pen.fill(-2.3, 2.3, 19.9, 20.6, shade(BAND85, 0.72));
  pen.seam(-2.3, 2.3, 7.8, 19.9, shade(BAND85, 0.6), 0.16);
  pen.pane(-1.75, 1.75, 13.35, 19.3, 0.25, '#a9a69e', 0.18);
  sign85(pen, livery, -1.21, 1.21, 10.02, 11.84);
  // the plate to walk over, folded up
  pen.poly([[-2.5, 7.9], [-2.45, 8.5], [-1.9, 9.4], [-1, 9.85], [1, 9.85], [1.9, 9.4], [2.45, 8.5], [2.5, 7.9]], '#c4c1b7');
}

/** A flat frame of (z, y) outlines, one inside the other, between two places along the car. */
function ring(outer: [number, number][], inner: [number, number][], x0: number, x1: number): THREE.BufferGeometry {
  const plane = (points: [number, number][]): THREE.Vector2[] => points.map(([z, y]) => new THREE.Vector2(-z, y));
  const shape = new THREE.Shape(plane(outer));
  shape.holes.push(new THREE.Path(plane(inner)));
  return new THREE.ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x0, 0, 0);
}

/** The apron under the front, with an opening for the coupler and one on either side for the plugs of cables. */
function apron85(kit: Assembly, x: number): void {
  const plate = paint('#b4b8b9');
  const pieces: [number, number][][] = [
    [[6.85, 1], [7.05, 3.4], [-7.05, 3.4], [-6.85, 1]],
    [[5.3, 3.4], [5.3, 6.6], [3.2, 6.6], [3.2, 3.4]],
    [[-3.2, 3.4], [-3.2, 6.6], [-5.3, 6.6], [-5.3, 3.4]],
    [[3.2, 3.4], [3.2, 4.15], [-3.2, 4.15], [-3.2, 3.4]],
    [[7.05, 3.4], [7.35, 6.6], [6.95, 6.6], [6.95, 3.4]],
    [[-6.95, 3.4], [-6.95, 6.6], [-7.35, 6.6], [-7.05, 3.4]],
  ];
  for (const outline of pieces) kit.add(plate, prism(outline, x - 0.6, x));
  for (const s of [-1, 1]) {
    // it is folded back along the sides, further at the top than at the foot
    const fold = (a: [number, number], b: [number, number]): [number, number][] => [[x - a[0], s * a[1]], [x - b[0], s * b[1]], [x - b[0], s * (b[1] - 0.6)], [x - a[0], s * (a[1] - 0.6)]];
    kit.add(plate, tapered(fold([0, 6.85], [3.4, 7.5]), fold([0, 7.35], [3.6, 8.45]), 1, 6.6));
    kit.add(plate, tapered(fold([3.4, 7.5], [5.6, 8.05]), fold([3.6, 8.45], [8.6, 8.85]), 1, 6.6));
    kit.add(M.grille, box(0.2, 3.4, 1.9, x - 1.6, 5, s * 6.1));
    kit.add(M.light, rod(0.62, 0.5, 'x', x - 0.9, 5, s * 6.12, 18), box(0.6, 1, 0.5, x - 0.9, 6, s * 6.12));
  }
  kit.add(M.grille, box(0.2, 2.6, 6.6, x - 4.4, 5.4, 0));
  kit.add(M.steel, box(4.4, 1.9, 2.4, x - 1.4, 5.35, 0), box(1.1, 1.2, 1.3, x + 1.2, 5.35, 0.25), box(0.5, 0.5, 5, x - 2, 4.9, 0));
  // brake hoses, slung across the plate to hooks near the middle
  for (const [z, y, end] of [[4.1, 5.5, 0.9], [-4.05, 4.8, -1.5]]) {
    const way: [number, number, number][] = [[0.3, y, z], [0.8, y - 1.7, z * 0.97], [0.8, 2.7, z * 0.75], [0.6, 2.1, z * 0.4 + end * 0.4], [0.2, 2.1, end]];
    way.slice(1).forEach(([d, h, a], i) => kit.add(M.steel, bar([x + way[i][0], way[i][1], way[i][2]], [x + d, h, a], 0.23)));
    kit.add(M.bright, box(0.5, 0.7, 0.55, x + 0.25, y + 0.2, z));
  }
}

/** The units on the roof, from the front: where each begins and ends. The tall ones rise in a slope and end in a grille, the low ones have an opening along the side. */
function roof85(kit: Assembly, x: (d: number) => number, tall: [number, number][], low: [number, number, number][]): void {
  const top = crown(S85);
  const plan = (a: number, b: number, half: number): [number, number][] => [[x(a), half], [x(a), -half], [x(b), -half], [x(b), half]];
  for (const [a, b] of tall) {
    const up = Math.sign(b - a); // which way it rises
    kit.add(COOLER, tapered(plan(a, b, 4.6), plan(a + up * 2, b - up * 0.4, 4.4), top - 0.8, top + 0.8));
    kit.add(COOLER, tapered(plan(a + up * 2, b - up * 0.4, 4.4), plan(a + up * 6, b - up * 1, 4), top + 0.8, top + 2.2));
    for (const z of [-4.36, 4.36]) kit.add(M.grille, box(2.6, 1.3, 0.2, x(b - up * 9), top + 0.75, z));
  }
  for (const [a, b, open] of low) {
    kit.add(COOLER, tapered(plan(a, b, 4.6), plan(a + 1, b - 3.6, 4.3), top - 0.8, top + 1.1));
    for (const z of [-4.44, 4.44]) for (let i = 0; i < 3; i++) kit.add(M.grille, box(2.5, 0.85, 0.2, x(open + i * 3.2), top + 0.25, z));
  }
}

export function kiha85(kind: string, livery: Livery): Car {
  const cab = kind !== 'mid';
  const L = kind === 'wide' ? 140.67 : 138.67;
  const x = L / 2;
  const top = crown(S85);
  const white = paint(WHITE85);
  const along = (d: number): number => (cab ? x - d : d - x);
  return buildCar({
    length: L,
    shape: S85,
    roof: paint('#bcb8af'),
    side: (pen) => side85(pen, livery, kind),
    face: cab ? (pen) => (kind === 'wide' ? faceWide85 : faceDoor85)(pen, livery) : undefined,
    front: kind === 'wide' ? WIDE85 : DOOR85,
    end: (pen) => plainEnd(pen, '#8d8880'),
    fit: (kit, nose) => {
      if (cab) roof85(kit, along, [[24, 43.5], [124.5, 106]], [[44, 71, 58.8], [73, 104, 83.8]]);
      else roof85(kit, along, [[11.7, 29], [133.5, 112]], [[62.8, 31.4, 51.2], [110, 72, 96.4]]);

      kit.add(M.dark, box(L - 14, 0.8, 5, 0, 7.2, 0));
      for (const d of cab ? [50, 90] : [52, 90]) kit.add(M.dark, hung(along(d), 17, 0, 12.5, 4.4, 7.2)); // the engines
      const near: Row = [[39.5, 6.7, 3], [68, 5, 4.8], [83, 6, 3.8], [94.5, 8.8, 4]];
      const far: Row = [[42, 11, 4.4], [57, 7, 3.6], [73, 14, 4.2], [96, 6, 3.6]];
      slung(kit, 1, 7, near.map(([d, length, high]) => [along(d + (cab ? length : 0)), length, high] as const));
      slung(kit, -1, 7, far.map(([d, length, high]) => [along(d + (cab ? length : 0)), length, high] as const));
      kit.add(M.light, rod(1.75, 5.4, 'x', along(59.5), 4.4, 6, 18), tank(along(36.5), 5.6, 6.2, 1.9, 4.6), tank(along(66), 6, -6, 1.6, 4.8));

      // plates that close the gap to the next car on the outside, with the stripes across them
      const plates = (end: 1 | -1): void => {
        for (const s of [-1, 1]) {
          const strip = (color: string, y0: number, y1: number): void => void kit.add(paint(color), box(1.2, y1 - y0, 0.25, end * (x + 0.6), (y0 + y1) / 2, s * 9.3));
          strip(BAND85, 12.42, 20);
          strip(livery.body, 11, 12.42);
          strip('#a5abad', 8, 11);
        }
      };
      plates(-1);
      coupler(kit, -x, -1);
      if (!cab) {
        plates(1);
        coupler(kit, x, 1);
        kit.add(M.dark, box(3, 1.8, 1.9, along(8), 23.2, 6.7), box(3, 1.8, 1.9, along(131), 23.2, 6.7));
        return;
      }

      hoodOver(kit, S85, white, L, HOOD85 + 0.3, nose);
      kit.add(M.dark, tapered([[x - 17.2, 7.9], [x - 20.2, 7.9], [x - 20.2, 5.6], [x - 17.2, 5.6]], [[x - 17.4, 7.3], [x - 20, 7.3], [x - 20, 5.6], [x - 17.4, 5.6]], 22, 24.7));
      // an aerial, and a whistle
      kit.add(M.dark, rod(0.72, 2.6, 'y', x - 21.5, top + 1.2, 1.1, 12, 0.55), rod(0.42, 1.5, 'y', x - 15.6, 24.6, -2.7, 10));
      for (const s of [-1, 1]) {
        for (const d of [11.4, 14.6]) kit.add(M.steel, box(0.35, 4.2, 0.35, x - d, 4.6, s * 8.7));
        for (const y of [2.6, 4.4]) kit.add(M.steel, box(3.4, 0.3, 0.5, x - 13, y, s * 8.7));
      }
      if (kind === 'wide') {
        apron85(kit, x - 1.2);
        kit.add(white, box(1.4, 0.67, 5.56, nose(6.9) + 0.2, 6.87, 0));
        for (const s of [-1, 1]) {
          kit.lamp('head', [1.35, 0.85], nose(8.61, 4.3) + 0.1, 8.61, s * 4.3);
          kit.lens('tail', box(0.35, 0.8, 1.25, nose(8.61, 6.1) + 0.05, 8.61, s * 6.1), true);
        }
        return;
      }
      apron85(kit, x - 3.8);
      for (const s of [-1, 1]) {
        kit.lamp('head', [1.5, 0.95], nose(10.67, 4.85) + 0.1, 10.67, s * 4.85);
        kit.lens('tail', box(0.35, 0.8, 1.25, nose(10.67, 6.65) + 0.05, 10.67, s * 6.65), true);
      }
      // the gangway in its hood, and the bellows in front of it
      kit.add(white, ring(rounded(-3.2, 3.2, 7.1, 21.15, 1.2), rounded(-2.8, 2.8, 7.6, 20.7, 0.9), x - 9, x - 2.7));
      kit.add(M.black, ring(rounded(-3.05, 3.05, 7, 21.3, 1.3), rounded(-2.62, 2.62, 7.5, 20.8, 1), x - 2.75, x - 1.8));
    },
  });
}

/** Each of the two engines has a way out at the edge of the roof, on the right. */
export const stacks85 = (kind: string): [number, number, number][] => {
  if (kind === 'mid') return [8, 131].map((d) => [d - 138.67 / 2, 24.3, 6.7]);
  const x = (kind === 'wide' ? 140.67 : 138.67) / 2;
  return [[x - 18.7, 24.9, 6.5]];
};
