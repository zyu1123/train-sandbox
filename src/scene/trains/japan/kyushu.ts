import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { SNUG, grid, madeUp } from '../../drawing/makeup';
import { MIDDLE, PANE, along, belly, curve, door, over, row, skirted, st, walled } from '../bullet';
import { type Car, type Hull, M, type SidePen, type Station, buildStreamliner, oval, twin } from '../kit';

/**
 * The 800 series, "Tsubame", the swallow: the body of a 700 with an egg of a
 * nose, a dark visor and upright lamps. Everything on the nose is where four
 * photographs of it agree that it is.
 */

const FULL = st(62, 22.8, 5, 10.56, 9.5, 3.9);
const SHAPE: Station[] = [
  st(0, 4.5, 3.2, 0.7, 3.8, 2, 0.3),
  st(0.5, 5.35, 2.4, 1.7, 3.9, 2.1, 0.6),
  st(1.4, 6.4, 2, 3.2, 4.05, 2.2, 0.8),
  st(3.4, 7.8, 1.7, 4.9, 4.35, 2.4, 1),
  st(6.5, 9.25, 1.7, 6.5, 4.8, 2.6, 1.1),
  st(10.5, 11.15, 1.7, 8.2, 5.3, 2.75, 1.1),
  st(16.3, 13.05, 1.7, 9.65, 6, 2.85, 1),
  st(21.5, 14.7, 3, 10.3, 6.5, 2.95),
  st(27.7, 16.55, 4.6, 10.48, 7.1, 3.1),
  st(33, 17.85, 5, 10.53, 7.7, 3.2),
  st(39, 19.7, 5, 10.55, 8.3, 3.3),
  st(45, 21.2, 5, 10.56, 8.8, 3.8),
  st(51, 22.4, 5, 10.56, 9.2, 3.95),
  FULL,
];
/** Skirts from the nose back, with a panel of their own over the first bogie. */
const NOSE = skirted(SHAPE, [[16.3, 2], [26.6, 2.1], [27.6, 5], [31.2, 5], [32, 2.6], [48, 2.6], [48.8, 5], [50.8, 5]]);

const CAB = 170.9;
const [WHITE, GREY, LACQUER, RED] = ['#f6f5f1', '#c6c7c3', '#7a514a', '#93383c'];
const WINDOWS = [13.2, 16.8] as const;
const DOOR = [9.4, 20.3] as const;
const INK = '#3a3c42';

function side(pen: SidePen, livery: Livery, cab: boolean): void {
  const L = pen.width;
  const at = (d: number): number => L - d;
  const skirt = cab ? at(50.6) : L;
  pen.fill(0, L, pen.low, pen.high, WHITE);
  pen.fill(0, skirt, pen.low, 6.4, GREY);
  pen.fill(0, skirt, 6.32, 6.48, '#8d9190');
  if (cab) pen.poly([[0, 21.3], [at(70), 21.3], [at(61), 20.9], [at(61), pen.high], [0, pen.high]], LACQUER);
  else pen.fill(0, L, 21.3, pen.high, LACQUER);
  // the red line that the swallow draws behind it, with a thread of gold along the top
  const from = cab ? at(23.7) : L;
  pen.fill(0, from, 9.95, 10.45, livery.body);
  pen.fill(0, from, 10.45, 10.6, '#c5a052');
  pen.quiet(0, from, 9.8, 10.75);
  for (let x = 30; x < (cab ? at(54) : L - 16); x += 17) pen.louvre(x, x + 9, 2.6, 5.4, 5, '#8d9190', '#c9ccca');
  if (cab) {
    const swallow = [[20.1, 9.95], [20.7, 10.2], [21.1, 10.8], [22.1, 11.4], [21.7, 10.6], [21.7, 10.1], [23.3, 10.35], [22.6, 9.95], [23.2, 9.65], [21.7, 9.8], [22, 9.2], [22.9, 8.5], [21.5, 9.1], [20.8, 9.7]];
    pen.poly(swallow.map(([d, y]) => [at(d), y] as const), INK);
    pen.quiet(at(23.5), at(19.9), 8.3, 11.6);
    door(pen, at(58.5), at(53.4), DOOR[0], 19.1, [14.6, 18.2], undefined, 1.9);
    pen.text('つばめ', at(64.6), 15.4, 2.3, INK);
    pen.text('TSUBAME', at(64.6), 13.5, 0.9, INK);
    row(pen, at(156.4), 14, 6.35, 3.4, ...WINDOWS, 1.3);
    door(pen, at(168.6), at(163.8), ...DOOR, [14.8, 18.6], undefined, 1.9);
    return;
  }
  door(pen, 1.8, 6.8, ...DOOR, [14.8, 18.6], undefined, 1.9);
  row(pen, 14, 17, 6.46, 3.4, ...WINDOWS, 1.3);
  row(pen, L - 29.4, 1, 0, 3.4, ...WINDOWS, 1.3);
  door(pen, L - 23.2, L - 18.2, ...DOOR, [14.8, 18.6], undefined, 1.9);
  // written with a brush, and beside it a ring of red dots
  for (let i = 0; i < 14; i++) pen.disc(L - 15.6 + 0.8 * Math.cos((i * Math.PI) / 7), 15.2 + 2.7 * Math.sin((i * Math.PI) / 7), 0.17, livery.body);
  pen.text('つばめ', L - 8.9, 15.8, 3.2, INK);
  pen.text('TSUBAME', L - 8.9, 12.6, 1.4, INK);
  pen.round(L - 7.4, L - 3.6, 18.4, 20, 0.3, '#33383d');
}

/** Where the foot of the nose is drawn out into a pair of horns: a groove, and below it an edge that stands off the body. */
const GROOVE = curve([[7.8, 1.9], [9, 2.85], [10.2, 3.6], [12, 4.35], [14, 4.95], [17, 5.5], [21.5, 5.9], [27.2, 6.2]], 4);
const HORN = [[7.8, 0], [10, 0.4], [13, 0.8], [17, 0.95], [21, 0.8], [27.2, 0.45]] as const;

function horn(hull: Hull, side: 1 | -1): THREE.BufferGeometry[] {
  // each section runs from the groove out to the edge, and from there in a swelling curve down to the foot
  const section = (d: number, y: number): THREE.Vector3[] => {
    const out = along(HORN, d);
    const foot = d < 16.3 ? 1.75 : 2.1;
    const edge = y - Math.min(0.75, (y - foot) * 0.4);
    const below = curve([[edge, out * 0.8], [foot + (edge - foot) * 0.6, out], [foot + (edge - foot) * 0.25, out * 0.8], [foot, out * 0.35 + 0.03]], 3);
    return [hull.flank(d, y, side, -0.05), ...below.map(([h, by]) => hull.flank(d, h, side, by))];
  };
  const rows = GROOVE.map(([d, y]) => section(d, y));
  // closed behind, where the bogie begins
  const [d] = GROOVE[GROOVE.length - 1];
  rows.push(rows[rows.length - 1].map(({ y }) => hull.flank(d, y, side, -0.3)));
  // the groove and what is below it meet in an edge, so each is a sheet of its own
  // The last is a thin line along that edge.
  const edge = rows.slice(0, -1).map((r) => [r[1], r[1].clone().lerp(r[2], 0.5)].map((p) => p.clone().add(new THREE.Vector3(0, 0, side * 0.03))));
  return [rows.map((r) => r.slice(0, 2)), rows.map((r) => r.slice(1)), edge].map((sheet) => {
    const g = new THREE.BufferGeometry().setFromPoints(sheet.flat());
    const n = sheet[0].length;
    const index: number[] = [];
    for (let r = 1; r < sheet.length; r++) {
      for (let i = 1; i < n; i++) {
        const [a, b, c, e] = [(r - 1) * n + i - 1, (r - 1) * n + i, r * n + i, r * n + i - 1];
        if (side > 0) index.push(a, c, b, a, e, c);
        else index.push(a, b, c, a, c, e);
      }
    }
    g.setIndex(index);
    g.computeVertexNormals();
    return madeUp(g, { nets: [grid(0, sheet.length - 1, n - 1)], play: SNUG });
  });
}

export function s800(kind: string, livery: Livery): Car {
  const cab = kind === 'cab';
  const L = cab ? CAB : MIDDLE;
  return buildStreamliner({
    length: L,
    stations: cab ? NOSE : [{ ...FULL, d: 0 }],
    side: (pen) => side(pen, livery, cab),
    fit: (kit, hull) => {
      belly(kit, { colour: GREY, length: L, half: 10.56, front: cab ? 38.1 : undefined });
      if (kind === 'motor') {
        walled(kit, RED, -34, 22.4, [[-15, 21.8], [-11, 25], [11, 25], [15, 21.8]], 5.4);
        // where the cable along the roof goes down into the car, on two tall insulators
        for (const z of [-3.1, 3.1]) kit.add(M.insulator, rod(0.85, 3.6, 'y', -8, 24.4, z, 12));
        kit.add(M.dark, rod(0.95, 7.8, 'z', -8, 26.7, 0, 12), box(4, 0.7, 8.4, -8, 22.9, 0));
      }
      if (!cab) return;
      const line = paint('#8f9294', 'bare');
      const arch = [[6.1, 1.9], [6.2, 2.5], [6.45, 3.4], [6.57, 4.4], [6.52, 5.4], [6.3, 6.4], [5.86, 7.3], [4.93, 8.3], [3.94, 8.88], [2.99, 9.18], [1.49, 9.45]] as const;
      kit.add(line, hull.seam(curve([...arch.map(([a, y]) => [-a, y] as const), [0, 9.57], ...[...arch].reverse()], 3)));
      kit.add(line, hull.seam(Array.from({ length: 20 }, (_, i) => [0.001, 2.1 + i * 0.39] as const), 0.13));
      const visor = paint('#4b4a4e');
      const brow = curve([[28.9, 0], [29.3, 2.3], [30.2, 4.5], [31.5, 6.1], [33.6, 7.1], [36.3, 7.75], [39, 8.1], [42, 8.35]], 4);
      kit.add(visor, hull.onTop(twin([...brow, [42.9, 8.7], [45.2, 9.25], [50, 9.2], [56, 8.85], [61.5, 8.55], [61.5, 0]])));
      kit.add(PANE, over(hull.onTop(twin([[31.1, 0], [31.35, 2.2], [32.3, 4.09], [39.3, 3.66], [39.6, 0]]))));
      kit.add(paint(INK, 'bare'), hull.onTop([[7.8, 0.35], [7.95, 0.55], [8.9, 0.55], [9.05, 0.35], [9.05, -0.35], [8.9, -0.55], [7.95, -0.55], [7.8, -0.35]]));
      kit.add(paint(WHITE, 'bare'), over(hull.onTop(oval(8.43, 0, 0.42, 0.38, 12)), 0.04));
      for (const s of [-1, 1] as const) {
        const turned = (outline: ReadonlyArray<readonly [number, number]>): [number, number][] => outline.map(([d, a]) => [d, s * a]);
        const [groove, blade, edge] = horn(hull, s);
        kit.add(paint('#d9dbdb'), groove).add(paint(WHITE), blade).add(line, edge);
        kit.add(PANE, over(hull.onTop(turned([[32.6, 4.55], [33.05, 5.1], [34.05, 5.8], [36.3, 6.45], [39.8, 6.95], [40.4, 5.55], [41.2, 4.02]]))));
        // upright lamps, three lights in each
        kit.add(
          paint('#262c30'),
          hull.onTop(turned([
            [23.6, 5.52], [21.2, 5.5], [18.65, 5.39], [15.9, 5.24], [14.1, 5.18], [12.7, 5.06], [11.75, 4.63], [11.4, 3.9], [11.4, 3.2], [12.05, 2.91],
            [13.8, 2.98], [15.65, 3.16], [17.4, 3.41], [19.3, 3.7], [21.6, 4.1], [23.3, 4.62], [23.7, 5.15],
          ])),
        );
        for (const [d, a] of [[21.2, 4.75], [17.2, 4.35], [12.95, 4.05]]) kit.lens('head', over(hull.onTop(turned(oval(d, a, 1.05, 0.45, 14)))));
        // and at the tip a slit of red glass
        const slit = turned([[0.95, 4.15], [4.4, 4.15], [4.4, 4.45], [0.95, 4.45]].map(([a, y]) => [y, a])).map(([y, a]): [number, number] => [a, y]);
        kit.add(paint('#4a2024', 'bare'), hull.onFront(slit));
        kit.lens('tail', over(hull.onFront(slit), 0.05), true);
      }
    },
  });
}
