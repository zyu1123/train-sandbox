import { type Livery, plainModel } from '../../../data/trains';
import { paint } from '../../drawing/ink';
import { GLASS, MIDDLE, PANE, RUBBER, SEAM, belly, curve, door, openAt, over, skirted, st, walled } from '../bullet';
import { type Car, type SidePen, type Station, buildStreamliner, oval, twin } from '../kit';

/**
 * The E4 series, "Max": two decks from end to end behind a bill of 11.5 m.
 * Measured from a photograph of the side, whose perspective was worked out
 * from the spacing of the axles and of the gaps between the cars.
 */

const FULL = st(72, 28, 4.6, 10.56, 12, 5.2);
const SHAPE: Station[] = [
  st(0, 7.3, 5.9, 1.1, 6.7, 2, 0.3),
  st(0.6, 8.1, 5.2, 2.5, 6.7, 2, 0.8),
  st(1.6, 9.2, 4.7, 3.8, 6.8, 2, 1.1),
  st(3.6, 10.5, 4.1, 5.3, 6.9, 2, 1.4),
  st(6.7, 11.5, 3.5, 6.9, 7.1, 2, 1.5),
  st(10, 12.5, 3.1, 8, 7.4, 2, 1.4),
  st(14, 13.6, 2.9, 9, 7.9, 1.9, 1.2),
  st(19.2, 14.9, 4.6, 9.9, 8.4, 1.75),
  // the windscreen stands in a hump that fades into the roof
  st(22, 16.3, 4.6, 10.15, 8.7, 1.6),
  st(27, 18.8, 4.6, 10.38, 9.3, 1.42),
  st(32.6, 21.3, 4.6, 10.5, 9.9, 1.38),
  st(37.4, 22.9, 4.6, 10.54, 10.5, 1.5),
  st(42.5, 24.2, 4.6, 10.56, 11, 2),
  st(50.3, 25.7, 4.6, 10.56, 11.6, 3.3),
  st(58.9, 26.9, 4.6, 10.56, 12, 4.3),
  st(66, 27.7, 4.6, 10.56, 12, 4.9),
  FULL,
];
/** A plough under the tip, then covers along the whole side, cut a little higher over the bogie. */
const NOSE = skirted(SHAPE, [[4, 1.5], [14.4, 1.5], [16.4, 3], [38.6, 3], [40, 1.6], [40.2, 1.6], [40.4, 4.6]]);

const [WHITE, BLUE] = ['#f0f1f1', '#262b74'];
const CAB = 160.6;
/** The coloured band between the decks, which runs down to the tip of the nose: its lower edge and its upper one. */
const LOW = curve([[0, 6.2], [9.4, 6.7], [19.1, 7.76], [30.3, 8.76], [43.6, 10.3], [59.6, 12.25], [74, 13], [90, 13]]);
const HIGH = curve([[0, 7.2], [9.4, 7.75], [19.1, 8.8], [30.3, 10], [43.6, 11.7], [59.6, 13.9], [74, 14.9], [90, 14.95]]);
/** The windows of the upper and of the lower deck. */
const DECKS = [[18.5, 22.9], [7, 10.8]] as const;
const [WIDE, STEP] = [9.8, 12.15];

const windows = (pen: SidePen, x: number, wide = WIDE): void => {
  for (const [y0, y1] of DECKS) pen.pane(x, x + wide, y0, y1, 1.1, RUBBER, 0.16);
};

function side(pen: SidePen, livery: Livery, cab: boolean): void {
  const L = pen.width;
  const at = (d: number): number => L - d;
  pen.fill(0, L, pen.low, pen.high, WHITE);
  if (cab) {
    const [low, high] = [LOW, HIGH].map((line) => line.map(([d, y]) => [at(d), y] as const));
    pen.poly([...low, [0, 13], [0, pen.low], [L, pen.low]], BLUE);
    pen.poly([...low, [0, 13], [0, 14.95], ...[...high].reverse()], livery.body);
    door(pen, at(54.4), at(50.9), 7.8, 18.8, [13.7, 17.4], SEAM, 1.7);
    door(pen, at(63), at(59.1), 7.6, 19, [13.5, 18]);
    for (let i = 0; i < 3; i++) windows(pen, at(85.2 + i * STEP));
    windows(pen, at(115.7), 3.7);
    pen.fill(at(80), at(77), 16.3, 17.4, '#1c2226');
    door(pen, at(135), at(129.8), 7.6, 19.3, [13.5, 18.1]);
    if (livery.id === 'toki') {
      // three crested ibises in flight, wings up
      for (const [d, y, h] of [[143.6, 16.4, 7.2], [148.6, 16, 5], [152.8, 15.8, 4.2]]) {
        pen.poly([[at(d), y], [at(d + 1.9), y + h * 0.5], [at(d + 1.7), y + h], [at(d + 0.4), y + h * 0.66], [at(d - 0.6), y + 0.5]], livery.body);
        pen.poly([[at(d + 2.2), y + 0.7], [at(d - 1.4), y - 0.3], [at(d - 0.5), y + 0.8]], livery.body);
      }
      pen.text('Max', at(147), 15.4, 1.1, '#5a5f66');
    } else {
      pen.text('Max', at(148), 18.4, 4.2, BLUE);
    }
    pen.text(`E444-${livery.number}`, at(122), 11.8, 0.8, '#c9cddb');
    return;
  }
  pen.fill(0, L, pen.low, 13, BLUE);
  pen.fill(0, L, 13, 14.95, livery.body);
  for (const x of [27.4, L - 32.6]) door(pen, x, x + 5.2, 7.6, 19.3, [13.8, 18.4]);
  // the ends are on one level half way up, over the bogies
  for (const x of [8.1, 14.4, 20.6]) for (const c of [x, L - x]) pen.pane(c - 1.7, c + 1.7, 12.5, 16.7, 1.2, RUBBER, 0.16);
  for (let i = 0; i < 5; i++) windows(pen, 46 + i * STEP);
  windows(pen, 46 + 5 * STEP, 3.7);
  pen.text(`E455-${livery.number}`, 40, 11.8, 0.8, '#c9cddb');
}

export function e4(kind: string, livery: Livery): Car {
  const cab = plainModel(kind) === 'cab';
  const L = cab ? CAB : MIDDLE;
  const open = openAt('e4', kind);
  return buildStreamliner({
    length: L,
    open,
    stations: cab ? NOSE : [{ ...FULL, d: 0 }],
    side: (pen) => side(pen, livery, cab),
    fit: (kit, hull) => {
      belly(kit, { colour: BLUE, length: L, half: 10.56, front: cab ? 27.8 : undefined, low: 1.6, over: 3 });
      if (kind === 'motor') walled(kit, WHITE, -40, 27.7, [[-15, 27.2], [-11, 29.6], [11, 29.6], [15, 27.2]], 6.3, 4.6);
      if (!cab) return;
      if (!open) kit.add(paint('#33353a', 'bare'), hull.seam(curve([[-6.4, 5.4], [-6.5, 6.8], [-5.9, 8.4], [-3.6, 9.8], [0, 10.3], [3.6, 9.8], [5.9, 8.4], [6.5, 6.8], [6.4, 5.4]])));
      // the edges of the hump, from the corners of the windscreen up to where they meet on the roof
      for (const s of [-1, 1]) {
        const edge = curve([[35.6, 5.5], [42, 4.1], [50, 2.1], [57, 0.5]]);
        const strip = [...edge.map(([d, a]) => [d, s * (a + 0.09)] as const), ...[...edge].reverse().map(([d, a]) => [d, s * (a - 0.09)] as const)];
        kit.add(paint('#d0d4d6', 'bare', 0), hull.onTop(s > 0 ? strip : strip.reverse()));
      }
      kit.add(GLASS, hull.onTop(twin([[21.3, 0], [21.8, 3], [23, 5], [26, 6.15], [30, 6.4], [35.4, 5.4], [31, 4.6], [27.6, 3.8], [26.5, 2], [26.3, 0]])));
      kit.add(PANE, over(hull.onTop(twin([[22.1, 0], [22.5, 2.9], [23.2, 3.6], [26.4, 3.4], [25.7, 1.9], [25.5, 0]]))));
      for (const s of [-1, 1] as const) {
        // an almond, pointed towards the nose, with two lamps behind its glass
        const almond = curve([[17.9, 12.15], [19.4, 12.95], [21.4, 13.35], [22.9, 13], [23.2, 12.2], [22, 11.55], [20, 11.5], [17.9, 12.15]], 4).slice(0, -1);
        kit.add(GLASS, hull.onSide(almond, s));
        const big = oval(21.7, 12.4, 0.95, 0.68, 14);
        kit.lens('head', over(hull.onSide(big, s), 0.05));
        kit.lens('head', over(hull.onSide(oval(19.8, 12.2, 0.65, 0.46, 12), s), 0.05));
        kit.lens('tail', over(hull.onSide(big, s), 0.08), true);
      }
    },
  });
}
