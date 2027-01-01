import { type Livery, isLong, plainModel } from '../../../data/trains';
import { bar, box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { curve, cutaway, openAt, over, st } from '../bullet';
import { type Car, type Hull, M, type SidePen, type Station, buildStreamliner, oval, singleArm, slab, slabUp, twin } from '../kit';
import { LOOKS, type Look, type Painted } from './cr400af-looks';
import { FUXING_MIDDLE } from './cr400bf';

/**
 * CR400AF. Everything on its sides was measured on a scan of a whole train
 * that has no perspective in it; its nose is where five photographs from in
 * front, from a platform and from above agree with that scan. What it is
 * painted like is in `cr400af-looks`.
 */

const HALF = 10.5;
/** The number of a train of sixteen, which is of another batch. */
const LONG = 2072;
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
const CAB_WINDOW = [[24.5, 16.02], [24.9, 16.24], [26.1, 16.64], [28.2, 17.25], [31.7, 18.2], [36.1, 19.32], [40, 20.18], [41.2, 20.32], [41.35, 20.15], [39.7, 19.22], [38.1, 18.25], [36.4, 17.28], [34.4, 16.76], [32, 16.3], [29.9, 16], [27.3, 15.96], [25, 15.94]] as const;
const LAMP = [[15.6, 12.8], [17.4, 13.55], [18.5, 14.05], [19.8, 14.6], [21.4, 15.1], [22.7, 15.38], [25.2, 15.45], [28, 15.4], [26.4, 14.95], [24.4, 14.4], [22.6, 13.85], [20.8, 13.4], [18.5, 13.05], [17, 12.85]] as const;
const LAMP_GLASS = [[16.3, 12.95], [18.5, 13.87], [19.9, 14.44], [21.45, 14.94], [22.8, 15.22], [25.2, 15.29], [27.2, 15.27], [26.2, 15.02], [24.4, 14.5], [22.6, 13.97], [20.8, 13.53], [18.5, 13.17], [17, 12.96]] as const;

function side(pen: SidePen, look: Look, car: Painted): void {
  const L = pen.width;
  const at = (d: number): number => L - d;
  const line = (points: ReadonlyArray<readonly [number, number]>) => points.map(([d, y]) => [at(d), y] as const);
  look.ground(pen, car);

  const windows = (d0: number, count: number, wide: number, pitch: number): void => {
    for (let i = 0; i < count; i++) pen.pane(at(d0 + i * pitch + wide), at(d0 + i * pitch), 12.2, 16.55, 0.8, FRAME, 0.14);
  };
  const entry = (d0: number, d1: number): void => {
    const mid = at((d0 + d1) / 2);
    pen.seam(at(d1), at(d0), 7.2, 20.5, '#3d4246', 0.24);
    pen.pane(mid - 1.55, mid + 1.55, 13.5, 18.4, 1.55, FRAME, 0.16);
    pen.fill(at(d1 + 0.5), at(d0 - 0.4), 21.05, 21.2, look.seam);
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
  const [hem, edge] = look.skirt;
  const panels = (seams: number[]): void => seams.forEach((d) => pen.line([[at(d), pen.low], [at(d), hem]], 0.1, '#55544f'));
  const slot = (d: number): void => pen.fill(at(d + 1.9), at(d), 5.45, 5.8, '#33373a');

  if (car.cab) {
    for (const window of look.rising) pen.glazed(line(window), FRAME, 0.16);
    entry(77.6, 84.3);
    display(97.6);
    windows(...look.row);
    if (look.half) windows(look.half, 1, look.row[2] / 2 - 0.4, 0);
    outlet(152.2);
    look.words(pen, car);
    slot(35.8);
    slot(147.4);
    if (look.hatch) {
      pen.seam(at(22.95), at(21), 5, 7, look.seam, 0.12);
      pen.seam(at(22.5), at(21.4), 5.5, 6.3, look.seam, 0.12);
    }
    pen.seam(at(82.4), at(81.3), 5.8, 6.4, look.seam, 0.1);
    pen.fill(at(81.7), at(80.7), 3.1, 3.9, '#2f3234');
    panels([19.2, 56.1, 72.4, 79.6, 86.8, 95, 102.9, 110, 117.9, 125.4]);
    grilles([[73.2, 78.8], [87.9, 93.7], [98.8, 101.7]]);
    pen.line([[0, hem], [at(49.5), hem], [at(24), hem - 0.08]], 0.1, edge);
    return;
  }
  pen.line([[0, hem], [L, hem]], 0.1, edge);
  // a door at either end, and a window to every two rows of seats between them
  entry(2.1, 8.6);
  entry(L - 8.6, L - 2.1);
  windows(32.5, 9, 8.9, 12.26);
  display(32.5);
  display(L - 17.7);
  outlet(16.8);
  look.words(pen, car);
  slot(20.6);
  slot(L - 21);
  panels([36, 45, 52.2, 64.7, 72.8, 80.7, 88.4, 95.8, 104.1, 114.2]);
  grilles([[38.5, 44], [45.8, 51.3], [66, 71.6], [74, 79.5], [81.7, 87.3], [89.3, 94.9], [106.4, 111.9], [116.8, 119.5]]);
}

/** Half the windscreen, seen from above. */
const GLASS = [
  ...curve([[16.9, 0], [17, 1.2], [17.4, 2.5], [18, 3.3], [19.2, 3.85], [21, 4.1], [24.1, 4.35], [27.5, 4.6], [29.7, 4.6], [31.3, 4.2], [32.6, 3.35], [33.4, 2.2], [33.7, 0.8], [33.7, 0]], 2),
] as const;
/** Half the cover over the coupler, seen from in front, from the top down. */
const COVER = curve([[0, 9.05], [1.2, 8.95], [2.35, 8.75], [3, 8.55], [3.75, 8.1], [4.25, 7.55], [4.75, 6.75], [5, 6.2], [4.9, 5.5], [4.6, 4.85], [4.15, 4.35], [3.5, 3.98], [2.7, 3.78], [1.5, 3.64], [0, 3.6]], 3);

function face(kit: Car, hull: Hull, look: Look, open: boolean): void {
  look.nose(kit, hull);
  kit.add(paint('#53666f'), over(hull.onTop(twin(GLASS)), 0.1 + (look.rise ?? 0)));
  const [frame, lens, black, rubber] = [paint('#5d6469'), paint('#d3dcdb'), paint('#171b1f'), paint('#2a2d30', 'bare')];
  const out = (points: ReadonlyArray<readonly [number, number]>, s: 1 | -1, by: number) => hull.onSide(points, s).translate(0, 0.5 * by, s * by);
  for (const s of [1, -1] as const) {
    kit.add(paint(look.pane), out(CAB_WINDOW, s, 0.14));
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
  const look = LOOKS[livery.id];
  const long = isLong(model);
  return buildStreamliner({
    length: L,
    stations: cab ? NOSE : BODY,
    wells: true,
    hood: look.hood,
    px: cab ? 16 : 12,
    open,
    side: (pen) => side(pen, look, { cab, long, pan: kind === 'pan', number: long ? LONG : livery.number! }),
    fit: (kit, hull) => {
      const [plate, dark, middle, tan] = look.roof.map((colour) => paint(colour));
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
        face(kit, hull, look, !!open);
        return;
      }
      damper(1);
      unit(4.8, 25.6, -1);
      if (kind !== 'pan') return;
      // the pantograph lies in a tray, from where a cable runs along the roof and over to the next car
      const seat = L - 38;
      kit.add(plate, box(44, 0.5, 12, x(seat), 25.12, 0));
      for (const z of [-6.2, 6.2]) kit.add(paint(look.body), slabUp([[x(seat) - 22, 24.4], [x(seat) - 20, 25.9], [x(seat) + 19, 25.9], [x(seat) + 23, 24.4]], 0.2, z));
      singleArm(kit, x(seat), 25.3, 1, 4.9);
      kit.add(dark, box(seat - 44, 0.7, 0.9, x((seat + 12) / 2), 25.5, 1.6));
      for (const d of [seat - 16, seat - 12, seat + 14]) kit.add(M.insulator, rod(0.6, 1.6, 'y', x(d), 25.9, 1.6, 10));
      kit.add(M.steel, bar([x(seat - 16), 26.7, 1.6], [x(seat - 3.4), 26.4, 1.6], 0.3), bar([x(seat + 14), 26.7, 1.6], [x(L - 3), 26.9, 1.6], 0.3), bar([x(L - 3), 26.9, 1.6], [x(L), 26, 1.6], 0.3));
    },
  });
}
