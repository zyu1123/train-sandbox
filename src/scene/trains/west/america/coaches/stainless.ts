import { box, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type Car, type FacePen, type SidePen, slabUp } from '../../../kit';
import { type Coach, DARK, OVERALL, boxes, coach, endWall, truck } from './lightweight';

/**
 * Coaches of stainless steel, which was not painted but pressed into long ribs: the train that the red and silver engines pulled from Chicago to
 * the Pacific. Measured on photographs of such trains in Joliet, Los Angeles and Chicago; the boards over the windows had a name on them.
 */

export const STEEL = '#c3c6c2';
export const PANEL = '#cdd0cb';
const [GROOVE, RIB, FINE] = ['#868b89', '#d2d5d0', '#aaaeab'];
const EDGE = 'rgba(38, 42, 46, 0.45)';
export const ROOF = paint('#b7bab6');
export const COAT = paint('#b9bcb8');
const PLAIN = paint(STEEL);

/** Heights: the foot of the ribs, the lower and the upper edge of the band of windows, and the gutter. */
export const LINE = { foot: 6.5, sill: 12.7, head: 16.9, gutter: 20.5 };

/** Ribs along a side: broad ones, and a narrow one in the groove between any two. */
export function ribs(pen: SidePen, x0: number, x1: number, y0: number, y1: number, count: number): void {
  const step = (y1 - y0) / count;
  pen.fill(x0, x1, y0, y1, GROOVE);
  for (let i = 0; i < count; i++) {
    pen.fill(x0, x1, y0 + (i + 0.4) * step, y0 + (i + 0.94) * step, RIB);
    pen.fill(x0, x1, y0 + (i + 0.1) * step, y0 + (i + 0.24) * step, FINE);
  }
  pen.quiet(x0, x1, y0, y1);
}

/** A side with ribs above and below the windows, and corner posts at its ends. */
export function ribbed(pen: SidePen): void {
  const { width } = pen;
  pen.fill(0, width, pen.low, pen.high, STEEL);
  ribs(pen, 0.9, width - 0.9, LINE.foot + 0.1, LINE.sill, 9);
  ribs(pen, 0.9, width - 0.9, LINE.head, LINE.gutter - 0.1, 5);
  for (const h of [LINE.sill, LINE.head]) pen.line([[0.9, h], [width - 0.9, h]], 0.08, EDGE);
}

/** A plate in the ribs that carries a number, or carried a name. */
export function plate(pen: SidePen, x: number, h: number, half: number, text = ''): void {
  pen.round(x - half, x + half, h - 0.75, h + 0.75, 0.25, PANEL);
  pen.seam(x - half, x + half, h - 0.75, h + 0.75, EDGE, 0.07);
  // the figures stand wide apart
  if (text) pen.text([...text].join(' '), x, h - 0.02, 1.25, '#33383a', undefined, 'latin');
}

/** The board above the windows. */
export function board(pen: SidePen, x0: number, x1: number, y0 = 18.45, y1 = 20.05): void {
  pen.fill(x0, x1, y0, y1, PANEL);
  pen.seam(x0, x1, y0, y1, EDGE, 0.07);
}

export const steelEnd = (pen: FacePen): void => endWall(pen, '#b4b8b4', 'rgba(38, 42, 46, 0.4)', '#8f9593');

/** A coach of steel. */
export const steel = (plan: Pick<Coach, 'overall' | 'side' | 'fit' | 'shape'>): Car => coach({ end: steelEnd, roof: ROOF, coat: COAT, ...plan });

export const TRUCK_STEEL = truck(paint('#a6aaa6'), paint('#6c706d'));

/** The car for the luggage, which ran next to the engines and was much shorter than the others. */
export const baggage = (): Car =>
  steel({
    overall: 121.6,
    side(pen, at) {
      pen.fill(0, pen.width, pen.low, pen.high, STEEL);
      for (const [d0, d1] of [[3.8, 25.6], [38.6, 83], [96, 117.8]]) {
        ribs(pen, at(d1), at(d0), LINE.foot + 0.1, LINE.sill, 9);
        if (d1 - d0 > 30) board(pen, at(d1), at(d0), 18.1, 20.3);
        else ribs(pen, at(d1), at(d0), 17.9, 20.3, 4);
      }
      for (const c of [31.8, 89.8].map(at)) {
        pen.fill(c - 5.7, c + 5.7, 8.1, 20.2, shade(STEEL, 0.93));
        pen.seam(c - 5.7, c + 5.7, 8.1, 20.2, EDGE, 0.12);
        for (const e of [-2.3, 2.3]) pen.pane(c + e - 1.3, c + e + 1.3, 14.4, 17.6, 0.3);
      }
      plate(pen, at(60.8), 9.6, 4.6, '3507');
    },
    fit(kit, at) {
      boxes(kit, DARK, at, 6.5, [[46.6, 54, 2.9, 1], [57.3, 65, 3.1, 1], [50, 62, 3, -1], [68, 76, 3.6, 0]]);
      for (const d of [28, 61, 94]) for (const s of [1, -1]) kit.add(DARK, box(2, 0.7, 1.6, at(d), 25.3, s * 4.2));
    },
  });

/** A sleeping car: six double bedrooms and three rooms that were twice as large, behind smooth sheets, with a skirt between the trucks. */
export const sleeper = (): Car =>
  steel({
    side(pen, at) {
      const { width } = pen;
      pen.fill(0, width, pen.low, pen.high, STEEL);
      ribs(pen, 0.9, width - 0.9, 7.7, LINE.sill, 7);
      pen.line([[0.9, 17.9], [width - 0.9, 17.9]], 0.16, EDGE);
      for (const d of [14.6, 37.6, 60.6]) pen.pane(at(d) - 3.75, at(d) + 3.75, 13.4, 17.2, 0.45);
      for (let i = 0; i < 6; i++) pen.pane(at(90.6 + i * 12.9) - 3.1, at(90.6 + i * 12.9) + 3.1, 13.4, 17.2, 0.45);
      board(pen, at(107.6), at(57), 18.5, 20);
      plate(pen, at(82.5), 10.2, 8.8);
    },
    fit(kit, at) {
      const skirt = slabUp([[at(131.4), 6.6], [at(130.4), 4.7], [at(37.7), 4.7], [at(36.7), 6.6]], 0.12);
      for (const s of [1, -1]) kit.add(PLAIN, skirt.clone().translate(0, 0, s * 9.35));
      kit.add(DARK, box(88, 1.6, 18.2, at(84), 5.75, 0));
      for (const [d, a] of [[12, 3], [30, -3.4], [96, 3.4], [138, -3]]) kit.add(DARK, box(2.2, 0.6, 1.6, at(d), 25.45, a));
    },
  });

/** A dining car: nine tables for four on either side of the aisle, and the kitchen in front of them. */
export const diner = (): Car =>
  steel({
    side(pen, at) {
      ribbed(pen);
      const table = (i: number): number => at(OVERALL - 21.9 - i * 11.95);
      for (let i = 0; i < 9; i++) pen.pane(table(i) - 4.4, table(i) + 4.4, 13, 16.6, 0.5);
      for (const d of [33, 24.6]) pen.pane(at(d) - 1.9, at(d) + 1.9, 14, 16.5, 0.4);
      // the door for what goes into the kitchen
      const c = at(13.4);
      pen.fill(c - 2.6, c + 2.6, 7, 20.2, shade(STEEL, 0.95));
      pen.seam(c - 2.6, c + 2.6, 7, 20.2, EDGE, 0.12);
      pen.pane(c - 1.3, c + 1.3, 14.2, 17.6, 0.3);
      board(pen, at(107), at(55));
      plate(pen, at(81), 9.6, 4.2, '601');
    },
    fit(kit, at) {
      boxes(kit, DARK, at, 6.5, [[42, 54, 2.8, 1], [58, 74, 3.2, 1], [44, 60, 3, -1], [66, 82, 2.7, -1], [90, 98, 3.6, 0], [104, 118, 3, 1], [108, 116, 3.4, -1]]);
      // over the kitchen the heat goes out
      for (const d of [16, 23, 30]) kit.add(DARK, box(4.4, 0.8, 2.4, at(d), 25.55, 1.6));
      for (const d of [70, 112]) kit.add(DARK, box(2.2, 0.6, 1.6, at(d), 25.45, -3.4));
    },
  });
