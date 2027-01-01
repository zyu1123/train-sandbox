import { paint } from '../../drawing/ink';
import {
  CAST_IRON, COPING, GILT, LEAD, OAK, PAINTED, type Point, SETTS, SLATE, SLATE_EDGE, TRIM, ZINC,
  casement, chimney, dormer, flowerBox, hangingSign, roundDormer, shopfront, sign, slopes, turned, upright, weathercock,
} from '../kit/europe';
import { apron, barrel, cafeTable, sparrow, wallLantern } from '../kit/europe-yard';
import { P, awning, bush, easel, guard, hip, ivy, posy } from '../kit/parts';
import { figure } from '../kit/people';
import { Site } from '../kit/site';

/** Where the town meets: a pub and a café, each of them on a corner. */

const [X, Z] = [29, 23];

/** Beer, and the head on it. */
function pint(b: Site, u: number, v: number, w: number): void {
  b.rod(paint('#c98a2e', 'bare'), [u, v, w], [u, v + 1, w], 0.4, { sides: 5, open: true }).rod(PAINTED, [u, v + 1, w], [u, v + 1.4, w], 0.43, { sides: 5 });
}

/** An English pub: glazed tiles as green as bottles, brick over them, flowers wherever one can be hung, and a round tower over the door on the corner. */
export function pub(): Site {
  const b = new Site();
  const [LEFT, RIGHT, FRONT, BACK, FLOOR, EAVE, CUT] = [-25, 17, 13, -13, 20.4, 38, 6];
  const [tiles, dark, brick, gold] = [paint('#47735a', 'bricks'), paint('#2f4f40'), paint('#a9583f', 'bricks'), '#e6c06a'];
  b.facing(0).block(SETTS, -X, X, 0, 0.5, -Z, Z, false);
  /** The outline of the house, so much wider on every side. */
  const plan = (more = 0): Point[] => [[LEFT - more, BACK - more], [LEFT - more, FRONT - CUT + more * 0.41], [LEFT + CUT - more * 0.41, FRONT + more], [RIGHT + more, FRONT + more], [RIGHT + more, BACK - more]];
  b.facing(Math.PI);
  upright(b, tiles, plan(), 0.5, 16);
  upright(b, dark, plan(0.4), 0.5, 3.4, false);
  upright(b, dark, plan(0.5), 15.4, 19.4);
  upright(b, TRIM, plan(1.4), 19.4, FLOOR, false);
  upright(b, brick, plan(), FLOOR, EAVE);
  upright(b, TRIM, plan(0.3), 34.6, 35.6, false);
  upright(b, TRIM, plan(1), EAVE - 1.2, EAVE + 0.2, false);
  b.facing(0);
  hip(b, SLATE, { width: RIGHT - LEFT, depth: FRONT - BACK, eave: EAVE + 0.4, rise: 12.6, over: 0.3, x: -(LEFT + RIGHT) / 2, verge: SLATE_EDGE, ridge: LEAD });
  chimney(b, brick, -13, EAVE + 2, 58, 2, 3.4, 8, 4);
  chimney(b, brick, 9, EAVE + 5, 58, 5, 6.4, 3.2, 3);

  // the tower, with a cock on top that says where the rain will come from
  const [x, z] = [21.6, -9.6];
  turned(b, TRIM, 8, [[3, FLOOR - 0.6], [6.6, FLOOR + 2.6]], x, z);
  turned(b, brick, 8, [[6.3, FLOOR + 2.6], [6.3, 44]], x, z);
  turned(b, TRIM, 8, [[6.3, 43.4], [7, 44], [7, 44.9], [0.01, 44.9]], x, z);
  turned(b, SLATE, 8, [[7.3, 44.8], [4.3, 51.4], [0.01, 63]], x, z);
  b.rod(GILT, [x, 62.4, z], [x, 66.6, z], 0.22, { sides: 5 }).ball(GILT, x, 63.4, z, 0.6, 0.6, 0.6, { round: 6, rows: 4 });
  weathercock(b, x, 65.4, z);
  for (const turn of [Math.PI, (3 * Math.PI) / 4, Math.PI / 2]) {
    b.facing(turn, x, 0, z).at(0, 0, 5.83, () => casement(b, 0, FLOOR + 5.4, 3, 9, { panes: [1, 2], round: TRIM, band: 0.5 }));
    b.at(0, 0, 5.83, () => b.rect(TRIM, -2, 2, 38.6, 42, 0.1).rect(dark, -1.6, 1.6, 39, 41.6, 0.2));
  }

  // the front: etched glass between pillars, the name in gold, and a trough of flowers over it
  const window = (u: number, half: number): void => {
    b.rect(OAK, u - half, u + half, 4.4, 14.6, 0.12).rect(P.dim, u - half + 0.6, u + half - 0.6, 5, 9.4, 0.24).rect(P.glass, u - half + 0.6, u + half - 0.6, 10, 14, 0.24);
    b.rect(OAK, u - 0.2, u + 0.2, 4.8, 14.2, 0.36).rect(PAINTED, u - half + 1, u - 0.6, 8.6, 9, 0.36).rect(PAINTED, u + 0.6, u + half - 1, 8.6, 9, 0.36);
    b.block(TRIM, u - half - 0.4, u + half + 0.4, 3.6, 4.4, 0, 1.2, false);
  };
  b.facing(Math.PI, 0, 0, -FRONT);
  for (const u of [-12.4, -0.4, 11.6]) window(u, 4.2);
  for (const u of [-18, -6.4, 5.6, 16.4]) b.block(dark, u - 0.8, u + 0.8, 3.4, 15.4, 0, 0.8, false);
  b.drawn(sign('pub', 32, 3, (pen) => pen.ground('#2f4f40').text('THE MERRY GOBLIN', 16, 1.5, 2.3, gold, { type: 'roman', apart: 0.24, max: 30 })), 0, 15.9, 0.65);
  flowerBox(b, -11, FLOOR + 1, 11, ['#cf3d34', '#e6b84a', '#efe6d4'], 0.1);
  flowerBox(b, 9, FLOOR + 1, 11, ['#d9687a', '#efe6d4', '#8d7bb5'], 0.1);
  for (const u of [-11, -1.6, 7.8, 13.6]) {
    casement(b, u, FLOOR + 4.6, 3.8, 8, { panes: [2, 2], sill: TRIM });
    b.rect(TRIM, u - 2.8, u + 2.8, FLOOR + 12.8, FLOOR + 14, 0.1);
  }
  b.facing(Math.PI, 0, 0, -FRONT);
  for (const u of [-5, 8]) dormer(b, u, EAVE + 2.2, -1.3, { wide: 6, high: 5.4, rise: 3.2, deep: 8, wall: PAINTED, tiles: SLATE_EDGE });
  hangingSign(b, sign('pub:hanging', 6.4, 7, (pen) => {
    pen.ground('#7d2f2c').frame(0.2, 6.2, 0.2, 6.8, 0.22, gold);
    // the landlord, or his grandfather
    pen.poly([[0.5, 4.6], [2.2, 3.4], [2.2, 4.4]], '#8fae5a').poly([[5.9, 4.6], [4.2, 3.4], [4.2, 4.4]], '#8fae5a').disc(3.2, 3.7, 1.35, '#9cbb63').poly([[1.9, 4.4], [4.5, 4.4], [3.7, 6.4]], '#d0a13c');
    pen.disc(2.7, 3.9, 0.3, '#f4e8c4').disc(3.7, 3.9, 0.3, '#f4e8c4').disc(2.75, 3.88, 0.12, '#2c2622').disc(3.65, 3.88, 0.12, '#2c2622').line([[2.4, 3.1], [2.9, 2.8], [3.5, 2.8], [4, 3.1]], 0.16, '#3b4a24').disc(3.2, 3.45, 0.24, '#7f9c4c');
    pen.fill(1.3, 2.7, 0.8, 2.2, '#d9992f').fill(1.2, 2.8, 2.1, 2.6, '#f4ead2').ring(3, 1.5, 0.4, 0.16, '#d9992f');
  }), OAK, 15.4, 22.4, 1.2);
  // the door on the corner, a basket of flowers on either side
  b.facing((3 * Math.PI) / 4, 22, 0, -10);
  b.rect(dark, -3.4, 3.4, 0.6, 15, 0.42).rect(OAK, -2.7, 2.7, 0.8, 11.6, 0.54).rect(P.glass, -2.3, -0.4, 5.4, 10.8, 0.66).rect(P.glass, 0.4, 2.3, 5.4, 10.8, 0.66).rect(P.glass, -2.7, 2.7, 12.2, 14.4, 0.54).rect(GILT, -0.35, -0.1, 4, 7.4, 0.78).rect(GILT, 0.1, 0.35, 4, 7.4, 0.78);
  b.block(COPING, -3.6, 3.6, 0.5, 1.2, 0, 2.2, false);
  b.drawn(sign('pub:corner', 5.4, 2.4, (pen) => pen.ground('#2f4f40').text('ALE', 2.7, 1.2, 2, gold, { type: 'roman', apart: 0.3 })), 0, 16.2, 0.65);
  for (const [turn, x, z, u] of [[Math.PI, 0, -FRONT, -18.2], [Math.PI / 2, -LEFT, 0, 6.2]] as const) b.facing(turn, x, 0, z).at(u, 0, turn === Math.PI ? 0.8 : 0, () => {
    b.block(CAST_IRON, -0.15, 0.15, 14, 14.3, 0, 2.4, false).block(CAST_IRON, -0.1, 0.1, 11, 14, 2.1, 2.3, false);
    b.ball(P.brown, 0, 10, 2.2, 1.6, 1.4, 1.6, { round: 8, rows: 4 });
    posy(b, 0, 10, 2.2, 1.8, ['#cf3d34', '#efe6d4', '#e08a92'], 1.8);
  });

  // outside: a table with two benches, barrels that serve as well, and somebody whose glass is still full
  b.facing(Math.PI);
  b.block(OAK, -8.6, 1.4, 5, 5.6, 17.4, 20.4, false);
  for (const u of [-7.4, 0.2]) b.block(OAK, u - 0.3, u + 0.3, 0.5, 5, 17.8, 20, false);
  for (const w of [15.8, 22]) b.block(OAK, -8.6, 1.4, 3, 3.5, w - 0.7, w + 0.7, false).block(OAK, -7.8, -7.2, 0.5, 3, w - 0.5, w + 0.5, false).block(OAK, 0, 0.6, 0.5, 3, w - 0.5, w + 0.5, false);
  figure(b, -5, 15.8, { top: '#6f7a4c', bottom: '#5c5346', hair: 'grey', hat: { kind: 'cap', colour: '#7a6a55' }, sits: true }, 0, 3.5);
  pint(b, -4, 5.6, 18.6);
  pint(b, -1, 5.6, 19.2);
  barrel(b, 8.6, 18, { r: 2.1, high: 6 });
  pint(b, 8.6, 6.5, 17.6);
  easel(b, sign('pub:board', 4.4, 6, (pen) => pen.ground('#33403c').text('PIES', 2.2, 4.9, 1.2, '#f2d98c', { type: 'poster', max: 3.8 }).text('& ALES', 2.2, 3.5, 1.1, '#f0e8d6', { type: 'poster', max: 3.8 }).text('Quiz tonight', 2.2, 1.9, 0.9, '#cfe0e6', { type: 'script', max: 3.9 })), 14.6, 19.6, OAK);

  // the yard, where the beer comes in, and the sides
  b.block(brick, RIGHT, X - 0.4, 0.5, 11, 6.8, 8).block(COPING, RIGHT, X - 0.2, 11, 11.8, 6.6, 8.2, false).rect(paint('#47735a', 'ribs'), 19.4, 26.6, 0.5, 9.8, 8.1);
  for (const [u, w] of [[20, 3], [24.4, 3.4], [22, -1]]) barrel(b, u, w);
  barrel(b, 22.2, 3.2, { v: 5.1 });
  bush(b, 25, 0.8, -8, 2.6);
  b.facing(-Math.PI / 2, -RIGHT, 0, 0);
  for (const u of [-6, 6]) casement(b, u, FLOOR + 4.6, 3.8, 8, { panes: [2, 2], sill: TRIM });
  b.rect(OAK, -3, 3, 0.6, 12.6, 0.42).rect(dark, -2.4, 2.4, 0.6, 12, 0.54);
  b.facing(Math.PI / 2, -LEFT, 0, 3.4);
  window(-5, 3.6);
  window(4.6, 3.6);
  for (const u of [-6, 2.6]) {
    casement(b, u, FLOOR + 4.6, 3.8, 8, { panes: [2, 2], sill: TRIM });
    b.rect(TRIM, u - 2.8, u + 2.8, FLOOR + 12.8, FLOOR + 14, 0.1);
  }
  b.facing(0, 0, 0, -BACK);
  for (const u of [-10, 2, 14]) casement(b, u, FLOOR + 4.6, 3.8, 8, { panes: [2, 2], sill: TRIM });
  casement(b, 14, 6, 5, 5.6, { panes: [2, 2], sill: TRIM });
  b.rect(OAK, -3, 3, 0.6, 12.6, 0.42).rect(dark, -2.4, 2.4, 0.6, 12, 0.54);
  b.at(-8, 14, 0, () => wallLantern(b, 0, 0));
  return b;
}

/** A café at the corner of two streets, red from the pavement to the awnings, with more chairs outside than in. */
export function cafe(): Site {
  const b = new Site();
  const [mid, deep, half, wide] = [-6.6, 7.6, 20.6, 13.8];
  const [FRONT, FLOOR, EAVE] = [deep - wide, 20.6, 49];
  const [stone, red, dark] = [paint('#e6d8b6'), paint('#a33a2e'), paint('#7d2a24')];
  b.facing(0).block(SETTS, -X, X, 0, 0.5, -Z, Z, false).block(stone, mid - half, mid + half, 0.5, EAVE, deep - wide, deep + wide);
  for (const [v, more] of [[FLOOR, 0.6], [35.6, 0.5], [EAVE - 1.2, 1.4]]) b.block(TRIM, mid - half - more, mid + half + more, v, v + (more > 1 ? 1.4 : 0.8), deep - wide - more, deep + wide + more, false);
  // a roof of zinc: steep below, with round windows in it, and nearly flat on top
  slopes(b, ZINC, [half + 0.6, EAVE + 0.2, wide + 0.6], [half - 3, 58.6, wide - 3], mid, deep, LEAD);
  b.block(LEAD, mid - half + 2.4, mid + half - 2.4, 58.4, 59.2, deep - wide + 2.4, deep + wide - 2.4, false);
  slopes(b, ZINC, [half - 3, 59.2, wide - 3], [half - 13, 62, 0], mid, deep, LEAD);
  chimney(b, stone, mid - half + 2.6, 51, 64.4, deep, 3, 13, 5);

  const [front, side] = [
    sign('cafe', 36, 3.2, (pen) => pen.ground('#7d2a24').frame(0.2, 35.8, 0.2, 3, 0.14, '#e6c06a').text('CAFÉ MIREILLE', 18, 1.6, 2.3, '#efcf7a', { type: 'roman', apart: 0.4, max: 26 })),
    sign('cafe:side', 24, 3.2, (pen) => pen.ground('#7d2a24').frame(0.2, 23.8, 0.2, 3, 0.14, '#e6c06a').text('CAFÉ', 5, 1.6, 2, '#efcf7a', { type: 'roman', apart: 0.3 }).text('GLACES', 18, 1.6, 2, '#efcf7a', { type: 'roman', apart: 0.3 })),
  ];
  for (const [turn, x, z, reach, board, windows] of [[Math.PI, mid, FRONT, half, front, [-15, -5, 5, 15]], [Math.PI / 2, mid + half, deep, wide, side, [-9, 0, 9]]] as const) {
    b.facing(turn, x, 0, z);
    const pane = reach - 1.8;
    shopfront(b, red, [-reach + 0.2, reach - 0.2], board, { windows: turn === Math.PI ? [[-pane, -10.6], [-9.2, -3.6], [3.6, 9.2], [10.6, pane]] : [[-pane, -4.6], [-3.2, 3.2], [4.6, pane]], door: turn === Math.PI ? [-2.4, 2.4] : undefined, panel: dark });
    awning(b, ['#b9402f'], -reach + 0.6, reach - 0.6, 14.8, 7.6, 3.4, Math.round(reach * 0.7));
    for (const u of windows) {
      casement(b, u, FLOOR + 2.6, 4.6, 10.4, { panes: [2, 3], round: TRIM, sill: TRIM, curtains: u === 5 || u === 0 });
      casement(b, u, 37.6, 4.6, 8, { panes: [2, 3], round: TRIM, sill: null });
    }
    // the balcony goes all the way round
    b.block(TRIM, -reach, reach + (turn === Math.PI ? 0 : 2.6), 35.4, 36.4, 0, 2.6, false);
    guard(b, CAST_IRON, -reach, reach + (turn === Math.PI ? 0 : 2.6), 36.4, 40.4, 2.5, Math.round(reach * 1.1), 0.2, 2.2);
    for (const u of turn === Math.PI ? [-10, 0, 10] : [-5, 5]) roundDormer(b, u, EAVE + 1.4, 0.5, 2.1, 5);
  }
  // seen from down the street it has to be four letters and no more
  b.facing(Math.PI, mid, 0, FRONT);
  b.flag(sign('cafe:corner', 3.4, 12.6, (pen) => {
    pen.ground('#a33a2e').frame(0.18, 3.22, 0.18, 12.42, 0.16, '#efcf7a');
    [...'CAFÉ'].forEach((letter, i) => pen.text(letter, 1.7, 10.8 - i * 3, 2.3, '#f6e8c8', { type: 'poster' }));
  }), dark, -half + 1.2, 22.2, 1.6);

  // the pavement in front of it: marble tops, chairs of cane, and one lady who has been here since ten
  b.facing(Math.PI);
  cafeTable(b, -16.6, 18, [-Math.PI / 2, Math.PI / 2]);
  cafeTable(b, -3.6, 18, [-Math.PI / 2, Math.PI / 2]);
  cafeTable(b, 9.6, 18, [-Math.PI / 2]);
  cafeTable(b, -24, 2, [Math.PI / 2 + 1.3]);
  figure(b, -20.5, 18, { top: '#c9687a', bottom: '#6d5a78', hair: 'brown', long: true, hat: { kind: 'brim', colour: '#efe0c0' }, sits: true }, Math.PI / 2, 3.6);
  figure(b, 3.4, 20.4, { top: '#efe8d8', bottom: '#4a4740', hair: 'black' }, -0.9, 0.5);
  apron(b, 3.4, 20.4, -0.9);
  b.at(3.4, 0.5, 20.4, () => b.block(paint('#4a4740'), -1.55, 1.55, 6, 8.6, -0.9, -0.8, false).rod(P.alu, [-1.9, 6.4, 1.5], [-1.9, 6.7, 1.5], 1.4, { sides: 9 }).rod(paint('#c9803a', 'bare'), [-2.3, 6.7, 1.5], [-2.3, 7.8, 1.5], 0.34, { sides: 5 }).rod(PAINTED, [-1.3, 6.7, 1.6], [-1.3, 7.3, 1.6], 0.4, { sides: 5 }), -0.9);
  sparrow(b, -10.2, 20.4, 0.6);
  easel(b, sign('cafe:board', 4.4, 6.2, (pen) => pen.ground('#33403c').text('Menu', 2.2, 5.1, 1.3, '#f2d98c', { type: 'script', max: 3.6 }).text('soupe', 2.2, 3.7, 1, '#f0e8d6', { type: 'script', max: 3.6 }).text('tarte', 2.2, 2.6, 1, '#f0e8d6', { type: 'script', max: 3.6 }).text('café', 2.2, 1.5, 1, '#f0e8d6', { type: 'script', max: 3.6 })), 17.4, 18.4, OAK);
  for (const u of [22.4, 26]) b.rod(P.pot, [u, 0.5, 16], [u, 3, 16], 1, { to: 1.4, sides: 8 }).ball(P.hedge, u, 5, 16, 1.7, 2.2, 1.7, { round: 8, rows: 5, rough: 0.05 });

  // the back belongs to the cook, whose oven smokes through a pipe of its own, and to the ivy
  b.facing(0, mid, 0, deep + wide);
  for (const u of [-11, 11]) for (const [v, high] of [[FLOOR + 3, 8.4], [38, 7]]) casement(b, u, v, 4.2, high, { panes: [2, 2], sill: TRIM });
  casement(b, 9, 6, 6, 6, { panes: [3, 2], sill: TRIM });
  b.rect(dark, -10.6, -5.4, 0.5, 13, 0.12);
  b.block(P.alu, 1.2, 3.4, 14, 53, 0, 1.7, false).rod(P.iron, [half - 1, 0.5, 0.5], [half - 1, EAVE - 1.4, 0.5], 0.36, { sides: 5 });
  ivy(b, [[-17.7, 3.4, 2.3], [-16.6, 7, 2.6], [-17.6, 11, 2.4], [-16.2, 14.6, 2.7], [-17.4, 18, 2]]);
  return b;
}
