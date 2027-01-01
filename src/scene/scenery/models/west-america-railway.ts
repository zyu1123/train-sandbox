import { type Paint, paint } from '../../drawing/ink';
import { BRICK, IRON, LAMP, barrel, bay, braced, churn, deck, door, hung, knee, sign, wing } from '../kit/america';
import { P, bars, bicycle, gable } from '../kit/parts';
import { FOLK, dog, figure } from '../kit/people';
import { INKS } from '../kit/shell';
import { type Kinds, Site } from '../kit/site';
import { ROMAN, timetable } from '../kit/station';

/** What stood along the lines of America when engines still burned coal, and every small town had a man who sent the telegrams. */

const { cream, gold } = INKS;
const GRAVEL = paint('#c2b08c', 'ground');
const PLANKS = paint('#b1946c');
const ROOF = paint('#8d6a54', 'tiles');

/** A trunk with its straps. */
function trunk(b: Site, u: number, v: number, w: number, wide: number, high: number, coat: Paint): void {
  b.block(coat, u - wide / 2, u + wide / 2, v, v + high, w - 1.5, w + 1.5, false).block(P.brown, u - wide / 2 - 0.1, u + wide / 2 + 0.1, v + high * 0.62, v + high * 0.74, w - 1.6, w + 1.6, false);
  for (const s of [-1, 1]) b.block(P.brown, u + s * wide * 0.28 - 0.25, u + s * wide * 0.28 + 0.25, v, v + high + 0.1, w - 1.65, w + 1.65, false);
}

/** A wheel with spokes, seen from both sides. */
function cartWheel(b: Site, u: number, v: number, w: number, r: number, rim: Paint, spokes = 4): void {
  b.rod(rim, [u, v, w - 0.25], [u, v, w + 0.25], r, { sides: 12, open: true });
  for (let i = 0; i < spokes; i++) {
    const [x, y] = [Math.cos((i * Math.PI) / spokes) * r, Math.sin((i * Math.PI) / spokes) * r];
    b.rod(rim, [u - x, v - y, w], [u + x, v + y, w], 0.2, { sides: 3, open: true });
  }
}

/** The high wagon that meets every train, so that the bags can go straight across into the baggage car. */
function baggageWagon(b: Site, u: number, w: number, turn: number): void {
  b.at(u, 1.1, w, () => {
    const green = paint('#4f7560');
    b.block(green, -7.4, 7.4, 5, 5.8, -3, 3).rod(IRON, [7.4, 5.2, 0], [11, 1.4, 0], 0.25, { sides: 4 }).rod(IRON, [11, 1.4, -1.1], [11, 1.4, 1.1], 0.25, { sides: 4 });
    for (const x of [-4.8, 4.8]) {
      b.rod(IRON, [x, 2.3, -3], [x, 2.3, 3], 0.3, { sides: 5 });
      for (const z of [-2.7, 2.7]) {
        cartWheel(b, x, 2.3, z, 2.3, paint('#b5502f'));
        b.block(green, x - 0.4, x + 0.4, 2.3, 5, z * 0.76 - 0.3, z * 0.76 + 0.3, false);
      }
    }
    for (const s of [-1, 1]) for (const z of [-2.6, 0, 2.6]) b.block(green, s * 7 - 0.25, s * 7 + 0.25, 5.8, 9.4, z - 0.25, z + 0.25, false);
    trunk(b, -3.4, 5.8, 0.6, 5, 3.2, paint('#4d6c86'));
    trunk(b, 2.6, 5.8, -0.6, 4.6, 3.6, paint('#a5683c'));
    b.block(paint('#8c3f33'), -4.8, -1.8, 9.1, 11, -0.6, 1.4, false).ball(paint('#d9cba8'), 5.4, 6.9, 1.2, 1.3, 1.3, 1.5, { round: 7, rows: 4 });
  }, turn);
}

/** The two arms by which the man in the bay window tells the trains from either side whether there are orders for them. */
function orderBoard(b: Site, u: number, w: number, top: number): void {
  const [red, pale] = [paint('#c04433'), paint('#ece1c8')];
  b.rod(paint('#57554f'), [u, 1, w], [u, top, w], 0.55, { to: 0.4, sides: 7, casts: true }).ball(paint('#57554f'), u, top + 0.5, w, 0.6, 0.8, 0.6, { round: 6, rows: 4 });
  for (let v = 4; v < top - 6; v += 2) b.block(IRON, u - 0.9, u + 0.9, v, v + 0.25, w - 0.8, w - 0.55, false);
  for (const s of [-1, 1]) b.block(IRON, u + s * 0.8 - 0.12, u + s * 0.8 + 0.12, 1, top - 6, w - 0.85, w - 0.5, false);
  // one says stop, and the other that the line is clear
  for (const [s, down, v] of [[1, 0, top - 2.4], [-1, 0.95, top - 5]] as const) {
    b.at(u + s * 0.5, v, w, () => {
      b.block(IRON, -0.2, 0.2, -1.2, 1.2, -0.7, 0.7, false);
      b.at(0, 0, 0, () => {
        const [c, d] = [Math.cos(down), Math.sin(down)];
        const at = (along: number, up: number): [number, number] => [along * c + up * d, up * c - along * d];
        for (const [turn, side] of [[0, 1], [Math.PI, -1]]) {
          b.at(0, 0, 0, () => {
            const arm = (coat: Paint, a0: number, a1: number, lift: number): void => {
              const corners = [at(a0, -1), at(a1, -1), at(a1, 1), at(a0, 1)].map(([x, y]): [number, number] => [side * x, y]);
              b.shape(coat, side > 0 ? corners : corners.reverse(), lift);
            };
            arm(red, 0.4, 7.4, 0.12);
            arm(pale, 5, 5.9, 0.18);
          }, turn);
        }
      }, s > 0 ? -Math.PI / 2 : Math.PI / 2);
      b.ball(LAMP, 0, -1.6, 0, 0.55, 0.7, 0.55, { round: 6, rows: 4 });
    });
  }
}

/** The name of the town, on enamel. */
const townBoard = () => sign('goblin', 20, 3.8, (pen) => pen.ground('#2f5145').frame(0.18, 19.82, 0.18, 3.62, 0.16, gold).text(ROMAN, 10, 1.92, 3, cream, { type: 'slab', apart: 0.16, max: 17.6 }), 14);

/** The depot of a small town: a waiting room, freight at the other end, and between them a bay window, from which one sees the trains come from both sides. */
function depot(): Site {
  const b = new Site().open();
  const [X, Z, HX, FRONT, BACK, EAVE, RISE, BAY] = [48, 24, 32, -14, 10, 21, 8.6, -2];
  const [middle, deep] = [(FRONT + BACK) / 2, BACK - FRONT];
  const [upper, lower, trim] = [paint('#dcb35f', 'boards'), paint('#c08c43', 'ribs'), paint('#74452f')];
  b.facing(0).block(GRAVEL, -X, X, 0, 0.5, -Z, Z, false);
  deck(b, PLANKS, -X, X, 0.5, 1.1, BACK - 1, Z, 5);
  b.block(lower, -HX, HX, 0.5, 7.4, FRONT, BACK).block(upper, -HX, HX, 7.4, EAVE, FRONT, BACK).block(trim, -HX - 0.35, HX + 0.35, 6.8, 7.6, FRONT - 0.35, BACK + 0.35, false);
  b.at(0, 0, middle, () => {
    gable(b, ROOF, { width: 2 * HX, depth: deep, eave: EAVE, rise: RISE, over: 6, wall: upper, verge: trim });
    wing(b, ROOF, { depth: deep, eave: EAVE, rise: RISE }, { u: BAY, width: 16, eave: 18.4, rise: 7.4, out: deep / 2 + 4.4, wall: upper, verge: trim });
    b.block(BRICK, -14.6, -11.4, EAVE + 4, 36, -1.6, 1.6).block(BRICK, -15.1, -10.9, 34, 35.2, -2.1, 2.1, false).rod(P.pot, [-13, 36, 0], [-13, 38, 0], 0.9, { to: 0.75, sides: 8 });
    b.rod(IRON, [26, EAVE + 5, -4], [26, 33.6, -4], 0.6, { sides: 7 }).rod(IRON, [26, 33.6, -4], [26, 34.6, -4], 1.2, { to: 0.3, sides: 8 });
  });
  const corners = (half: number): void => {
    for (const s of [-1, 1]) b.rect(trim, s > 0 ? half - 1 : -half, s > 0 ? half : 1 - half, 0.6, EAVE, 0.12);
  };

  // --- the trains
  b.facing(0, 0, 0, BACK);
  corners(HX);
  for (const u of [-31, -23.6, -13, 7.4, 16, 31]) knee(b, trim, u, EAVE, 5, 3.6);
  bay(b, upper, BAY, 1.1, EAVE, 12, 7, 4.4, (half, side) => {
    b.rect(lower, -half, half, 0, 5.8, 0.06).rect(trim, -half, half, 5.8, 6.6, 0.12);
    hung(b, 0, 7.4, side ? 2.8 : 5.4, 7.4, { frame: trim, bars: side ? 0 : 1, plain: true });
  });
  b.drawn(townBoard(), BAY, 19.4, 4.5, 9.5, 1.8);
  hung(b, -28, 8, 4, 7.6, { frame: trim, inside: 'blind' });
  door(b, -18.6, 1.1, trim, { frame: trim, wide: 6.2 });
  hung(b, -11.4, 8, 3.6, 7.6, { frame: trim });
  hung(b, 13.6, 9.4, 3.4, 5, { frame: trim, glass: P.dim });
  braced(b, 23.4, 1.1, 10, 12.6, lower, trim);
  b.block(trim, 16.8, 30, 13.9, 14.6, 0, 1, false);
  b.block(P.timber, -31.4, -24.6, 3.7, 4.3, 0.9, 3.7, false).block(P.timber, -31.4, -24.6, 5, 7, 0.7, 1.1, false);
  for (const u of [-30.8, -25.8]) b.block(IRON, u, u + 0.6, 1.1, 6.8, 0.6, 3.4, false);
  figure(b, -26.6, 2.5, { top: '#8c5a6d', bottom: '#5d5a6d', hair: 'brown', long: true, skirt: true, sits: true, hat: { kind: 'brim', colour: '#c9b07a' } }, 0, 4.3);
  trunk(b, -21.4, 1.1, 7.2, 3.4, 2.6, paint('#a5683c'));
  orderBoard(b, 10.4, 3.4, 42);
  baggageWagon(b, 24, 9, 0.12);
  // he holds up the orders on a hoop, for the fireman to put his arm through
  figure(b, 0.6, 9.4, { top: '#e8dfc9', bottom: '#4f5560', hat: { kind: 'cap', colour: '#3f6a55' }, walks: true }, -0.7, 1.1);
  b.rod(P.timber, [2.4, 5.6, 9.6], [3.6, 13, 10.4], 0.2, { sides: 4 });
  for (let i = 0; i < 8; i++) {
    const at = (k: number): [number, number, number] => [4.1 + 1.6 * Math.sin((k * Math.PI) / 4), 14.5 + 1.6 * Math.cos((k * Math.PI) / 4), 10.6];
    b.rod(P.timber, at(i), at(i + 1), 0.16, { sides: 3, open: true });
  }
  barrel(b, paint('#b0402f'), 6.6, 1.1, 2, 1.5, 4.6);

  // --- the street
  b.facing(Math.PI, 0, 0, FRONT);
  corners(HX);
  for (const u of [-31, -10, -4.6, 5.6, 20.6, 31]) knee(b, trim, u, EAVE, 5, 3.6);
  hung(b, 0.4, 8, 6.4, 7.6, { frame: trim, bars: 1, inside: 'blind' });
  door(b, 13, 1.7, paint('#4f7560'), { frame: trim, wide: 6.4 });
  b.block(P.concrete, 8.6, 17.4, 0.5, 1.7, 0, 3.6, false).block(P.concrete, 8.6, 17.4, 0.5, 1.1, 3.6, 5, false);
  b.rod(IRON, [13, 17.4, 0], [13, 17.4, 2.4], 0.2, { sides: 4 }).rod(IRON, [13, 16.4, 2.4], [13, 17.3, 2.4], 1.2, { to: 0.3, sides: 8 }).ball(LAMP, 13, 16.2, 2.4, 0.6, 0.6, 0.6, { round: 7, rows: 4 }).shine([13, 15.6, 3], 38);
  hung(b, 24, 8, 4.4, 7.6, { frame: trim });
  b.block(trim, 18, 21, 7.9, 12.7, 0, 0.3, false).drawn(timetable(), 19.5, 8.2, 0.4, 2.6, 4.2);
  bicycle(b, 26, 3.4, '#a8412f', 0.08);
  // freight is loaded from a deck as high as the floor of a truck
  deck(b, PLANKS, -33, -7.6, 6.2, 6.9, 0, 8.6);
  b.rect(P.dark, -32.6, -8, 0.5, 6.2, 8);
  for (let u = -32.6; u < -8; u += 3.5) b.block(trim, u, u + 0.9, 0.5, 6.2, 7.6, 8.4, false);
  for (const s of [-1, 1]) for (let u = -31.7; u < -9; u += 3.5) b.shape(trim, s > 0 ? [[u, 0.9], [u + 0.6, 0.9], [u + 2.6, 5.9], [u + 2, 5.9]] : [[u + 2, 0.9], [u + 2.6, 0.9], [u + 0.6, 5.9], [u, 5.9]], 8.2 + s * 0.05);
  for (let i = 0; i < 4; i++) b.block(PLANKS, -7.6 + i * 1.7, -5.9 + i * 1.7, 0.5, 5.6 - i * 1.3, 1.2, 6.4, false);
  braced(b, -20, 6.9, 10, 10.6, lower, trim);
  b.block(trim, -26.6, -13.6, 17.6, 18.3, 0, 1, false);
  for (const [u, w, s, v] of [[-30, 3, 3.8, 6.9], [-29.6, 3, 3, 10.7], [-26, 5.4, 3, 6.9]]) b.block(P.crate, u - s / 2, u + s / 2, v, v + s, w - s / 2, w + s / 2, false);
  for (const [u, w] of [[-11, 2.4], [-13.6, 3], [-12, 5.2]]) churn(b, u, 6.9, w);
  figure(b, -16.6, 5, { ...FOLK.farmer, holds: undefined }, 0.5, 6.9);
  dog(b, -3, 7, '#b98a55', 0.6, 0.5);

  // --- the ends, with the name hung in the gable for all who come along the line
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * HX, 0, middle);
    corners(deep / 2);
    if (s < 0) for (const u of [-5.4, 5.4]) hung(b, u, 8, 4, 7.6, { frame: trim });
    else hung(b, 5, 9.4, 3.4, 5, { frame: trim, glass: P.dim });
    b.disc(trim, 0, EAVE + 3.6, 1.9, 0.12, 12).disc(P.dim, 0, EAVE + 3.6, 1.4, 0.24, 12);
    b.board(townBoard(), trim, 0, 16.6, 5.2, 0.6);
    b.at(0, 0, 5.5, () => b.drawn(townBoard(), 0, 16.6, 0.35), Math.PI);
    for (const u of [-7, 7]) b.rod(IRON, [u, 20.2, 5.5], [u, 25, 5.5], 0.18, { sides: 4 });
  }
  b.facing(Math.PI / 2, HX, 0, middle);
  bars(b, trim, -8, -2, 1, 6.6, 0.3, 4, 0.3);
  return b;
}

export const AMERICAN_RAILWAY: Kinds = {
  'depot-west': { '': depot },
};
