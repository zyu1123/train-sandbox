import { paint } from '../../drawing/ink';
import { medicine, milk } from '../kit/adverts';
import { P, bars, bicycle, gable, pent, posy, potted, sapling, sash } from '../kit/parts';
import { FOLK, figure } from '../kit/people';
import { INKS, slidingDoors } from '../kit/shell';
import { type Drawing, drawing } from '../kit/sheet';
import { Site } from '../kit/site';
import { NAME, clock } from '../kit/station';

/** The station of a village: built of boards when the line came, and hardly changed since. */

const PLOT = [36, 23] as const;
/** The front and back of the building, half its length, and the height of its eaves. */
const [FRONT, REAR, HALF, EAVE] = [-9, 12, 25, 18];
/** Where the door is, as seen from the street, and how far the porch before it comes out. */
const [DOOR, PORCH] = [6, 8];

const BOARDS = paint('#87633f', 'boards');
const PLASTER = paint('#e6d8b8');
const BEAM = paint('#5a412e');
const TILES = paint('#6b7376', 'pantiles');

/** Planks with writing on them that has been painted over more than once. */
const plank = (name: string, width: number, height: number, text: string): Drawing =>
  drawing(`village:${name}`, width, height, (pen) => {
    pen.ground('#d3aa6c');
    for (let y = 0.5; y < height; y += 0.9) pen.line([[0, y], [width * 0.35, y + 0.16], [width * 0.7, y - 0.1], [width, y + 0.08]], 0.07, '#b58a4c');
    pen.text(text, width / 2, height / 2, height * 0.76, '#2a1c14', { type: 'clerk', apart: 0.1, max: width - 1.4 });
  });

/** When the next train goes, which is not soon. */
const hours = (): Drawing =>
  drawing('village:hours', 4.4, 6, (pen) => {
    pen.ground('#2f4a3f').frame(0.1, 4.3, 0.1, 5.9, 0.22, '#8a6340').text('時刻表', 2.2, 5.1, 0.95, INKS.cream, { type: 'round', apart: 0.12 });
    ['7:12', '9:40', '13:05', '17:28'].forEach((at, i) => pen.text(at, 2.2, 3.9 - i * 0.95, 0.86, '#f3dc84', { type: 'latin' }));
  });

/** A plank to sit on, with a back to lean against. */
function bench(b: Site, u: number, v: number, w: number, half: number): void {
  b.block(BOARDS, u - half, u + half, v + 2.7, v + 3.2, w - 1.4, w + 1.4, false).block(BOARDS, u - half, u + half, v + 4.2, v + 6.4, w - 1.7, w - 1.2, false);
  for (const s of [-1, 1]) b.block(BEAM, u + s * (half - 1) - 0.35, u + s * (half - 1) + 0.35, v, v + 6.2, w - 1.6, w + 1.2, false);
}

/** The one who is really in charge here. */
export function cat(b: Site, u: number, v: number, w: number, turn: number): void {
  const [coat, white] = [paint('#cf9a55', 'plain', 0.5), paint('#f1e8d6', 'bare')];
  b.at(u, v, w, () => {
    b.ball(coat, 0, 0.95, -0.2, 0.85, 1, 1.15, { round: 8, rows: 5 }).ball(white, 0, 1, 0.55, 0.5, 0.7, 0.45, { round: 6, rows: 4 }).ball(coat, 0, 2.35, 0.5, 0.75, 0.68, 0.68, { round: 8, rows: 5 });
    for (const s of [-1, 1]) b.rod(coat, [s * 0.42, 2.75, 0.45], [s * 0.5, 3.45, 0.45], 0.28, { to: 0.02, sides: 4 });
    b.rod(coat, [0.5, 0.4, -1], [1.4, 0.35, 0.2], 0.24, { sides: 5 });
  }, turn);
}

export function woodenStation(): Site {
  const b = new Site().open();
  const middle = (FRONT + REAR) / 2;
  b.facing(0).block(paint('#c6b792', 'ground'), -PLOT[0], PLOT[0], 0, 0.5, -PLOT[1], PLOT[1], false);
  b.block(paint('#b3a88f', 'bricks'), -HALF - 0.7, HALF + 0.7, 0.5, 2, FRONT - 0.7, REAR + 0.7).block(PLASTER, -HALF, HALF, 2, EAVE, FRONT, REAR);
  gable(b, TILES, { width: 2 * HALF, depth: REAR - FRONT, eave: EAVE, rise: 9.4, over: 3.4, z: middle, wall: BOARDS, verge: BEAM });
  // the roof of the porch stands across that, and dies into it
  b.facing(Math.PI / 2);
  gable(b, TILES, { width: PORCH + 5.4, depth: 15, eave: EAVE - 1.4, rise: 5.8, over: 1.8, x: -FRONT + (PORCH - 5.4) / 2, z: -DOOR, wall: PLASTER, verge: BEAM });

  // boards half way up all round, and posts that show in the plaster over them
  const wall = (half: number, posts: readonly number[]): void => {
    b.rect(BOARDS, -half, half, 2, 8, 0.12).rect(BEAM, -half, half, 8, 8.8, 0.25).rect(BEAM, -half, half, EAVE - 1.2, EAVE, 0.25);
    for (const u of posts) b.rect(BEAM, u - 0.45, u + 0.45, 2, EAVE, 0.3);
  };

  // --- the street
  b.facing(Math.PI, 0, 0, FRONT);
  wall(HALF, [-24.5, -14.6, -4.6, 16.4, 24.5]);
  for (const u of [-19.5, -9.6]) sash(b, u, 9.2, 7.4, 6.4, { frame: BEAM, leaves: 4 });
  sash(b, 20.4, 9.2, 5.8, 6.4, { frame: BEAM, inside: 'both', leaves: 2 });
  slidingDoors(b, DOOR, 11.4, 14.4, 0.4, BEAM, 4);
  b.block(P.concrete, DOOR - 7.6, DOOR + 7.6, 0.5, 1.6, 0.7, PORCH + 0.8, false);
  for (const u of [DOOR - 6.5, DOOR + 6.5]) {
    b.block(P.concrete, u - 1.1, u + 1.1, 1.6, 2.6, PORCH - 2.3, PORCH - 0.1, false).block(BEAM, u - 0.6, u + 0.6, 2.6, EAVE - 1.4, PORCH - 1.8, PORCH - 0.6);
    b.rod(BEAM, [u, 12.6, PORCH - 1.2], [u + (u < DOOR ? 3 : -3), EAVE - 2.6, PORCH - 1.2], 0.36, { sides: 4 });
  }
  b.block(BEAM, DOOR - 7.5, DOOR + 7.5, EAVE - 2.8, EAVE - 1.4, PORCH - 1.8, PORCH - 0.4);
  b.at(DOOR, 0, PORCH, () => {
    b.board(plank('name', 13, 3.4, `${NAME}駅`), BEAM, 0, 13.2, 0, 0.6);
    clock(b, 0, 19.1, 0.7, 1.55);
  });
  b.board(hours(), BEAM, DOOR - 9.6, 9.3, 0.3, 0.3);

  // under the eaves a bench, and somebody who has time
  bench(b, -14.4, 0.5, 2.6, 7.6);
  figure(b, -17.6, 2.9, { ...FOLK.grandmother, holds: undefined, sits: true }, 0.1, 3.7);
  cat(b, -10.4, 3.7, 2.7, 0.5);
  // the pillar box, a bicycle, pots of flowers, a bed with stones round it
  const red = paint('#b9382a');
  b.rod(red, [18.6, 0.5, 5.4], [18.6, 7.8, 5.4], 1.6, { sides: 14, casts: true }).rod(red, [18.6, 7.8, 5.4], [18.6, 8.5, 5.4], 2, { sides: 14 }).rod(red, [18.6, 8.5, 5.4], [18.6, 9.7, 5.4], 2, { to: 0.5, sides: 14 });
  b.rect(P.dark, 17.8, 19.4, 6.4, 6.9, 7.02).rect(P.white, 17.9, 19.3, 4, 5.6, 7.02);
  bicycle(b, 25.6, 3.4, '#3f6f8a', 0.3);
  for (const u of [DOOR - 9.4, DOOR + 9.2]) potted(b, u, 3.6, 1.3);
  b.block(paint('#a89c84', 'stones'), -31, -17, 0.5, 2.1, 8.2, 12.6, false);
  [-28.6, -24, -19.4].forEach((u, i) => posy(b, u, 2, 10.4, 1.7, [['#d9566a', '#f1e8d3'], ['#efc33a', '#f0b8b0', '#f1e8d3'], ['#8f74ae', '#f1e8d3']][i], 2));
  sapling(b, 29.4, 0.5, -17, 24, 5.7, paint('#dba6ab', 'leaves', 0.7));

  // --- the trains
  b.facing(0, 0, 0, REAR);
  wall(HALF, [-24.5, -13, 5.6, 14.6, 24.5]);
  pent(b, paint('#8d8a7a', 'ribs'), -HALF, HALF, EAVE - 1.6, 8, 2.2, 0.6);
  for (const u of [-24, -8.6, 8.6, 24]) b.block(BEAM, u - 0.45, u + 0.45, 0.5, EAVE - 4.2, 6.6, 7.5, false);
  sash(b, -18.8, 9.2, 8.6, 6, { frame: BEAM, leaves: 4 });
  sash(b, 19.6, 9.2, 7, 6, { frame: BEAM, inside: 'one', leaves: 4 });
  slidingDoors(b, -1.6, 11.6, 14, 0.4, BEAM, 4);
  // somebody stood here once to punch a hole in every ticket
  for (const u of [-6.4, -1.6, 3.2]) b.block(BOARDS, u - 0.8, u + 0.8, 0.5, 6.6, 4, 8.6, false).block(BEAM, u - 1, u + 1, 6.6, 7.1, 3.8, 8.8, false);
  b.board(plank('gate', 9, 2.4, '出口'), BEAM, -1.6, 11.4, 7.6, 0.4);
  bench(b, -17, 0.5, 2.6, 6);
  bench(b, 18, 0.5, 2.6, 5);

  // --- the ends, with something for the stomach on one and milk on the other
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * HALF, 0, middle);
    wall((REAR - FRONT) / 2, [-10, 0, 10]);
    sash(b, s * 5, 9.2, 5.6, 6, { frame: BEAM });
    b.drawn(s > 0 ? milk() : medicine(), s * -5, 10, 0.2, 7.4, s > 0 ? 3.6 : 3.7, true);
    b.rect(BEAM, -2.2, 2.2, EAVE + 2, EAVE + 5, 0.15);
    bars(b, P.dim, -1.8, 1.8, EAVE + 2.3, EAVE + 4.7, 0.25, 6, 0.3);
  }
  // the pipe of the stove in the waiting room
  b.facing(Math.PI / 2, HALF, 0, middle);
  b.rod(P.steel, [-7.6, 13, 0.2], [-7.6, 13, 2], 0.6, { sides: 7 }).rod(P.steel, [-7.6, 13, 2], [-7.6, 30.4, 2], 0.6, { sides: 7 }).rod(P.steel, [-7.6, 30.4, 2], [-7.6, 31.4, 2], 1.3, { to: 0.4, sides: 8 });
  return b;
}
