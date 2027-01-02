import type { Livery } from '../../../data/trains';
import { type Assembly, box, rod, shade, skin } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import {
  type Car,
  type FacePen,
  GASKET,
  M,
  SASH,
  type Shape,
  type SidePen,
  buildCar,
  coupler,
  crown,
  diamond,
  doorway,
  hung,
  plainEnd,
  prism,
  roofAt,
  singleArm,
  tapered,
} from '../kit';

/** Trains of the city railways: an underground line, two private ones and a tramway by the sea. */

/** Boxes under the floor of one side: where each begins, how long it is and how far down it hangs. */
function slung(kit: Assembly, side: 1 | -1, floor: number, z: number, boxes: readonly (readonly [x: number, length: number, height: number])[]): void {
  for (const [x, length, height] of boxes) kit.add(M.dark, hung(x + length / 2, length, side * z, 3.8, height, floor));
}

// ---------------------------------------------------------------------------
// Tokyo Metro 1000 series, Ginza Line. The front is measured from a photograph
// of set 01 taken square on, the side from one along the train at Ueno.

const S1000: Shape = { half: 8.5, bottom: 5.4, gutter: 19.9, rise: 2.4, flat: 2.8 };
const RED_LEAD = '#9c3a33';

function side1000(pen: SidePen, livery: Livery, cab: boolean): void {
  const L = pen.width;
  const yellow = livery.body;
  const seam = shade(yellow, 0.55);
  const at = (d: number): number => (cab ? L - d : d);
  pen.fill(0, L, 5.4, 19.9, yellow);
  pen.modelling(0.1);
  pen.fill(0, L, 9.7, 10.28, '#e5742c');
  pen.fill(0, L, 10.28, 10.52, '#f5f3ec');
  pen.fill(0, L, 10.52, 10.8, '#2b3f78');

  const doors = cab ? [20.4, 51.4, 82.4] : [21, 52, 83];
  for (const d of doors) {
    doorway(pen, at(d), { half: 4.4, y: [6.35, 18.4], glass: [0.6, 0.75, 11.4, 17.6], frame: '#b9bcba', seam });
    pen.fill(at(d) - 4.4, at(d) + 4.4, 6.1, 6.35, '#b9bcba');
  }
  // one wide window between two doors, part of it to slide
  for (const [a, b] of [[doors[0], doors[1]], [doors[1], doors[2]]]) {
    const c = at((a + b) / 2);
    pen.pane(c - 5.7, c + 5.7, 11.3, 17.75, 0.3, '#aeb2b1', 0.25);
    pen.fill(c + 0.6, c + 0.9, 11.3, 17.75, '#aeb2b1');
  }
  const ends = cab ? [L - 9.8] : [6, L - 10.2];
  for (const x of ends) pen.pane(cab ? L - x - 4 : x, cab ? L - x : x + 4.2, 11.3, 17.75, 0.3, '#aeb2b1', 0.25);
  if (cab) {
    pen.seam(at(8.7), at(4.5), 6.5, 18.45, seam, 0.18);
    pen.pane(at(8), at(5.4), 12.5, 17.5, 0.25, '#aeb2b1');
    for (const d of [9, 4.2]) pen.fill(at(d) - 0.09, at(d) + 0.09, 8, 15, '#c5c8c6');
    pen.fill(at(13.6), at(12), 16.3, 18, '#2b62a8');
    pen.text('M', at(12.8), 17.15, 1.2, '#f0f3f4');
  }
  pen.round(L / 2 - 14.6, L / 2 - 10.8, 18.6, 19.5, 0.12, '#1e2224');
  pen.text(`${cab ? '1' : '12'}${livery.number}`, L / 2 + 16, 8, 1, '#5e5a45');
}

function face1000(pen: FacePen, livery: Livery): void {
  const yellow = livery.body;
  const seam = shade(yellow, 0.5);
  pen.fill(-8.6, 8.6, 5.4, pen.high, yellow);
  pen.modelling(0.1);
  // the roof's red comes down to the glass
  pen.poly([[-8.6, 19.8], [-5, 20.35], [0, 20.65], [5, 20.35], [8.6, 19.8], [8.6, 23], [-8.6, 23]], RED_LEAD);
  pen.poly([[-8.6, 10.7], [8.6, 10.7], [8.6, 19.75], [5, 20.3], [0, 20.6], [-5, 20.3], [-8.6, 19.75]], '#1c2024');
  for (const pane of [[[-8.3, 11.6], [-5.5, 11.6], [-5.5, 20], [-8.3, 19.65]], [[-4.6, 12], [-0.6, 12], [-0.6, 20.25], [-4.6, 20.1]], [[0.55, 11.7], [7.9, 11.7], [7.9, 19.6], [0.55, 20.3]]] as const) {
    pen.poly(pane, '#38454b');
    pen.seenThrough(pane, 1);
  }
  pen.fill(-7.6, -5.75, 18.5, 20, '#0d1316');
  pen.text(livery.run ?? '', -6.68, 19.3, 1.05, '#eef3f0', 1.6);
  pen.fill(1.55, 5.65, 18.55, 20.05, '#0d1316');
  pen.text(livery.blind ?? '', 3.6, 19.45, 0.95, '#eef3f0', 3.6);
  pen.fill(2.7, 4.5, 18.72, 18.84, '#eef3f0');
  pen.backlit(-7.6, -5.75, 18.5, 20);
  pen.backlit(1.55, 5.65, 18.55, 20.05);
  pen.fill(-8.6, 8.6, 10.52, 10.8, '#2b3f78');
  pen.fill(-8.6, 8.6, 10.28, 10.52, '#f5f3ec');
  pen.fill(-8.6, 8.6, 9.7, 10.28, '#e5742c');
  // the way out in an emergency, left of the middle
  for (const a of [-5, 0.1]) pen.line([[a, 20.3], [a, 10.7]], 0.14, '#0b0d0e');
  pen.line([[-5, 10.7], [-5, 6.75], [0.1, 6.75], [0.1, 10.7]], 0.14, seam);
  pen.text(`1${livery.number}`, -2.45, 8.4, 1.15, '#4f4a33');
}

export function metro1000(kind: string, livery: Livery): Car {
  const cab = kind === 'cab';
  const L = cab ? 105.4 : 104;
  const top = crown(S1000);
  const grey = paint('#a9adab');
  return buildCar({
    length: L,
    shape: S1000,
    roof: paint(RED_LEAD),
    side: (pen) => side1000(pen, livery, cab),
    face: cab ? (pen) => face1000(pen, livery) : undefined,
    front: { knee: 10.7, lean: 0.8, bow: 1.3, flat: 2.6, brow: 20.4, over: 1.4 },
    end: (pen) => plainEnd(pen, livery.body),
    fit: (kit, nose) => {
      // flat coolers let into the roof, one over each half of the car
      for (const x of cab ? [-28, 18] : [-26, 26]) {
        kit.add(M.light, box(17, 0.8, 9.4, x, top - 0.1, 0));
        for (const dx of [-4.4, 4.4]) kit.add(M.grille, rod(2.1, 0.1, 'y', x + dx, top + 0.34, 0, 18));
      }
      kit.add(M.dark, box(L - 10, 0.7, 5, 0, 6.2, 0));
      slung(kit, 1, 6.3, 4.6, cab ? [[-22, 9, 3.4], [-11, 12, 3.8], [3, 8, 3.2], [13, 9, 3.6]] : [[-22, 14, 3.8], [-6, 9, 3.4], [5, 16, 3.8]]);
      slung(kit, -1, 6.3, 4.6, cab ? [[-23, 13, 3.8], [-8, 8, 3.2], [2, 13, 3.8], [17, 6, 3.2]] : [[-21, 8, 3.4], [-11, 15, 3.8], [6, 9, 3.2], [16, 6, 3.4]]);
      coupler(kit, -L / 2, -1, 4.3);
      if (!cab) {
        coupler(kit, L / 2, 1, 4.3);
        return;
      }
      const x = nose(6);
      // ribbed bars across the corners keep two trains from climbing each other
      for (const s of [-1, 1]) {
        for (const y of [5.55, 5.88, 6.2]) kit.add(grey, box(1.8, 0.24, 4.2, x - 0.3 - Math.abs(y - 6) * 0.2, y, s * 5.8));
        kit.add(M.dark, box(0.7, 3.4, 1, x - 2.6, 4, s * 3.8), box(1.2, 2.1, 2, x - 2.2, 2.2, s * 5.6));
      }
      kit.add(grey, box(1, 1, 7.6, x - 1, 5.8, 0));
      kit.add(M.light, box(1.4, 2, 2.9, x + 0.1, 4.3, 0), box(0.8, 0.8, 1.1, x + 1.1, 4.3, 0.25));
      kit.add(M.dark, box(0.9, 0.6, 8, x - 2.4, 2.4, 0));
      // two lamps in one housing on the brow, as on the yellow cars of 1927
      const lamps = nose(21.6);
      kit.add(paint(RED_LEAD), box(3.2, 2.1, 4.3, lamps - 0.9, 22, 0));
      for (const z of [-1, 1]) {
        kit.add(M.bright, rod(0.88, 0.3, 'x', lamps + 0.75, 22, z, 22));
        kit.lamp('head', 0.72, lamps + 0.85, 22, z);
      }
      for (const z of [-6.8, 6.8]) {
        kit.add(paint(livery.body), rod(0.6, 1, 'x', nose(8.4, z) + 0.3, 8.4, z, 18));
        kit.lamp('tail', 0.42, nose(8.4, z) + 0.75, 8.4, z);
      }
    },
  });
}

// ---------------------------------------------------------------------------
// Enoshima Electric Railway 300 type, set 305: two bodies that share the bogie
// between them. Side and front from photographs taken at the Gokurakuji depot,
// widths and heights from the table of dimensions.

const S300: Shape = { half: 8, bottom: 5.85, gutter: 19.6, rise: 3.1, flat: 2.4 };
const EER_GREEN = '#2c8a52';
const EER_CREAM = '#ecd08a';
const EER_LETTERS = '#f4ecd2';

function side300(pen: SidePen, number: number): void {
  const L = pen.width;
  const seam = shade(EER_GREEN, 0.5);
  pen.fill(0, L, 5.85, 19.6, EER_CREAM);
  pen.fill(0, L, 5.85, 11.45, EER_GREEN);
  pen.fill(0, L, 19.3, 19.6, EER_GREEN);
  pen.modelling(0.1);

  for (const [c, half] of [[23.1, 2.95], [59.4, 2.95]]) {
    pen.round(c - half - 0.35, c + half + 0.35, 6.9, 19.3, 1.1, shade(EER_CREAM, 0.72));
    pen.round(c - half, c + half, 6.9, 19, 0.8, EER_CREAM);
    pen.fill(c - half - 0.35, c + half + 0.35, 6.9, 11.45, EER_GREEN);
    pen.seam(c - half, c + half, 6.9, 11.45, seam);
    pen.pane(c - 2.15, c + 2.15, 12.8, 18.6, 0.85, '#efe7cf', 0.25);
  }
  // bus windows: a fixed pane held in rubber above one that goes up
  for (const x of [2, 7.9, 27.4, 33.2, 38.9, 44.6, 63.6]) {
    pen.pane(x, x + 4.95, 16.5, 18.75, 0.65, GASKET, 0.2);
    pen.pane(x, x + 4.95, 12.35, 16.05, 0.15, SASH, 0.28);
  }
  for (const x of [13.6, 50.3]) pen.pane(x, x + 4.8, 12.35, 18.75, 0.65, GASKET, 0.2); // where the doors slide in
  for (const [a, b] of [[0.8, 19.4], [26.6, 55.6], [62.9, 69.4]]) pen.fill(a, b, 13.62, 13.76, '#8f8a78'); // a bar to keep arms in
  pen.round(L - 6.2, L - 3.4, 6.9, 19.3, 0.9, shade(EER_CREAM, 0.62));
  pen.fill(L - 6.2, L - 3.4, 6.9, 11.45, shade(EER_GREEN, 0.75));
  pen.pane(L - 5.7, L - 3.9, 12.6, 18.7, 0.3);
  pen.fill(L - 6.8, L - 6.65, 10.6, 15, '#8f8a78');
  pen.text('EER', 36.6, 9.4, 1.25, EER_LETTERS);
  pen.text(String(number), 5.9, 9.4, 1.05, EER_LETTERS);
}

function face300(pen: FacePen, livery: Livery, number: number): void {
  pen.fill(-8.1, 8.1, 5.85, pen.high, EER_CREAM);
  pen.fill(-8.1, 8.1, 5.85, 11.45, EER_GREEN);
  pen.fill(-8.1, 8.1, 19.3, pen.high, EER_GREEN);
  pen.modelling(0.1);
  // three windows, the middle one the widest
  for (const [a, b] of [[-7.15, -3.5], [-3.1, 3.1], [3.5, 7.15]]) {
    pen.fill(a, b, 12.1, 18.2, shade(EER_CREAM, 0.6));
    pen.fill(a + 0.12, b - 0.12, 12.2, 18.1, '#d3d6d2');
    pen.pane(a + 0.42, b - 0.42, 12.75, 17.95, 0.1, SASH, 0);
  }
  // the board with the ends of the line on it
  pen.fill(-2.65, 2.65, 10.1, 11.55, '#f7f4e8');
  pen.fill(-2.65, 2.65, 10.1, 10.45, '#31509a');
  pen.text(livery.blind ?? '', 0, 11, 0.85, '#27405f', 4.8);
  pen.text(String(number), 0, 8.75, 1.15, EER_LETTERS);
}

export function enoden300(kind: string, livery: Livery): Car {
  const L = 76;
  const top = crown(S300);
  const number = kind === 'pan' ? livery.number! : livery.number! + 50;
  const green = paint(EER_GREEN);
  const canvas = paint('#76695d');
  return buildCar({
    length: L,
    shape: S300,
    roof: green,
    side: (pen) => side300(pen, number),
    face: (pen) => face300(pen, livery, number),
    front: { knee: 12, lean: 0.5, bow: 3.4, flat: 2.7, brow: 19.8, over: 4.5 },
    end: (pen) => plainEnd(pen, EER_GREEN),
    fit: (kit, nose) => {
      const x = L / 2;
      // canvas on top of the roof, down to where the green begins
      const line = Array.from({ length: 13 }, (_, i): [number, number] => {
        const z = 5.6 * Math.cos((Math.PI * i) / 12);
        return [z, roofAt(S300, z) + 0.12];
      });
      kit.add(canvas, skin(line, () => 0.2 - x, (z) => x - 6 - Math.abs(z) * 0.25));
      const dusty = paint('#ab9a8b');
      kit.add(dusty, box(16.6, 2.5, 8.6, -2, top + 1.05, 0), box(11, 1.6, 7.6, -16.4, top + 0.65, 0));
      for (const z of [-4.35, 4.35]) kit.add(M.grille, box(7, 1.1, 0.12, -3.5, top + 1.1, z), box(2, 1.1, 0.12, 3.6, top + 1.1, z));
      if (kind === 'pan') {
        diamond(kit, 21.5, top, 6.4);
        kit.add(M.light, rod(0.95, 1.5, 'y', 30.6, top + 0.4, -2.2, 14));
      } else kit.add(dusty, box(5, 0.9, 5, 12, top + 0.35, 0));

      kit.add(M.dark, box(L - 8, 0.8, 5, -1, 6.3, 0));
      for (const s of [-1, 1] as const) {
        const grey = paint('#c3c6c1');
        kit.add(grey, hung(-28.6, 4, s * 5.6, 3, 4.2, 6.4), hung(-22.4, 5.6, s * 5.6, 3, 4.5, 6.4), hung(-18.4, 1.6, s * 5.6, 3, 4.5, 6.4));
        kit.add(M.dark, hung(-13.6, 5, s * 5.4, 3, 4, 6.4), hung(-2, 9, s * 5.4, 3.4, 3.4, 6.4));
        // steps to the cab, and irons to climb up by
        kit.add(M.bright, box(0.3, 3.2, 0.3, x - 6.1, 4.4, s * 7.4), box(0.3, 3.2, 0.3, x - 3.6, 4.4, s * 7.4), box(2.8, 0.3, 0.6, x - 4.85, 2.9, s * 7.4));
        for (const y of [9.4, 12, 14.6, 17.2]) kit.add(M.steel, box(0.9, 0.22, 0.22, nose(y, 7.95) - 0.6, y, s * 8.25));
      }
      kit.add(M.bellows, box(1.1, 12.2, 6.6, -x - 1.85, 13.9, 0));

      for (const s of [-1, 1]) {
        const z = s * 5.2;
        kit.add(M.light, rod(0.82, 1.1, 'x', nose(9.2, z) + 0.3, 9.2, z, 22));
        kit.lamp('head', 0.64, nose(9.2, z) + 0.75, 9.2, z);
        kit.add(green, box(0.5, 0.95, 1.2, nose(7.7, z) + 0.1, 7.7, z));
        kit.lamp('tail', [0.85, 0.52], nose(7.7, z) + 0.3, 7.7, z);
        // the irons that carry the guard bar
        kit.add(M.light, box(1.4, 2, 1.6, nose(5.9, z) - 0.9, 4.9, s * 4.7), box(1.1, 1.4, 1.1, nose(5.9, z) - 0.9, 3.2, s * 4.6));
      }
      kit.add(M.light, box(0.8, 0.7, 10.2, x - 1.3, 2.1, 0), rod(0.6, 2.8, 'z', x + 1, 1, 0, 14));
      kit.add(M.steel, box(4.4, 2.3, 2.4, x + 0.6, 3.2, 0), box(1.1, 1.2, 1.1, x + 3, 3.3, 0.3));
      kit.add(M.dark, box(4, 0.5, 3, x + 0.4, 1.9, 0));
    },
  });
}

// ---------------------------------------------------------------------------
// Hankyu 1000 series. The front is measured from photographs of sets 1004 and
// 1014, the side from the long view of 1014 near Sonoda.

const S1000H: Shape = { half: 9.23, bottom: 6, gutter: 21.7, rise: 3, flat: 2 };
const HANKYU_IVORY = '#f0e7d3';
const CHROME = '#e2e5e6';

function sideHankyu(pen: SidePen, livery: Livery, cab: boolean): void {
  const L = pen.width;
  const maroon = livery.body;
  const seam = shade(maroon, 0.55);
  const gold = '#d9c489';
  pen.fill(0, L, 6, 21.7, maroon);
  pen.modelling(0.12);
  const doors = cab ? [22.9, 60.8, 98.6] : [L / 2 - 38, L / 2, L / 2 + 38];
  for (const c of doors) {
    doorway(pen, c, { half: 4.33, y: [7, 19.9], glass: [0.7, 0.8, 12.8, 18.8], frame: gold, r: 0.3, seam });
    pen.fill(c - 4.33, c + 4.33, 6.7, 7, SASH);
  }
  /** Panes side by side in one bright frame. */
  const window = (a: number, b: number, posts: number[]): void => {
    pen.pane(a, b, 12.8, 18.85, 0.45, CHROME, 0.42);
    for (const x of posts) pen.fill(x - 0.25, x + 0.25, 12.8, 18.85, CHROME);
  };
  for (const c of [(doors[0] + doors[1]) / 2, (doors[1] + doors[2]) / 2]) window(c - 9.4, c + 9.4, [c - 3.5, c + 3.5]);
  window(1.5, 13, [7]);
  if (cab) {
    window(107.7, 110.7, []);
    pen.seam(L - 10, L - 6, 7.1, 19.7, seam, 0.18);
    pen.pane(L - 9.2, L - 6.8, 13.2, 19.1, 0.3, gold);
    for (const x of [L - 10.6, L - 5.4]) pen.fill(x - 0.12, x + 0.12, 7.6, x > L - 8 ? 18.4 : 16, CHROME);
  } else window(L - 13, L - 1.5, [L - 7]);
  pen.round(doors[1] + 7.4, doors[1] + 10.9, 19.6, 20.7, 0.12, '#1e2224');
  pen.text(String(cab ? livery.number : livery.number! + 500), doors[1] - 19, 9.6, 1.05, gold);
}

function faceHankyu(pen: FacePen, livery: Livery): void {
  const maroon = livery.body;
  const seam = shade(maroon, 0.55);
  pen.fill(-9.3, 9.3, 6, pen.high, HANKYU_IVORY);
  pen.fill(-9.3, 9.3, 6, 21.35, maroon);
  // the maroon goes up round both windows, the ivory comes down between them
  for (const s of [-1, 1]) {
    pen.poly([[s * 9.4, 21.2], [s * 9.4, 21.9], [s * 8.4, 22.5], [s * 6.5, 22.75], [s * 4, 22.98], [s * 3.4, 22.8], [s * 2.95, 22.2], [s * 2.8, 21.2]], maroon);
  }
  pen.round(-2.85, 2.85, 21, 23.4, 0.6, HANKYU_IVORY);
  pen.modelling(0.1);
  for (const s of [-1, 1]) {
    const box = (a: number, b: number, low: number, inner: number, outer: number): [number, number][] => {
      const [r, k] = [0.7, 0.3];
      return [[a + r, low], [b - r, low], [b - r * k, low + r * k], [b, low + r], [b, outer - 1], [b - 0.35, outer - 0.35], [b - 1.1, outer], [a + r, inner], [a + r * k, inner - r * k], [a, inner - r], [a, low + r], [a + r * k, low + r * k]].map(([x, y]): [number, number] => [s * x, y]);
    };
    pen.poly(box(3.05, 8.65, 13.05, 22.62, 22.2), CHROME);
    pen.poly(box(3.45, 8.25, 13.45, 22.22, 21.8), '#262c2e');
    pen.poly(box(3.9, 7.9, 14, 19.6, 19.6), '#3c484c');
    pen.seenThrough(box(3.9, 7.9, 14, 19.6, 19.6), 1);
    const left = Math.min(s * 3.75, s * 8.1);
    pen.fill(left + 0.15, left + 4.2, 20, 21.6, s < 0 ? '#565f60' : '#c23a34');
    pen.text((s < 0 ? livery.blind : livery.run) ?? '', left + 2.18, 20.8, 1.15, '#f4f4ee', 3.7);
    pen.backlit(left + 0.15, left + 4.2, 20, 21.6);
    pen.fill(Math.min(s * 3.6, s * 8), Math.max(s * 3.6, s * 8), 12.28, 12.46, CHROME); // hand rail
    pen.fill(Math.min(s * 3.1, s * 8.3), Math.max(s * 3.1, s * 8.3), 6.85, 7.2, CHROME); // step
    pen.round(Math.min(s * 4, s * 7.85), Math.max(s * 4, s * 7.85), 8.85, 10.5, 0.45, shade(maroon, 0.5));
    pen.round(Math.min(s * 4.15, s * 7.55), Math.max(s * 4.15, s * 7.55), 9.05, 10.3, 0.35, CHROME);
    pen.round(Math.min(s * 4.45, s * 7.3), Math.max(s * 4.45, s * 7.3), 9.3, 10.05, 0.2, '#4b5254');
  }
  // the door in the middle, and the lamps over it
  pen.seam(-2.5, 2.5, 7.75, 20.75, seam, 0.18);
  pen.round(-2.08, 2.08, 12.4, 19.85, 0.75, CHROME);
  pen.pane(-1.7, 1.7, 12.78, 19.47, 0.5, GASKET, 0);
  pen.fill(2.02, 2.4, 11.7, 12.7, CHROME);
  pen.round(-2.05, 2.05, 21.85, 23.7, 0.25, '#40474a');
  pen.round(-1.85, 1.85, 22, 23.5, 0.2, '#e9ecec');
  pen.text(String(livery.number), -5.85, 11.45, 1.15, CHROME);
}

/** The plate below the front, open in the middle for the coupler, and its two cheeks. */
function skirtPlate(kit: Assembly, color: string, x: number, { wide, foot, gap, low, sill, top, knee = low + (top - low) * 0.42 }: { wide: number; foot: number; gap: number; low: number; sill: number; top: number; knee?: number }): void {
  const paintwork = paint(color);
  /** A flat piece of it, given for the right half, and the same on the left. */
  const pieces = (right: [number, number][]): void => {
    const left = right.map(([z, y]): [number, number] => [-z, y]).reverse();
    kit.add(paintwork, prism(right, x - 1.1, x), prism(left, x - 1.1, x));
  };
  pieces([[gap, low], [foot, low], [wide - 0.25, knee], [wide, top], [gap, top]]);
  pieces([[gap - 0.9, sill], [gap, sill], [gap, sill + 0.9]]);
  kit.add(paintwork, box(1.1, sill - low, gap * 2, x - 0.55, (sill + low) / 2, 0));
  kit.add(M.grille, box(0.3, top - low, gap * 2 + 3, x - 5, (top + low) / 2 + 0.4, 0)); // darkness behind the coupler
  for (const s of [-1, 1]) {
    const cheek = (z: number, back: number): [number, number][] => [[x - 1.1, s * z], [x - 1.1, s * (z - 0.6)], [x - back, s * (z - 0.6)], [x - back, s * z]];
    kit.add(paintwork, tapered(cheek(wide - 0.3, 5.4), cheek(wide, 7.2), knee, top));
  }
}

export function hankyu1000(kind: string, livery: Livery): Car {
  const cab = kind === 'cab';
  const L = cab ? 123.5 : 123.2;
  const top = crown(S1000H);
  const ivory = paint(HANKYU_IVORY);
  return buildCar({
    length: L,
    shape: S1000H,
    roof: ivory,
    side: (pen) => sideHankyu(pen, livery, cab),
    face: cab ? (pen) => faceHankyu(pen, livery) : undefined,
    front: { knee: 12, lean: 1.2, bow: 1.3, flat: 3.2, brow: 22.4, over: 1.6 },
    end: (pen) => plainEnd(pen, livery.body),
    fit: (kit, nose) => {
      const x = L / 2;
      // the ivory stops at the shoulder: the flat of the roof is grey
      const line = Array.from({ length: 13 }, (_, i): [number, number] => {
        const z = 6.6 * Math.cos((Math.PI * i) / 12);
        return [z, roofAt(S1000H, z) + 0.1];
      });
      kit.add(M.roof, skin(line, () => 0.2 - x, () => x - (cab ? 9 : 0.2)));
      for (const mid of cab ? [-27, 14] : [-20.5, 20.5]) {
        kit.add(M.light, box(15, 1.9, 10.6, mid + 11, top + 0.7, 0), box(13.6, 0.6, 9.2, mid + 11, top + 1.9, 0));
        kit.add(M.roof, box(22, 1.7, 10.2, mid - 7.6, top + 0.6, 0));
        for (const z of [-5.16, 5.16]) for (let i = 0; i < 4; i++) kit.add(M.grille, box(3.6, 0.8, 0.12, mid - 15 + i * 5, top + 0.75, z));
      }
      if (kind === 'power') {
        singleArm(kit, 48, top, -1);
        singleArm(kit, -48, top, 1);
      }
      kit.add(M.dark, box(L - 12, 0.8, 5, 0, 6.9, 0));
      slung(kit, 1, 7, 5.2, cab ? [[-31, 12, 4.4], [-16, 8, 4], [-5, 15, 5], [13, 11, 4.4]] : [[-33, 19, 5], [-11, 9, 4.2], [1, 13, 4.8], [17, 14, 4.4]]);
      slung(kit, -1, 7, 5.2, cab ? [[-32, 9, 4.2], [-20, 14, 4.8], [-3, 9, 4.2], [9, 15, 4.8]] : [[-32, 11, 4.4], [-18, 16, 5], [1, 10, 4.2], [14, 17, 4.8]]);
      coupler(kit, -x, -1);
      if (!cab) {
        coupler(kit, x, 1);
        return;
      }
      skirtPlate(kit, '#d3d5d4', x - 0.5, { wide: 9, foot: 7.4, gap: 4.4, low: 1.1, sill: 2.2, top: 6 });
      kit.add(M.steel, box(5, 2.3, 2.3, x - 1.6, 5, 0), box(1, 1.3, 1.2, x + 1.2, 5, 0.25));
      kit.add(M.dark, box(1, 2.6, 1.1, x - 2.4, 4.6, 3.6), box(1, 2.6, 1.1, x - 2.4, 4.6, -3.6), box(0.6, 0.4, 7, x - 2.2, 3.4, 0));
      for (const z of [-1.05, 1.05]) kit.lamp('head', [1.35, 0.85], nose(22.75, z) + 0.05, 22.75, z);
      for (const s of [-1, 1]) kit.lens('tail', box(0.3, 0.5, 1.25, nose(9.68, s * 6.55), 9.68, s * 6.55), true);
      kit.add(M.light, rod(0.5, 2.2, 'y', x - 9.4, top + 1, 1.5, 10));
    },
  });
}

// ---------------------------------------------------------------------------
// Keikyu 2100 series. The front is measured from a photograph of set 2133 that
// is nearly square on, the side from one of set 2109 at Hemi.

const S2100: Shape = { half: 9.27, bottom: 6.3, gutter: 21, rise: 3.3, flat: 2.4, tuck: 0.3 };
const KEIKYU_IVORY = '#f3ebd6';

/** Heights that run through the whole side: the ivory field, the windows, the doors. */
const FIELD_2100 = [11.5, 20.05] as const;
const PANE_2100 = [12.65, 18.9] as const;

function sideKeikyu(pen: SidePen, livery: Livery, cab: boolean): void {
  const L = pen.width;
  const red = livery.body;
  const wall = livery.id === 'keikyu' ? KEIKYU_IVORY : red;
  const at = (d: number): number => L - d;
  pen.fill(0, L, 6.3, 24, red);
  if (cab) {
    pen.round(-3, at(9.7), ...FIELD_2100, 0.8, wall);
  } else pen.fill(0, L, ...FIELD_2100, wall);
  pen.modelling(0.1);

  const door = (d: number): void => {
    doorway(pen, at(d), { half: 4.05, y: [7.65, 19.75], glass: [1.05, 0.95, 12.65, 18.8], r: 0.3, frame: shade(wall, 0.72), seam: shade(red, 0.55) });
    pen.fill(at(d) - 4.05, at(d) + 4.05, 7.4, 7.65, SASH);
  };
  /** One long strip of dark glass, the joints between its panes hardly to be seen. */
  const strip = (from: number, to: number, panes: number): void => {
    pen.pane(at(to), at(from), ...PANE_2100, 0.15, GASKET, 0.12);
    for (let i = 1; i < panes; i++) {
      const x = at(from + ((to - from) * i) / panes);
      pen.fill(x - 0.09, x + 0.09, ...PANE_2100, '#4a5458');
    }
  };
  if (cab) {
    const seam = shade(red, 0.55);
    pen.seam(at(8.1), at(4.1), 7.8, 19.3, seam, 0.18);
    pen.pane(at(7.2), at(4.9), 13, 18.4, 0.25, SASH, 0.18);
    for (const d of [3.7, 8.6]) pen.fill(at(d) - 0.1, at(d) + 0.1, 8.6, 15.4, SASH);
    strip(10.9, 13.5, 1);
    door(21.4);
    strip(32.3, 86.3, 5);
    door(95.5);
    strip(106.2, 113.6, 1);
  } else {
    strip(4.2, 11.6, 1);
    door(22.3);
    strip(31.5, L - 31.5, 5);
    door(L - 22.3);
    strip(L - 11.6, L - 4.2, 1);
  }
  const sign = cab ? 81.6 : L / 2 + 22;
  pen.round(at(sign + 2.1), at(sign - 2.1), 20.35, 21.25, 0.1, '#2a2e30');
  pen.text(String(livery.number! + (cab ? 0 : 1)), at(42), 9, 0.95, shade(red, 0.62));
}

/** The number on the cover below the windscreen, cut out in slits. */
function slitNumber(pen: FacePen, x: number, y: number): void {
  const on = (u: number, v: number): [number, number] => [x + u + v * 0.42, y + v];
  const ink = '#23211f';
  pen.line([on(0.1, 1.3), on(0.2, 1.52), on(0.45, 1.62), on(0.95, 1.62), on(1.2, 1.45), on(1.15, 1.15), on(0.1, 0.35), on(0.05, 0.2), on(1.3, 0.2)], 0.34, ink);
  pen.line([on(2, 0), on(2, 1.8)], 0.42, ink);
  for (const u of [2.95, 4.6]) {
    pen.line([on(u + 0.35, 0.18), on(u, 0.5), on(u, 1.3), on(u + 0.35, 1.62), on(u + 0.9, 1.62), on(u + 1.2, 1.3), on(u + 1.2, 0.5), on(u + 0.9, 0.18), on(u + 0.35, 0.18)], 0.36, ink);
  }
  for (const v of [0.5, 0.92, 1.34]) pen.fill(x - 0.3, x + 6.7, y + v - 0.08, y + v + 0.08, KEIKYU_IVORY);
}

function faceKeikyu(pen: FacePen, livery: Livery): void {
  const red = livery.body;
  const seam = shade(red, 0.5);
  pen.fill(-9.4, 9.4, 6.3, pen.high, red);
  pen.modelling(0.1);
  const arch = (half: number, foot: number, dy: number): [number, number][] => {
    const right: [number, number][] = [[half, foot], [half, 19.6], [half - 0.12, 20.6], [half - 0.45, 21.35], [half - 1.05, 21.98], [half - 2.5, 22.58], [half - 4.8, 23.05], [0, 23.32]].map(([z, y]): [number, number] => [z, y > 19 ? y - dy : y]);
    return [...right, ...right.slice(0, -1).reverse().map(([z, y]): [number, number] => [-z, y])];
  };
  pen.poly(arch(9, 13.4, 0), '#23282a');
  const glass = '#5f6f73';
  // the emergency door on one side has a pane of its own
  pen.poly(arch(8.15, 13.9, 0.45).filter(([z]) => z >= 0).concat([[-2.3, 22.82], [-2.3, 13.9]]), glass);
  pen.poly([[-3.35, 13.9], [-3.35, 22.72], ...arch(7.95, 13.9, 0.45).filter(([z]) => z < -3.4)], glass);

  const sign = (a: number, b: number, color: string, text: string | undefined, ink: string): void => {
    pen.fill(a, b, 20.7, 22, color);
    pen.text(text ?? '', (a + b) / 2, 21.35, 1.12, ink, b - a - 0.2);
    pen.backlit(a, b, 20.7, 22);
  };
  sign(-5.85, -3.6, '#7f93a0', livery.run, '#f0a05c');
  sign(-2.1, -0.2, '#2f8f63', '快特', '#f7f7ef');
  sign(1.15, 5.65, '#22282b', livery.blind, '#f4f4ee');
  for (const s of [-1, 1]) pen.round(Math.min(s * 6.5, s * 7.8), Math.max(s * 6.5, s * 7.8), 20.65, 21.7, 0.2, '#c9cdcb');

  // the ivory cover of the wipers, with the numbers
  pen.round(-8.95, 8.95, 10.88, 14.4, 0.85, KEIKYU_IVORY);
  pen.fill(-9, 9, 13.4, 14.6, '#23282a');
  pen.poly(arch(8.15, 13.9, 0.45).filter(([z]) => z >= 0).concat([[-2.3, 22.82], [-2.3, 13.9]]).map(([z, y]): [number, number] => [z, Math.min(y, 15)]), glass);
  pen.fill(-7.95, -3.35, 13.9, 15, glass);
  pen.seenThrough([[-2.3, 13.95], [8.1, 13.95], [8.1, 20.6], [-2.3, 20.6]], 0.98);
  pen.seenThrough([[-7.9, 13.95], [-3.35, 13.95], [-3.35, 20.6], [-7.9, 20.6]], 0.98);
  slitNumber(pen, 1.5, 11.42);
  pen.text(String(livery.number! % 100).padStart(2, '0'), -4, 11.75, 1.15, '#23211f');
  for (const a of [-8.2, -2.75]) pen.fill(a - 0.05, a + 0.05, 10.88, 13.4, shade(KEIKYU_IVORY, 0.55));
  pen.quiet(-8.4, 8.4, 11.1, 13.3);
  pen.line([[-8.2, 10.88], [-8.2, 7.5], [-2.75, 7.5], [-2.75, 10.88]], 0.16, seam);

  for (const s of [-1, 1]) {
    const span = (a: number, b: number): [number, number] => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
    pen.round(...span(3.95, 7.65), 7.9, 9.75, 0.92, shade(red, 0.78));
    pen.round(...span(4.2, 7.4), 8.15, 9.5, 0.67, '#25292b');
    pen.fill(...span(6.3, 6.85), 8.4, 9.25, '#d9dbd6');
    pen.fill(...span(4.5, 5.9), 8.4, 9.25, '#4b2a28');
  }
  pen.round(-2.2, 2.2, 5.6, 7, 0.4, '#3b3733'); // cut out over the coupler
}

export function keikyu2100(kind: string, livery: Livery): Car {
  const cab = kind === 'cab';
  const L = cab ? 117.8 : 116.67;
  const x = L / 2;
  const top = crown(S2100);
  const red = paint(livery.body);
  const white = paint('#d9dbd6');
  return buildCar({
    length: L,
    shape: S2100,
    roof: red,
    side: (pen) => sideKeikyu(pen, livery, cab),
    face: cab ? (pen) => faceKeikyu(pen, livery) : undefined,
    front: { knee: 13.4, lean: 2.1, bow: 1.7, flat: 2.6, brow: 22.6, over: 2.2 },
    end: (pen) => plainEnd(pen, livery.body),
    fit: (kit, nose) => {
      const line = Array.from({ length: 17 }, (_, i): [number, number] => {
        const z = 8.6 * Math.cos((Math.PI * i) / 16);
        return [z, roofAt(S2100, z) + 0.1];
      });
      kit.add(M.roof, skin(line, () => 0.2 - x, () => x - (cab ? 7 : 0.2)));

      // one broad cooler, arched like the roof, with a white cover at either end
      const mid = cab ? x - 56.4 : 0;
      const section = (half: number, high: number): [number, number][] => [
        [half, roofAt(S2100, half) - 0.5],
        ...Array.from({ length: 9 }, (_, i): [number, number] => {
          const z = half * Math.cos((Math.PI * i) / 8);
          return [z, high - (high - 24) * Math.abs(z / half) ** 2.2];
        }),
        [-half, roofAt(S2100, half) - 0.5],
      ];
      kit.add(M.roof, prism(section(8, 26.8), mid - 10.6, mid + 10.6));
      for (const e of [-1, 1]) {
        kit.add(white, prism(section(8.05, 26.88), Math.min(mid + e * 10.6, mid + e * 11.6), Math.max(mid + e * 10.6, mid + e * 11.6)));
        const plan = (reach: number, half: number): [number, number][] => [[mid + e * 11.5, half], [mid + e * reach, half * 0.92], [mid + e * reach, -half * 0.92], [mid + e * 11.5, -half]];
        kit.add(white, tapered(plan(13.8, 7.9), plan(12.6, 7.7), roofAt(S2100, 7.8) - 0.2, 24.6), tapered(plan(12.6, 7.7), plan(11.7, 4.4), 24.6, 26.4));
      }
      for (const z of [-7.85, 7.85]) {
        kit.add(M.light, box(33, 0.9, 1, mid - 8, roofAt(S2100, 7.85) + 0.2, z));
        for (let i = 0; i < 3; i++) kit.add(M.grille, box(4.4, 0.7, 0.3, mid + 6 - i * 6, 24.15, z * 1.01));
      }
      if (kind === 'pan') {
        singleArm(kit, 42, top, -1);
        singleArm(kit, -42, top, 1);
      }

      kit.add(M.dark, box(L - 12, 0.8, 5, 0, 7, 0));
      slung(kit, 1, 7, 5.2, cab ? [[-29, 8, 4.4], [-16, 13, 4.6], [0, 6, 4.2], [8, 14, 5]] : [[-31, 15, 5], [-12, 8, 4.2], [2, 16, 4.6], [22, 9, 4.4]]);
      slung(kit, -1, 7, 5.2, cab ? [[-30, 14, 4.8], [-12, 9, 4.2], [2, 15, 5], [20, 6, 4]] : [[-32, 9, 4.4], [-19, 16, 4.8], [1, 9, 4.2], [14, 15, 5]]);
      // brackets that take the pull of the bogies
      for (const at of cab ? [x - 23, 21.8 - x] : [x - 21.8, 21.8 - x]) {
        for (const s of [-1, 1]) {
          const plan = (length: number): [number, number][] => [[at + length, s * 9], [at + length, s * 8.2], [at - length, s * 8.2], [at - length, s * 9]];
          kit.add(white, tapered(plan(0.5), plan(1.3), 4, 6.4));
        }
      }
      coupler(kit, -x, -1);
      if (!cab) {
        coupler(kit, x, 1);
        return;
      }
      skirtPlate(kit, '#d5d8d9', x - 0.5, { wide: 8.4, foot: 6.85, gap: 4.2, low: 1.3, sill: 2.35, top: 6.2, knee: 2.5 });
      kit.add(M.steel, box(5, 1.9, 2.3, x - 1.7, 5.5, 0), box(1, 1.1, 1.2, x + 1.1, 5.5, 0.25), box(0.5, 0.4, 7.4, x - 2, 4.4, 0));
      kit.add(white, rod(0.62, 2.9, 'z', x - 0.4, 3.3, 0, 14));
      for (const z of [-3.35, 3.35]) kit.add(white, box(1, 1.3, 0.85, x - 1.8, 5.45, z));
      for (const s of [-1, 1]) {
        kit.lamp('head', [1.2, 0.95], nose(21.18, 7.15) + 0.06, 21.18, s * 7.15);
        kit.lens('tail', box(0.3, 0.8, 1.3, nose(8.82, 5.2), 8.82, s * 5.2), true);
      }
      // what stands on the roof behind the cab: a cover, a frame aerial, a rod aerial
      kit.add(white, tapered([[x - 26, 2.2], [x - 26, -2.2], [x - 32, -2.2], [x - 32, 2.2]], [[x - 26.8, 1.8], [x - 26.8, -1.8], [x - 31, -1.8], [x - 31, 1.8]], top - 0.4, top + 1.4));
      const posts: [number, number][] = [[-2.6, x - 26.6], [-4.6, x - 26.6], [-2.6, x - 29], [-4.6, x - 29]];
      for (const [z, px] of posts) kit.add(white, box(0.3, 2.9, 0.3, px, top + 1, z));
      kit.add(white, box(0.3, 0.3, 2.3, x - 26.6, top + 2.35, -3.6), box(0.3, 0.3, 2.3, x - 29, top + 2.35, -3.6), box(2.7, 0.3, 0.3, x - 27.8, top + 2.35, -2.6), box(2.7, 0.3, 0.3, x - 27.8, top + 2.35, -4.6));
      kit.add(M.dark, rod(0.6, 2.8, 'y', x - 22.6, top + 0.9, -4.6, 12));
    },
  });
}
