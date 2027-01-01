import { type Livery, isLong, plainModel } from '../../../data/trains';
import { bar, box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { curve, cutaway, openAt, over, prow, ring, st } from '../bullet';
import { type Car, type Hull, M, type SidePen, type Station, buildStreamliner, oval, singleArm, slab, slabUp, twin } from '../kit';

/**
 * CR400BF. Its nose and everything on it is where four photographs of trains
 * of the standard batch, taken from above, from a platform and from the side,
 * agree that it is.
 */

const HALF = 10.5;
/** The number of a train of sixteen, which is of another batch. */
const LONG = 5057;
const WHITE = '#f1eee5';
const BAND = '#343a40';
const PANEL = '#262c32';
const GOLD = '#bf7f38';
const THIN = '#9a5f3c';
const SEAM = '#8d8f8b';
const SLATS = ['#7b5a3a', '#b28a5c'] as const;

const FULL = st(66, 25.3, 1.4, HALF, 10.5, 3.5, 2.3);
const SHAPE: Station[] = [
  st(0, 5.9, 3.6, 0.7, 5.2, 1.9, 0.3),
  st(0.8, 7, 2.6, 1.5, 5.3, 1.87, 0.8),
  st(2.5, 9.2, 1.9, 3.35, 5.4, 1.8, 1.4),
  st(5, 10.55, 1.9, 5.4, 5.6, 1.6, 1.8),
  st(9, 12.65, 1.9, 7.5, 6.1, 1.6, 2),
  st(14, 15, 1.9, 9.4, 6.7, 1.7, 2),
  st(20, 17.6, 1.9, 10.2, 7.5, 2, 2),
  st(27, 20.2, 1.6, 10.45, 8.6, 2.4, 2.1),
  st(35, 22.4, 1.5, HALF, 9.45, 2.6, 2.2),
  st(44, 23.75, 1.4, HALF, 10.05, 3.1, 2.3),
  st(54, 24.7, 1.4, HALF, 10.4, 3.4, 2.3),
  FULL,
];

const CAB = 170.8;
export const FUXING_MIDDLE = 157.2;
/** The covers over a bogie rise gently in front of it and end in a round corner behind: heights at distances from its pivot. */
const COVER = [[-15.4, 1.4], [-13.2, 2.6], [-10.8, 3.5], [10.6, 3.5], [11.9, 3], [12.5, 2], [12.6, 1.4]] as const;
const past = (pivot: number) => COVER.map(([d, y]) => [pivot + d, y] as const);
const NOSE = cutaway([...SHAPE, { ...FULL, d: 168 }], [
  [20.4, 1.9], [22.9, 2.6], [25.8, 3.4], [44.6, 3.4], [46.2, 2.9], [46.9, 2.1], [47.1, 1.4], ...past(147.85),
]);
const BODY = cutaway([{ ...FULL, d: 0 }, { ...FULL, d: FUXING_MIDDLE }], [...past(23), ...past(FUXING_MIDDLE - 23)]);

/** On the flank, as distances from the tip and heights: the leaf of gold round the driver's window, the window, and its pane. */
const LEAF = [
  ...curve([[13.4, 10.05], [15.1, 11.1], [17.5, 12.5], [20.5, 14], [23.3, 15.1], [26.5, 16], [30, 16.9], [33.5, 17.8], [37, 18.5], [40, 19.1], [42.7, 19.5]], 3),
  ...curve([
    [42.7, 19.5], [40.5, 18.6], [38.2, 17.6], [36.1, 16.4], [34.2, 15.1], [32.5, 13.6], [30.9, 12.2], [29.3, 11.15], [27.3, 10.7], [25, 10.45], [22.5, 10.45], [19.8, 10.5], [17.3, 10.55], [15.5, 10.45],
  ], 3).slice(1),
];
const WINDOW = ring([
  [19.1, 12], [19.6, 12.5], [21.2, 13.35], [23.4, 14.05], [26, 14.8], [29.2, 15.7], [31.5, 16.3], [32.9, 16.35], [33.2, 15.8], [32.5, 14.7],
  [31.1, 13.4], [29.6, 12.2], [28.2, 11.4], [26.6, 11.1], [24.5, 10.85], [22.7, 10.95], [21, 11.1], [19.6, 11.5],
]);
const PANE = ring([
  [21.7, 12.9], [22.4, 13.5], [25, 14.3], [27.6, 14.9], [30.1, 15.6], [31.2, 15.6], [31.5, 15.2], [30.7, 14.3], [29.4, 12.9], [28, 11.95], [26.6, 11.4], [25.1, 11.35], [23.3, 11.65], [21.9, 12.4],
]);

/** The mark of China Railway: a C that runs into an R, in slanting strokes. Points are across and up. */
const CR = [
  [
    [-4.36, 0], [-4.45, 0.17], [-3.13, 1.32], [-2.75, 1.54], [-2.46, 1.6], [-0.09, 1.6], [-0.09, 1.43], [-1.8, 1.43], [-2.18, 1.29], [-3.13, 0.39], [-3.08, 0.19], [-1.61, 0.19], [-1.14, 0.33],
    [0, 1.38], [0.38, 1.57], [4.36, 1.51], [4.45, 1.38], [3.69, 0.72], [3.41, 0.63], [2.51, 0.63], [2.56, 0.74], [3.03, 1.16], [3.08, 1.35], [2.93, 1.4], [1.42, 1.4], [1.14, 1.29], [0, 0.28], [-0.47, 0],
  ],
  [[0.76, 0.66], [0.85, 0.8], [2.37, 0.77], [2.56, 0.63], [3.13, 0.36], [3.79, 0.17], [4.26, 0.14], [4.26, -0.03], [2.84, -0.03], [2.08, 0.17], [1.33, 0.47]],
] as const;
/** That mark with the middle of its foot at x, y. It reads the same way on both sides. */
export function crMark(pen: SidePen, x: number, y: number, color: string, size = 1): void {
  for (const part of CR) pen.poly(part.map(([a, h]) => [x + (pen.far ? -a : a) * size, y + h * size] as const), color);
  pen.quiet(x - 4.6 * size, x + 4.6 * size, y - 0.2 * size, y + 1.8 * size);
}

/** Words written along the side one character at a time, in the order that they are read on either side. */
export function spaced(pen: SidePen, word: string, x: number, y: number, size: number, pitch: number, color: string): void {
  [...word].forEach((c, i) => pen.text(c, x + (pen.far ? -1 : 1) * (i - (word.length - 1) / 2) * pitch, y, size, color, undefined, 'wei'));
}

function side(pen: SidePen, livery: Livery, kind: string, long: boolean): void {
  const L = pen.width;
  const cab = kind === 'cab';
  const at = (d: number): number => L - d;
  const line = (points: ReadonlyArray<readonly [number, number]>) => points.map(([d, y]) => [at(d), y] as const);
  pen.fill(0, L, pen.low, pen.high, WHITE);
  pen.line([[0, 6.15], [cab ? at(9.7) : L, 6.15]], 0.14, SEAM);

  if (cab) {
    pen.poly([[0, 11.45], ...line([[33.4, 11.45], [37.5, 14.6], [40.1, 16.3], [41.8, 16.95], [43.3, 17.25]]), [0, 17.25]], BAND);
    pen.poly([[0, 10.85], ...line([[32.7, 10.85], [33.4, 11.45]]), [0, 11.45]], GOLD);
    pen.poly([[0, 9.75], ...line([[26, 9.75], [19.8, 9.7], [17.2, 9.65], [14.7, 9.55], [12.4, 9.35], [14.7, 9.8], [17.2, 10], [20, 10.1], [26, 10.15]]), [0, 10.15]], THIN);
    pen.quiet(0, at(12), 9.55, 10.35);
  } else {
    pen.fill(0, L, 11.45, 17.25, BAND);
    pen.fill(0, L, 10.85, 11.45, GOLD);
    pen.stripe(0, L, 9.75, 10.15, THIN);
  }

  const windows = (d0: number, count: number, pitch: number, wide: number): void => {
    for (let i = 0; i < count; i++) pen.pane(at(d0 + i * pitch + wide), at(d0 + i * pitch), 12.25, 16.6, 0.9, '#5b6268', 0.16);
  };
  const entry = (d0: number, d1: number): void => {
    const mid = at((d0 + d1) / 2);
    pen.seam(at(d1), at(d0), 7.2, 20.55, '#4b5157', 0.2);
    pen.pane(mid - 1.35, mid + 1.35, 13.7, 18.5, 1.35, '#5b6268', 0.16);
    pen.fill(at(d1 + 1), at(d0 - 0.4), 20.85, 21.05, SEAM);
  };
  const display = (d: number): void => pen.fill(at(d + 4.6), at(d), 18.6, 19.9, '#2c2f31');
  /** An outlet high on the shoulder of the roof. */
  const outlet = (d0: number): void => {
    pen.fill(at(d0 + 6.8), at(d0), 21.4, 23.5, '#e2ded2');
    pen.louvre(at(d0 + 4.4), at(d0 + 0.6), 21.7, 23.2, 4, '#3a3f43', '#7a7f80');
    pen.louvre(at(d0 + 6.4), at(d0 + 5), 21.7, 23.2, 4, '#3a3f43', '#7a7f80');
  };
  const grilles = (starts: number[]): void => starts.forEach((d) => pen.louvre(at(d + 3.9), at(d), 2.4, 4.4, 5, SLATS[0], SLATS[1]));
  const panels = (seams: number[]): void => seams.forEach((d) => pen.line([[at(d), pen.low], [at(d), 6.15]], 0.12, SEAM));

  const code = `${long ? LONG : livery.number}`;
  if (cab) {
    windows(40, 2, 12.8, 9);
    entry(70, 76.6);
    display(99.8);
    spaced(pen, '复兴号', at(112.3), 19.35, 2.5, 4.9, '#2b3034');
    windows(95.2, 4, 12.6, 8.8);
    crMark(pen, at(157.4), 13.2, '#eeeae0');
    pen.line([[0, 23.1], [at(50), 23.1]], 0.1, '#b9b6ab');
    outlet(148.6);
    pen.text(`CR400BF-${long ? 'A-' : ''}${code}`, at(55), 8.5, 1.15, '#33383c', undefined, 'hei');
    pen.text(long ? `ZYS ${code}00` : `ZE ${code}08`, at(144.5), 8.5, 0.85, '#5b6063', undefined, 'hei');
    panels([21.4, 31.7, 42.5, 50, 61.4, 67.6, 75.8, 85.8, 96, 102.8, 110.2, 119.6, 126]);
    grilles([53.8, 79.2, 97.6, 104.4, 128.3]);
    pen.fill(at(12.2), at(11.2), 4.6, 5.5, '#3a3d3e');
    for (const d of [14.2, 18]) pen.seam(at(d + 1.9), at(d), 3.3, 5.4, SEAM, 0.1);
    pen.fill(at(74.4), at(73.1), 3.6, 4.5, '#3a3d3e');
    return;
  }
  pen.line([[0, 23.1], [L, 23.1]], 0.1, '#b9b6ab');
  // a door at either end, and a window to every two rows of seats between them
  entry(1.2, 7.7);
  entry(L - 7.7, L - 1.2);
  windows(33.9, 9, 12.3, 8.8);
  display(36);
  display(L - 23);
  outlet(18.8);
  pen.text(`ZE ${code}0${kind === 'pan' ? 3 : 2}`, at(26), 8.5, 0.85, '#5b6063', undefined, 'hei');
  pen.text(`ZE ${code}0${kind === 'pan' ? 3 : 2}`, at(L - 20.5), 8.5, 0.85, '#5b6063', undefined, 'hei');
  panels([18, 29, 47, 60, 73, 86, 98, 106, 115, 129, 139]);
  grilles([38.8, 63.4, 68.3, 74.8, 81.4, 87.4, 92.3, 100.2, 110.2, 118]);
  pen.fill(at(57), at(55.4), 4, 4.9, '#3a3d3e');
  pen.fill(at(51.6), at(50.7), 3.4, 4.9, '#3a3d3e');
}

/** Seen from above, half of each: the edge of the gold that frames the black of the nose, and the black itself. */
const FRAME = [
  [2.9, 0], [3.2, 0.8], [4.6, 1.75], [6.5, 2.5], [9.2, 3.4], [11.3, 4], [14, 4.85], [17, 5.75], [20.2, 6.6], [23.3, 7.2], [26.5, 7.7], [30.2, 7.95], [34, 8.05], [37, 8],
  [40.5, 7.85], [43.5, 7.55], [46, 7.1], [48.8, 6.4], [51.2, 5.45], [53.4, 4.1], [55.2, 2.3], [55.9, 0],
] as const;
const BLACK = [
  [3.5, 0], [3.7, 0.6], [4.8, 1.3], [6.2, 1.9], [8.1, 2.45], [9.7, 3], [11.7, 3.65], [13, 4], [15.3, 4.7], [18.2, 5.6], [20.5, 6.2], [24.5, 6.95], [28, 7.35], [31, 7.5], [34.5, 7.55],
  [37.5, 7.5], [41, 7.2], [44.5, 6.7], [47.5, 6.05], [50.8, 4.85], [53.2, 3.3], [54.5, 1.8], [55, 0],
] as const;
const GLASS = [[12, 0], [12.3, 1.2], [13.3, 2.5], [14.4, 3.2], [16.3, 3.85], [19.5, 4.5], [22.5, 5], [24.6, 5.5], [25.7, 5.5], [26.3, 4.8], [26.3, 3.8], [25.8, 2], [25.5, 0]] as const;
const LAMP = [...curve([[15.2, 4.4], [16.8, 5.2], [18.9, 5.9], [21.6, 6.55], [24.2, 7.05], [26.4, 7.35]], 3), ...curve([[26.4, 7.35], [24.8, 6.85], [22.9, 6.35], [21, 5.6], [18.7, 5], [16.5, 4.5]], 3).slice(1)];
const HIGH_LAMP = [[29.2, 0], [29.3, 0.8], [30.2, 1.2], [33, 1.6], [33.8, 1.3], [33.9, 0]] as const;
/** Half the cover over the coupler, and the joint where the cap of the nose ends, seen from in front, from the top down. */
const COUPLER = curve([[0, 9.05], [1, 9.1], [2.5, 9.02], [3.25, 8.4], [3.95, 7.2], [4.35, 6.2], [4.5, 5.2], [4.35, 4.2], [4, 3.1], [3.4, 2.65], [2.1, 2.6], [0, 2.6]], 3);
const JOINT = curve([[4.1, 12.3], [4.9, 11.6], [5.8, 10.5], [6.8, 8.8], [7.5, 7.05], [7.75, 6.15], [7.45, 4.1], [6.8, 2.4]], 3);

/** Part of a circle, in degrees anticlockwise from the right. */
const arc = (r: number, from: number, to: number): [number, number][] =>
  Array.from({ length: 29 }, (_, i) => {
    const a = ((from + ((to - from) * i) / 28) * Math.PI) / 180;
    return [r * Math.cos(a), r * Math.sin(a)];
  });
/** The badge of the railway: an engine's front in outline over the section of a rail. Points are (across, up). */
const BADGE = {
  ring: [...arc(1, -42, 222), ...arc(0.7, 218, -38)],
  rail: [[-0.4, 0.42], [0.4, 0.42], [0.36, 0.12], [0.14, 0.02], [0.14, -0.72], [0.85, -0.98], [0.85, -1.16], [-0.85, -1.16], [-0.85, -0.98], [-0.14, -0.72], [-0.14, 0.02], [-0.36, 0.12]],
  knob: [[-0.2, 0.95], [0.2, 0.95], [0.2, 1.22], [-0.2, 1.22]],
} as const;

/** That badge on a nose, its middle `d` back from the tip and `deep` half as long. */
export function railwayBadge(kit: Car, hull: Hull, d: number, deep: number, colour: string): void {
  const gold = paint(colour);
  for (const part of [BADGE.ring, BADGE.rail, BADGE.knob]) kit.add(gold, over(hull.onTop(part.map(([a, v]) => [d + v * deep, a * 1.15] as const)), 0.1));
}

function face(kit: Car, hull: Hull, open = 0): void {
  for (const s of [1, -1] as const) {
    kit.add(paint(GOLD), hull.onSide(LEAF, s));
    kit.add(paint(PANEL), hull.onSide(WINDOW, s).translate(0, 0, s * 0.05));
    kit.add(paint('#56646a'), hull.onSide(PANE, s).translate(0, 0, s * 0.1));
  }
  kit.add(paint(GOLD), hull.onTop(twin(FRAME.map(([d, a]) => [Math.max(d, open), a] as const))));
  kit.add(paint(PANEL), over(hull.onTop(twin(BLACK))));
  kit.add(paint('#4f636c'), over(hull.onTop(twin(GLASS)), 0.1));
  kit.add(paint('#b9c5c6'), over(hull.onTop(twin(HIGH_LAMP)), 0.1));
  kit.lens('head', over(hull.onTop(oval(31.6, 0, 1.1, 0.8, 18)), 0.14));
  railwayBadge(kit, hull, 5.35, 1.1, '#a87a4c');
  const black = paint('#171b1f');
  const [seam, rubber] = [paint('#7d7a72', 'bare'), paint('#2a2d30', 'bare')];
  for (const s of [-1, 1] as const) {
    const on = (half: ReadonlyArray<readonly [number, number]>) => half.map(([d, a]) => [d, s * a] as const);
    kit.add(paint('#cdd6d5'), over(hull.onTop(on(LAMP)), 0.1));
    kit.lens('head', over(hull.onTop(oval(21.3, s * 6.08, 0.72, 0.27, 18)), 0.16));
    kit.lens('head', over(hull.onTop(oval(18.6, s * 5.45, 0.72, 0.27, 18)), 0.16));
    // a strip of small red lamps follows the edge of the black from there
    for (let i = 0; i < 7; i++) {
      const d = 26.7 + i;
      kit.lens('tail', over(hull.onTop(on([[d, 7.1], [d + 0.7, 7.16], [d + 0.7, 7.4], [d, 7.34]])), 0.16), true);
    }
    if (!open) kit.add(rubber, hull.seam(COUPLER.map(([a, y]) => [s * a, y] as const), 0.13));
    kit.add(rubber, hull.seam(JOINT.map(([a, y]) => [s * a, y] as const), 0.1));
    // where the black panel below the windscreen parts from the cowl
    kit.add(seam, over(hull.onTop(on([[7.4, 0], [7.5, 0.6], [8.1, 2.1], [8.6, 2.6], [8.75, 2.55], [8.25, 2], [7.65, 0.55], [7.55, 0]])), 0.1));
  }
  // two arms side by side, whose feet are in the middle, hold the wiper's blade along the glass
  const above = (d: number, a: number, out: number): [number, number, number] => hull.crown(d, a, out).toArray();
  for (const a of [0.3, -0.35]) {
    kit.add(black, bar(above(11.1, a, 0.1), above(13.2, a - 0.35, 0.55), 0.12), bar(above(13.2, a - 0.35, 0.55), above(17.4, a - 1.5, 0.5), 0.12));
  }
  kit.add(black, bar(above(13.4, -2, 0.2), above(17.2, -1.8, 0.3), 0.18), bar(above(17.2, -1.8, 0.3), above(20.9, -1.8, 0.2), 0.18));
  // the plate under the nose that clears the track
  kit.add(paint('#dedacf'), slab(prow(CAB / 2 - 4.2, 6.5, 7.6, 18.6), 0.95, 1.95));
}

export function cr400bf(model: string, livery: Livery): Car {
  const kind = plainModel(model);
  const cab = kind === 'cab';
  const open = openAt('cr400bf', model);
  const L = cab ? CAB : FUXING_MIDDLE;
  return buildStreamliner({
    length: L,
    stations: cab ? NOSE : BODY,
    wells: true,
    hood: '#ddd6c8',
    open,
    side: (pen) => side(pen, livery, kind, isLong(model)),
    fit: (kit, hull) => {
      const [dark, plate, grey] = [paint('#4b5157'), paint('#dcd8cd'), paint('#b9b6ab')];
      const x = (d: number): number => L / 2 - d;
      const slabOn = (from: number, to: number, wide: number, colour = plate, y = 25.24): void => {
        kit.add(colour, box(to - from, 0.34, wide, x((from + to) / 2), y, 0));
      };
      // two dark troughs along the roof, and at its ends the covers over the air conditioning
      const [from, to] = cab ? [80, 146] : [28, L - 9];
      if (kind !== 'pan') for (const z of [-2.4, 2.4]) kit.add(dark, box(to - from, 0.34, 2.7, x((from + to) / 2), 25.2, z));
      slabOn(L - 22, L - 3, 8.4);
      slabOn(L - 18.5, L - 9.5, 5, grey, 25.28);
      if (cab) {
        slabOn(69, 79, 8.4);
        for (const [d, z] of [[75.3, -0.75], [76.4, 0.75]] as const) kit.add(dark, rod(0.62, 0.1, 'y', x(d), 25.45, z, 18));
        kit.add(dark, hull.onTop([[65, -2.7], [65, 2.7], [68.7, 2.7], [68.7, -2.7]]));
        for (const d of [68, 81, 93.4, 105.6, 119.4, 132, 143.6]) kit.add(dark, slabUp([[x(d) - 0.9, 25.3], [x(d) + 0.9, 25.3], [x(d) - 0.5, 26.1]], 0.14));
        face(kit, hull, open);
        return;
      }
      slabOn(4, 22, 8.4);
      slabOn(8, 17, 5, grey, 25.28);
      if (kind !== 'pan') return;
      // the pantograph lies in a tray, from where a cable runs along the roof and over to the next car
      const seat = L - 38;
      kit.add(plate, box(44, 0.5, 12, x(seat), 25.12, 0));
      for (const z of [-6.2, 6.2]) kit.add(paint(WHITE), slabUp([[x(seat) - 22, 24.4], [x(seat) - 20, 25.9], [x(seat) + 19, 25.9], [x(seat) + 23, 24.4]], 0.2, z));
      singleArm(kit, x(seat), 25.3, 1, 4.9);
      kit.add(dark, box(L - 62, 0.7, 0.9, x((L - 62) / 2 + 2), 25.5, 1.6));
      for (const d of [seat - 16, seat - 12, seat + 14]) kit.add(M.insulator, rod(0.6, 1.6, 'y', x(d), 25.9, 1.6, 10));
      kit.add(M.steel, bar([x(seat - 16), 26.7, 1.6], [x(seat - 3.4), 26.4, 1.6], 0.3), bar([x(seat + 14), 26.7, 1.6], [x(L - 3), 26.9, 1.6], 0.3), bar([x(L - 3), 26.9, 1.6], [x(L), 26, 1.6], 0.3));
    },
  });
}
