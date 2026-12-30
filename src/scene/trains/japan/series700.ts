import type { Livery } from '../../../data/trains';
import { type Assembly, box } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { GREEN_CARS, GREEN_PITCH, MIDDLE, RUBBER, SEAM, belly, clover, door, over, plate, row, skirted, st, walled } from '../bullet';
import { type Car, type Hull, type SidePen, type Station, buildStreamliner, mirrored, slab, twin } from '../kit';

/**
 * The 700 series, its grey sister of the "Hikari Rail Star", and the yellow
 * inspection train built on the same body. Measured from a photograph of a
 * driving car taken square on.
 */

const FULL = st(62, 22.8, 5, 10.56, 9.5, 3.5);
const SHAPE: Station[] = [
  st(0, 4.6, 3.4, 1.2, 4, 2, 0.3),
  st(0.5, 5.2, 2.7, 3, 4, 2.1, 1),
  st(1.3, 5.8, 2.2, 4.3, 4.1, 2.1, 1.5),
  st(3.5, 7.05, 1.8, 6.3, 4.4, 2.1, 1.9),
  st(6.5, 8.3, 1.7, 7.8, 4.8, 2.1, 1.8),
  st(9.8, 9.45, 1.7, 8.9, 5.2, 2, 1.5),
  st(13.6, 10.9, 1.7, 9.6, 5.6, 1.8, 1.1),
  st(17, 12.1, 1.7, 10, 6, 1.6, 0.9),
  st(21, 13.8, 3, 10.25, 6.4, 1.6),
  st(26.6, 16.1, 4.6, 10.4, 6.9, 1.6),
  st(32.4, 18.8, 5, 10.5, 7.5, 1.7),
  st(38.4, 20.6, 5, 10.53, 8.2, 1.9),
  st(44.5, 21.95, 5, 10.56, 8.8, 2.4),
  st(50.7, 22.7, 5, 10.56, 9.2, 3),
  st(57, 22.8, 5, 10.56, 9.5, 3.4),
  FULL,
];
/** Deep covers from the nose back over the first bogie. */
const NOSE = skirted(SHAPE, [[17, 1.7], [50.3, 1.9], [50.5, 5]]);
/** Where the body colour ends and the grey of the under side begins. */
const CHIN = [[0, 3.3], [3.5, 4.2], [10, 4.9], [26, 5.5], [180, 5.5]] as const;

const CAB = 170.9;
const FRONT = 38.1;
const BELLY = '#a4a8aa';
const [ROOF, WINDOWS] = [21.4, [12.9, 16.7]] as const;

interface Scheme {
  body: string;
  roof: string;
  side(pen: SidePen, livery: Livery, kind: string): void;
  /** What is on the front besides the glass: `hull` is what to lay it on. */
  front?(kit: Car, hull: Hull): void;
  /** Half the width, inner and outer, of each block of lamps, and how many there are in it. */
  lamps: readonly [inner: number, outer: number, count: number];
  /** Colour of the walls beside the pantograph. */
  walls: string;
  plates(kit: Assembly): void;
}

const at = (d: number): number => CAB - d;

/** The blue lines of the two trains of the Tokaido. The thick one starts in a point at `tip`. */
function lines(pen: SidePen, blue: string, cab: boolean, tip: number): void {
  const L = pen.width;
  pen.fill(0, cab ? at(52) : L, 10.2, 12.3, blue);
  pen.fill(0, cab ? at(55) : L, 9, 9.7, blue);
  if (!cab) return;
  pen.poly([[at(52.1), 12.3], [at(tip + 1.6), 12.1], [at(tip), 11.7], [at(tip + 2.2), 11.1], [at(52.1), 10.2]], blue);
  pen.poly([[at(55.1), 9.7], [at(51.6), 9.62], [at(55.1), 9]], blue);
}

const ORIGINAL: Scheme = {
  body: '#f4f3ee',
  roof: '#dddcd6',
  lamps: [1.2, 5.1, 2],
  walls: '#d3d3cd',
  side: (pen, { body: blue }, kind) => {
    const cab = kind === 'cab';
    const green = GREEN_CARS[kind];
    lines(pen, blue, cab, 47.4);
    if (cab) row(pen, at(66.6 + 12 * 6.4 + 3.7), 13, 6.4, 3.7, ...WINDOWS, 1.2);
    else if (green) row(pen, green.first - 2.1, green.rows, GREEN_PITCH, 4.2, ...WINDOWS, 1.3);
    else row(pen, 15.4, 20, 6.62, 3.7, ...WINDOWS, 1.2);
  },
  plates: () => undefined,
};

const RAIL_STAR: Scheme = {
  body: '#ccd0d0',
  roof: '#a9adac',
  lamps: [1.2, 5.1, 2],
  walls: '#c3c6c6',
  side: (pen, { body: dark }, kind) => {
    const L = pen.width;
    const cab = kind === 'cab';
    pen.fill(0, cab ? at(62) : L, 12.6, 17.4, dark);
    pen.fill(0, cab ? at(62) : L, 10.9, 12.6, '#e8a33c');
    if (cab) {
      row(pen, at(66.6 + 12 * 6.4 + 3.7), 13, 6.4, 3.7, ...WINDOWS, 1.2);
      pen.fill(at(50.4), at(46), 14.7, 15, '#e8a33c');
      pen.text('Rail Star', at(48.1), 13.4, 1.5, '#33363a', 5.2);
      pen.text('WEST JAPAN RAILWAY', at(48.1), 12.1, 0.5, '#6b7074', 5);
    } else {
      row(pen, 15.4, 20, 6.62, 3.7, ...WINDOWS, 1.2);
    }
  },
  front: (kit, hull) => {
    // a dark visor from the crest of the roof down to below the lamps
    kit.add(paint('#565b63'), hull.onTop(twin([
      [17.2, 0], [17.4, 1.9], [18.4, 3.1], [21, 4.5], [25, 5.9], [29.5, 7], [34, 7.6], [37.5, 7.6], [41, 7], [45, 5.9], [50, 5], [58, 4.6], [58, 0],
    ])));
  },
  plates: () => undefined,
};

const INSPECTION: Scheme = {
  body: '#f3d02f',
  roof: '#cdbf86',
  lamps: [1.2, 5.6, 3],
  walls: '#a9adb0',
  side: (pen, { body: blue }, kind) => {
    const cab = kind === 'cab';
    lines(pen, blue, cab, 40);
    if (cab) {
      for (let i = 0; i < 7; i++) pen.pane(at(70 + i * 11.6), at(66.6 + i * 11.6), 13, 16.6, 1.1, RUBBER, 0.14);
    } else {
      for (const [x, w] of [[21, 4.6], [37, 4.2], [48, 3.8], [60, 2.2], [104, 2], [111, 2]]) {
        pen.pane(pen.width - x - w, pen.width - x, 13, 16.8, w > 3 ? 1.1 : 0.5, RUBBER, 0.14);
      }
    }
  },
  front: (kit, hull) => {
    // the window that the camera under the lamps looks out of
    kit.add(paint('#262b30'), hull.onFront(mirrored([[0, 11.6], [2.7, 11.45], [2.95, 11.7], [2.5, 12.75], [0, 12.85]])));
  },
  plates: (kit) => {
    for (const x of [-20, 4, 28]) kit.add(paint('#e0bf2c'), box(13, 0.8, 9, x, 22.8, 0));
  },
};

const SCHEMES: Record<string, Scheme> = { c: ORIGINAL, railstar: RAIL_STAR, doctor: INSPECTION };

function side700(pen: SidePen, livery: Livery, scheme: Scheme, kind: string): void {
  const L = pen.width;
  const cab = kind === 'cab';
  const green = GREEN_CARS[kind];
  pen.fill(0, L, pen.low, pen.high, scheme.body);
  pen.fill(0, cab ? at(58) : L, ROOF, pen.high, scheme.roof);
  if (cab) {
    pen.poly([...CHIN.map(([d, y]) => [Math.max(at(d), 0), y] as const), [0, pen.low], [L, pen.low]], BELLY);
  } else {
    pen.fill(0, L, pen.low, 5.5, BELLY);
  }
  scheme.side(pen, livery, kind);

  const NUMBER = '#2b4290';
  const square = (x: number): void => pen.fill(x - 0.5, x + 0.5, 18.9, 20.1, NUMBER);
  if (cab) {
    pen.line([[at(13.8), 2], [at(13.1), 6], [at(13.9), 10.9]], 0.12, '#c4c5c0'); // where the cover over the coupler ends
    // glass at the side of the cab: the rest of it is laid on from above
    pen.poly([[at(31.4), 16.6], [at(35.3), 17.1], [at(39), 17.75], [at(41), 18.2], [at(41.4), 19], [at(40.7), 19.9], [at(38.6), 20.5], [at(35.6), 19.8]], '#262b30');
    pen.poly([[at(33.4), 17.3], [at(38.8), 18.2], [at(40.3), 18.8], [at(38.6), 19.6], [at(36.6), 19.3]], '#55636a');
    door(pen, at(54.6), at(51.4), 8.2, 19.6, [14.2, 18.2], SEAM, 1.7);
    door(pen, at(61.2), at(56.3), 7.7, 20.5, [15.2, 19.2]);
    square(at(63));
    door(pen, at(156.4), at(151.6), 7.7, 20.5, [15.2, 19.2]);
  } else if (green) {
    door(pen, green.door - 2.4, green.door + 2.4, 7.7, 20.5, [15.2, 19.2]);
    clover(pen, green.mark, 14.8, 2.5, 2.7);
    pen.text('GREEN CAR', green.mark, 13.05, 0.45, '#46b550', 2.6);
    pen.quiet(green.mark - 1.5, green.mark + 1.5, 12.75, 13.4);
    if (kind === 'green-mid') plate(pen, green.mark - 0.2, 19.4, '9', NUMBER, 0.6);
    else square(green.mark - 0.4);
    // the sign rolls behind its glass: red for what the train is, white for where it goes
    const { sign } = green;
    pen.round(sign - 2, sign + 2, 19.7, 21.1, 0.3, '#dfe2df');
    pen.round(sign + 0.2, sign + 2, 19.7, 21.1, 0.3, '#b8404a');
    if (green.crew) pen.pane(green.crew - 1.5, green.crew + 1.5, 13.1, 18.3, 0.8, '#666b70', 0.3);
  } else {
    door(pen, 1.4, 6.2, 7.7, 20.5, [15.2, 19.2]);
    door(pen, L - 6.2, L - 1.4, 7.7, 20.5, [15.2, 19.2]);
    square(8);
  }
  for (let x = 30; x < (cab ? at(64) : L - 16); x += 34) pen.louvre(x, x + 7, 6.6, 7.6, 3, '#8d9190', '#c9ccca');
}

export function s700(kind: string, livery: Livery): Car {
  const cab = kind === 'cab';
  const scheme = SCHEMES[livery.id] ?? ORIGINAL;
  const L = cab ? CAB : MIDDLE;
  return buildStreamliner({
    length: L,
    stations: cab ? NOSE : [{ ...FULL, d: 0 }],
    side: (pen) => side700(pen, livery, scheme, kind),
    fit: (kit, hull) => {
      belly(kit, { colour: BELLY, length: L, half: 10.56, front: cab ? FRONT : undefined });
      if (!cab) scheme.plates(kit);
      if (kind === 'motor') {
        walled(kit, scheme.walls, -34, 22.4, [[-19, 21.6], [-14, 27.4], [13, 27.4], [21, 21.6]], 6.3);
        kit.add(paint(scheme.walls), slab([[-50, 4], [-50, -4], [-18, -4], [-14, -1.4], [-14, 1.4], [-18, 4]].map(([x, z]) => [x, -z] as const), 22.4, 23.4));
      }
      if (!cab) return;
      scheme.front?.(kit, hull);
      const GLASS = paint('#20272c');
      const PANE = paint('#56666c');
      kit.add(GLASS, over(hull.onTop(twin([[26.8, 0], [27.4, 2], [29.2, 3.9], [31, 4.75], [34, 4.85], [38, 4.4], [40.2, 3.7], [39.6, 1.8], [39.3, 0]]))));
      kit.add(PANE, over(hull.onTop(twin([[28.3, 0], [28.8, 1.9], [30.4, 3.6], [32, 4.2], [34.4, 4.2], [37.2, 3.8], [37.8, 3.2], [37.2, 0]])), 0.1));
      const [inner, outer, count] = scheme.lamps;
      const y = (a: number, up: number): number => 13.05 + up + (a - inner) * 0.05;
      for (const s of [-1, 1]) {
        const box4 = (a0: number, a1: number, y0: number, y1: number) =>
          hull.onFront([[s * a0, y(a0, y0)], [s * a1, y(a1, y0)], [s * a1, y(a1, y1)], [s * a0, y(a0, y1)]]);
        kit.add(GLASS, over(box4(inner, outer, 0, 1.35)));
        const each = (outer - inner - 0.5) / (count + (count === 2 ? 0.7 : 0));
        for (let i = 0; i < count; i++) {
          const a = inner + 0.3 + i * each;
          kit.lens('head', over(box4(a, a + each - 0.2, 0.25, 1.1), 0.1));
        }
        // the tail lamps sit in the outer corners, dark until they are lit
        kit.lens('tail', over(box4(outer - 0.95, outer - 0.2, 0.25, 1.1), 0.12), true);
      }
    },
  });
}
