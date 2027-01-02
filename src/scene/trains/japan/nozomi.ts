import type * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { box } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { MIDDLE, belly, curve, door, over, row, skirted, st } from '../bullet';
import { type Car, type Hull, type SidePen, type Station, buildStreamliner, oval, prism, singleArm, slabUp, tapered, twin } from '../kit';

/**
 * The 300 series, the first "Nozomi": a wedge of a nose with a dark strip from
 * lamp to lamp. Everything on the nose is where six photographs taken from
 * different sides agree that it is.
 */

const HALF = 10.56;
const CAB = 162.8;
const [WHITE, ROOF, GREY] = ['#f2f0e9', '#dad7ce', '#c3b49e'];
const [SEAM, DARK] = ['#8d8f90', '#2a2e32'];

const FULL = st(60, 22.81, 4.25, HALF, 11.8, 3.2, 0.39);
const SHAPE: Station[] = [
  st(0, 3.55, 0.75, 2.48, 1.66, 2.17, 0.2),
  st(0.4, 4.76, 0.75, 3.19, 1.77, 2.16, 0.3),
  st(1.2, 6.82, 0.75, 4.11, 2, 2.16, 0.4),
  st(2.5, 8.91, 0.75, 5.4, 2.41, 2.22, 0.5),
  st(4.5, 10.75, 0.75, 6.49, 3.18, 2.44, 0.6),
  st(7, 12.57, 0.75, 7.39, 4.12, 2.64, 0.6),
  st(10, 14.7, 0.75, 8.44, 5.19, 2.79, 0.7),
  st(14, 16.97, 4.25, 9.29, 6.54, 3.06, 0.15),
  st(18, 18.79, 4.25, 9.92, 7.81, 3.17, 0.22),
  st(22, 20.73, 4.25, 10.29, 9.1, 3.39, 0.29),
  st(27, 21.85, 4.25, 10.5, 10.55, 4.02, 0.35),
  st(33, 22.3, 4.25, HALF, 11.5, 3.55, 0.38),
  st(42, 22.73, 4.25, HALF, 11.81, 3.33, 0.39),
  FULL,
];
/** The apron under the nose ends in a slant, in front of the first bogie. */
const NOSE = skirted(SHAPE, [[10.4, 0.75], [11.3, 0.85], [12.3, 1.2], [13.2, 1.7], [14.3, 2.35], [15.4, 2.95], [16.4, 3.5], [17.1, 4.05], [17.3, 4.25]]);

/** The band starts in front of the crew's door, in two points: the thin line over it, and the wide one. */
const LINE = [[30.4, 11.8], [29.4, 11.72], [28.4, 11.45], [25.9, 10.7], [23.4, 9.85], [20.9, 8.97], [21.75, 8.97], [23.4, 9.52], [25.9, 10.37], [28.6, 11.15], [29.6, 11.42], [30.6, 11.5]] as const;
const BAND = [[31.4, 11.2], [30.3, 11.14], [29.2, 10.92], [26.7, 10.2], [24.6, 9.5], [22.6, 8.92], [31.4, 8.92]] as const;

function side(pen: SidePen, livery: Livery, kind: string): void {
  const L = pen.width;
  const cab = kind === 'cab';
  const at = (d: number): number => L - d;
  const blue = livery.body;
  pen.fill(0, L, pen.low, pen.high, WHITE);
  if (cab) pen.poly([[0, 21.3], ...curve([[44, 21.3], [41, 21.38], [38.8, 21.55], [37, 21.8], [35.7, 22.1], [34.9, 22.45], [34.6, 23]]).map(([d, y]) => [at(d), y] as const), [0, 23]], ROOF);
  else pen.fill(0, L, 21.3, pen.high, ROOF);
  const from = cab ? at(30.5) : L;
  pen.fill(0, from, 8.92, 11.2, blue);
  pen.fill(0, from, 11.5, 11.8, blue);
  // where one car ends and the next begins
  pen.fill(0, 0.6, pen.low, pen.high, '#ded5bd');
  if (!cab) pen.fill(L - 0.6, L, pen.low, pen.high, '#ded5bd');

  const entry = (x: number): void => {
    door(pen, x - 2.25, x + 2.25, 7.95, 19.5, [14.9, 18.35], SEAM, 2.1);
    pen.fill(x - 1.9, x + 1.9, 7.5, 7.9, '#a5a6a2');
    pen.fill(x - 2.7, x + 2.7, 20, 20.15, '#a9aaa6');
  };
  /** Where the train is going, on a blind beside a door. */
  const blind = (x: number): void => {
    pen.round(x - 1.5, x + 1.5, 17.8, 19.1, 0.25, DARK);
    pen.text('のぞみ', x, 18.45, 0.75, '#e9d9a8', 2.6);
    pen.backlit(x - 1.4, x + 1.4, 17.9, 19);
  };
  const plaque = (x: number, n: number): void => {
    pen.round(x - 0.5, x + 0.5, 17.95, 19.05, 0.12, '#2f4688');
    pen.text(String(n), x, 18.5, 0.85, '#f3f2ee', 0.8);
  };
  const windows = (x0: number, count: number, pitch: number): void => row(pen, x0, count, pitch, 4.4, 12.45, 16.5, 1.2);
  const code = (text: string, x: number): void => pen.text(text, x, 8.25, 0.8, '#8f8d88');

  if (cab) {
    const placed = (points: ReadonlyArray<readonly [number, number]>) => points.map(([d, y]) => [at(d), y] as const);
    pen.poly(placed(LINE), blue);
    pen.poly(placed(BAND), blue);
    pen.line(placed([[17.2, 4.3], [0.5, 4.3]]), 0.15, '#3a3d42'); // above the apron
    // the crew's door, between two hand rails
    pen.seam(at(37.3), at(33.9), 8.2, 19.2, SEAM, 0.14);
    pen.pane(at(36.5), at(34.6), 13.5, 17.7, 0.7, '#30343a', 0.12);
    pen.fill(at(37), at(36.1), 11.85, 12.8, '#55595c');
    for (const d of [33.4, 37.85]) pen.line([[at(d), 8.7], [at(d), 16.1]], 0.2, '#5c6064');
    entry(at(41));
    plaque(at(45.4), 1);
    blind(at(51.2));
    windows(at(50.8 + 12 * 6.56 + 2.2), 13, 6.56);
    pen.fill(at(137.5), at(136.9), 14.9, 15.8, '#4a4e52');
    pen.fill(at(36.3), at(35.3), 5.2, 5.85, '#33363a');
    pen.round(at(29.1), at(27.3), 5.6, 6, 0.15, '#33363a');
    code(`323-${livery.number}`, at(47.5));
    return;
  }
  if (kind === 'mate') {
    // washrooms at the rear end
    entry(L - 12.4);
    plaque(L - 16.6, 3);
    windows(L - 21.8 - 16 * 6.48 - 2.2, 17, 6.48);
    entry(L - 131.5);
    blind(L - 148.6);
    code(`329-${livery.number}`, L - 24);
    return;
  }
  entry(L - 6.6);
  entry(5.6);
  blind(L - 135.2 - 1.5);
  if (kind === 'green') {
    // first class: wider apart, and the four-leaved clover beside the doors
    windows((L - 16 * 7.25 - 4.4) / 2, 17, 7.25);
    for (const x of [L - 14.6, 9.7]) pen.disc(x, 18.5, 0.6, '#5fa36a');
    plaque(L - 10.8, 10);
    code(`318-${livery.number}`, L - 24);
    return;
  }
  windows(L - 19.9 - 19 * 6.5 - 2.2, 20, 6.5);
  plaque(L - 11, kind === 'motor' ? 12 : 4);
  code(`${kind === 'motor' ? '328' : '326'}-${livery.number}`, L - 24);
}

/** Seen from above: the windscreen as far as the pillars, a pillar, and one of the two panes. */
const SCREEN = [[15.55, 0], [15.6, 1.7], [15.85, 3.2], [16.4, 4.7], [17.1, 5.8], [18.2, 7], [23.9, 7], [22.7, 5.4], [22, 3.6], [21.85, 1.8], [21.8, 0]] as const;
const PILLAR = [[17.95, 6.72], [18.5, 7.3], [24.15, 7.25], [23.6, 6.68]] as const;
const PANE = [[16.05, 0.42], [16.1, 1.7], [16.35, 3.1], [16.9, 4.55], [17.55, 5.55], [18.35, 6.4], [23.05, 6.35], [22.25, 5.2], [21.6, 3.5], [21.4, 1.8], [21.35, 0.42]] as const;
/** The glass round the corner, seen from the side: its edge, and the pane. */
const CORNER = [[17.7, 17.55], [18.5, 17.42], [19.4, 17.22], [20.5, 17.15], [21.8, 17.27], [23.3, 17.5], [25, 17.75], [27.25, 18.05], [27.2, 18.9], [27.35, 19.6], [27.55, 20.15], [27.8, 20.6], [26, 20.62], [23.6, 20.45], [20.6, 19.05]] as const;
const CORNER_PANE = [[18.95, 17.6], [19.6, 17.47], [20.6, 17.43], [21.8, 17.55], [23.3, 17.8], [25, 18.06], [26.85, 18.34], [26.85, 19], [27, 19.7], [27.25, 20.28], [26, 20.34], [24.2, 20.25], [21.3, 19]] as const;
const [LAMP, REFLECTOR] = [
  [[2.92, 8.18], [3.58, 9.68], [4.7, 9.71], [5.7, 9.71], [6.6, 9.68], [7, 9.58], [7.25, 9.35], [7.35, 9.05], [7.28, 8.75], [7.05, 8.48], [6.7, 8.3], [6.1, 8.2], [5.2, 8.17], [4.2, 8.16]],
  [[3.26, 8.36], [3.76, 9.5], [4.7, 9.54], [5.7, 9.54], [6.55, 9.51], [6.87, 9.42], [7.07, 9.23], [7.15, 9.03], [7.1, 8.8], [6.92, 8.6], [6.62, 8.45], [6.05, 8.37], [5.2, 8.34], [4.2, 8.33]],
] as const;
/** Half the cover over the coupler, seen from in front, from the top down. */
const COVER = curve([[0, 12.25], [1.1, 12.25], [2.1, 12.22], [2.42, 12.05], [2.5, 11.7], [2.47, 9.7], [2.45, 8.15], [2.47, 6], [2.48, 4.6], [2.44, 3.8], [2.2, 3.52], [1.1, 3.45], [0, 3.42]], 3);

function face(kit: Car, hull: Hull): void {
  const post = paint('#8b9192');
  type Points = ReadonlyArray<readonly [number, number]>;
  const turn = (seen: Points, s: number) => seen.map(([d, a]) => [d, s * a] as const); // from above
  const flip = (seen: Points, s: number) => seen.map(([a, y]) => [s * a, y] as const); // from in front
  const lift = (shape: THREE.BufferGeometry, s: number, by: number) => shape.translate(by * 0.4, by * 0.4, s * by);
  kit.add(paint(DARK), hull.onTop(twin(SCREEN)));
  for (const s of [-1, 1] as const) {
    kit.add(paint(DARK), hull.onSide(CORNER, s));
    kit.add(paint('#44565e'), over(hull.onTop(turn(PANE, s))));
    kit.add(paint('#3d4c53'), lift(hull.onSide(CORNER_PANE, s), s, 0.06));
    kit.add(post, over(hull.onTop(turn(PILLAR, s)), 0.09));
    // a step on the roof
    kit.add(paint('#6b6d6c'), box(1.3, 0.35, 0.3, CAB / 2 - 23.2, 21.12, s * 3.4));

    kit.add(paint('#262a2e'), hull.onFront(flip(LAMP, s)));
    kit.add(paint('#a08f78'), over(hull.onFront(flip(REFLECTOR, s)), 0.05));
    for (const [a, y, r] of [[4.72, 9.05, 0.42], [5.9, 9.05, 0.42], [4.72, 8.5, 0.16], [5.9, 8.5, 0.16]]) {
      kit.lens('head', over(hull.onFront(oval(s * a, y, 0.44, r, 18)), 0.1));
      kit.lens('tail', over(hull.onFront(oval(s * a, y, 0.46, r + 0.02, 18)), 0.13), true);
    }
    kit.add(paint('#4a4d50', 'bare'), hull.seam(flip(COVER, s), 0.13));
    kit.add(paint('#55585b', 'bare'), over(hull.onFront(oval(s * 2.12, 3.92, 0.13, 0.13, 10)), 0.03));
    // a plate at the foot of the apron, held by six bolts
    kit.add(paint('#77797a', 'bare'), hull.seam(flip([[3.5, 1.97], [4.6, 1.93], [5.72, 1.88], [5.6, 0.95], [4.55, 0.95], [3.5, 0.95], [3.5, 1.97]], s), 0.1));
    for (const a of [3.75, 4.6, 5.4]) for (const y of [1.15, 1.7]) kit.add(paint('#77797a', 'bare'), over(hull.onFront(oval(s * a, y, 0.08, 0.08, 8)), 0.03));
  }
  kit.add(paint('#666b6c'), hull.onFront([[-2.94, 8.17], [2.94, 8.17], [3.56, 9.68], [-3.56, 9.68]]));
  kit.add(post, over(hull.onTop([[15.65, -0.22], [21.8, -0.22], [21.8, 0.22], [15.65, 0.22]]), 0.09));
  kit.add(paint('#8a8377'), slabUp([[34.3, 22.2], [37.6, 22.2], [39.2, 24.4], [36.5, 24.4]].map(([d, y]) => [CAB / 2 - d, y] as const), 0.16));
}

/** On the roofs: two walkways from end to end, and on some a pantograph or the cable from it. */
function roof(kit: Car, kind: string): void {
  const cab = kind === 'cab';
  const L = cab ? CAB : MIDDLE;
  const cream = paint('#d8cdb8');
  for (const s of [-1, 1]) {
    // counter-clockwise from in front, on either side
    const across = [[4.8, 22.4], [4.8, 22.62], [2.2, 22.87], [2.2, 22.7]].map(([z, y]) => [s * z, y] as const);
    kit.add(paint(GREY, 'bare'), prism(s > 0 ? across : [...across].reverse(), -L / 2 + 0.6, cab ? CAB / 2 - 41 : L / 2 - 0.6));
  }
  /** A flat box, `d` from the front end, with its foot wider than its top. */
  const low = (d0: number, d1: number, half: number, top: number, slope: readonly [number, number]): void => {
    const [a, b] = [L / 2 - d1, L / 2 - d0];
    kit.add(cream, tapered([[a, half], [b, half], [b, -half], [a, -half]], [[a + slope[0], half - 0.5], [b - slope[1], half - 0.5], [b - slope[1], 0.5 - half], [a + slope[0], 0.5 - half]], 22.5, top));
  };
  if (cab) {
    low(57, 66, 3.4, 23.35, [2.4, 0.4]);
    low(100.5, 111, 3.4, 23.35, [2.4, 0.4]);
  }
  /** Where the cable goes over to the next car. */
  const cable = (end: 1 | -1): void => {
    const [x, half] = [end * (L / 2 - 7), 1.9];
    kit.add(cream, tapered([[x - 3.6, half], [x + 3.6, half], [x + 3.6, -half], [x - 3.6, -half]], [[x - (end > 0 ? 0 : 3), 1.2], [x + (end > 0 ? 3 : 0), 1.2], [x + (end > 0 ? 3 : 0), -1.2], [x - (end > 0 ? 0 : 3), -1.2]], 22.6, 24.9));
    kit.add(paint('#bdb9ae'), box(5, 0.8, 0.8, end * (L / 2 - 1.9), 24, 0));
  };
  if (kind === 'mate') cable(-1);
  if (kind === 'plain') cable(1);
  if (kind !== 'motor') return;
  cable(-1);
  // the arm rises out of a trough between two wedges, with a wall to either side of it
  const x = (d: number): number => L / 2 - d;
  const wedge = (foot: readonly [number, number], top: readonly [number, number]): void => {
    kit.add(cream, tapered([[x(foot[1]), 4.7], [x(foot[0]), 4.7], [x(foot[0]), -4.7], [x(foot[1]), -4.7]], [[x(top[1]), 3.5], [x(top[0]), 3.5], [x(top[0]), -3.5], [x(top[1]), -3.5]], 22.3, 27.2));
  };
  wedge([3.6, 33.6], [21, 33.6]);
  wedge([44.6, 62], [44.6, 49]);
  kit.add(paint('#bdb9ae'), box(4.4, 0.8, 0.8, L / 2 - 1.6, 23.3, 0));
  singleArm(kit, x(38.8), 23, -1, 7.4);
  for (const z of [-1, 1]) {
    kit.add(paint('#a3a6a4'), slabUp([[50.4, 21.2], [43.9, 28.2], [43.2, 28.6], [35.2, 28.6], [34.5, 28.2], [28.9, 21.2]].map(([d, y]) => [x(d), y] as const), 0.42, z * 7.3));
  }
}

export function s300(kind: string, livery: Livery): Car {
  const cab = kind === 'cab';
  return buildStreamliner({
    length: cab ? CAB : MIDDLE,
    stations: cab ? NOSE : [{ ...FULL, d: 0 }],
    side: (pen) => side(pen, livery, kind),
    fit: (kit, hull) => {
      belly(kit, { colour: '#7d776c', length: cab ? CAB : MIDDLE, half: HALF - 0.5, front: cab ? 30 : undefined, low: 1.5 });
      roof(kit, kind);
      if (cab) face(kit, hull);
    },
  });
}
