import { type Paint, paint } from '../../drawing/ink';
import { CAST_IRON, COPING, GERANIUMS, GRAVEL, LAWN, OAK, PAINTED, ROSES, TRIM, arched, casement, chimney, dormer, lathe, sign } from '../kit/europe';
import { barrel, bench, border, chair, cypress, fir, hen, lavender, pales, wildflowers, woodpile } from '../kit/europe-yard';
import { kitchenGarden, path } from '../kit/garden';
import { P, bicycle, gable, ivy, pent, posy } from '../kit/parts';
import { FOLK, figure } from '../kit/people';
import { Site } from '../kit/site';

/** Houses out in the country: in the mountains, among gardens, and in the south. */

const [X, Z] = [26, 21];

/** White below and dark wood above, under a roof so flat that the snow stays on it and so wide that it keeps the balconies dry. */
export function chalet(): Site {
  const b = new Site();
  const [MID, FRONT, BACK, HALF, FLOOR, EAVE, RISE, OVER] = [2.6, -7, 15.4, 17, 14, 32, 8.4, 5];
  const [wood, dark, plaster] = [paint('#8a5a38', 'boards'), paint('#5e3d29'), paint('#efe5cd')];
  const shingles = paint('#978a76', 'tiles');
  const mid = (FRONT + BACK) / 2;
  b.facing(0).block(LAWN, -X, X, 0, 0.5, -Z, Z, false).block(GRAVEL, MID - 15, MID + 12, 0.5, 0.7, -Z, FRONT, false);
  b.block(plaster, MID - HALF, MID + HALF, 0.5, FLOOR, FRONT, BACK).block(COPING, MID - HALF - 0.4, MID + HALF + 0.4, 0.5, 2.6, FRONT - 0.4, BACK + 0.4, false);
  b.block(wood, MID - HALF - 0.4, MID + HALF + 0.4, FLOOR, EAVE, FRONT - 0.4, BACK + 0.4);
  b.facing(Math.PI / 2);
  gable(b, shingles, { width: BACK - FRONT + 0.8, depth: 2 * HALF + 0.8, eave: EAVE, rise: RISE, over: OVER, x: -mid, z: MID, thick: 1.1, wall: wood, verge: dark, ridge: shingles });
  // laths across the shingles, with stones on them against the wind
  b.facing(0);
  const top = (d: number): number => EAVE + RISE * (1 - d / (HALF + 0.4)) + 1.2;
  for (const s of [-1, 1]) for (const d of [6, 15.6]) {
    b.rod(dark, [MID + s * d, top(d) + 0.1, FRONT - OVER + 0.8], [MID + s * d, top(d) + 0.1, BACK + OVER - 0.8], 0.4, { sides: 4 });
    for (let i = 0; i < 4; i++) b.ball(COPING, MID + s * (d - 0.9), top(d) + 0.7, FRONT - 2 + i * 8.4 + (d > 9 ? 2.4 : 0), 1.2, 0.8, 1.5, { round: 5, rows: 3 });
  }
  chimney(b, plaster, MID - 6, EAVE + 3, EAVE + 14.4, 9, 3.6, 3.6, 0);
  b.block(dark, MID - 8.2, MID - 3.8, EAVE + 16.4, EAVE + 17, 6.8, 11.2, false);
  for (const x of [-7.6, -4.4]) b.block(COPING, MID + x - 0.3, MID + x + 0.3, EAVE + 15.2, EAVE + 16.4, 7.6, 10.4, false);

  // the front: heads of beams under the roof, and two balconies full of flowers
  b.facing(Math.PI, MID, 0, FRONT - 0.4);
  for (const [u, v] of [[0, EAVE + RISE - 1.6], [-9, EAVE + 2.4], [9, EAVE + 2.4], [-16.4, EAVE - 1.4], [16.4, EAVE - 1.4]]) b.block(dark, u - 0.7, u + 0.7, v - 0.4, v + 1, 0, OVER - 0.8, false);
  const railing = paint('#74492e', 'ribs');
  for (const [half, v] of [[17.4, FLOOR], [7.4, EAVE - 3.4]]) {
    const deep = v === FLOOR ? 4.2 : 3;
    b.block(dark, -half, half, v - 0.8, v, 0, deep).block(railing, -half, half, v + 0.7, v + 5, deep - 0.6, deep - 0.1).block(dark, -half, half, v + 5, v + 5.6, deep - 0.9, deep + 0.2, false);
    for (const s of [-1, 1]) b.block(railing, s * half - (s > 0 ? 0.5 : 0), s * half + (s > 0 ? 0 : 0.5), v + 0.7, v + 5, 0, deep - 0.6, false);
    const boxes = half > 10 ? 4 : 2;
    for (let i = 0; i < boxes; i++) {
      const u = (i - (boxes - 1) / 2) * 8.2;
      b.block(OAK, u - 3.4, u + 3.4, v + 4.2, v + 5.8, deep, deep + 1.5, false);
      posy(b, u, v + 5.4, deep + 0.7, 1.3, GERANIUMS, 3.3);
    }
  }
  const green = paint('#5f7f5c', 'boards');
  for (const u of [-11, 11]) casement(b, u, FLOOR + 5, 5, 6.4, { panes: [2, 2], shutters: green, sill: null, curtains: true });
  b.rect(PAINTED, -3.4, 3.4, FLOOR, FLOOR + 12.4, 0.1).rect(P.glass, -2.8, 2.8, FLOOR + 3, FLOOR + 11.8, 0.2).rect(PAINTED, -0.3, 0.3, FLOOR, FLOOR + 12.4, 0.3).rect(dark, -2.8, 2.8, FLOOR + 0.4, FLOOR + 3, 0.2);
  casement(b, 0, EAVE - 0.6, 6, 6, { panes: [3, 2], sill: null });
  b.drawn(sign('chalet', 15, 1.5, (pen) => pen.ground('#5e3d29').text('Anno Domini 1784', 7.5, 0.75, 1.2, '#e6d2a0', { type: 'script' })), 0, FLOOR + 13.4, 0.12);

  // below: a door in stone, wood for a long winter, and a trough that never stops running
  b.facing(Math.PI, MID, 0, FRONT);
  b.shape(COPING, arched(-3, 3.6, 0.5, 8.6, 3.2), 0.5).shape(dark, arched(-3, 2.7, 0.7, 8.6, 2.3), 0.62).rect(P.glass, -4.4, -1.6, 7.4, 9.4, 0.74);
  for (const u of [5.2, 12.6]) casement(b, u, 5.8, 4.8, 5.4, { panes: [2, 2], round: TRIM, shutters: u > 6 ? green : undefined, w: 0.1 });
  b.at(0, 0, 0.4, () => woodpile(b, -16.4, -8, 9));
  bench(b, 7.6, 3, { long: 8, coat: OAK });
  // the sides and the back
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, MID + s * HALF, 0, mid);
    for (const u of [-6.4, 6.4]) {
      casement(b, u, 5.8, 4.6, 5.4, { panes: [2, 2], round: TRIM });
      casement(b, u, FLOOR + 5, 4.6, 6, { panes: [2, 2], shutters: green, sill: null, w: 0.4 });
    }
  }
  b.facing(0, MID, 0, BACK);
  b.rect(TRIM, -4.4, 4.4, 0.5, 12.6, 0.45).rect(railing, -3.8, 3.8, 0.5, 12, 0.55);
  for (const u of [-11, 0, 11]) casement(b, u, FLOOR + 5, 4.6, 6, { panes: [2, 2], sill: null, w: 0.4 });
  b.rect(dark, -3, 3, EAVE - 1, EAVE + 5.4, 0.55).rect(railing, -2.6, 2.6, EAVE - 0.6, EAVE + 5, 0.65);

  b.facing(Math.PI);
  const water = paint('#9fb8b3', 'bare');
  b.block(OAK, -23.4, -13.6, 0.5, 3.8, 13.4, 17).block(water, -22.8, -14.2, 3.4, 3.95, 14, 16.4, false).block(OAK, -19.4, -17.8, 0.5, 9.4, 17.1, 18.5, false).rod(P.iron, [-18.6, 7.6, 17.2], [-18.6, 7.2, 15], 0.24, { sides: 5 }).rod(water, [-18.6, 7.1, 15.2], [-18.6, 3.9, 15.2], 0.2, { sides: 4, open: true });
  figure(b, 7.6, 14.4, { ...FOLK.hiker, walks: undefined }, -0.8, 0.7);
  b.facing(0);
  fir(b, -20.8, 9, 26, 4.9);
  wildflowers(b, [[22.4, -10.6], [22.7, -3], [-22.7, -4.6], [-20.4, -10], [-22, 17.4], [22.6, 17], [-22.8, -16.4]]);
  return b;
}

/** A cottage of honey-coloured stone under a steep roof of the same, with more flowers before it than windows in it. */
export function cottage(): Site {
  const b = new Site();
  const [MID, FRONT, BACK, HALF, EAVE, RISE] = [2.4, -4, 12, 17, 17.4, 13.4];
  const mid = (FRONT + BACK) / 2;
  const [wall, slates, door] = [paint('#d8bb82', 'stones'), paint('#a2937a', 'tiles'), paint('#6f8f86', 'ribs')];
  b.facing(0).block(LAWN, -X, X, 0, 0.5, -Z, Z, false).block(wall, MID - HALF, MID + HALF, 0.5, EAVE, FRONT, BACK);
  gable(b, slates, { width: 2 * HALF, depth: BACK - FRONT, eave: EAVE, rise: RISE, over: 0.7, x: MID, z: mid, thick: 1.1, wall, verge: COPING, ridge: COPING });
  for (const s of [-1, 1]) {
    chimney(b, wall, MID + s * (HALF - 2.2), EAVE + 5, EAVE + RISE + 7.6, mid, 4, 5.4, 2);
    b.block(COPING, MID + s * (HALF - 2.2) - 2.5, MID + s * (HALF - 2.2) + 2.5, EAVE + RISE + 1.8, EAVE + RISE + 2.6, mid - 3.2, mid + 3.2, false);
  }

  // two gables stand up out of the wall, and every window has a moulding over it that keeps the rain off
  b.facing(Math.PI, MID, 0, FRONT);
  const window = { frame: PAINTED, round: TRIM, band: 0.8 };
  const mould = (u: number, v: number, half: number, w = 0): void => {
    b.block(COPING, u - half, u + half, v, v + 0.7, w, w + 0.8, false);
    for (const s of [-1, 1]) b.block(COPING, u + s * half - 0.35, u + s * half + 0.35, v - 1.2, v, w, w + 0.8, false);
  };
  for (const u of [-9.6, 9.6]) {
    dormer(b, u, EAVE - 1.6, 0.9, { wide: 9.4, high: 6.6, rise: 6.4, deep: 9, wall, tiles: slates, over: 0.6, window: { ...window, panes: [3, 2] } });
    mould(u, EAVE + 5.8, 4.6, 0.9);
    casement(b, u, 5.4, 8.4, 6, { ...window, panes: [4, 2], curtains: true });
    mould(u, 12.6, 5.6);
  }
  // roses that have been climbing round this door for longer than anybody remembers
  b.rect(TRIM, -3.4, 3.4, 0.5, 14, 0.1).rect(door, -2.4, 2.4, 0.5, 13, 0.22).rect(P.glass, -1, 1, 8.6, 10.8, 0.34).rect(P.dark, 1.5, 1.9, 6.2, 7, 0.34);
  b.block(COPING, -3.2, 3.2, 0.5, 1.3, 0, 2.6, false).prism(slates, [[-4.4, 14.4], [4.4, 14.4], [0, 17.6]], 0, 3, false);
  for (const s of [-1, 1]) b.prism(OAK, [[s * 3.4 - 0.3, 11.6], [s * 3.4 + 0.3, 11.6], [s * 3.4 + 0.3, 14.4], [s * 3.4 - 0.3, 14.4]], 0, 2.2, false);
  const climb: (readonly [number, number, number])[] = [[-4.6, 3, 1.6], [-4.8, 6.4, 1.8], [-4.4, 10, 1.7], [-4.2, 13.4, 1.9], [4.6, 3.4, 1.5], [4.7, 7, 1.7], [4.4, 10.6, 1.8], [4.2, 14, 1.7]];
  ivy(b, climb, 0.62);
  climb.forEach(([u, v], i) => {
    for (const [du, dv] of [[-0.8, 0.5], [0.7, -0.4]]) b.disc(paint(ROSES[i % 3], 'bare'), u + du, v + dv, 0.55, 0.78, 6);
  });
  ivy(b, [[15, 4, 2.4], [15.4, 8, 2], [14.8, 11.6, 1.7]], 0.62);

  // the garden: lavender along the path, lupins under the windows, and a yew that has been cut to a bird
  b.facing(Math.PI, MID, 0, 0);
  path(b, 0, 4.2, Z - 0.2, paint('#cbbb94', 'setts'), 4.6);
  border(b, -14.6, -4.8, 7, ['#d98aa0', '#efc4bd', '#c8485a']);
  border(b, 4.8, 14.6, 7, ['#e6b84a', '#f0e8d6', '#d9687a']);
  for (const [u, high, colour] of [[-15.6, 9.4, '#c8485a'], [-13.8, 7.6, '#8d7bb5'], [-4.9, 7, '#efc4bd'], [5, 8, '#8d7bb5'], [14, 9, '#d98aa0'], [15.8, 7.2, '#6f83b5']] as const) b.rod(P.leaves, [u, 0.5, 4.9], [u, 3, 4.9], 1, { to: 0.6, sides: 5, open: true }).rod(paint(colour, 'leaves'), [u, 2.6, 4.9], [u, high, 4.9], 0.85, { to: 0.12, sides: 6 });
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, MID + s * 3.7, 0, 0);
    lavender(b, s * 14 - 4.4, s * 14 + 4.4, 0);
  }
  b.facing(Math.PI);
  lathe(b, P.hedge, [[2.9, 0.5], [3, 3], [1.2, 7.6]], 20.6, 10.6);
  const [bird, tail] = [20.6, [[21.6, 8.2], [25.6, 9.4], [25.2, 12.2], [21.4, 10]]];
  b.ball(P.hedge, bird, 8.6, 10.6, 2.4, 1.6, 1.4, { round: 8, rows: 4, casts: true }).ball(P.hedge, bird - 2.2, 10.7, 10.6, 0.9, 1, 0.8, { round: 7, rows: 4 }).prism(P.hedge, tail.map(([u, v]): [number, number] => [u, v]), 10.2, 11);

  // a wall without mortar along the lane, with a gate in it that is never shut
  b.facing(Math.PI);
  for (const [u0, u1] of [[-X, -MID - 3.2], [-MID + 3.2, X]]) b.block(wall, u0, u1, 0.5, 4.4, Z - 2.2, Z - 0.4).block(COPING, u0, u1, 4.4, 5.2, Z - 2.4, Z - 0.2, false);
  for (const s of [-1, 1]) b.block(COPING, -MID + s * 3.2 - 0.6, -MID + s * 3.2 + 0.6, 0.5, 6.8, Z - 2.1, Z - 0.7, false);
  b.at(-MID - 2.6, 0, Z - 2.4, () => pales(b, PAINTED, 0, 4.8, 0, 5.2), 1.1);
  figure(b, -15, 12.8, { ...FOLK.grandmother, holds: undefined }, 0.5, 0.5);

  // behind it: a shed that leans on the house, rain in a barrel, beans, and three hens
  b.facing(-Math.PI / 2, MID - HALF, 0, mid);
  b.block(wall, -6, 5, 0.5, 9, 0, 7.4);
  pent(b, slates, -6.6, 5.6, 14.6, 8.4, 5.6, 0.8, COPING);
  b.at(0, 0, 7.4, () => b.rect(OAK, -3, 1.4, 0.5, 8.2, 0.1).rect(door, -2.5, 0.9, 0.5, 7.7, 0.2));
  b.facing(0, MID, 0, BACK);
  for (const u of [-9.6, 9.6]) casement(b, u, 5.4, 6, 5.6, { ...window, panes: [3, 2] });
  b.rect(TRIM, -3.2, 3.2, 0.5, 13.4, 0.1).rect(door, -2.4, 2.4, 0.5, 12.6, 0.22);
  barrel(b, 14.4, 2.6, { r: 2, high: 6 });
  kitchenGarden(b, 2.4, 14, 3.6, 8.4);
  for (const [u, w, turn, colour] of [[-6, 4.4, 0.6, '#a5643a'], [-10, 6.6, -1.2, '#efe5cd'], [-14, 4, 2.4, '#8a4a30']] as const) hen(b, u, w, turn, colour);
  return b;
}

/** A farmhouse of the south: thick walls with small windows, a roof of old clay that hardly slopes, and a table under the vine. */
export function farmstead(): Site {
  const b = new Site();
  const [rubble, plaster, blue] = [paint('#dfc297', 'stones'), paint('#efd6ab'), paint('#9fbcc6', 'boards')];
  const [tiles, edge] = [paint('#d19a6c', 'pantiles'), paint('#b67d55')];
  b.facing(0).block(GRAVEL, -X, X, 0, 0.5, -Z, Z, false);
  const house = (wall: Paint, x: number, half: number, front: number, back: number, eave: number, rise: number): void => {
    b.facing(0).block(wall, x - half, x + half, 0.5, eave, front, back);
    // a course of tiles bedded in the wall carries the eaves
    b.block(edge, x - half + 0.1, x + half - 0.1, eave - 1.2, eave - 0.5, front - 0.7, back + 0.7, false);
    gable(b, tiles, { width: 2 * half, depth: back - front, eave, rise, over: 1.3, x, z: (front + back) / 2, thick: 0.9, wall, verge: edge, ridge: edge });
  };
  const [MID, HALF, FRONT, BACK, EAVE] = [7.4, 14, -5, 12, 29];
  const [SIDE, SMALL, NEAR] = [-12.4, 5.8, -2];
  house(rubble, MID, HALF, FRONT, BACK, EAVE, 4.4);
  house(plaster, SIDE, SMALL, NEAR, 10, 15, 3);
  chimney(b, plaster, MID + 8, EAVE + 1, EAVE + 9, 5, 3.4, 4.6, 0);
  for (const z of [3.4, 6.6]) b.block(edge, MID + 6.3, MID + 9.7, EAVE + 9.8, EAVE + 11.4, z - 0.3, z + 0.3, false);
  b.block(edge, MID + 5.8, MID + 10.2, EAVE + 11.4, EAVE + 12, 2.4, 7.6, false);

  // shutters against the sun, one pair of them closed, and a dial that needs nothing else
  b.facing(Math.PI, MID, 0, FRONT);
  const window = { frame: PAINTED, round: TRIM, band: 0.7, panes: [2, 2] as const, shutters: blue };
  for (const u of [-9, 9]) casement(b, u, 18.4, 4.6, 6.4, window);
  b.rect(TRIM, -3, 3, 17.7, 25.5, 0.1).block(blue, -2.4, 2.4, 18.2, 25, 0, 0.4, false).rect(P.brown, -0.1, 0.1, 18.4, 24.8, 0.45);
  for (const u of [-9, 9]) casement(b, u, 5, 4.8, 7.4, window);
  b.shape(TRIM, arched(0, 3.7, 0.5, 9.4, 3.2), 0.1).shape(blue, arched(0, 2.8, 0.5, 9.4, 2.4), 0.22).rect(P.glass, -1.8, 1.8, 6, 9, 0.34).rect(PAINTED, -0.16, 0.16, 5.6, 9.4, 0.46);
  b.drawn(sign('dial', 6.4, 4.4, (pen) => {
    pen.ground('#f4e6c4').frame(0.15, 6.25, 0.15, 4.25, 0.18, '#b67d55').disc(3.2, 3.5, 0.5, '#d9a441');
    for (let i = 0; i <= 8; i++) pen.line([[3.2, 3.5], [3.2 + 2.7 * Math.cos(Math.PI * (1 + i / 8)), 3.5 + 2.7 * Math.sin(Math.PI * (1 + i / 8))]], 0.1, '#8a5a3c');
  }), 4.4, 13.1, 0.12);
  for (const s of [-1, 1]) {
    lathe(b, P.pot, [[1.1, 0.5], [1.9, 2.4], [2.1, 4], [1.5, 5]], s * 4.9, 2.4);
    b.rod(P.pot, [s * 4.9, 5, 2.4], [s * 4.9, 5.7, 2.4], 1.5, { to: 2, sides: 9 });
    if (s < 0) posy(b, -4.9, 5.4, 2.4, 1.7, ROSES, 1.8);
    else b.ball(P.pine, 4.9, 7.4, 2.4, 1.7, 2.1, 1.7, { round: 8, rows: 5, rough: 0.08 });
  }

  // the vine, over a table that is laid, with somebody at it who has all afternoon
  b.facing(Math.PI, SIDE, 0, NEAR);
  b.shape(TRIM, arched(0, 3.7, 0.5, 6.6, 3.6), 0.1).shape(paint('#8a6a4c', 'ribs'), arched(0, 2.9, 0.5, 6.6, 2.8), 0.22);
  for (const s of [-1, 1]) {
    b.block(rubble, s * 5.6 - 1, s * 5.6 + 1, 0.5, 12, 10.4, 12.4);
    b.block(P.timber, s * 5.6 - 0.5, s * 5.6 + 0.5, 12, 13, 0, 13.6, false);
  }
  for (const w of [2.6, 5.8, 9, 12.2]) b.block(P.timber, -7.4, 7.4, 13, 13.7, w - 0.35, w + 0.35, false);
  const vine = paint('#87994f', 'leaves');
  for (const [u, w, r] of [[-4.6, 10.6, 3.2], [0.4, 8.2, 3.4], [4.8, 10.8, 3], [-3, 4.6, 3], [4.6, 4.4, 2.8]]) b.ball(vine, u, 14.2, w, r, 1.2, r * 0.9, { round: 9, rows: 4, rough: 0.12, casts: true });
  for (const [u, w] of [[-2, 11.4], [2.2, 9.6], [6, 11.8], [-6.2, 12.2]]) b.rod(paint('#6d4a78', 'bare'), [u, 11, w], [u, 13.2, w], 0.15, { to: 0.7, sides: 5 });
  b.rod(P.timber, [-7.2, 0.5, 11.4], [-6.4, 13, 11.6], 0.5, { to: 0.3, sides: 5 });
  b.block(PAINTED, -2.6, 2.6, 4.2, 5, 5.6, 9.6, false).block(P.timber, -1.6, 1.6, 0.5, 4.2, 6.6, 8.6, false);
  b.rod(paint('#5f7f5a', 'bare'), [1.6, 5, 7], [1.6, 7, 7], 0.4, { to: 0.16, sides: 5 }).ball(P.box, -0.6, 5.3, 6.6, 1.2, 0.4, 0.45, { round: 6, rows: 3 }).rod(paint('#a8443a', 'bare'), [0.2, 5, 8.6], [0.2, 5.8, 8.6], 0.36, { sides: 6 });
  figure(b, -4.6, 7.6, { top: '#5f7d92', bottom: '#6b5a48', hair: 'grey', hat: { kind: 'cap', colour: '#3f4a5c' }, sits: true }, Math.PI / 2, 3.6);
  chair(b, -4.6, 7.6, Math.PI / 2, P.timber);

  // lavender right up to the road
  b.facing(Math.PI, MID, 0, 0);
  for (const w of [13.4, 18]) lavender(b, -17, 12.6, w, 2);
  b.facing(0);
  cypress(b, -23, 7, 50, 2.6);
  cypress(b, -23.4, 14.4, 41, 2.3);

  // the back: small windows to the north, an olive tree, and the way to the market
  b.facing(0, MID, 0, BACK);
  for (const u of [-9, 0, 9]) casement(b, u, 19, 3.6, 4.6, { ...window, shutters: u ? blue : undefined });
  casement(b, 8, 6, 3.6, 4.6, window);
  b.rect(TRIM, -3.2, 2.8, 0.5, 13.2, 0.1).rect(blue, -2.4, 2, 0.5, 12.4, 0.22);
  b.at(-8.6, 0, 1.2, () => bicycle(b, 0, 0, '#a8443a'));
  const olive = paint('#94a27c', 'leaves');
  b.rod(P.timber, [12, 0.5, 5], [11.2, 5, 5], 0.8, { to: 0.6, sides: 6, open: true }).rod(P.timber, [11.2, 5, 5], [12.4, 9.4, 5], 0.6, { to: 0.4, sides: 5, open: true });
  b.ball(olive, 13.2, 11.6, 5.2, 3.8, 3, 3.6, { round: 9, rows: 4, casts: true, rough: 0.12 }).ball(olive, 9.6, 10.6, 4.8, 2.7, 2.2, 2.6, { round: 8, rows: 4, rough: 0.12 });
  b.facing(0, SIDE, 0, 10).rect(P.dim, -1.8, 1.8, 7, 9.6, 0.12);
  b.rod(CAST_IRON, [-4, 0.5, 2], [-4, 6, 2], 0.5, { sides: 6 }).rod(CAST_IRON, [-4, 5, 2], [-4, 4.4, 3.8], 0.24, { sides: 5 }).block(COPING, -6, -2, 0.5, 2, 2.8, 5.4, false);
  return b;
}
