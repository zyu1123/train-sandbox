import { type Paint, lamplit, paint } from '../../drawing/ink';
import { LAMP, ZINC, bale } from './america';
import { P } from './parts';
import { dog } from './people';
import type { Site, Spot } from './site';
import { UNDER, flanks, hull, wheels, lightsRoad } from './vehicles';

/** The cars of the fifties: long, low and in two colours, with fins at the back and more chrome than they need. No make of any maker. */

const TAIL = lamplit('#b5382b');
const WHITEWALL = paint('#e8e0cd', 'bare');

/** Rings of white on the tyres, under the hubs. */
export function whitewalls(b: Site, half: number, r: number, at: readonly number[]): void {
  flanks(b, half, (side) => at.forEach((x) => side.disc(WHITEWALL, x, r, r * 0.76, 0.19, 12)));
}

/** Round lamps, a bumper that goes from side to side, and a grille between them. */
export function grin(b: Site, half: number, nose: number, v: number, grille: Paint = P.dark): void {
  b.rect(grille, 2.6 - half, half - 2.6, v - 1.3, v + 0.7, nose + 0.1);
  for (const up of [-0.9, 0, 0.5]) b.rect(ZINC, 2.6 - half, half - 2.6, v + up - 0.1, v + up + 0.1, nose + 0.16);
  for (const s of [-1, 1]) b.disc(ZINC, s * (half - 1.4), v + 0.1, 1.2, nose + 0.1, 10).disc(LAMP, s * (half - 1.4), v + 0.1, 0.85, nose + 0.18, 9);
  b.block(ZINC, -half - 0.1, half + 0.1, v - 2.5, v - 1.4, nose - 0.8, nose + 0.8, false);
  lightsRoad(b, nose, v);
}

type Point = readonly [u: number, v: number];
/** An outline across something long, and how far towards its nose that is. */
export type Rib = readonly [w: number, outline: readonly Point[]];

/** The whole outline, from its right half: from the floor up to beside the middle of the roof. */
export const mirrored = (half: readonly Point[]): Point[] => [...half, ...[...half].reverse().map(([u, v]): Point => [-u, v])];

/** A body that bends in every direction, over ribs from its rear to its nose. `coats` paint it in strips, from the lower edge of its side to the middle of its roof. */
export function shell(b: Site, ribs: readonly Rib[], coats: readonly Paint[], floor = UNDER): void {
  const count = ribs[0][1].length;
  const coatOf = (i: number): Paint => (i === count - 1 ? floor : coats[Math.min(i, count - 2 - i)]);
  for (let from = 0, to = 1; from < count; from = to++) {
    while (to < count && coatOf(to) === coatOf(from)) to++;
    b.skin(coatOf(from), ribs.length - 1, to - from, (column, row) => {
      const [w, outline] = ribs[row];
      return [...outline[(from + column) % count], w];
    });
  }
  const across = ([w, outline]: Rib): Spot[] => outline.map(([u, v]): Spot => [u, v, w]);
  b.facet(coats[0], across(ribs[0]).reverse()).facet(coats[0], across(ribs[ribs.length - 1]));
}

interface Parked {
  u?: number;
  v?: number;
  w?: number;
  turn?: number;
}

interface Cruiser extends Parked {
  /** The colour of the roof, or none if it is folded back. */
  roof?: string | null;
}

/** A car for the whole family, its nose towards the viewer. */
export function cruiser(b: Site, colour: string, { roof = '#e9e0cb', u = 0, v = 0, w = 0, turn = 0 }: Cruiser = {}): void {
  const [coat, trim, half, long] = [paint(colour), paint('#e9e0cb'), 6.2, 17];
  b.at(u, v, w, () => {
    hull(b, coat, [[-long, 2.1], [long, 2.1], [long, 5.4], [16.2, 6.3], [6.6, 6.9], [-9, 6.9], [-long, 6]], half);
    b.block(UNDER, 0.8 - half, half - 0.8, 1.2, 2.2, -14, 14, false);
    // the fins, with a red lamp at the end of each
    for (const s of [-1, 1]) {
      b.at(s * (half - 0.4), 0, 0, () => b.prism(coat, [[-17.6, 5.6], [-8, 6.6], [-17.9, 8.3]], -0.4, 0.4, false), -Math.PI / 2);
      b.at(-s * (half - 0.4), 0, 0, () => b.rect(TAIL, -0.4, 0.4, 5.4, 7.4, 17.98), Math.PI);
    }
    flanks(b, half, (side) => {
      side.shape(trim, [[-long + 0.2, 4], [-3.4, 4.6], [-6, 5.8], [-long + 0.2, 5.6]], 0.08).rect(ZINC, -long + 0.4, long - 1, 3.6, 3.95, 0.12);
      for (const x of [-4.4, 3.4]) side.rect(UNDER, x - 0.09, x + 0.09, 2.6, 6.8, 0.18);
    });
    if (roof) {
      const top = paint(roof);
      hull(b, top, [[-8.6, 6.8], [6.8, 6.8], [3.4, 10.3], [2.4, 10.6], [-5.6, 10.6], [-6.4, 10.3]], half - 0.7);
      flanks(b, half - 0.7, (side) => side.shape(P.pane, [[-7.2, 7.3], [-1.2, 7.3], [-1.2, 9.8], [-6, 9.8]]).shape(P.pane, [[-0.6, 7.3], [5.4, 7.3], [3.3, 9.8], [-0.6, 9.8]]));
      b.facet(P.pane, [[-4.9, 7.2, 6.55], [4.9, 7.2, 6.55], [4.6, 10, 3.85], [-4.6, 10, 3.85]], false);
      b.at(0, 0, 0, () => b.facet(P.pane, [[-4.9, 7.2, 8.42], [4.9, 7.2, 8.42], [4.6, 9.9, 6.66], [-4.6, 9.9, 6.66]], false), Math.PI);
    } else {
      const [red, w0] = [paint('#a8483a'), 4.6];
      b.block(UNDER, 0.9 - half, half - 0.9, 6.86, 6.98, -7.6, w0 - 0.4, false);
      for (const at of [-1.4, -6.4]) b.block(red, 1.2 - half, half - 1.2, 6.98, 8.6, at - 1, at, false).block(red, 1.2 - half, half - 1.2, 6.98, 7.4, at, at + 2.2, false);
      b.block(paint('#d9cdb2'), 1 - half, half - 1, 6.9, 8, -9.6, -7.8, false);
      b.facet(P.pane, [[-5.2, 7, 5.4], [5.2, 7, 5.4], [4.8, 9.6, 4], [-4.8, 9.6, 4]], false).at(0, 0, 0, () => b.facet(P.pane, [[-5.2, 7, -5.35], [5.2, 7, -5.35], [4.8, 9.6, -3.95], [-4.8, 9.6, -3.95]], false), Math.PI);
      b.rod(ZINC, [-4.8, 9.6, 4], [4.8, 9.6, 4], 0.18, { sides: 4 }).rod(P.dark, [-2.6, 8.3, 2.4], [-2.6, 8.5, 2.1], 0.9, { sides: 8 }).rod(P.dark, [-2.6, 8.4, 2.3], [-2.6, 7, 4], 0.16, { sides: 3 });
    }
    grin(b, half, long, 4.4);
    b.at(0, 0, 0, () => b.block(ZINC, -half - 0.1, half + 0.1, 2.2, 3.3, long - 0.8, long + 0.8, false).rect(paint('#d9b04a'), -1.5, 1.5, 3.7, 4.9, long + 0.1), Math.PI);
    whitewalls(b, half, 2.2, [10.6, -10.4]);
    wheels(b, half, 2.2, [10.6, -10.4]);
  }, turn);
}

export type Load = 'hay' | 'crates' | 'dog' | 'grain';

/** What lies in the bed of a pick-up, which is 11 mm long and 8.6 mm wide. */
function loaded(b: Site, load: Load): void {
  const slats = paint('#c49a63');
  if (load !== 'dog') {
    // boards set on the sides, so that more goes in
    for (const s of [-1, 1]) {
      for (const v of [8.6, 10]) b.block(slats, s * 4.7 - 0.2, s * 4.7 + 0.2, v, v + 0.8, -16.6, -5.2, false);
      for (const w of [-16, -11, -6]) b.block(slats, s * 4.42 - 0.12, s * 4.42 + 0.12, 5, 10.8, w - 0.4, w + 0.4, false);
    }
  }
  if (load === 'hay') for (const [u, v, w, turn] of [[-2, 4.8, -8.4, 0.02], [2, 4.8, -8.2, 0.04], [-2, 4.8, -13.6, -0.03], [2, 4.8, -13.8, 0], [-1.8, 7.4, -9.6, 0.1], [2, 7.4, -11, -0.12], [0, 10, -10.4, 1.4]]) bale(b, u, v, w, turn + Math.PI / 2);
  if (load === 'grain') b.ball(paint('#d9b661', 'stones'), 0, 6.8, -10.8, 4.3, 3.6, 5.3, { round: 10, rows: 6, rough: 0.05 });
  if (load === 'crates') {
    const heap = [paint('#b8432f', 'stones'), paint('#7f9a4f', 'stones'), paint('#d9883a', 'stones')];
    for (const [i, [u, w]] of [[-2.2, -7.4], [2.2, -7.4], [-2.2, -11], [2.2, -11], [-2.2, -14.6], [2.2, -14.6]].entries()) b.block(P.crate, u - 2, u + 2, 4.8, 7.2, w - 1.6, w + 1.6, false).ball(heap[(i * 2) % 3], u, 7.1, w, 1.8, 1, 1.4, { round: 8, rows: 4 });
  }
  if (load === 'dog') {
    b.rod(P.dark, [-1.6, 5.2, -7.2], [-1.6, 7.4, -6.2], 2.3, { sides: 12 }).block(P.crate, -3.8, -0.6, 4.8, 6.8, -15.6, -12.6, false);
    dog(b, 2, -11.4, '#c98f55', -0.7, 4.8);
  }
}

/** A pick-up with a round nose and fenders of its own over every wheel, its nose towards the viewer. */
export function pickup(b: Site, colour: string, load: Load, { u = 0, v = 0, w = 0, turn = 0 }: Parked = {}, tilt = 0): void {
  const [coat, bed, half, long] = [paint(colour), paint('#8a7358'), 6.2, 16.2];
  b.at(u, v, w, () => {
    // the bonnet, the cab, and its roof
    hull(b, coat, [[4, 2.8], [15.2, 2.8], [15.8, 5.4], [15, 7.4], [12.6, 8.2], [4, 8.6]], 3.4);
    hull(b, coat, [[-4.6, 2.4], [5.2, 2.4], [5.2, 8.6], [-4.6, 8.4]], 5.5).at(0, 0, 0, () => b.prism(coat, [[-5.3, 8.4], [5.3, 8.4], [4.9, 11.2], [4, 12], [-4, 12], [-4.9, 11.2]], -4.4, 3), 0);
    b.facet(coat, [[-5.3, 8.5, 5.1], [5.3, 8.5, 5.1], [4.9, 11.2, 3], [-4.9, 11.2, 3]]).facet(coat, [[-4.9, 11.2, 3], [4.9, 11.2, 3], [4, 12, 2.6], [-4, 12, 2.6]], false);
    for (const s of [-1, 1]) {
      const cheek: [number, number, number][] = [[s * 5.3, 8.4, 3], [s * 5.3, 8.4, 5.1], [s * 4.9, 11.2, 3]];
      b.facet(coat, s > 0 ? cheek.reverse() : cheek, false);
      b.facet(P.pane, [[s > 0 ? 0.2 : -4.6, 8.95, 4.87], [s > 0 ? 4.6 : -0.2, 8.95, 4.87], [s > 0 ? 4.3 : -0.2, 10.9, 3.4], [s > 0 ? 0.2 : -4.3, 10.9, 3.4]], false);
      // the fenders, front and rear, and a board to step on between them
      b.at(0, 0, 0, () => {
        const [w0, w1] = s > 0 ? [3.2, half] : [-half, -3.2];
        b.prism(coat, [[5, 2.5], [16, 2.5], [long, 4.4], [15.4, 6], [12.6, 6.8], [9, 6.5], [6.2, 4.6]], w0, w1, false).prism(coat, [[-14.8, 2.8], [-6, 2.8], [-6.8, 5], [-8.6, 6.4], [-12, 6.4], [-14, 5.2]], s > 0 ? 4.8 : -half, s > 0 ? half : -4.8, false);
        b.block(UNDER, -6.4, 5.4, 2, 2.5, s > 0 ? 4.8 : -half, s > 0 ? half : -4.8, false);
      }, -Math.PI / 2);
      b.block(coat, s * 4.7 - 0.25, s * 4.7 + 0.25, 4, 8.2, -16.8, -5, false);
    }
    b.block(UNDER, -4.2, 4.2, 1.6, 4, -16, 14, false).block(bed, -4.45, 4.45, 4, 4.8, -16.6, -5, false).block(coat, -4.45, 4.45, 4.8, 8, -16.8, -16.3, false).block(coat, -4.45, 4.45, 4.8, 8.2, -5.4, -4.9, false);
    flanks(b, 5.3, (side) => side.shape(P.pane, [[-3.6, 8.7], [3.6, 8.7], [2.4, 10.9], [-3.4, 10.9]], 0.06).rect(coat, 1.6, 2, 8.7, 10.9, 0.12).rect(UNDER, -4, -3.85, 3, 8.3, 0.28).rect(UNDER, 4.4, 4.55, 3, 8.3, 0.28).rect(ZINC, -3.4, -2.2, 7.2, 7.5, 0.3));
    b.at(0, 0, 0, () => b.rect(P.pane, -3, 3, 9, 10.9, 4.46).rect(TAIL, -4.3, -3.4, 5, 5.9, 16.9).rect(TAIL, 3.4, 4.3, 5, 5.9, 16.9).rect(paint('#d9b04a'), -1.4, 1.4, 5, 6.2, 16.9), Math.PI);
    loaded(b, load);
    grin(b, half, long, 4.5);
    whitewalls(b, half, 2.4, [10.6, -10.4]);
    wheels(b, half, 2.4, [10.6, -10.4]);
  }, turn, tilt);
}
