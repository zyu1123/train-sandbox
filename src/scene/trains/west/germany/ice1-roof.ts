import type * as THREE from 'three';
import { bar, box, facePolygon, pipe, rod, shade } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { type Place, ribbed, singleArm } from '../../china/modern';
import { type Car, loft } from '../../kit';
import { GREY, INK } from './ice1-shell';

/**
 * The roof of a power car of the ICE 1: a grey cover over the front and the middle, and behind that a deck sunk between
 * the white shoulders, for the pantograph. Where things stand on it has been worked out from two photographs taken from
 * above. d is a distance back from the tip of the nose, and a is one from the middle, to the right.
 */

/** Where the deck begins and ends, how high it is, and how far to either side the grey reaches. */
export const DECK = { from: 87, to: 125.5, y: 23.09, half: 6.62 };

/** Height of the roof so far from its middle, where nothing is cut out of it. */
const crest = (a: number): number => 11.25 + 12.75 * (1 - (Math.abs(a) / 9.59) ** 4.8) ** (1 / 4.8);

const COVER = paint('#858d95');
const FLOOR = paint('#69717a');
const SHOULDER = paint(GREY);
const EDGE = paint(shade(GREY, 0.72));
const line = paint(INK, 'bare');
const GRATE = paint('#565b5e');
const IRON = paint('#5b6063');
const CLAY = paint('#8a4b43');
const SLATE = paint('#5a5d5e');

/** From the one side over to the other. The cover is let into the roof all along its edges. */
const ACROSS = [DECK.half, 6.56, 5.9, 5.1, 4.1, 2.8, 1.4, 0, -1.4, -2.8, -4.1, -5.1, -5.9, -6.56, -DECK.half];

export function roof(kit: Car, at: Place, over: (d: number, a: number, out: number) => THREE.Vector3): void {
  // the front edge of the cover is bowed
  const front = (a: number): number => 27.6 - 1.2 * (1 - (a / DECK.half) ** 2);
  const row = (d: (a: number) => number, out: number) => ACROSS.map((a): [number, number, number] => over(d(a), a, Math.abs(a) < DECK.half ? out : -0.05).toArray());
  const last = row(() => 84, 0.12).map(([, y, a]): [number, number, number] => at(DECK.from, y, a));
  kit.add(COVER, loft([last, row(() => 40, 0.12), row(() => 33, 0.12), row(front, 0.12), row((a) => front(a) - 0.05, -0.05)]));
  // the edge that it ends in, over the deck
  const edge = [...ACROSS.map((a) => [a, crest(a) + 0.12] as const), [-DECK.half, 22.8] as const, [DECK.half, 22.8] as const];
  kit.add(EDGE, facePolygon(edge, -at(DECK.from, 0, 0)[0]).rotateY(Math.PI));
  for (const [d, wide] of [[45.6, 0.22], [56.4, 0.12]]) kit.add(line, loft([d + wide / 2, d - wide / 2].map((x) => row(() => x, 0.22))));

  kit.add(FLOOR, box(DECK.to - DECK.from, 0.5, 2 * DECK.half + 0.2, ...at((DECK.from + DECK.to) / 2, DECK.y - 0.25, 0)));
  const shoulder = [[9.42, 18.95], [9.26, 20], [9.05, 20.8], [8.73, 21.6], [8.31, 22.31], [7.9, 22.77], [7.4, 23.16], [6.9, 23.44], [DECK.half, 23.55]] as const;
  // they grow out of the body before the deck, and go back into it behind
  const ways = [[DECK.to + 1.1, 0.12], [DECK.to, 0], [84, 0], [80, 0.12]] as const;
  for (const s of [1, -1]) {
    const row = (d: number, sunk: number) => [...shoulder, [DECK.half, 22] as const].map(([a, y]) => at(d, y - sunk, s * (a - sunk)));
    kit.add(SHOULDER, loft(ways.map(([d, sunk]) => (s > 0 ? row(d, sunk) : row(d, sunk).reverse()))));
  }

  // the gratings of the coolers, each under four bars
  for (const [d, a] of [[52, -4.2], [90.8, 4.2]]) {
    const y = d < DECK.from ? crest(a) - 0.1 : DECK.y;
    kit.add(GRATE, box(7.4, 0.5, 4.5, ...at(d, y + 0.15, a)));
    for (const by of [-3.4, -1.2, 1.2, 3.4]) kit.add(IRON, box(0.34, 0.3, 4.3, ...at(d + by, y + 0.5, a)));
  }
  for (const [d, a] of [[95.6, -5.1], [99.2, 0.1], [103.9, -3.6]]) kit.add(IRON, rod(0.7, 0.2, 'y', ...at(d, DECK.y + 0.07, a), 14));
  kit.add(IRON, rod(0.12, 0.9, 'y', ...at(94.5, DECK.y + 0.35, -0.4), 6), box(0.16, 0.12, 12.6, ...at(106.5, DECK.y + 0.03, 0)));
  kit.add(paint('#e4e2da'), rod(0.17, 1, 'y', ...at(30.8, 24.4, -0.4), 8));
  for (const [d, a] of [[28.6, 3.9], [28.6, -3.9], [41.5, 4], [41.5, -4], [55.4, 4], [55.4, -4]]) kit.add(IRON, box(0.4, 0.34, 0.12, ...at(d, crest(a) + 0.18, a)));
  pantograph(kit, at);
}

/** It stands on three insulators, with its knee towards the end of the car. */
function pantograph(kit: Car, at: Place): void {
  const post = (d: number, a: number, high: number, r: number, colour: typeof CLAY): void => {
    kit.add(colour, ...ribbed(at(d, 0, 0)[0], DECK.y - 0.05, DECK.y + high, a, r, high > 2 ? 4 : 3));
    kit.add(IRON, rod(r * 0.55, 0.3, 'y', ...at(d, DECK.y + high + 0.1, a), 10));
  };
  for (const [d, a] of [[110, -3.57], [115.2, 0.1], [108.5, 5.09]]) post(d, a, 1.7, 0.72, CLAY);
  post(117.3, 3.2, 2.7, 0.68, SLATE);
  post(121.7, -2.7, 1.8, 0.66, SLATE);
  kit.add(paint('#b8b1a8'), rod(1, 0.22, 'y', ...at(121.7, DECK.y + 2.1, -2.7), 16, 0.7), rod(0.22, 0.5, 'y', ...at(121.7, DECK.y + 2.4, -2.7), 8));
  const y = DECK.y + 1.85;
  kit.add(IRON, bar(at(110, y, -3.57), at(110.4, y, 0), 0.4), bar(at(108.5, y, 5.09), at(110.4, y, 0), 0.4), box(6, 0.34, 1.6, ...at(112.8, y, 0)), box(1.3, 0.7, 2.6, ...at(108.7, y + 0.3, 0)));
  kit.add(IRON, ...pipe([at(115.4, y, 0.6), at(116.6, y + 0.9, 2), at(117.3, DECK.y + 2.9, 3.2)], 0.18), ...pipe([at(115.4, y, -0.4), at(118.6, y - 0.5, -1.6), at(121.7, DECK.y + 2.6, -2.7)], 0.14));
  singleArm(kit, at, { shaft: [110, y + 0.3], knee: [122.3, 29.9], head: [110.9, 34.6], half: 6 }, IRON);
}
