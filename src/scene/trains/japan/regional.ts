import { type Livery, isOpen, plainModel } from '../../../data/trains';
import { box, rod, shade } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import {
  type Car,
  type FacePen,
  GASKET,
  M,
  SASH,
  type Shape,
  type SidePen,
  type Station,
  buildCar,
  buildStreamliner,
  coupler,
  crown,
  diamond,
  hung,
  mirrored,
  prism,
  roofAt,
  rounded,
  slab,
  tank,
  ventilator,
} from '../kit';

// ---------------------------------------------------------------------------
// JNR 485 series with the bonnet, after クハ481-26 and クハ481-603 as they
// stand in the railway museums at Omiya and Moji.

const CREAM = '#ead5a6';

const st = (d: number, top: number, bottom: number, half: number, belt: number, e: number, tuck: number): Station => ({
  d,
  top,
  bottom,
  half,
  belt,
  e,
  tuck,
});

const FULL_485 = st(45, 23.2, 6.3, 9.83, 11.5, 3.2, 1);
const NOSE_485: Station[] = [
  // a blunt, almost upright face under a brow, then the bonnet, then the cab standing up behind it
  st(0, 14.8, 4.6, 7.6, 9.5, 3.8, 0.3),
  st(0.4, 16.2, 3.2, 8.7, 9.5, 3.4, 0.4),
  st(1.2, 17.7, 2.5, 9.35, 9.7, 3.1, 0.6),
  st(3, 19.2, 2.3, 9.75, 10, 2.8, 0.8),
  st(6, 20.3, 2.3, 9.83, 10.4, 2.7, 0.9),
  st(8.4, 20.8, 2.3, 9.83, 10.8, 2.7, 1),
  st(10.4, 21.1, 6.3, 9.83, 11, 2.7, 1),
  st(14.4, 21.7, 6.3, 9.83, 11.3, 2.7, 1),
  st(16.4, 23.6, 6.3, 9.83, 11.5, 3, 1),
  st(18.8, 25.9, 6.3, 9.83, 11.5, 3.4, 1),
  st(21, 26.4, 6.3, 9.83, 11.5, 3.5, 1),
  st(33, 26.4, 6.3, 9.83, 11.5, 3.4, 1),
  st(38, 25, 6.3, 9.83, 11.5, 3.3, 1),
  FULL_485,
];

function side485(pen: SidePen, livery: Livery, kind: string): void {
  const L = pen.width;
  const red = livery.body;
  const cab = kind === 'cab';
  const at = (d: number): number => L - d;
  const seam = '#a8926a';
  pen.fill(0, L, pen.low, pen.high, CREAM);
  pen.modelling(0.1);
  pen.fill(0, cab ? at(39) : L, 20.9, pen.high, '#8f9294'); // roof
  pen.fill(0, cab ? at(40) : L, 20.6, 20.9, shade(CREAM, 0.72)); // gutter
  pen.fill(0, cab ? at(16) : L, 11.8, 17.7, red); // the band round the windows
  pen.fill(0, cab ? at(11) : L, 6.3, 7.6, red);

  const door = (x: number): void => {
    pen.fill(x - 2.6, x + 2.6, 7.6, 19.4, CREAM);
    pen.fill(x - 2.6, x + 2.6, 11.8, 17.7, red);
    pen.seam(x - 2.6, x + 2.6, 7.6, 19.4, shade(red, 0.55), 0.18);
    pen.pane(x - 1.2, x + 1.2, 13, 17, 0.3);
  };
  const windows = (from: number, count: number): void => {
    for (let i = 0; i < count; i++) pen.pane(from + i * 9.6, from + i * 9.6 + 8.2, 12.7, 16.9, 0.35, SASH, 0.2);
  };
  if (cab) {
    // a red line right round the front, whiskers over the lamps, and the ribbed panel behind them
    pen.fill(at(11), L, 6.6, 8.1, red);
    pen.poly([[at(17.5), 11.8], [at(17.5), 17.7], [at(15.8), 16.7], [at(14.4), 14.9], [at(2), 14.8], [at(2), 9.1], [at(15.5), 8.9], [at(17.5), 7.5]], red);
    for (const y of [10.4, 11.5, 12.6, 13.7]) pen.line([[at(2.2), y], [at(14.6), y - 0.1]], 0.16, CREAM);
    pen.poly([[at(9.4), 15.5], [at(9.4), 16.6], [at(1), 16.6], [at(1), 15.5]], red);
    pen.line([[at(11.4), 9], [at(11.4), 16.75], [at(0), 16.75]], 0.14, seam);
    // the side windows of the raised cab
    pen.poly([[at(20.5), 22.2], [at(20.9), 25.1], [at(25.3), 25.1], [at(27), 21.9], [at(21.2), 21.7]], '#3d474b');
    pen.line([[at(23.6), 21.8], [at(23.3), 25.1]], 0.3, CREAM);
    pen.seam(at(33.4), at(29.4), 7.6, 19.4, seam, 0.18);
    pen.pane(at(32.6), at(30.2), 13.4, 17.4, 0.3);
    door(at(44));
    windows(at(49 + 7 * 9.6 + 8.2), 8);
    pen.text('JNR', at(27), 19.6, 1.2, '#4a3a2a');
    door(5.6);
    pen.text(`クハ481-${livery.number}`, L / 2 - 14, 9.4, 0.95, '#5a4a36');
  } else {
    door(5.6);
    windows(12.6, 11);
    pen.pane(L - 11.4, L - 9, 13.6, 16.6, 0.3);
    if (kind === 'plain') door(L - 5.4);
    pen.text(`${kind === 'motor' ? 'モハ485' : 'サロ481'}-${livery.number}`, L / 2, 9.4, 0.95, '#5a4a36');
  }
}

export function jnr485(model: string, livery: Livery): Car {
  const kind = plainModel(model);
  const cab = kind === 'cab';
  const L = cab ? 141 : 133.3;
  const red = paint(livery.body);
  return buildStreamliner({
    length: L,
    px: 14,
    endWall: CREAM,
    stations: cab ? NOSE_485 : [{ ...FULL_485, d: 0 }],
    side: (pen) => side485(pen, livery, kind),
    fit: (kit, hull) => {
      const top = 23.2;
      const coolers = cab ? [-50, -34, -18, -2] : [-48, -32, -16, 0, 16];
      for (const x of coolers) kit.add(M.light, box(8.4, 1.5, 8.4, x, top + 0.4, 0), box(7.6, 0.5, 7, x, top + 1.3, 0));
      if (kind === 'motor') {
        diamond(kit, 46, top - 0.2);
        diamond(kit, 30, top - 0.2, 7.6);
      }
      kit.add(M.dark, box(L - (cab ? 40 : 14), 0.8, 5, cab ? -14 : 0, 7.4, 0));
      for (const z of [-5.2, 5.2]) {
        kit.add(M.dark, hung(-24, 14, z, 4.4, 4.8, 7.4), hung(-6, 12, z, 4.4, 4.4, 7.4), hung(10, 11, z, 4.4, 4.8, 7.4));
        if (!cab) kit.add(M.dark, hung(26, 9, z, 4.2, 4.2, 7.4));
      }
      coupler(kit, -L / 2, -1);
      if (!cab) {
        coupler(kit, L / 2, 1);
        return;
      }

      const x = L / 2;
      // the windscreen: two panes and the post between them
      for (const s of [-1, 1]) {
        const pane = [[0.35, 22.2], [6.9, 22.4], [6.3, 25.2], [0.35, 25.5]] as const;
        kit.add(paint('#46545a'), hull.onFront(pane.map(([a, y]) => [s * a, y] as const)));
      }
      // a lamp and two horns in a housing on top of the cab
      kit.add(M.light, rod(1.25, 2.4, 'x', x - 20, 27.3, 0, 18), box(2.6, 1.3, 6.6, x - 20.6, 26.7, 0));
      for (const z of [-2.2, 2.2]) kit.add(M.grille, box(0.2, 0.8, 1.6, x - 19.2, 26.7, z));
      kit.lamp('head', 1.05, x - 18.7, 27.3, 0);
      for (const side of [-1, 1]) {
        const [inner, outer] = [6.6 * side, 10 * side];
        kit.add(red, prism(rounded(Math.min(inner, outer), Math.max(inner, outer), 9.1, 14.8, 0.9), x - 4, x + 0.35));
        kit.add(M.light, rod(1.32, 0.3, 'x', x + 0.4, 13, side * 8.3, 22));
        kit.lamp('head', 1.08, x + 0.5, 13, side * 8.3);
        kit.lamp('tail', 0.78, x + 0.36, 10.5, side * 8.3);
        kit.add(red, hull.onFront([[side * 9.6, 16.6], [side * 8.4, 16.5], [side * 7, 15.9], [side * 5.9, 14.9], [side * 7.4, 15.4], [side * 9.6, 15.6]]));
      }
      // the red cover over the coupler, or the hole that is behind it
      const cover = [[2.4, 4.4], [3.3, 6.2], [3.3, 8.2], [-3.3, 8.2], [-3.3, 6.2], [-2.4, 4.4], [-1.6, 3.9], [1.6, 3.9]] as const;
      if (isOpen(model)) {
        kit.add(M.grille, prism(cover, x - 2, x + 0.15));
        coupler(kit, x, 1);
      } else kit.add(red, prism(cover, x - 2, x + 1.5));
      // the emblem on the brow: silver wings under a gold edge
      kit.add(M.bright, hull.onFront(mirrored([[0, 17.3], [2.9, 19.5], [0, 18.3]])));
      kit.add(M.brass, hull.onFront(mirrored([[0, 18.3], [2.9, 19.5], [0, 19.05]])));
      const mark = (pen: FacePen): void => {
        // what the board leaves bare is the nose, or its corners would be taken for panes with light behind them
        pen.fill(-4.3, 4.3, 0, 4, CREAM);
        pen.poly([[-4.3, 1.2], [-3.9, 3.9], [3.9, 3.9], [4.3, 1.2], [2, 0.1], [-2, 0.1]], '#2d3338');
        pen.poly([[-4, 1.3], [-3.65, 3.68], [3.65, 3.68], [4, 1.3], [1.9, 0.35], [-1.9, 0.35]], '#fbfaf4');
        pen.text(livery.blind ?? '', 0, 2.5, 1.7, '#24407c', 6.6);
        pen.text(livery.id.toUpperCase(), 0, 1.05, 0.75, '#b03a2e');
        pen.backlitPart([[-4, 1.3], [-3.65, 3.68], [3.65, 3.68], [4, 1.3], [1.9, 0.35], [-1.9, 0.35]]);
      };
      kit.sign(8.6, 4, mark, (board) => board.translate(x + 0.2, 12.9, 0));
    },
  });
}

// ---------------------------------------------------------------------------
// JNR KiHa 40: a diesel railcar with a cab at both ends. After キハ40 528 on
// the Gono Line.

const S40: Shape = { half: 9.67, bottom: 6.4, gutter: 21.8, rise: 2.5, flat: 2.5, tuck: 0.5, waist: 10 };
const IVORY = '#ebe2cb';

function paint40(livery: Livery): { base: string; band: string } {
  if (livery.id === 'gono') return { base: IVORY, band: livery.body };
  if (livery.id === 'ippan') return { base: livery.body, band: '#c4502f' };
  return { base: livery.body, band: livery.body };
}

function side40(pen: SidePen, livery: Livery): void {
  const L = pen.width;
  const { base, band } = paint40(livery);
  const seam = shade(base, 0.62);
  pen.fill(0, L, 6.4, 21.8, base);
  if (livery.id === 'gono') {
    // two blue bands, broken by a pale wedge like a wave
    pen.fill(0, L, 6.4, 12.9, band);
    pen.fill(0, L, 11.1, 11.7, base);
    for (const x of [L * 0.3, L * 0.7]) pen.poly([[x - 5, 6.4], [x + 5.5, 6.4], [x, 12.9]], base);
    for (const x of [0, L - 3]) pen.fill(x, x + 3, 6.4, 8.6, base);
  } else if (livery.id === 'ippan') {
    pen.fill(0, L, 6.4, 12.6, band);
    pen.fill(0, L, 20.6, 21.8, band);
  }
  pen.modelling(0.1);
  pen.fill(0, L, 21.3, 21.8, shade(base, 0.7));

  // the two ends mirror each other
  for (const flip of [false, true]) {
    const X = (d: number): number => (flip ? d : L - d);
    const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
    const [w0, w1] = span(0.4, 2.2);
    pen.pane(w0, w1, 17, 20.6, 0.8); // the corner glass, seen from the side
    const [c0, c1] = span(3.6, 6.4);
    pen.pane(c0, c1, 14.4, 19.2, 0.3, SASH, 0.2);
    const [d0, d1] = span(8.6, 14.8);
    pen.seam(d0, d1, 6.9, 20.2, seam, 0.2);
    pen.pane(d0 + 1.5, d1 - 1.5, 13.6, 18.8, 0.3);
    for (const d of [7.7, 15.6]) pen.fill(X(d) - 0.1, X(d) + 0.1, 8.4, 17.4, SASH);
  }
  pen.sashes(20.4, 1, 3.4, 13.6, 18.6);
  for (let i = 0; i < 8; i++) pen.sashes(26 + i * 11 + (i > 3 ? 1.4 : 0), 1, 8.6, 13.6, 18.6);
  pen.sashes(L - 23.8, 1, 3.4, 13.6, 18.6);
  pen.louvre(L / 2 - 1.4, L / 2 + 1.4, 8, 10.6, 5, shade(band, 0.5), shade(band, 0.9));
  pen.text(`キハ40-${livery.number}`, L * 0.86 - 4, 9.6, 0.95, livery.id === 'gono' ? '#f1ead9' : '#f3ead6');
}

function face40(pen: FacePen, livery: Livery): void {
  const { base, band } = paint40(livery);
  const seam = shade(base, 0.6);
  pen.fill(-9.7, 9.7, 6.4, pen.high, base);
  if (livery.id === 'gono') {
    for (const s of [-1, 1]) {
      pen.poly([[s * 9.7, 13.7], [s * 5.6, 13.7], [s * 3.3, 8.6], [s * 9.7, 8.6]], band);
      pen.fill(Math.min(s * 9.7, s * 5.5), Math.max(s * 9.7, s * 5.5), 11.8, 12.3, base);
      pen.fill(Math.min(s * 9.7, s * 5), Math.max(s * 9.7, s * 5), 10, 10.5, base);
    }
  } else if (livery.id === 'ippan') {
    pen.fill(-9.7, 9.7, 6.4, 12.6, band);
    for (const s of [-1, 1]) pen.poly([[s * 9.7, 12.6], [s * 9.7, 14.6], [s * 4, 12.6]], band);
  }
  pen.modelling(0.1);
  // the gangway door in its frame, and the corner windows that wrap round to the sides
  pen.round(-3.1, 3.1, 7, 20.7, 1, shade(base, 0.86));
  pen.round(-2.75, 2.75, 7.3, 20.4, 0.8, base);
  pen.seam(-2.3, 2.3, 7.4, 20, seam, 0.16);
  pen.pane(-1.6, 1.6, 15.7, 19.6, 0.6);
  pen.pane(-9.4, -3.6, 17, 20.9, 0.7, GASKET, 0.22);
  pen.pane(3.6, 9.4, 17, 20.9, 0.7, GASKET, 0.22);
  for (const a of [-8.2, 8.2]) pen.fill(a - 0.09, a + 0.09, 17, 20.9, SASH);
  for (const s of [-1, 1]) pen.fill(Math.min(s * 4, s * 7.8), Math.max(s * 4, s * 7.8), 15.8, 15.95, SASH);
  pen.text(`キハ40 ${livery.number}`, 0, 9.4, 0.7, shade(base, 0.45));
}

export function kiha40(livery: Livery): Car {
  const L = 138.7;
  const { base } = paint40(livery);
  const top = crown(S40);
  return buildCar({
    length: L,
    shape: S40,
    bothEnds: true,
    side: (pen) => side40(pen, livery),
    face: (pen) => face40(pen, livery),
    front: { knee: 14.5, lean: 0.9, bow: 1.2, flat: 5 },
    end: () => undefined,
    fit: (kit, nose) => {
      for (const x of [-46, -30, -14, 18, 34, 50]) ventilator(kit, x, top - 0.2, 0, 0.9);
      kit.add(M.light, box(11, 1.6, 9, 2, top + 0.4, 0));
      for (const s of [-1, 1]) {
        const x = (s * L) / 2;
        // lamps in the corners of the brow, lamps for the rear at the waist
        for (const z of [-6.6, 6.6]) {
          kit.add(paint(base), rod(1.15, 1.9, 'x', s * (nose(22.6, z) - 0.3), 22.6, z, 22));
          kit.lamp(s > 0 ? 'head' : 'rear-head', 0.85, s * (nose(22.6, z) + 0.55), 22.6, z);
          kit.lamp(s > 0 ? 'tail' : 'rear-tail', 0.55, s * (nose(13, z * 1.14) + 0.1), 13, z * 1.14);
        }
        // the box over the door with the blind in it, a little higher than the roof
        kit.add(paint(base), box(3.2, 2.9, 6, s * (nose(22.8) - 1.1), 22.95, 0));
        const blind = (pen: FacePen): void => {
          pen.fill(-2.45, 2.45, 0, 1.8, SASH);
          pen.round(-2.25, 2.25, 0.18, 1.62, 0.2, '#1d2124');
          pen.text(livery.blind ?? '', 0, 0.9, 1.2, '#e8efe6');
          pen.backlit(-2.25, 2.25, 0.18, 1.62);
        };
        kit.sign(4.9, 1.8, blind, (board) => board.rotateY(s < 0 ? Math.PI : 0).translate(s * (nose(22.8) + 0.55), 23, 0));
        for (const z of [-8.4, 8.4]) kit.add(paint(base), box(1.4, 3.8, 1.6, x - s * 0.9, 4.6, z)); // steps at the corners
        kit.add(M.dark, slab([[x + s * 0.4, 0], [x - s * 1.6, s * 8.6], [x - s * 2.6, s * 8.6], [x - s * 2.6, -s * 8.6], [x - s * 1.6, -s * 8.6]], 1.4, 3));
        kit.add(M.light, rod(0.45, 2.2, 'y', x - s * 4.6, roofAt(S40, 3) + 0.9, 3, 8));
        coupler(kit, x, s as 1 | -1, 5.2);
      }
      // engine, radiator and fuel tank
      kit.add(M.dark, box(110, 0.8, 5, 0, 7.4, 0), hung(-4, 26, 0, 8, 4.6, 7.4), hung(20, 12, 5, 4.6, 4.8, 7.4), hung(20, 10, -5, 4.6, 4.4, 7.4));
      kit.add(M.dark, tank(-27, 12, 5, 1.5, 4.9), tank(-27, 12, -5, 1.5, 4.9), hung(-20, 4, 0, 13, 3.4, 7.4));
      kit.add(M.grille, box(9, 3.4, 0.2, 20, 5.2, 7.4));
    },
  });
}
