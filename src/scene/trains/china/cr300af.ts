import * as THREE from 'three';
import { type Livery, plainModel } from '../../../data/trains';
import { bar, box, rod } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { LAID, grid, madeUp } from '../../drawing/makeup';
import { curve, cutaway, openAt, over, st } from '../bullet';
import { type Car, type Hull, M, type SidePen, type Station, buildStreamliner, oval, prism, singleArm, slab, slabUp, twin } from '../kit';
import { FUXING_MIDDLE, crMark, railwayBadge, spaced } from './cr400bf';

/**
 * CR300AF. Its nose and everything on it is where eight photographs agree that
 * it is, taken from both sides, from in front and from above; the train is as
 * in one of them, a set of the batch from Sifang.
 */

const HALF = 10.5;
const BLUE = '#9ac2ee';
/** The flank below its creases, where it looks down a little. */
const SHADE = '#86b0e2';
const SKIRT = '#6a6964';
const RAIL = '#c9c6bb';
const BAND = '#34393e';
const RED = '#b3303a';
const MASK_GREY = '#aaa69c';
const PANEL = '#3a4046';
const STRIPE = '#868f98';
const SEAM = '#6f89a6';
const FRAME = '#74797c';
const INK = '#2a2e32';

const FULL = st(66, 25.3, 1.4, HALF, 10.5, 3.3, 2.5);
const SHAPE: Station[] = [
  st(0, 7.6, 5.5, 1.2, 6, 2.3, 1.2),
  st(0.8, 8.47, 4.95, 2.6, 6.1, 2.35, 1.6),
  st(2.5, 9.68, 4.1, 4.3, 6.3, 2.4, 2.05),
  st(5, 11.3, 3.16, 5.65, 6.68, 2.42, 2.4),
  st(9, 13.8, 2.55, 6.85, 7.2, 2.42, 2.65),
  st(14, 16.75, 2.05, 8.05, 7.8, 2.45, 2.6),
  st(20, 19.5, 1.6, 8.3, 8.55, 2.9, 2.4),
  st(27, 21.38, 1.5, 9.05, 9.25, 3.45, 2.4),
  st(35, 23.7, 1.4, 9.75, 9.75, 3.7, 2.4),
  st(44, 24.85, 1.4, 10.35, 10.2, 3.85, 2.5),
  st(54, 25.2, 1.4, 10.45, 10.5, 3.7, 2.5),
  FULL,
];

const CAB = 170.8;
/** The skirt is cut away over a bogie, further towards the end of the car that is `end` of it than towards its middle. */
const past = (pivot: number, end: 1 | -1) => {
  const line = [[-11.6, 1.4], [-10.9, 3.95], [14.1, 3.95], [14.6, 1.4]].map(([d, y]) => [pivot + end * d, y] as const);
  return end > 0 ? line : line.reverse();
};
const NOSE = cutaway([...SHAPE, { ...FULL, d: 168 }], [[25.9, 1.5], [26.9, 2.4], [28.2, 3.4], [29.6, 3.95], [49.2, 3.95], [49.6, 1.4], ...past(147.8, 1)]);
const BODY = cutaway([{ ...FULL, d: 0 }, { ...FULL, d: FUXING_MIDDLE }], [...past(23, -1), ...past(FUXING_MIDDLE - 23, 1)]);

/** On the flank, as distances from the tip and heights. Two creases run back from the corners of the cover over the coupler. */
const UPPER_CREASE = [[0, 7.45], [1, 7.7], [2.2, 8], [3.6, 8.5], [5.3, 9.1], [7.7, 9.8], [10.9, 10.75], [14.1, 11.7], [17.1, 12.5], [21.3, 13.45], [25.5, 14.35], [33.2, 15.8], [41.6, 16.95], [46.9, 17.35]] as const;
const LOWER_CREASE = [[0, 5.6], [0.4, 5.75], [1.6, 5.95], [3.6, 6.3], [6, 6.8], [8.6, 7.2], [10.9, 7.6], [13.2, 8.1], [15.8, 8.6], [18.8, 9.05], [22.5, 9.5], [27, 10], [31.8, 10.25], [36, 10.35], [42, 10.35]] as const;
/** The red line along the windows opens into a wedge that ends in a point by the lamps. */
const SWOOSH = [
  ...curve([[10.8, 10.25], [13.5, 11.17], [17.1, 12.12], [21.3, 13.08], [25.5, 14.03], [29.2, 14.8], [33.2, 15.52], [37.3, 16.2], [41.6, 16.78], [46.9, 17.2]], 2),
  ...curve([[46.9, 17.2], [41.6, 16.42], [37.3, 15.5], [33, 14.45], [30.4, 13.75], [28.2, 12.9], [26.4, 12.25], [25.3, 11.9]], 2).slice(1),
  [30, 11.9], [36, 11.86], [44, 11.65],
  [44, 11], [36, 11.12], [30, 11.13], [25.5, 11.08], [21.2, 10.9], [16.9, 10.73], [13.3, 10.55],
] as const;
/** The side window of the cab stands on one corner. */
const DIAMOND = [
  [22.75, 17.08], [23.05, 17.3], [26.1, 18.17], [28.7, 18.88], [29.5, 19.06], [30.2, 19.08], [31.1, 18.92], [32.6, 18.42], [35.9, 17.35],
  [36.35, 17.08], [35.9, 16.8], [32.6, 16.22], [29.6, 15.68], [28.4, 15.58], [27.2, 15.72], [25.3, 16.22], [23.05, 16.87],
] as const;
const BAND_TOP = [[28.6, 12.38], [31.2, 13.4], [34, 14.3], [37, 15.02], [40.2, 15.7], [43.4, 16.32], [46.5, 16.8], [50, 17.22], [55, 17.55], [61, 17.65]] as const;
const BAND_LOW = [[62, 11.8], [55, 11.95], [44, 12.2], [38, 12.35], [33, 12.38]] as const;

function side(pen: SidePen, livery: Livery, kind: string): void {
  const L = pen.width;
  const cab = kind === 'cab';
  const at = (d: number): number => L - d;
  const line = (points: ReadonlyArray<readonly [number, number]>) => points.map(([d, y]) => [at(d), y] as const);
  pen.fill(0, L, pen.low, pen.high, BLUE);
  if (cab) {
    pen.poly([...line(UPPER_CREASE), ...line([[30, 14], [16, 11.2], [11, 9.6], [8, 8.4], [5.4, 7.6], [3.6, 6.3], [1.6, 5.95], [0, 5.6]])], SHADE);
    pen.poly([[0, 10.5], ...line([...LOWER_CREASE].reverse()), [L, pen.low], [0, pen.low]], SHADE);
    pen.poly([[0, 4.7], ...line([[36, 4.7], [27, 4.55], [19.4, 4.1], [13, 3.7], [9, 3.3], [5.6, 3]]), [at(5.6), pen.low], [0, pen.low]], SKIRT);
    pen.poly([[0, 17.65], ...line([...BAND_TOP].reverse()), ...line([...BAND_LOW].reverse()), [at(72), 11.7], [0, 11.7]], BAND);
    pen.poly([[0, 11.2], ...line([[72, 11.2], [62, 11.32], [55, 11.45], [44, 11.65], [44, 11], [55, 10.85], [62, 10.7], [72, 10.5]]), [0, 10.5]], RED);
  } else {
    pen.fill(0, L, pen.low, 10.5, SHADE);
    pen.fill(0, L, pen.low, 4.7, SKIRT);
    pen.fill(0, L, 11.7, 17.65, BAND);
    pen.fill(0, L, 10.5, 11.2, RED);
  }
  // a pale rail along the foot of the wall, with yellow marks on it
  pen.stripe(0, cab ? at(40.3) : L, 4.15, 4.4, RAIL);
  const marks = cab ? [57.5, 62.5, 73.7, 84, 92.1, 100.8, 113, 129.9, 169] : [8, 45, 53, 62, 71, 82, 92, 102, 112, 149];
  for (const d of marks) pen.stripe(at(d + 0.65), at(d - 0.65), 3.95, 4.3, '#c9ad45');

  const windows = (d0: number, count: number, pitch: number, wide: number): void => {
    for (let i = 0; i < count; i++) pen.pane(at(d0 + i * pitch + wide), at(d0 + i * pitch), 12.6, 16.8, 0.8, FRAME, 0.14);
  };
  const entry = (d0: number, d1: number): void => {
    const mid = at((d0 + d1) / 2);
    pen.seam(at(d1), at(d0), 7.6, 20.7, INK, 0.2);
    for (const y of [7.6, 20.7]) pen.line([[at(d1), y], [at(d0), y]], 0.36, INK);
    pen.pane(mid - 1.65, mid + 1.65, 14.1, 18.75, 1.65, '#22272b', 0.12);
    pen.line([[at(d1 + 0.9), 21.3], [at(d0 - 0.3), 21.3]], 0.12, SEAM);
  };
  const display = (d: number): void => pen.fill(at(d + 4.1), at(d), 18.65, 19.65, '#34393b');
  const outlet = (d0: number): void => {
    pen.seam(at(d0 + 6.2), at(d0 - 0.2), 21.75, 23.05, SEAM, 0.1);
    pen.louvre(at(d0 + 6), at(d0), 21.9, 22.75, 5, '#4b525a', '#8a929a');
    pen.line([[at(d0 + 6), 21.5], [at(d0), 21.5]], 0.12, SEAM);
  };
  /** The number of a car stands nearer to its front than its class does, on both sides. */
  const label = (d: number, number: string, words: string): void => {
    pen.text(pen.far ? `${number}  ${words}` : `${words}  ${number}`, at(d), 8.75, 0.85, '#45505c', undefined, 'hei');
  };
  const slot = (d: number, y = 5.6): void => pen.round(at(d + 1.5), at(d), y - 0.18, y + 0.18, 0.1, '#2f3437');
  const code = `${livery.number}`;

  if (cab) {
    pen.glazed(line(DIAMOND), INK, 0.36);
    entry(55.9, 62.25);
    pen.disc(at(60.7), 14.8, 0.2, '#b9bcb8');
    display(67.2);
    spaced(pen, '复兴号', at(98.6), 19.25, 2.6, 5, INK);
    windows(67, 6, 13.4, 8.6);
    crMark(pen, at(155.7), 13, '#eeeae0');
    outlet(153);
    pen.text(`CR300AF-${code}`, at(31.6), 8.5, 1.25, INK, 6.5, 'hei');
    label(141.9, `ZY ${code}01`, '一等座车');
    pen.text('250km/h  209m', at(92.8), 7, 0.6, '#55616d', undefined, 'hei');
    slot(37.1);
    slot(148.2);
    pen.fill(at(60.4), at(59.5), 5.9, 6.6, '#343a3e');
    pen.seam(at(24.4), at(22.4), 4.7, 6.9, SEAM, 0.1);
    pen.seam(at(24), at(22.8), 5.1, 6.4, SEAM, 0.1);
    for (const d of [24.7, 61, 78, 91.2, 99.7, 110, 123]) pen.line([[at(d), pen.low], [at(d), 4.1]], 0.1, '#4c4b47');
    return;
  }
  // a door at either end, and a window to every two rows of seats between them
  entry(2.6, 8.9);
  entry(L - 8.9, L - 2.6);
  windows(33.4, 9, 12.28, 8.4);
  display(32.4);
  display(L - 22.2);
  outlet(18.6);
  const number = `${code}0${kind === 'pan' ? 3 : 2}`;
  label(21, `ZE ${number}`, '二等座车');
  label(L - 22.5, `ZE ${number}`, '二等座车');
  slot(23.2);
  slot(L - 22.6);
  for (const d of [43, 52, 61, 70, 79, 88, 97, 106]) pen.line([[at(d), pen.low], [at(d), 4.1]], 0.1, '#4c4b47');
}

export type Line = ReadonlyArray<readonly [d: number, a: number]>;
/** What lies between two lines that both run from the front to the rear. */
export const between = (outer: Line, inner: Line): Line => [...outer, ...[...inner].reverse()];

/** Seen from above, half of each: a lamp, along whose inner edge the grey mask round the front ends. */
const LAMP_IN = [[6.35, 3.56], [7.35, 3.75], [8.25, 3.95], [9.2, 4.15], [10.15, 4.33], [11.1, 4.5], [11.95, 4.65], [12.6, 4.82], [13.6, 5.15], [14.7, 5.6], [15.6, 5.94], [17.1, 6.5]] as const;
const LAMP_OUT = [[7.2, 4.08], [8, 4.5], [9.1, 4.92], [10.2, 5.24], [11.3, 5.5], [12.6, 5.8], [14, 6.08], [15.6, 6.33], [16.4, 6.45]] as const;
const LAMP_GLASS = [
  [6.85, 3.76], [8.25, 4.05], [9.2, 4.25], [10.15, 4.43], [11.1, 4.6], [11.95, 4.76], [12.6, 4.94], [13.6, 5.27], [14.7, 5.71], [15.6, 6.05], [16.3, 6.3],
  [15.6, 6.2], [14, 5.94], [12.6, 5.67], [11.3, 5.37], [10.2, 5.11], [9.1, 4.8], [8, 4.38], [7.3, 4],
] as const;
/** The bright lines in it: along its inner edge, broken once by a line across. As a tail lamp they glow wider than as a white one. */
const GLOW = [
  {
    edge: [[6.85, 3.76], [8.25, 4.05], [10.15, 4.43], [10.95, 4.6], [11.95, 5.45]],
    white: [[11.75, 5.47], [10.75, 4.72], [10.1, 4.56], [8.25, 4.18], [6.95, 3.89]],
    red: [[11.65, 5.47], [10.65, 4.78], [10.05, 4.63], [8.25, 4.25], [7.1, 3.95]],
  },
  {
    edge: [[11, 4.58], [12.55, 4.92], [13.6, 5.27], [15.7, 6.09]],
    white: [[15.55, 6.17], [13.5, 5.4], [12.5, 5.06], [11.05, 4.71]],
    red: [[15.45, 6.17], [13.45, 5.47], [12.45, 5.13], [11.1, 4.8]],
  },
] as const;
/** The outer edge of the mask, which runs back up on to the roof; that of the red line; and that of the dark field within it. */
const MASK = [
  [4.6, 0], [4.7, 1.1], [4.85, 1.8], [5.2, 2.5], [5.65, 2.95], ...LAMP_IN,
  [20, 6.8], [24.5, 7.13], [29, 7.5], [33, 7.8], [37, 8.02], [40.5, 8.08], [44, 8], [48, 7.82], [52, 7.55], [56, 7.25], [60, 6.95], [64, 6.65], [67.6, 6.4], [68.4, 6], [68.4, 4.8],
] as const;
const RIM = [
  [9.72, 0], [9.78, 0.8], [9.95, 1.75], [10.25, 2.45], [10.6, 3.05], [11.2, 3.8], [12.05, 4.4], [12.85, 4.7], [14, 4.95], [15.3, 5.1],
  [17.5, 5.4], [20.6, 5.72], [24, 6], [27.5, 6.25], [32, 6.58], [36.5, 6.74], [40, 6.86], [44.5, 6.8],
] as const;
const FIELD = [
  [10.18, 0], [10.25, 1.1], [10.45, 1.8], [10.75, 2.6], [11.15, 3.2], [11.75, 3.75], [12.4, 4.1], [13.1, 4.35], [14.8, 4.65],
  [18, 5], [22, 5.5], [27.5, 6.02], [32, 6.4], [36.5, 6.62], [40, 6.78],
] as const;
const FIELD_END = [[44.5, 6.8], [48, 6.6], [54.4, 6.45], [54.1, 4.8]] as const;
/** The rubber that holds the windscreen, the windscreen, and the pane over the upper lamps in its frame. */
const GASKET = [
  [10.7, 0], [10.8, 1.3], [11.05, 2.35], [11.45, 3.1], [12, 3.6], [12.9, 3.98], [15.45, 4.45], [19, 4.95], [23.2, 5.4], [24.3, 5.3], [24.75, 4.65], [24.95, 3.3], [25.15, 1.6], [25.2, 0],
] as const;
const GLASS = [
  [11.15, 0], [11.25, 1.2], [11.5, 2.1], [11.95, 2.95], [12.4, 3.35], [13.1, 3.6], [15.3, 4], [18, 4.35], [21.5, 4.75], [23.1, 4.85], [23.85, 4.5], [24.1, 3.4], [24.3, 1.8], [24.35, 0],
] as const;
const HIGH_LAMP = [[26.85, 0], [26.85, 1.35], [27.15, 1.55], [27.6, 1.55], [30.4, 1.42], [30.95, 1.25], [31.15, 0.95], [31.2, 0]] as const;
const HIGH_GLASS = [[27.2, 0], [27.2, 1.2], [29.6, 1.12], [29.6, 0]] as const;

/** Half the cover over the coupler, seen from in front, from the top down. */
const COVER = curve([[0, 9.7], [1.2, 9.68], [2.2, 9.55], [3.1, 9.3], [3.75, 9], [4.2, 8.7], [4.5, 8.3], [4.7, 7.5], [4.87, 6.3], [4.72, 5.75], [4.4, 5.15], [3.9, 4.6], [3.1, 4.1], [2.1, 3.8], [1, 3.68], [0, 3.65]], 2);

/**
 * The joint round the cover of a coupler, through points seen from in front: a
 * strip of rubber whose back stands out a little and whose edges lie in the
 * skin, so that it does not hover where the nose is seen from the side.
 */
export function joint(hull: Hull, line: Line, wide: number): THREE.BufferGeometry {
  const { position: flat, normal: facing } = hull.seam(line, 1.75 * wide).attributes;
  const [position, normal, index]: number[][] = [[], [], []];
  for (let i = 0; i < flat.count; i += 2) {
    const up = new THREE.Vector3().fromBufferAttribute(facing, i);
    const [left, right] = [i, i + 1].map((k) => new THREE.Vector3().fromBufferAttribute(flat, k));
    // a seam lies 0.16 above the skin
    [left.clone(), left.clone().lerp(right, 0.5), right].forEach((q, k) => {
      position.push(...q.addScaledVector(up, k === 1 ? -0.08 : -0.22).toArray());
      normal.push(...up.toArray());
      const at = (3 * i) / 2 + k;
      if (i && k) index.push(at - 4, at - 3, at, at - 4, at, at - 1);
    });
  }
  const strip = new THREE.BufferGeometry();
  strip.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  strip.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  strip.setIndex(index);
  return madeUp(strip, { nets: [grid(0, flat.count / 2 - 1, 2)], play: LAID });
}

function face(kit: Car, hull: Hull, open: boolean): void {
  const up = (points: Line, by: number) => over(hull.onTop(points), by);
  railwayBadge(kit, hull, 6.65, 0.75, '#c07a3e');
  const [black, rubber] = [paint('#171b1f'), paint('#2a2d30', 'bare')];
  // what meets along a line has the same points there, so that nothing lies over anything else
  const parts: ReadonlyArray<readonly [colour: string, line: Line]> = [
    [MASK_GREY, between(MASK, [...RIM, ...FIELD_END.slice(1)])],
    [RED, between(RIM, FIELD)],
    [PANEL, between([...FIELD, ...FIELD_END, [54.1, 0]], [...GASKET, ...HIGH_LAMP])],
    ['#23292e', between(GASKET, GLASS)],
    ['#53666f', GLASS],
    ['#b6bdbd', between(HIGH_LAMP, HIGH_GLASS)],
    ['#6d7a80', HIGH_GLASS],
    ['#33393d', between(LAMP_OUT, LAMP_IN)],
  ];
  for (const s of [1, -1] as const) {
    const on = (half: Line): Line => half.map(([d, a]) => [d, s * a] as const);
    for (const [colour, line] of parts) kit.add(paint(colour), up(on(line), 0.05));
    kit.add(paint(RED), hull.onSide(SWOOSH, s).translate(0, 0, s * 0.04));
    kit.add(paint('#a7b1b3'), up(on(LAMP_GLASS), 0.1));
    kit.lens('head', up(oval(28.4, s * 0.6, 0.75, 0.45, 18), 0.12));
    kit.lens('head', up(oval(12.6, s * 5.42, 0.6, 0.2, 16), 0.16));
    kit.lens('head', up(oval(10.3, s * 4.91, 0.6, 0.18, 16), 0.16));
    for (const { edge, white, red } of GLOW) {
      kit.lens('head', up(on([...edge, ...white]), 0.16));
      kit.lens('tail', up(on([...edge, ...red]), 0.21), true);
    }
    if (!open) kit.add(rubber, joint(hull, COVER.map(([a, y]) => [s * a, y] as const), 0.12));
  }
  // the cover over the coupler opens down the middle
  if (!open) kit.add(paint('#5b6f86', 'bare'), joint(hull, [[0, 9.65], [0, 8.6], [0, 7.4], [0, 6.5], [0, 5.55], [0, 4.6], [0, 3.7]], 0.09));
  // two arms side by side, whose feet are in the middle, hold the wiper's blade along the edge of the glass
  const above = (d: number, a: number, by: number): [number, number, number] => hull.crown(d, a, by).toArray();
  const thin = (points: ReadonlyArray<readonly [number, number, number]>, wide: number): void => {
    points.slice(1).forEach((q, i) => kit.add(black, bar(above(...points[i]), above(...q), wide)));
  };
  thin([[9.8, 0.3, 0.2], [11.5, -1.6, 0.5], [13.4, -2.75, 0.5], [15.6, -3.35, 0.45]], 0.13);
  thin([[9.8, -0.05, 0.2], [11.5, -1.95, 0.5], [13.2, -2.98, 0.5], [14.9, -3.3, 0.45]], 0.13);
  thin([[11.7, -2.7, 0.25], [15.3, -3.4, 0.4], [18.4, -4.05, 0.25]], 0.18);
  kit.add(black, rod(0.42, 0.5, 'y', ...above(9.75, 0.12, 0.08), 12));
  // the plough under the nose, and what holds it
  const plate = (half: Line, y0: number, y1: number) => slab(twin(half).map(([d, a]) => [CAB / 2 - d, a] as const), y0, y1);
  kit.add(paint('#7d8080'), plate(curve([[27, 6.6], [22, 6.2], [17.5, 5.75], [13.5, 5.15], [10.7, 4.2], [8.6, 3.1], [7.1, 1.75], [6.5, 0]], 3), 0.9, 2.05));
  kit.add(paint('#454745'), plate([[20, 5.2], [13, 4.4], [10, 3], [8.4, 1.6], [8, 0]], 2, 3.6));
}

/** Lays something thin on the roof, `up` above it, between two distances from the front of a car and two from its middle. */
type Lay = (from: number, to: number, a0: number, a1: number, up: number, colour: Paint) => void;

/** What lies on the roof of a car so long and follows its curve: a single thing, and one on either side of the middle. */
export function roofing(kit: Car, hull: Hull, length: number): [laid: Lay, both: Lay] {
  const laid: Lay = (from, to, a0, a1, up, colour) => {
    const parts = Math.max(1, Math.round((a1 - a0) / 1.6));
    const top = Array.from({ length: parts + 1 }, (_, i) => hull.crown(100, a1 + ((a0 - a1) * i) / parts, up)).map(({ z, y }) => [z, y] as const);
    const foot = ([z, y]: readonly [number, number]) => [z, y - up - 0.3] as const;
    kit.add(colour, prism([foot(top[0]), ...top, foot(top[parts])], length / 2 - to, length / 2 - from));
  };
  const both: Lay = (from, to, a0, a1, up, colour) => {
    laid(from, to, a0, a1, up, colour);
    laid(from, to, -a1, -a0, up, colour);
  };
  return [laid, both];
}

export function cr300af(model: string, livery: Livery): Car {
  const kind = plainModel(model);
  const cab = kind === 'cab';
  const open = openAt('cr300af', model);
  const L = cab ? CAB : FUXING_MIDDLE;
  return buildStreamliner({
    length: L,
    stations: cab ? NOSE : BODY,
    wells: true,
    hood: '#c9bfa6',
    px: cab ? 16 : 12,
    open,
    side: (pen) => side(pen, livery, kind),
    fit: (kit, hull) => {
      const x = (d: number): number => L / 2 - d;
      const [laid, both] = roofing(kit, hull, L);
      const [grey, dark, seam, pale] = [paint(STRIPE), paint('#4a5158'), paint(SEAM), paint('#b4d0f0')];
      /** The air conditioning by the end of a car: small grilles in a row on either side of the large ones. */
      const cooler = (end: number, back: 1 | -1): void => {
        const span = (from: number, to: number): [number, number] => (back > 0 ? [end - to, end - from] : [end + from, end + to]);
        for (let i = 0; i < 4; i++) both(...span(4.6 + i * 2.6, 6.9 + i * 2.6), 4, 5.2, 0.14, dark);
        both(...span(1.6, 20.6), 6.05, 6.2, 0.08, seam);
        for (const from of [7.8, 11.9]) laid(...span(from, from + 3.9), -2.55, 2.55, 0.14, dark);
        laid(...span(21.6, 22), -5, 5, 0.1, seam);
      };
      /** The cover between two cars is dark across the roof. */
      const join = (end: number, out: 1 | -1): void => laid(Math.min(end + out * 0.1, end + out * 1.5), Math.max(end + out * 0.1, end + out * 1.5), -8.7, 8.7, -0.28, dark);
      join(L, 1);
      if (cab) {
        cooler(L, 1);
        both(66, L - 1.4, 2.6, 4.7, 0.06, grey);
        laid(54, 66.2, -4.75, 4.75, 0.18, pale);
        laid(56.8, 59.8, -1.3, 1.3, 0.28, dark);
        laid(59.6, 62.2, 1.2, 3, 0.28, dark);
        for (let d = 73; d < 130; d += 9.3) kit.add(grey, slabUp([[x(d) - 0.9, 25.2], [x(d) + 0.8, 25.2], [x(d) - 0.35, 25.95]], 0.14));
        face(kit, hull, !!open);
        return;
      }
      join(0, -1);
      cooler(0, -1);
      both(1.4, kind === 'pan' ? 97.5 : L - 1.4, 2.6, 4.7, 0.06, grey);
      if (kind !== 'pan') return;
      // the pantograph stands on a cover over the rear half, from where a cable runs over to the next car
      const [seat, top] = [112, 25.85];
      laid(97, 150, -6.6, 6.6, 0.6, pale);
      singleArm(kit, x(seat), top, 1, 4.9);
      const [brown, cable] = [paint('#7d4238'), paint('#2f3336')];
      for (const z of [-2.6, 0, 2.6]) kit.add(brown, rod(0.4, 1.7, 'y', x(99.5), top + 0.75, z, 10));
      kit.add(M.steel, box(0.35, 0.3, 6, x(99.5), top + 1.7, 0));
      kit.add(paint('#dcd9cc'), box(2, 1.5, 1.7, x(118.6), top + 0.7, 2.2));
      kit.add(cable, rod(0.75, 7, 'x', x(129), top + 1.5, 0, 12), rod(0.45, 6, 'x', x(135), top + 1.5, 0, 10));
      for (const d of [126.5, 137]) kit.add(brown, rod(0.4, 1.6, 'y', x(d), top + 0.7, 0, 10));
      const run = [[137, top + 1.5], [146, top + 1.7], [152, top + 1.4], [155.6, top + 0.7], [L + 0.4, top - 0.1]] as const;
      run.slice(1).forEach(([d, y], i) => kit.add(cable, bar([x(run[i][0]), run[i][1], 0], [x(d), y, 0], 0.55)));
    },
  });
}
