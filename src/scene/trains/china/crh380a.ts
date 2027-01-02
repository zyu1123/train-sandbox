import * as THREE from 'three';
import { type Livery, isLong, plainModel } from '../../../data/trains';
import { bar, box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { along, curve, cutaway, openAt, over, st } from '../bullet';
import { type Car, type Hull, M, type SidePen, type Station, buildStreamliner, halfSection, loft, movingArm, oval, slabUp, stationAt, twin } from '../kit';
import { cableEnd, fin, post } from './crh';
import { LOOKS, type Look, WHITE } from './crh380a-looks';

/**
 * CRH380A. Its nose and everything on its sides is where seven photographs,
 * from platforms on either side, from beside the line and from above, agree
 * that it is.
 */

const HALF = 10.5;
const SKIRT = '#85847e';
const PLOUGH = '#8f8d85';
const SEAM = '#8f9294';
const FRAME = '#747a7e';
const DARK = '#2c3034';

const FULL = st(70, 23.05, 1.4, HALF, 10.4, 3.3, 0.7);
/** Under the nose the body ends at the edge of its paintwork; from the back of the plough on it reaches down to the rails. */
const SHAPE: Station[] = [
  st(0, 6.25, 5.75, 1.78, 6.18, 1.95, 1),
  st(0.3, 6.62, 5.15, 2.2, 6.2, 1.97, 1.3),
  st(0.8, 7.2, 4.25, 2.86, 6.23, 2, 1.6),
  st(2.2, 8.43, 3.35, 4.13, 6.29, 2.08, 2.1),
  st(3.9, 9.45, 2.83, 4.9, 6.32, 2.14, 2.2),
  st(4.6, 9.78, 2.8, 5.14, 6.32, 2.15, 1.5),
  st(5.6, 10.2, 3.05, 5.47, 6.3, 2.15, 0.9),
  st(8, 10.99, 3.48, 6.11, 6.23, 2.13, 0.6),
  st(13, 12.4, 3.95, 7.21, 6.09, 2.06, 0.2),
  st(14.7, 12.85, 4.05, 7.61, 6.09, 2.05, 0.15),
  st(15, 12.92, 0.65, 7.68, 6.09, 2.05, 2),
  st(19, 13.96, 0.65, 8.59, 6.15, 2.04, 2),
  st(26, 16.01, 1, 9.8, 6.52, 2.04, 1.5),
  st(34, 18.95, 1.3, 10.3, 7.18, 2.04, 1),
  st(43, 21.34, 1.4, 10.36, 8.07, 2.15, 0.7),
  st(54, 22.49, 1.4, HALF, 9.16, 2.7, 0.7),
  FULL,
];

const CAB = 164.1;
const MIDDLE = 153.1;
const PIVOT = 21.875;
/** The skirts are open over the wheels: heights at distances from a pivot. */
const past = (pivot: number) => ([[-11.2, 1.4], [-10.3, 2.3], [-8.6, 3], [9.2, 3], [10.7, 2.3], [11.5, 1.4]] as const).map(([d, y]) => [pivot + d, y] as const);
const NOSE = cutaway([...SHAPE, { ...FULL, d: 162 }], [[21.4, 0.75], [21.8, 2.1], [23, 2.9], [24.2, 3.05], [42, 3.05], [43.4, 2.2], [44.2, 1.4], ...past(CAB - PIVOT)]);
const BODY = cutaway([{ ...FULL, d: 0 }, { ...FULL, d: MIDDLE }], [...past(PIVOT), ...past(MIDDLE - PIVOT)]);

function side(pen: SidePen, look: Look, number: number, kind: string, long: boolean): void {
  const L = pen.width;
  const cab = kind === 'cab';
  const at = (d: number): number => L - d;
  const car = { cab, long, kind, number };
  look.ground(pen, car);
  // the light edge of the sill, under which the skirts are hung
  pen.fill(0, cab ? at(31) : L, 4.2, 4.38, '#b9b6ac');

  const window = (d0: number, d1: number): void => pen.pane(at(d1), at(d0), 12.25, 16.3, 0.8, FRAME, 0.14);
  const entry = (d0: number): void => {
    pen.seam(at(d0 + 5), at(d0), 7.8, 19.4, SEAM, 0.18);
    pen.pane(at(d0 + 3.6), at(d0 + 1.35), 14.5, 18.1, 0.6, FRAME, 0.14);
    pen.fill(at(d0 + 5.9), at(d0 - 0.7), 19.95, 20.1, SEAM);
  };
  /** Where the train is going, and beside it the number of the car. */
  const display = ([d0, d1, d2]: readonly [number, number, number]): void => {
    pen.fill(at(d1), at(d0), 17.9, 18.75, '#41474b');
    pen.fill(at(d2 + 0.6), at(d2), 17.9, 18.75, '#41474b');
  };
  const socket = (d: number, slot: number): void => {
    pen.fill(at(d + 0.9), at(d), 4.9, 5.75, DARK);
    pen.fill(at(slot + 1.8), at(slot), 5.4, 5.72, DARK);
  };
  const grilles = (spans: ReadonlyArray<readonly [number, number]>): void => spans.forEach(([d0, d1]) => pen.louvre(at(d1), at(d0), 1.95, 3.25, 6, '#5d5c57', '#a5a39a'));
  const hatch = (d0: number, d1: number): void => pen.seam(at(d1), at(d0), 7.9, 9.7, '#a9aaa6', 0.1);

  if (cab) {
    for (const pane of look.panes) pen.glazed(pane.map(([d, y]) => [at(d), y] as const), FRAME, 0.14);
    for (const [d0, d1] of look.windows) window(d0, d1);
    entry(80.1);
    display(look.display);
    pen.disc(at(look.lamp), 19, 0.22, DARK);
    look.words(pen, car);
    socket(35.7, 32);
    socket(CAB - 26.4, CAB - 23.6);
    hatch(87.4, 90.4);
    grilles([[47, 54.2], [57, 65], [67, 74], [95, 99.2], [100.4, 105], [111.8, 119], [121.4, 129]]);
    return;
  }
  // a door at either end, a small window beside the front one and a window to every two rows of seats
  entry(21.35);
  entry(138.65);
  window(30, 35.2);
  for (let i = 0; i < 8; i++) window(37.7 + 12.42 * i, 46.4 + 12.42 * i);
  display([31.9, 35.1, 30]);
  pen.fill(at(134.4), at(133.9), 17.95, 18.7, '#41474b');
  pen.disc(at(77), 19.1, 0.22, DARK);
  look.words(pen, car);
  socket(27, 23.2);
  socket(133.6, 130.2);
  hatch(16, 19);
  hatch(145.2, 148.2);
  grilles([[36, 43.6], [46.4, 53.8], [62.6, 70.2], [77.4, 84.2], [88, 94.6], [104.6, 112], [114.4, 118.2]]);
}

/** Seen from above, half of each: the glass of the windscreen, the window beside it, and the lamps. */
const GLASS = [[26.4, 0], [26.65, 1.3], [27.5, 2.5], [28.8, 3.5], [30.2, 4.25], [31.2, 4.65], [31.8, 4.75], [32.2, 4.6], [34.4, 4], [36.4, 3.35], [37.9, 2.3], [38.9, 1.3], [39.5, 0]] as const;
const QUARTER = [[33.3, 5.05], [34, 5.35], [36, 5.45], [38, 5.4], [39.6, 5.25], [41.2, 4.9], [42.4, 4.45], [42.3, 4.2], [41.2, 3.8], [39.6, 3.4], [38.6, 3.4], [37.4, 3.75], [35.4, 4.4]] as const;
const LAMP = [
  ...curve([[16.6, 2.35], [19.2, 2.45], [21.2, 2.85], [23, 3.25], [25.1, 4.3], [27.3, 5.25], [29.7, 6.05], [30.7, 6.35]], 2),
  ...curve([[30.8, 6.6], [30, 6.72], [28.2, 6.65], [26.2, 6.45], [24.9, 6.05], [23, 5.6], [21.4, 5.1], [19.7, 4.5], [17.4, 3.3], [16.6, 2.6]], 2),
] as const;
const INNER = LAMP.map(([d, a]) => [23.7 + (d - 23.7) * 0.94, 4.75 + (a - 4.75) * 0.8 + (d - 23.7) * 0.045] as const);
/** Where its clear cover ends, whose edges the nose has a hole along: the one next to the middle, and the outer one, from the front. */
const HALFWAY = 15;
const [NEAR_EDGE, OUTER_EDGE] = [INNER.slice(0, HALFWAY), INNER.slice(HALFWAY).reverse()];
/** From where a speck is so large the lamps are flat. */
const FLAT = 1;
/** Half the plough from above: at its foot, at its neck, and where it goes up into the nose. */
const PLOUGH_FOOT = [[5, 0], [5.2, 0.9], [5.75, 1.6], [6.55, 2.2], [7.6, 2.8], [9, 3.5], [11, 4.35], [13, 5.12], [15.4, 5.8]] as const;
const PLOUGH_NECK = [[6.1, 0], [6.25, 0.9], [6.6, 1.5], [7.2, 2.05], [8.1, 2.6], [9.4, 3.3], [11.2, 4.5], [13.1, 5.75], [15.4, 6.79]] as const;
const PLOUGH_TOP = [[6.6, 0], [6.75, 1], [7.1, 1.8], [7.7, 2.5], [8.6, 3.25], [9.8, 4.3], [11.4, 5.75], [13.2, 7], [15.4, 7.53]] as const;
/** Half the edge of the cover over the coupler, seen from in front, from the top down. */
const COVER = curve([[0, 9.42], [1.1, 9.36], [2, 9.18], [3, 8.8], [4, 8.05], [4.6, 7.1], [4.83, 6.1], [4.72, 5.2], [4.4, 4.45], [4, 3.9], [3.4, 3.4], [2.6, 3.06], [1.4, 2.92], [0, 2.88]], 3);

/**
 * The three lamps on either side: how far back they are, how far off the
 * middle, how large, and how far it is from the middle of each to the edge of
 * the plate that it is in. The plates look straight ahead, and have five
 * corners. The nose falls away so slowly in front of them that they can be no
 * larger than this, or its edge would hide their lower half from in front. The
 * third is not a headlight.
 */
const LAMPS = [{ d: 22.5, a: 4.06, r: 0.385, half: 0.435 }, { d: 24.9, a: 4.92, r: 0.375, half: 0.425 }, { d: 26.6, a: 5.66, r: 0.2, half: 0.36 }] as const;
const HEADLIGHTS = 2;
/** How far under the cover the tops of those plates are, and what is behind the last. */
const [UNDER, DEEP] = [0.08, 0.13];
/** What is behind the clear cover of the lamps on one side: three plates that look ahead, the housings that go straight back from them as far as the next, and a floor beside those. */
function lampHouse(kit: Car, hull: Hull, s: 1 | -1): void {
  const HAIR = 0.004;
  const skin = (d: number, a: number): number => hull.crown(d, s * a).y;
  const lamps = LAMPS.map(({ d, a, r, half }) => {
    const highest = Array.from({ length: 13 }, (_, i) => (i * Math.PI) / 12).map((t) => skin(d, a + half * Math.cos(t)) - UNDER - half * Math.sin(t));
    const y = Math.min(...highest);
    // its shoulder on the side next to the middle, its highest corner, and the outer side
    const marks = [a - half - 0.1, a - half * 0.45, a + half + 0.01] as const;
    // the last is as wide as all that is under the cover, and highest next to the middle
    const all = [along(NEAR_EDGE, d) + 0.02, along(NEAR_EDGE, d) + 0.16, along(OUTER_EDGE, d) - 0.02] as const;
    return { d, a, r, y, foot: y - half, marks: r < 0.3 ? all : marks };
  });
  type Lamp = (typeof lamps)[number];
  /** How high a plate is, or its housing further back, which goes on as wide and right under the cover: nothing beside it. */
  const top = ({ d: front, marks: [near, peak, outer] }: Lamp, d: number, a: number): number => {
    if (a > outer) return -Infinity;
    // the shoulder of the plate goes over into the cover behind it, and between it and the edge next to the middle there is no gap
    const low = 0.3 * Math.max(0, 1 - (d - front) / 1.2) ** 2;
    const part = a < near ? Math.max(0, 1 - (near - a) / 0.2) : Math.max(0, (peak - a) / (peak - near));
    return skin(d, a) - UNDER - low * part;
  };
  /** One flat thing that is all in the same light, as if it were the skin above it: what is down there gets its light through the cover. */
  const flat = (position: number[], index: number[], facing: THREE.Vector3): THREE.BufferGeometry => {
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(position, 3)).setIndex(index).toNonIndexed();
    const { count } = g.attributes.position;
    return g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: count }, () => facing.toArray()).flat(), 3));
  };
  type Row = { d: number; high: (a: number) => number };
  const across = (rows: Row[], marks: readonly number[] = [], back = 0): THREE.BufferGeometry => {
    const position: number[] = [];
    const index: number[] = [];
    let per = 0;
    rows.forEach(({ d, high }, i) => {
      const [a0, a1] = [along(NEAR_EDGE, d), along(OUTER_EDGE, d)];
      const ends = [a0, ...marks.map((a) => Math.min(Math.max(a, a0), a1)), a1];
      const all = ends.flatMap((a, k) => (k === ends.length - 1 ? [a] : [0, 1, 2, 3].map((t) => a + ((ends[k + 1] - a) * t) / 4)));
      per = all.length;
      all.forEach((a, k) => {
        position.push(CAB / 2 - d, high(a), s * a);
        if (!i || !k) return;
        const [p, q, u, v] = [(i - 1) * per + k - 1, (i - 1) * per + k, i * per + k, i * per + k - 1];
        index.push(...(s > 0 ? [p, u, q, p, v, u] : [p, q, u, p, u, v]));
      });
    });
    return flat(position, index, new THREE.Vector3(0.1 - back, 0.9, s * 0.25).normalize());
  };
  const [bright, floor] = [paint('#f4f6f4', 'bare'), paint('#919a9c', 'bare')];
  lamps.forEach((lamp, i) => {
    const { d, a, r, y, foot, marks } = lamp;
    const [near, peak, outer] = marks;
    const before = lamps[i - 1];
    const from = before?.d ?? NEAR_EDGE[0][0] + 0.05;
    const rows = Array.from({ length: 9 }, (_, k): Row => {
      const [t, at] = [k / 8, from + ((d - from) * k) / 8];
      const low = before ? before.foot * (1 - t) + foot * t : foot;
      // next to the middle it goes up to the edge of the cover
      const a0 = along(NEAR_EDGE, at);
      const up = (b: number): number => {
        // in a smooth curve, which is steep beside the plate and gets wider ahead
        const wide = (near - a0) * (0.25 + 0.75 * Math.min(1, (d - at) / 2.5));
        const part = before ? 0 : Math.min(Math.max((near - b) / wide, 0), 1);
        return low + (skin(at, b) - UNDER - low) * part * part * (3 - 2 * part);
      };
      return { d: at, high: (b) => Math.min(skin(at, b) - UNDER, before ? Math.max(top(before, at, b), up(b)) : up(b)) };
    });
    kit.add(floor, across(rows, !before ? [near - 0.6, near - 0.3, near - 0.1, near] : [before.marks[0], before.marks[1], before.marks[2], before.marks[2] + HAIR], 0.55));
    const x = CAB / 2 - d;
    const z = s * a;
    const roof = [near, peak, ...[1, 2, 3, 4].map((k) => peak + ((outer - peak) * k) / 4)];
    const low = (b: number): number => Math.min(foot, top(lamp, d, b));
    const corners = [[near, low(near)], ...roof.map((b) => [b, top(lamp, d, b)]), [outer, low(outer)]];
    const fan = corners.slice(2).flatMap((_, k) => (s > 0 ? [0, k + 1, k + 2] : [0, k + 2, k + 1]));
    const plate = corners.flatMap(([b, h]) => [x + 0.01, h, s * b]);
    kit.add(bright, flat(plate, fan, new THREE.Vector3(0.45, 0.85, s * 0.2).normalize()));
    // the mirror, with a fine dark line round it
    const ahead = new THREE.Vector3(0.45, 0.85, s * 0.2).normalize();
    [r + 0.03, r].forEach((wide, k) => {
      const disc = new THREE.CircleGeometry(wide, 28).rotateY(Math.PI / 2).translate(x + 0.02 + 0.01 * k, y, z);
      kit.add(paint(k ? '#fbfcfa' : '#7d8688', 'bare'), flat([...disc.attributes.position.array], [...disc.index!.array], ahead));
    });
    const dome = new THREE.SphereGeometry(r * 0.78, 20, 8, 0, 2 * Math.PI, 0, Math.PI / 2).scale(1, 0.4, 1).rotateZ(-Math.PI / 2).translate(x + 0.04, y, z);
    if (i < HEADLIGHTS) kit.lens('head', dome);
    else kit.add(paint('#70797a', 'bare'), dome);
  });
  const [{ d: behind, foot }] = lamps.slice(-1);
  const end = Math.max(NEAR_EDGE[NEAR_EDGE.length - 1][0], OUTER_EDGE[OUTER_EDGE.length - 1][0]);
  const high = (d: number) => (b: number) => skin(d, b) - DEEP;
  kit.add(floor, across([{ d: behind, high: (b) => Math.min(foot, high(behind)(b)) }, { d: behind, high: high(behind) }]));
  // the ground of the red lamp
  kit.add(floor, across(Array.from({ length: 10 }, (_, k): Row => {
    const d = behind + ((end - behind) * k) / 9;
    return { d, high: high(d) };
  })));
  // the gap between all that and the edge of the hole
  const rim = (edge: ReadonlyArray<readonly [number, number]>, way: number): THREE.BufferGeometry => {
    const line = edge.map(([d, a]) => [CAB / 2 - d, skin(d, a), s * a]);
    const faces = line.slice(1).flatMap((q, i) => {
      const p = line[i];
      const [low, deep] = [[p[0], p[1] - RIM, p[2]], [q[0], q[1] - RIM, q[2]]];
      return way > 0 ? [p, q, low, q, deep, low] : [p, low, q, q, low, deep];
    });
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(faces.flat(), 3));
    g.computeVertexNormals();
    return g;
  };
  kit.add(paint('#7d878c', 'bare'), rim(NEAR_EDGE, s), rim(OUTER_EDGE, -s), rim([OUTER_EDGE[0], NEAR_EDGE[0]], s), rim([NEAR_EDGE[NEAR_EDGE.length - 1], OUTER_EDGE[OUTER_EDGE.length - 1]], s));
}
/** As deep as the floor is anywhere beside the edge. */
const RIM = 1.5;

/** How many lights there are in each row of a red lamp, from the edge next to the last plate, which the rows are parallel to, to the rear tip. */
const ROWS = [8, 8, 7, 6, 5, 4, 3, 2, 1] as const;

/** The red lamp on one side, which has all of the corner behind the last plate. Every one of its lights is to be seen for itself. */
function redLamp(kit: Car, hull: Hull, s: 1 | -1): void {
  const [long, edge] = [0.125, 0.085];
  const from = LAMPS[2].d + 0.2;
  const to = NEAR_EDGE[NEAR_EDGE.length - 1][0] - 0.2;
  ROWS.forEach((count, i) => {
    const d = from + ((to - from) * i) / (ROWS.length - 1);
    const [low, high] = [along(NEAR_EDGE, d) + edge, along(OUTER_EDGE, d) - edge];
    // as large as they can be without touching one another
    const wide = Math.min(0.062, count > 1 ? (0.4 * (high - low)) / (count - 1) : 1);
    for (let k = 0; k < count; k++) {
      const a = count > 1 ? low + ((high - low) * k) / (count - 1) : (low + high) / 2;
      const dot = (more: number): THREE.BufferGeometry => hull.onTop(oval(d, s * a, long + more, wide + more, 10));
      kit.add(paint('#4a5053', 'bare'), dot(0).translate(0, -0.085, 0));
      kit.lens('tail', dot(0.004).translate(0, -0.05, 0), true);
    }
  });
}

function face(kit: Car, hull: Hull, look: Look, open: boolean): void {
  const dark = paint('#33383d');
  const glass = paint('#5b6d74');
  const { rise } = look;
  look.nose(kit, hull, INNER);
  kit.add(dark, over(hull.onTop(twin(look.hood)), rise));
  kit.add(glass, over(hull.onTop(twin(GLASS)), rise + 0.08));
  const [frame, lens, rubber, fine] = [paint('#8f999e'), paint('#d9dfdc'), paint('#23272a', 'bare'), paint('#7d878c', 'bare')];
  for (const s of [1, -1] as const) {
    const on = (half: ReadonlyArray<readonly [number, number]>) => half.map(([d, a]) => [d, s * a] as const);
    kit.add(glass, over(hull.onTop(on(QUARTER)), rise + 0.08));
    kit.add(frame, over(hull.onTop(on(LAMP), on(INNER)), rise));
    kit.afar(FLAT, () => lampHouse(kit, hull, s), () => {
      kit.add(lens, over(hull.onTop(on(INNER)), rise));
      for (const { d, a, r } of LAMPS.slice(0, HEADLIGHTS)) kit.add(paint('#fdfcf6', 'bare'), over(hull.onTop(oval(d, s * a, r, r, 14)), rise + 0.06));
    });
    kit.lens('glass', over(hull.onTop(on(INNER)), rise + 0.03));
    redLamp(kit, hull, s);
    if (!open) kit.add(rubber, hull.seam(COVER.map(([a, y]) => [s * a, y] as const), 0.15));
    if (look.joint) kit.add(rubber, hull.seam(halfSection(stationAt(SHAPE, look.joint)).map(([a, y]) => [s * a, y] as const), 0.13));
  }
  // the cover opens down the middle
  if (!open) kit.add(fine, hull.seam([[0, 9.35], [0, 8.8], [0, 8.2], [0, 7.5], [0, 6.8], [0, 6.2], [0, 5.6], [0, 5], [0, 4.3], [0, 3.7], [0, 3.2]], 0.09));
  // two arms side by side hold the wiper's blade along the glass
  const black = paint('#171b1f');
  const above = (d: number, a: number, by: number): [number, number, number] => hull.crown(d, a, by).toArray();
  const thin = (points: ReadonlyArray<readonly [number, number, number]>, wide: number): void => {
    points.slice(1).forEach((q, i) => kit.add(black, bar(above(...points[i]), above(...q), wide)));
  };
  thin([[24.3, 0.25, 0.1], [25.4, 0.3, 0.3], [29.3, -1.25, 0.28], [31.9, -1.95, 0.22]], 0.11);
  thin([[24.5, -0.2, 0.1], [25.6, -0.15, 0.3], [29.3, -1.65, 0.28], [31.7, -2.35, 0.22]], 0.11);
  thin([[27.4, -2.5, 0.12], [30.4, -2.4, 0.22], [33.8, -2.1, 0.12]], 0.14);
  // the plough, drawn in under the nose and out again at its foot, runs on into the skirts
  const x = (d: number): number => CAB / 2 - d;
  const slice = (y: number): [number, number, number][] => {
    const t = (y - 0.65) / 3.35;
    const [f, n, u] = [(t - 0.463) * (t - 1) / 0.463, (t * (t - 1)) / (0.463 * -0.537), (t * (t - 0.463)) / 0.537];
    const half = PLOUGH_FOOT.map(([d, a], i) => [d * f + PLOUGH_NECK[i][0] * n + PLOUGH_TOP[i][0] * u, a * f + PLOUGH_NECK[i][1] * n + PLOUGH_TOP[i][1] * u] as const);
    return [...[...half].reverse().map(([d, a]): [number, number, number] => [x(d), y, a]), ...half.slice(1).map(([d, a]): [number, number, number] => [x(d), y, -a])];
  };
  kit.add(paint(SKIRT), loft([4.1, 3.6, 3, 2.4, 1.9, 1.5].map(slice), 0.9));
  kit.add(paint(PLOUGH), loft([1.5, 1.05, 0.65].map(slice), 0.9));
}

/** The upright walls beside a pantograph, thick where they stand on the edge of the roof and thin on top, sloping down to it in front. `way` is the end of the car they are at. */
function walls(kit: Car, x: (d: number) => number, way: 1 | -1): void {
  for (const s of [1, -1] as const) {
    const row = (d: number, top: number, thin: number): [number, number, number][] =>
      [[9, 20.1], [8.85, 22.4], [8.5, top], [8.5 - thin, top], [6.6, 22.9], [6.2, 22.2], [9, 20.1]].map(([a, y]) => [x(d), Math.min(y, top), s * a]);
    const end = [[8.87, 20.1], [8.62, 20.6], [8.2, 21.05], [7.9, 21.2], [6.6, 21.2], [6.2, 21.2], [8.87, 20.1]].map(([a, y]): [number, number, number] => [x(114.6), y, s * a]);
    const rows = [...([[MIDDLE - 0.3, 20.4, 0.7], [MIDDLE - 1, 21.4, 0.7], [143.9, 27.1, 0.7], [143, 27.35, 0.65], [126.2, 27.35, 0.65], [125, 27, 0.7], [122.3, 25.9, 0.7], [116.4, 21.9, 0.7]] as const).map(([d, top, thin]) => row(d, top, thin)), end];
    kit.add(paint(WHITE), loft(s * way < 0 ? rows : rows.map((r) => [...r].reverse()), 0.5));
  }
}

/** A pantograph between its walls at the rear end of a car, or at the front one if `way` is 1, with what the current passes through beside it. */
function current(kit: Car, way: 1 | -1, when: 'ahead' | 'back', onwards: boolean): void {
  const roof = FULL.top;
  const x = (d: number): number => way * (d - MIDDLE / 2);
  walls(kit, x, way);
  kit.add(paint('#a9aca9'), box(30, 0.5, 11, x(134), roof + 0.15, 0));
  const seat = x(132);
  movingArm(kit, when, seat, roof + 0.4, -way as 1 | -1, 8.3);
  for (const [d, z] of [[141.4, -2.6], [141.4, 2.2], [146, -2.6]] as const) post(kit, x(d), roof + 0.4, z, 2.2);
  kit.add(M.grille, box(3, 1.1, 2.6, x(145.6), roof + 0.9, 2.4), box(2.4, 0.9, 3.2, x(121), roof + 0.8, 1.6));
  kit.add(M.steel, bar([x(141.4), roof + 2.9, -2.6], [x(146), roof + 2.9, -2.6], 0.24), bar([x(141.4), roof + 2.9, 2.2], [x(136), roof + 1.6, 1.4], 0.24));
  if (onwards) kit.add(M.steel, bar([x(146), roof + 2.9, -2.6], [x(MIDDLE - 0.4), roof + 0.9, -3.8], 0.3));
}

/** The cable that joins two pantographs along the roof. */
function cable(kit: Car, half: number): void {
  const roof = FULL.top;
  kit.add(M.light, rod(0.42, 2 * half, 'x', 0, roof + 0.25, -4, 10));
  for (let x = half - 5; x > 1 - half; x -= 12) kit.add(M.grille, box(0.7, 0.5, 1.5, x, roof - 0.1, -4));
}

export function crh380a(model: string, livery: Livery): Car {
  const kind = plainModel(model);
  const cab = kind === 'cab';
  const open = openAt('crh380a', model);
  const L = cab ? CAB : MIDDLE;
  const look = LOOKS[livery.id];
  return buildStreamliner({
    length: L,
    stations: cab ? NOSE : BODY,
    wells: true,
    hood: '#cfcabd',
    px: cab ? 16 : 12,
    open,
    ...(cab && { pits: { lines: [INNER], until: FLAT } }),
    side: (pen) => side(pen, look, livery.number ?? 0, kind, isLong(model)),
    fit: (kit, hull) => {
      const x = (d: number): number => L / 2 - d;
      const roof = FULL.top;
      // gear between the cars, at the height of the sill
      for (const end of cab ? [-1] : [-1, 1]) for (const z of [-9.1, 9.1]) kit.add(M.dark, rod(0.85, 2.8, 'x', end * (L / 2 + 0.3), 4.9, z, 12));
      if (cab) {
        for (const d of [61.7, 76.7, 92.8, 112.5, 129, 146.3]) fin(kit, x(d), hull.crown(d, 0).y);
        face(kit, hull, look, !!open);
        return;
      }
      if (kind === 'mid') {
        for (const d of [22, 58, 96, 131]) fin(kit, x(d), roof);
        return;
      }
      if (kind === 'feed') {
        // the cable that joins the two pantographs runs along the roof of the car between them
        cable(kit, L / 2 - 11);
        cableEnd(kit, x(6.5), roof, 1, 6.5);
        cableEnd(kit, x(L - 6.5), roof, -1, 6.5);
        kit.add(M.grille, box(4.4, 0.9, 3.4, x(9), roof + 0.1, 4.2));
        kit.add(paint(WHITE), slabUp([[x(9) - 1.6, roof + 0.5], [x(9) + 1.6, roof + 0.5], [x(9) + 1, roof + 2.5], [x(9) - 1, roof + 2.5]], 1.1, 4.2));
        return;
      }
      if (kind !== 'both') return current(kit, -1, kind === 'pan' ? 'ahead' : 'back', true);
      // in a train of sixteen two of the cars have a pantograph at either end, of which one is up
      current(kit, -1, 'ahead', false);
      current(kit, 1, 'back', false);
      cable(kit, 42.6);
      for (const x of [44.4, -44.4]) {
        post(kit, x, roof + 0.4, -4, 2.2);
        kit.add(M.steel, bar([x, roof + 2.9, -4], [x, roof + 1.2, 1], 0.24));
      }
    },
  });
}
