import { type Livery, isLong, plainModel } from '../../../data/trains';
import { bar, box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { curve, cutaway, openAt, over, st } from '../bullet';
import { type Car, type Hull, M, type SidePen, type Station, buildStreamliner, oval, singleArm, slab, slabUp, twin } from '../kit';
import { FUXING_MIDDLE, crMark, railwayBadge, spaced } from './cr400bf';

/**
 * CR400AF. Everything on its sides was measured on a scan of a whole train
 * that has no perspective in it; its nose is where five photographs from in
 * front, from a platform and from above agree with that scan.
 */

const HALF = 10.5;
/** The number of a train of sixteen, which is of another batch. */
const LONG = 2072;
const SILVER = '#d0cec6';
const SHADE = '#bfbdb5';
const SKIRT = '#7c7b74';
const BAND = '#363b40';
const ROOF = '#4d5359';
const PANEL = '#3a4046';
const RED = '#b3303a';
const SEAM = '#85847d';
const FRAME = '#74797c';

const FULL = st(66, 25.3, 1.4, HALF, 10.5, 3.3, 2.3);
const SHAPE: Station[] = [
  st(0, 6.85, 5.1, 1.5, 5.84, 1.63, 0.5),
  st(0.8, 7.49, 4.3, 2.54, 5.94, 1.64, 1.3),
  st(2.5, 8.68, 3.5, 4.01, 6.16, 1.68, 1.8),
  st(5, 9.93, 2.65, 5.53, 6.46, 1.73, 2.2),
  st(9, 11.54, 2, 6.94, 6.89, 1.77, 2.3),
  st(14, 13.48, 1.7, 8.18, 7.43, 1.91, 2.3),
  st(20, 16.08, 1.6, 8.74, 8.09, 2.14, 2.3),
  st(27, 18.68, 1.5, 9.45, 8.85, 2.37, 2.3),
  st(35, 21.39, 1.4, 9.87, 9.56, 2.43, 2.3),
  st(44, 23.72, 1.4, 10.02, 10.1, 2.41, 2.3),
  st(54, 24.98, 1.4, 10.42, 10.42, 2.71, 2.3),
  FULL,
];

const CAB = 170.8;
const past = (pivot: number) => [[pivot - 12.8, 1.4], [pivot - 11.9, 3.95], [pivot + 12.7, 3.95], [pivot + 13.3, 1.4]] as const;
const NOSE = cutaway([...SHAPE, { ...FULL, d: 168 }], [[24.6, 1.5], [25.2, 2.4], [26.4, 3.3], [27.7, 3.95], [49.1, 3.95], [49.8, 1.4], ...past(147.85)]);
const BODY = cutaway([{ ...FULL, d: 0 }, { ...FULL, d: FUXING_MIDDLE }], [...past(23), ...past(FUXING_MIDDLE - 23)]);

/** On the flank, as distances from the tip and heights. */
const SWOOSH = [
  ...curve([[9.5, 7], [11.1, 7.8], [12.9, 8.6], [15.2, 9.6], [17.4, 10.5], [19.8, 11.3], [22.1, 12], [24.5, 12.65], [26.8, 13.25], [29.1, 13.75], [31.5, 14.25], [33.8, 14.65], [36.2, 15], [38.3, 15.27], [40.9, 15.65], [43.4, 15.95], [45.9, 16.17], [49.5, 16.4]], 2),
  ...curve([[49.5, 16.4], [45.9, 16.08], [41.8, 15.5], [38.3, 14.98], [36, 14.52], [33.8, 13.88], [31.5, 13.08], [29.1, 12.18], [26.7, 11.28], [24.5, 10.42], [22.8, 9.66], [21, 8.8]], 2).slice(1),
  ...curve([[21, 8.8], [24.5, 9.07], [29.1, 9.6], [38.3, 10.1], [44, 10.38]], 2).slice(1),
  ...curve([[44, 9.68], [38.3, 9.4], [29.1, 8.9], [24.5, 8.52], [19.8, 8.17], [15.2, 7.7], [12.3, 7.35], [9.5, 7]], 2),
];
const CAB_WINDOW = [[24.5, 16.02], [24.9, 16.24], [26.1, 16.64], [28.2, 17.25], [31.7, 18.2], [36.1, 19.32], [40, 20.18], [41.2, 20.32], [41.35, 20.15], [39.7, 19.22], [38.1, 18.25], [36.4, 17.28], [34.4, 16.76], [32, 16.3], [29.9, 16], [27.3, 15.96], [25, 15.94]] as const;
const LAMP = [[15.6, 12.8], [17.4, 13.55], [18.5, 14.05], [19.8, 14.6], [21.4, 15.1], [22.7, 15.38], [25.2, 15.45], [28, 15.4], [26.4, 14.95], [24.4, 14.4], [22.6, 13.85], [20.8, 13.4], [18.5, 13.05], [17, 12.85]] as const;
const LAMP_GLASS = [[16.3, 12.95], [18.5, 13.87], [19.9, 14.44], [21.45, 14.94], [22.8, 15.22], [25.2, 15.29], [27.2, 15.27], [26.2, 15.02], [24.4, 14.5], [22.6, 13.97], [20.8, 13.53], [18.5, 13.17], [17, 12.96]] as const;

/** The black of the windows comes to a point in front; its upper edge, and the windows in its rising part. */
const BAND_TOP = [[23.1, 9.33], [24.7, 9.95], [26.9, 10.9], [29.3, 11.8], [31.7, 12.68], [34, 13.42], [36.2, 14.05], [38.5, 14.55], [43, 15.27], [47.6, 15.85], [52.2, 16.35], [56.8, 16.7], [61.5, 17], [66.2, 17.2], [70.7, 17.35], [75.3, 17.4]] as const;
const BAND_LOW = [[75.3, 11.5], [66.2, 11.4], [56.8, 11.2], [47.6, 10.98], [38.3, 10.45], [29.1, 9.8]] as const;
const WINDOWS = [
  [[34.4, 10.65], [35.1, 11.8], [36.4, 13.7], [37.4, 14.1], [39.1, 14.6], [40.9, 14.88], [42.5, 14.85], [42.1, 13.1], [41.5, 11.4], [41, 11.05], [38.3, 10.85]],
  [[46.2, 11.25], [46.4, 12.2], [47.1, 14.5], [47.6, 15.5], [48.5, 15.78], [53.5, 16], [56.4, 16.05], [56.8, 15.75], [56.3, 13.6], [55.7, 11.9], [55, 11.45], [49.7, 11.25]],
  [[60.2, 11.8], [60.6, 13.3], [61.2, 15.7], [61.8, 16.4], [66.2, 16.5], [70.7, 16.6], [71, 16.3], [70.5, 15], [69.7, 12.6], [69, 12], [63.6, 11.8]],
] as const;

function side(pen: SidePen, livery: Livery, kind: string, long: boolean): void {
  const L = pen.width;
  const cab = kind === 'cab';
  const at = (d: number): number => L - d;
  const line = (points: ReadonlyArray<readonly [number, number]>) => points.map(([d, y]) => [at(d), y] as const);
  pen.fill(0, L, pen.low, pen.high, SILVER);
  // a dark strip along the shoulders of the roof, which is paler above it
  pen.fill(0, L, 24.5, pen.high, '#bcbfc3');
  pen.fill(0, cab ? at(60) : L, 23.7, 24.5, ROOF);
  if (cab) {
    pen.poly([[0, 10.2], ...line([[75.3, 10.2], [66.2, 10.2], [56.8, 10], [47.6, 9.8], [38.3, 9.4], [29.1, 8.9], [19.8, 8.15], [9.5, 7], [4, 6.2], [0, 5.8]]), [L, pen.low], [0, pen.low]], SHADE);
    pen.poly([[0, 4.8], ...line([[30, 4.8], [24, 4.72], [19.2, 4.45], [15.2, 4.1], [10.7, 3.7], [6, 3]]), [at(5.4), pen.low], [0, pen.low]], SKIRT);
    pen.poly([[0, 17.4], ...line([...BAND_TOP].reverse()), ...line([...BAND_LOW].reverse()), [0, 11.5]], BAND);
    pen.poly([[0, 11], ...line([[75.3, 11], [66.2, 10.9], [56.8, 10.75], [47.6, 10.5], [43, 10.33], [43, 9.63], [47.6, 9.8], [56.8, 10], [66.2, 10.2], [75.3, 10.2]]), [0, 10.2]], RED);
  } else {
    pen.fill(0, L, 4.8, 10.2, SHADE);
    pen.fill(0, L, pen.low, 4.8, SKIRT);
    pen.fill(0, L, 11.5, 17.4, BAND);
    pen.fill(0, L, 10.2, 11, RED);
  }

  const windows = (d0: number, count: number, pitch: number): void => {
    for (let i = 0; i < count; i++) pen.pane(at(d0 + i * pitch + 8.9), at(d0 + i * pitch), 12.2, 16.55, 0.8, FRAME, 0.14);
  };
  const entry = (d0: number, d1: number): void => {
    const mid = at((d0 + d1) / 2);
    pen.seam(at(d1), at(d0), 7.2, 20.5, '#3d4246', 0.24);
    pen.pane(mid - 1.55, mid + 1.55, 13.5, 18.4, 1.55, FRAME, 0.16);
    pen.fill(at(d1 + 0.5), at(d0 - 0.4), 21.05, 21.2, SEAM);
  };
  const display = (d: number): void => pen.fill(at(d + 4.2), at(d), 18.3, 19.35, '#2c2f31');
  const outlet = (d0: number): void => {
    pen.fill(at(d0 + 6.4), at(d0), 21.4, 22.9, '#dedcd4');
    pen.louvre(at(d0 + 6.1), at(d0 + 0.3), 21.75, 22.6, 3, '#4b4a45', '#8a8578');
  };
  const grilles = (spans: ReadonlyArray<readonly [number, number]>): void => {
    for (const [from, to] of spans) {
      pen.fill(at(to), at(from), 2.3, 4, '#4f4e49');
      for (let d = from + 0.5; d < to - 0.2; d += 0.7) pen.line([[at(d), 2.4], [at(d), 3.9]], 0.16, '#98968d');
    }
  };
  const panels = (seams: number[]): void => seams.forEach((d) => pen.line([[at(d), pen.low], [at(d), 4.8]], 0.1, '#55544f'));
  const slot = (d: number): void => pen.fill(at(d + 1.9), at(d), 5.45, 5.8, '#33373a');
  const code = `${long ? LONG : livery.number}`;

  if (cab) {
    for (const w of WINDOWS) pen.glazed(line(w), FRAME, 0.16);
    entry(77.6, 84.3);
    display(97.6);
    spaced(pen, '复兴号', at(114.9), 19.05, 2.6, 5, '#26292c');
    windows(97.7, 4, 12.85);
    crMark(pen, at(158.2), 12.75, '#eeeae0');
    outlet(152.2);
    pen.text(`CR400AF-${long ? 'A-' : ''}${code}`, at(50.2), 8.45, 1.2, '#26292c', undefined, 'hei');
    pen.text(long ? `ZYS ${code}00` : `ZE ${code}08`, at(140.6), 8.45, 0.9, '#45494c', undefined, 'hei');
    pen.text(`350km/h  ${long ? 414 : 209}m`, at(112.2), 6.8, 0.6, '#55595b', undefined, 'hei');
    slot(35.8);
    slot(147.4);
    pen.seam(at(22.95), at(21), 5, 7, SEAM, 0.12);
    pen.seam(at(22.5), at(21.4), 5.5, 6.3, SEAM, 0.12);
    pen.seam(at(82.4), at(81.3), 5.8, 6.4, SEAM, 0.1);
    pen.fill(at(81.7), at(80.7), 3.1, 3.9, '#2f3234');
    panels([19.2, 56.1, 72.4, 79.6, 86.8, 95, 102.9, 110, 117.9, 125.4]);
    grilles([[73.2, 78.8], [87.9, 93.7], [98.8, 101.7]]);
    pen.line([[0, 4.8], [at(24), 4.72]], 0.1, '#5e5d57');
    return;
  }
  pen.line([[0, 4.8], [L, 4.8]], 0.1, '#5e5d57');
  // a door at either end, and a window to every two rows of seats between them
  entry(2.1, 8.6);
  entry(L - 8.6, L - 2.1);
  windows(32.5, 9, 12.26);
  display(32.5);
  display(L - 17.7);
  outlet(16.8);
  const number = `${code}0${kind === 'pan' ? 3 : 7}`;
  pen.text(`二等座车 ZE ${number}`, at(21.5), 8.45, 0.9, '#45494c', undefined, 'hei');
  pen.text(`ZE ${number} 二等座车`, at(136), 8.45, 0.9, '#45494c', undefined, 'hei');
  slot(20.6);
  slot(L - 21);
  panels([36, 45, 52.2, 64.7, 72.8, 80.7, 88.4, 95.8, 104.1, 114.2]);
  grilles([[38.5, 44], [45.8, 51.3], [66, 71.6], [74, 79.5], [81.7, 87.3], [89.3, 94.9], [106.4, 111.9], [116.8, 119.5]]);
}

/** Seen from above, half of each: the red line round the dark front, that front, which runs on over the roof, and the windscreen. */
const RIM = [
  ...curve([[7.25, 0], [7.35, 1], [7.9, 2], [8.9, 2.8], [10, 3.4], [11.4, 3.8], [13, 4.02], [15, 4.3], [17.9, 4.7], [20.8, 5], [23.5, 5.3], [27.2, 5.65], [30.7, 5.9], [35, 6.25], [40.7, 6.42], [46, 6.45]], 2),
  [46, 0],
] as const;
const FRONT = [
  ...curve([[8.1, 0], [8.2, 0.9], [8.6, 1.8], [9.6, 2.65], [10.7, 3.1], [11.9, 3.42], [13.4, 3.62], [15.2, 3.87], [17.6, 4.25], [20.2, 4.55], [24.1, 4.95], [28.2, 5.32], [32, 5.7], [36.5, 6.08], [41, 6.27], [46, 6.45], [52, 6.75], [57, 7.1], [64, 7.45], [75.6, 7.55]], 2),
  [75.4, 5.9], [74.5, 3.3], [73.8, 0],
] as const;
const GLASS = [
  ...curve([[16.9, 0], [17, 1.2], [17.4, 2.5], [18, 3.3], [19.2, 3.85], [21, 4.1], [24.1, 4.35], [27.5, 4.6], [29.7, 4.6], [31.3, 4.2], [32.6, 3.35], [33.4, 2.2], [33.7, 0.8], [33.7, 0]], 2),
] as const;
/** Half the cover over the coupler, seen from in front, from the top down. */
const COVER = curve([[0, 9.05], [1.2, 8.95], [2.35, 8.75], [3, 8.55], [3.75, 8.1], [4.25, 7.55], [4.75, 6.75], [5, 6.2], [4.9, 5.5], [4.6, 4.85], [4.15, 4.35], [3.5, 3.98], [2.7, 3.78], [1.5, 3.64], [0, 3.6]], 3);

function face(kit: Car, hull: Hull, open: boolean): void {
  kit.add(paint(RED), hull.onTop(twin(RIM)));
  kit.add(paint(PANEL), over(hull.onTop(twin(FRONT))));
  kit.add(paint('#53666f'), over(hull.onTop(twin(GLASS)), 0.1));
  railwayBadge(kit, hull, 11.05, 1.25, '#b0713c');
  const [frame, lens, black, rubber] = [paint('#5d6469'), paint('#d3dcdb'), paint('#171b1f'), paint('#2a2d30', 'bare')];
  const out = (points: ReadonlyArray<readonly [number, number]>, s: 1 | -1, by: number) => hull.onSide(points, s).translate(0, 0.5 * by, s * by);
  for (const s of [1, -1] as const) {
    kit.add(paint(RED), out(SWOOSH, s, 0));
    kit.add(paint(PANEL), out(CAB_WINDOW, s, 0.14));
    kit.add(frame, out(LAMP, s, 0));
    kit.add(lens, out(LAMP_GLASS, s, 0.06));
    kit.lens('head', out(oval(19.3, 13.78, 0.85, 0.24, 16), s, 0.12));
    kit.lens('head', out(oval(22.6, 14.62, 1.05, 0.3, 16), s, 0.12));
    // the lower edge of the lamp turns red at the rear of a train
    kit.lens('tail', out([[18.4, 13.2], [20.6, 13.52], [22.6, 13.98], [25, 14.68], [26.4, 15.1], [25.6, 15.08], [22.6, 14.24], [20.6, 13.76]], s, 0.1), true);
    if (!open) kit.add(rubber, hull.seam(COVER.map(([a, y]) => [s * a, y] as const), 0.13));
  }
  // the cover over the coupler opens down the middle
  if (!open) kit.add(paint('#6b6a64', 'bare'), hull.seam([[0, 8.95], [0, 8], [0, 7], [0, 6.8], [0, 5.2], [0, 4.4], [0, 3.65]], 0.1));
  // two arms side by side, whose feet are in the middle, hold the wiper's blade along the glass
  const above = (d: number, a: number, by: number): [number, number, number] => hull.crown(d, a, by).toArray();
  const thin = (points: ReadonlyArray<readonly [number, number, number]>, wide: number): void => {
    points.slice(1).forEach((q, i) => kit.add(black, bar(above(...points[i]), above(...q), wide)));
  };
  thin([[16.4, 0, 0.1], [18.7, -1.15, 0.5], [20.5, -2.4, 0.5], [23.8, -2.65, 0.4]], 0.13);
  thin([[16.4, -0.4, 0.1], [18.7, -1.55, 0.5], [20.6, -2.8, 0.5], [23.8, -3.05, 0.4]], 0.13);
  thin([[19.1, -3.1, 0.15], [22.6, -3, 0.35], [26.4, -2.85, 0.15]], 0.18);
  // the plough under the nose
  const x = (d: number): number => CAB / 2 - d;
  const plough = [[20, 8.3], [14, 7.4], [9.5, 5.6], [6.4, 3.3], [6.2, 0]] as const;
  kit.add(paint('#97958c'), slab([...plough.map(([d, a]) => [x(d), a] as const), ...[...plough].reverse().slice(1).map(([d, a]) => [x(d), -a] as const)], 0.95, 2.1));
}

export function cr400af(model: string, livery: Livery): Car {
  const kind = plainModel(model);
  const cab = kind === 'cab';
  const open = openAt('cr400af', model);
  const L = cab ? CAB : FUXING_MIDDLE;
  return buildStreamliner({
    length: L,
    stations: cab ? NOSE : BODY,
    wells: true,
    hood: '#c6c3ba',
    px: cab ? 16 : 12,
    open,
    side: (pen) => side(pen, livery, kind, isLong(model)),
    fit: (kit, hull) => {
      const [dark, plate, middle, tan] = [paint('#474d53'), paint('#c9c8c2'), paint('#a2a49f'), paint('#a99a7c')];
      const x = (d: number): number => L / 2 - d;
      const strip = (from: number, to: number, y: number, wide: number, z = 0, colour = plate): void => {
        kit.add(colour, box(to - from, 0.34, wide, x((from + to) / 2), y, z));
      };
      /** The air conditioning, by the end of a car. */
      const unit = (from: number, to: number, towards: 1 | -1): void => {
        const mid = (from + to) / 2;
        strip(from, to, 25.2, 11);
        strip(mid + towards * 4 - 4, mid + towards * 4 + 4, 25.32, 4.4, 0, dark);
        strip(mid - towards * 5.6 - 3, mid - towards * 5.6 + 3, 25.32, 5.2, 0, middle);
        for (const z of [-4.2, 4.2]) for (let i = 0; i < 5; i++) kit.add(tan, box(1.3, 0.34, 1.7, x(mid + towards * (i * 2 - 0.4)), 25.32, z));
      };
      // from the middle of the roof outwards: grey, a dark trough, and a paler strip down to the dark shoulder
      const [from, to] = cab ? [75, 148.6] : [27, L - 5];
      if (kind !== 'pan') {
        strip(from, to, 25.2, 5, 0, middle);
        for (const z of [-3.4, 3.4]) strip(from, to, 25.16, 1.8, z, dark);
      }
      // dampers between the cars, low on both sides
      const damper = (end: 1 | -1): void => {
        for (const z of [-9.5, 9.5]) kit.add(M.dark, rod(0.75, 2.6, 'x', end * (L / 2 + 0.2), 5.5, z, 12));
      };
      damper(-1);
      if (cab) {
        unit(149.4, 169.6, 1);
        for (const d of [77.7, 83.9, 93.2, 102.8, 109.3, 115.2, 131.1, 146.7]) kit.add(plate, slabUp([[x(d) - 0.9, 25.3], [x(d) + 0.9, 25.3], [x(d) - 0.5, 26.1]], 0.14));
        face(kit, hull, !!open);
        return;
      }
      damper(1);
      unit(4.8, 25.6, -1);
      if (kind !== 'pan') return;
      // the pantograph lies in a tray, from where a cable runs along the roof and over to the next car
      const seat = L - 38;
      kit.add(plate, box(44, 0.5, 12, x(seat), 25.05, 0));
      for (const z of [-6.2, 6.2]) kit.add(paint(SILVER), slabUp([[x(seat) - 22, 24.4], [x(seat) - 20, 25.9], [x(seat) + 19, 25.9], [x(seat) + 23, 24.4]], 0.2, z));
      singleArm(kit, x(seat), 25.3, 1, 4.9);
      kit.add(dark, box(seat - 44, 0.7, 0.9, x((seat + 12) / 2), 25.5, 1.6));
      for (const d of [seat - 16, seat - 12, seat + 14]) kit.add(M.insulator, rod(0.6, 1.6, 'y', x(d), 25.9, 1.6, 10));
      kit.add(M.steel, bar([x(seat - 16), 26.7, 1.6], [x(seat - 3.4), 26.4, 1.6], 0.3), bar([x(seat + 14), 26.7, 1.6], [x(L - 3), 26.9, 1.6], 0.3), bar([x(L - 3), 26.9, 1.6], [x(L), 26, 1.6], 0.3));
    },
  });
}
