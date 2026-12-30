import type { Livery } from '../../../data/trains';
import { paint } from '../../drawing/ink';
import { GREEN_CARS, GREEN_PITCH, MIDDLE, belly, clover, curve, door, over, row, skirted, st, walled } from '../bullet';
import { type Car, type SidePen, type Station, buildStreamliner, twin } from '../kit';

/**
 * N700S. Its nose and everything on it is where four photographs, taken from
 * in front, from the side and from above, agree that it is.
 */

const WHITE = '#f5f4f0';
const GREY = '#a2a7ab';
const ROOF = '#e3e1da';
const FRAME = '#4d545a';
const SEAM = '#9aa0a6';
const GOLD = '#a8894a';

const FULL = st(68, 22.5, 4.9, 10.5, 9.5, 3.6, 0.7);
const SHAPE: Station[] = [
  st(0, 7.5, 4.6, 1.1, 6.4, 2.1, 0.4),
  st(0.5, 8.2, 3.9, 2.4, 6.5, 2.1, 1.2),
  st(2, 9.6, 3.1, 4.8, 6.6, 2.1, 1.8),
  st(5, 11.45, 2.4, 7.7, 6.95, 1.9, 1.6),
  st(10, 12.9, 2.1, 9.35, 7.6, 1.7, 1.1),
  st(17, 13.95, 2, 10.1, 8.2, 1.47),
  st(21, 14.85, 4.9, 10.15, 8.4, 1.36),
  st(25, 15.65, 4.9, 10.25, 8.55, 1.26),
  st(28, 17.45, 4.9, 10.35, 8.7, 1.28),
  st(32, 19.2, 4.9, 10.4, 8.9, 1.34),
  st(38, 20.7, 4.9, 10.45, 9.05, 1.52),
  st(46, 21.25, 4.9, 10.5, 9.25, 1.95),
  st(54, 22.1, 4.9, 10.5, 9.5, 3.2),
  FULL,
];
const NOSE = skirted(SHAPE, [
  [10, 2.1], [17, 1.8], [27.5, 1.8], [29.2, 2.7], [47.6, 2.7], [49.2, 1.8], [50.3, 1.8], [50.5, 4.9],
]);

/** The flowing S of the emblem, from its top to the end of its tail. */
const EMBLEM = curve([[8.9, 5.1], [8.1, 5], [7.3, 3.9], [6.5, 2.4], [5.4, 0.8], [3.9, -0.35], [2.6, -0.1], [2.7, 1], [4, 1.75], [5.6, 2.1]], 5);

function side(pen: SidePen, livery: Livery, kind: string): void {
  const L = pen.width;
  const cab = kind === 'cab';
  const green = GREEN_CARS[kind];
  const at = (d: number): number => L - d;
  const blue = livery.body;
  pen.fill(0, L, pen.low, pen.high, WHITE);
  pen.fill(0, L, pen.low, 5.65, GREY);
  // the flat top of the roof is darker than its white shoulders
  pen.fill(0, cab ? at(58) : L, 21.1, pen.high, ROOF);
  pen.line([[0, 20.5], [cab ? at(52) : L, 20.5]], 0.12, SEAM); // gutter

  const number = (x: number, text: string): void => {
    pen.fill(x - 0.95, x + 0.95, 18.95, 20.55, blue);
    pen.text(text, x, 19.75, 1.3, '#f5f4f0');
  };
  const entry = (x0: number, x1: number): void => door(pen, x0, x1, 8.55, 20.35, [15.9, 19.7], SEAM);
  const plate = (x0: number, x1: number): void => pen.fill(x0, x1, 19.1, 20.3, '#24282c');
  const emblem = (x: number): void => {
    pen.line(EMBLEM.map(([a, y]) => [x + a, 14.4 + y] as const), 0.3, GOLD);
    pen.text('N700', x + 2.9, 17.75, 1.25, GOLD);
    pen.text('Supreme', x + 7.8, 16.1, 0.62, GOLD);
    pen.quiet(x - 0.5, x + 10.5, 13.8, 19.8);
  };

  if (!cab) {
    pen.fill(0, L, 11.9, 13.3, blue);
    pen.fill(0, L, 10.8, 11.3, blue);
    if (green) {
      const { door: gate, mark, first, sign, crew } = green;
      entry(gate - 2.4, gate + 2.4);
      if (crew) pen.fill(mark - 0.95, mark + 0.95, 18.95, 20.55, blue);
      else number(mark, '9');
      clover(pen, mark, 17.4);
      row(pen, first - 1.75, green.rows, GREEN_PITCH, 3.5, 13.65, 17.15, 1.2);
      plate(sign - 2.4, sign + 2.4);
      if (crew) pen.pane(crew - 1.5, crew + 1.5, 13.8, 17.6, 1.2, '#30343a', 0.14);
      pen.text(`${crew ? 737 : 736}-${livery.number}`, first - 0.5, 9, 0.75, '#5a5f64');
      return;
    }
    entry(1, 5.8);
    entry(L - 5.8, L - 1);
    number(7.8, String(livery.number));
    number(L - 7.8, String(livery.number));
    row(pen, 15.6, 20, 6.62, 3.2, 13.65, 17.15, 1.15);
    plate(L - 17.2, L - 12.4);
    plate(16, 18.2);
    pen.text(`745-${livery.number}`, L - 14.8, 9, 0.75, '#5a5f64');
    return;
  }
  // the white shield over the front bogie rises out of the grey of the chin
  pen.poly([[at(15.5), pen.low], [at(20), 2.7], [at(26), 4.1], [at(34), 4.95], [at(50.5), 5.05], [at(50.5), pen.low]], WHITE);
  pen.line([[at(34), 5.65], [at(170), 5.65]], 0.14, '#6a7075');

  pen.fill(0, at(53.1), 11.9, 13.3, blue);
  pen.poly([[at(53.2), 11.9], [at(49), 12.6], [at(46.2), 13.15], [at(49.5), 13.3], [at(53.2), 13.3]], blue);
  pen.poly([[0, 10.8], [at(56.2), 10.8], [at(54.4), 11.3], [0, 11.3]], blue);
  // the feather that the wide band ends in
  pen.poly([[at(26.2), 12.5], [at(34.8), 13.45], [at(46.3), 14.5], [at(48.8), 14.25], [at(54.6), 13.65], [at(44), 13.25], [at(33), 12.8]], blue);

  pen.seam(at(53.8), at(50.4), 8.7, 19.5, SEAM, 0.14);
  pen.pane(at(52.9), at(51.2), 14.7, 18.5, 0.8, '#30343a', 0.12);
  entry(at(60.4), at(55.9));
  number(at(62.4), '1');
  plate(at(68.4), at(66.2));
  row(pen, at(66.3 + 12 * 6.39 + 3.2), 13, 6.39, 3.2, 13.65, 17.15, 1.15);
  plate(at(146.4), at(141.8));
  number(at(148.8), '1');
  entry(at(155.7), at(151));
  emblem(at(168.2));
  pen.text(`743-${livery.number}`, at(143.6), 9, 0.75, '#5a5f64');
}

/** The windscreen as seen from above, half of it: its lower edge, round the side panes and in to the notches above. */
const SCREEN = [[25.1, 0], [25.4, 1.2], [26.6, 2.7], [28.4, 3.8], [32.2, 4.75], [36, 5.2], [38.2, 5.25], [40.2, 4.75], [41, 4.1], [40.4, 3.7], [38.6, 3.35], [37, 3.15], [35.7, 3], [34.6, 2.95], [33.4, 1.8], [32.4, 0]] as const;
const FRONT_PANE = [[25.9, 0], [26.2, 1.6], [27.2, 2.75], [33.5, 2.55], [32.6, 1.5], [31.9, 0]] as const;
const SIDE_PANE = [[28.6, 3.35], [29.2, 3.75], [32.6, 4.5], [36.4, 4.95], [38.2, 4.95], [39.7, 4.5], [39.9, 4.05], [38.3, 3.6], [36.2, 3.4], [33.6, 3.3]] as const;
const LAMP = [[4.2, 8.9], [5.1, 9.6], [6.7, 10.2], [8.6, 10.4], [10.2, 10.25], [11.3, 10], [9.4, 9.6], [7.3, 9.25], [5.4, 9]] as const;

/** Half the seam round the cover over the coupler, from the top of it downwards, seen from in front. */
const COVER = [[0, 9.95], [1.5, 9.8], [2.7, 9.25], [4, 8.9], [5.4, 8.7], [6.5, 8.45], [7.2, 7.9], [7.5, 7.1], [7.55, 6.4], [7.25, 4.9], [6.75, 3.8]] as const;

export function n700s(kind: string, livery: Livery): Car {
  const cab = kind === 'cab';
  const L = cab ? 170.9 : MIDDLE;
  return buildStreamliner({
    length: L,
    stations: cab ? NOSE : [{ ...FULL, d: 0 }],
    side: (pen) => side(pen, livery, kind),
    fit: (kit, hull) => {
      belly(kit, { colour: GREY, length: L, half: 10.5, front: cab ? 38.1 : undefined, low: 1.7, over: 3 });
      if (kind === 'motor') walled(kit, ROOF, -38, 22.1, [[-17, 21.6], [-13, 24.5], [13, 24.5], [17, 21.6]], 6.6);
      if (!cab) return;
      kit.add(paint(FRAME), hull.onTop(twin(SCREEN)));
      kit.add(paint('#2b4246'), over(hull.onTop(twin(FRONT_PANE))));
      for (const s of [-1, 1] as const) {
        kit.add(paint('#242b30'), over(hull.onTop(SIDE_PANE.map(([d, a]) => [d, s * a] as const))));
        kit.add(paint('#545c62'), hull.onSide(LAMP, s));
        kit.lens('head', over(hull.onSide([[5.7, 9.35], [6.6, 9.95], [8.4, 10.2], [9.9, 10.05], [8.8, 9.7], [7.2, 9.45]], s), 0.06));
        kit.lens('tail', over(hull.onSide([[4.6, 9], [5.3, 9.5], [5.9, 9.65], [6.2, 9.45], [5.5, 9.15]], s), 0.06), true);
      }
      // the wiper, parked upright in the middle
      kit.add(paint('#1c2023', 'bare'), over(hull.onTop([[24.8, -0.2], [24.8, 0.25], [29, 2.35], [29.2, 2.1]]), 0.1));
      kit.add(paint('#1c2023', 'bare'), over(hull.onTop([[27.4, 2.3], [27.4, 2.6], [30.5, 2.45], [30.5, 2.15]]), 0.1));
      // the cover over the coupler
      for (const s of [-1, 1]) kit.add(paint(SEAM, 'bare'), hull.seam(curve(COVER, 3).map(([a, y]) => [s * a, y] as const)));
    },
  });
}
