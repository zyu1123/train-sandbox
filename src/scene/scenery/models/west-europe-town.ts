import { paint } from '../../drawing/ink';
import {
  CAST_IRON, CLAY, CLAY_EDGE, COPING, GERANIUMS, GILT, OAK, PAINTED, ROSES, SETTS, SLATE, SLATE_EDGE, STONE, TRIM,
  arcade, beam, battlements, casement, chimney, dormer, lathe, quoins, shapedWall, sign, slopes, turned, weathercock,
} from '../kit/europe';
import { bench, lantern, sparrow, wallLantern } from '../kit/europe-yard';
import { P, bush, gable, hip, ivy, posy } from '../kit/parts';
import type { SignPen } from '../kit/pen';
import { FOLK, figure } from '../kit/people';
import type { Drawing } from '../kit/sheet';
import { type Kinds, Site } from '../kit/site';
import { clock } from '../kit/station';

/** What an old town is proud of: its town hall, and the gate that is still shut in no other place than the stories. */

const WOOD = paint('#8a4133');
const INFILL = paint('#f1e5c8');

/** Part of a wall of beams and plaster, from -half to half and from v0 to v1, with posts at the places that are given and a slanting beam at either end. */
function framed(b: Site, half: number, v0: number, v1: number, posts: readonly number[], rails: readonly number[]): void {
  for (const u of [-half + 0.5, half - 0.5, ...posts]) beam(b, WOOD, [u, v0], [u, v1], 1);
  for (const v of [v0 + 0.5, ...rails, v1 - 0.5]) beam(b, WOOD, [-half, v], [half, v], 0.9, 0.24);
  for (const s of [-1, 1]) beam(b, WOOD, [s * (half - 0.8), v0 + 1], [s * (half - 5.2), v1 - 1], 0.8, 0.22);
}

/** A town hall with a hall for the market below, open on three sides, the council over it, and a clock over them all. */
function townHall(): Site {
  const b = new Site();
  const [X, Z] = [48, 30];
  const [HALF, FRONT, BACK, ONE, TWO, EAVE] = [35, -14, 20, 20, 36, 51];
  const mid = (FRONT + BACK) / 2;
  b.facing(0).block(SETTS, -X, X, 0, 0.5, -Z, Z, false);

  // the hall: five arches to the square and one to either side, and the shops of the town behind them
  b.facing(Math.PI, 0, 0, FRONT);
  arcade(b, STONE, TRIM, [-HALF, HALF], [0.5, ONE], [-3.4, 0], [-28, -14, 0, 14, 28].map((u) => ({ u, half: 5.2, foot: 9.6 })), { faces: 'front', n: 8 });
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * HALF, 0, FRONT + 9);
    arcade(b, STONE, TRIM, [-5.6, 5.6], [0.5, ONE], [-3.4, 0], [{ u: 0, half: 4.2, foot: 9.6 }], { faces: 'front', n: 8 });
  }
  b.facing(0).block(STONE, -HALF, HALF, 0.5, ONE, FRONT + 14.4, BACK).block(COPING, -HALF - 0.4, HALF + 0.4, 0.5, 2.6, FRONT + 14.6, BACK + 0.4, false);
  b.facing(Math.PI, 0, 0, FRONT + 14.4);
  for (const u of [-28, 0, 28]) b.rect(OAK, u - 3, u + 3, 0.6, 13, 0.12).rect(paint('#4f6b57'), u - 2.5, u + 2.5, 0.6, 12.4, 0.24).rect(P.dim, u - 1.7, u + 1.7, 6, 11, 0.36);
  for (const u of [-14, 14]) casement(b, u, 5, 6, 7, { panes: [3, 2], frame: OAK, sill: null });
  b.facing(Math.PI).at(0, 11.4, 6, () => b.rod(CAST_IRON, [0, 4.6, 0], [0, 8.6, 0], 0.16, { sides: 4 }));
  b.at(0, 0, 6, () => lantern(b, 0, 11.4, 0, 1));

  // two floors of oak and plaster, each a little wider than what is under it
  for (const [v0, v1, more] of [[ONE, TWO, 1], [TWO, EAVE, 1.9]] as const) {
    b.facing(0).block(INFILL, -HALF - more, HALF + more, v0, v1, FRONT - more, BACK + more).block(WOOD, -HALF - more - 0.35, HALF + more + 0.35, v0 - 0.4, v0 + 1, FRONT - more - 0.35, BACK + more + 0.35, false);
    const deep = (BACK - FRONT) / 2 + more;
    b.facing(Math.PI, 0, 0, FRONT - more);
    framed(b, HALF + more, v0 + 1, v1, [-23.4, -16.6, -11, -3, 3, 11, 16.6, 23.4], [v0 + 4.6]);
    for (const [i, u] of [-20, -7, 7, 20].entries()) {
      for (const d of u % 20 ? [-2, 2] : [0]) casement(b, u + d, v0 + 5.6, u % 20 ? 3.2 : 5.4, 7, { panes: [2, 3], sill: null, curtains: i === 1 });
      for (const s of [-1, 1]) beam(b, WOOD, [u - 2.4 * s, v0 + 1.2], [u + 2.4 * s, v0 + 4.4], 0.7, 0.22);
      if (v0 === ONE) {
        b.block(OAK, u - 3.4, u + 3.4, v0 + 4.6, v0 + 5.9, 0, 1.7, false);
        posy(b, u - 1.7, v0 + 5.6, 1.1, 1.4, GERANIUMS, 1.8);
        posy(b, u + 1.7, v0 + 5.6, 1.1, 1.4, GERANIUMS, 1.8);
      }
    }
    for (const turn of [Math.PI / 2, -Math.PI / 2]) {
      b.facing(turn, Math.sign(turn) * (HALF + more), 0, mid);
      framed(b, deep, v0 + 1, v1, [-9, -3, 3, 9], [v0 + 4.6]);
      for (const u of [-6, 6]) casement(b, u, v0 + 5.6, 3.8, 7, { panes: [2, 3], sill: null });
    }
    b.facing(0, 0, 0, BACK + more);
    framed(b, HALF + more, v0 + 1, v1, [-24, -16, -8, 0, 8, 16, 24], [v0 + 4.6]);
    for (const u of [-20, -4, 12, 28]) casement(b, u, v0 + 5.6, 4, 7, { panes: [2, 2], sill: null });
  }
  b.facing(0, 0, 0, BACK);
  for (const u of [-26, 26]) casement(b, u, 6, 5, 7, { panes: [2, 2], round: TRIM });
  b.rect(TRIM, -4.6, 4.6, 0.6, 15.6, 0.5).rect(paint('#4f6b57', 'ribs'), -3.8, 3.8, 0.6, 14.8, 0.62);

  // the roof, as high again as the house, with rows of little dormers in it
  b.facing(0);
  hip(b, CLAY, { width: 2 * HALF + 3.8, depth: BACK - FRONT + 3.8, eave: EAVE, rise: 33, over: 1.4, z: mid, verge: CLAY_EDGE, ridge: CLAY_EDGE }, 36);
  for (const [turn, spots] of [[Math.PI, [[-22, 7], [22, 7], [-16, 17], [16, 17]]], [0, [[-20, 7], [0, 7], [20, 7], [-10, 17], [10, 17]]]] as const) {
    b.facing(turn, 0, 0, turn ? FRONT - 1.9 : BACK + 1.9);
    for (const [u, up] of spots) dormer(b, u, EAVE + up, 1 - up * 0.572, { wide: 5, high: 4.2, rise: 3.2, deep: 5, wall: INFILL, tiles: CLAY, over: 0.6, window: { panes: [2, 1] } });
  }
  for (const s of [-1, 1]) chimney(b.facing(0), paint('#a9583f', 'bricks'), s * 25, 60, 86, mid + 6, 3.2, 4.4, 2);

  // the clock has a gable of its own, with steps up to a cock
  const near = FRONT - 1.9;
  b.facing(Math.PI, 0, 0, near);
  b.block(INFILL, -8, 8, EAVE - 0.4, 65, -12, 1).block(WOOD, -8.4, 8.4, 64, 65.2, -12, 1.4, false);
  b.at(0, 0, 1, () => {
    framed(b, 8, EAVE - 0.4, 64.6, [], []);
    clock(b, 0, 57.8, 0.8, 5);
  });
  b.at(0, 0, 0, () => shapedWall(b, INFILL, TRIM, [[8, 65], [8, 67.4], [6, 67.4], [6, 70.4], [4, 70.4], [4, 73.4], [2, 73.4], [2, 76.6], [0.01, 76.6]], -0.8, 1));
  b.facing(Math.PI / 2);
  gable(b, CLAY, { width: 11, depth: 16, eave: 65, rise: 9.4, over: 0, x: -near - 6.6, z: 0, thick: 0.8, verge: CLAY_EDGE, ridge: CLAY_EDGE });
  weathercock(b.facing(Math.PI, 0, 0, near), 0, 76.6, 0.1, 0.9);

  // two bays at the corners under hats of their own
  for (const s of [-1, 1]) {
    const [x, z] = [s * (HALF + 0.6), FRONT - 0.6];
    b.facing(0);
    turned(b, TRIM, 8, [[1.2, 14.6], [3.4, 17.6], [6, ONE + 0.6]], x, z);
    turned(b, INFILL, 8, [[5.7, ONE + 0.4], [5.7, 56]], x, z);
    for (const v of [ONE + 0.6, TWO - 0.4, 55]) turned(b, WOOD, 8, [[6, v], [6, v + 1.4]], x, z);
    turned(b, CLAY, 8, [[7.2, 55.8], [4.4, 63], [0.01, 82]], x, z);
    b.rod(GILT, [x, 81, z], [x, 85.4, z], 0.2, { sides: 5 }).ball(GILT, x, 82.4, z, 0.7, 0.7, 0.7, { round: 7, rows: 5 });
    for (const k of [0, 1, 2]) {
      const turn = Math.PI - s * k * (Math.PI / 4);
      for (const v of [ONE + 5.4, TWO + 4.8]) b.facing(turn, x, 0, z).at(0, 0, 5.27, () => casement(b, 0, v, 3, 7.4, { panes: [2, 3], frame: PAINTED, round: WOOD, band: 0.6, sill: null }));
    }
  }

  // and at the very top a bell that rings when there is something to celebrate
  b.facing(0);
  b.block(SLATE, -4, 4, 80, 89, mid - 4, mid + 4).block(TRIM, -4.6, 4.6, 88.6, 89.6, mid - 4.6, mid + 4.6, false);
  for (const [x, z] of [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]]) b.block(OAK, x - 0.5, x + 0.5, 89.6, 98, mid + z - 0.5, mid + z + 0.5, false);
  lathe(b, GILT, [[2, 91.4], [1.5, 93], [1.1, 95.4], [0.01, 96.4]], 0, mid, 8);
  b.rod(OAK, [0, 95.8, mid], [0, 98, mid], 0.3, { sides: 5 });
  turned(b, paint('#86ab9a', 'ribs'), 8, [[0.01, 97.8], [6, 97.8], [4.6, 100.4], [5.4, 103.6], [4.6, 107], [2.2, 111], [1, 116], [0.3, 123]], 0, mid);
  b.ball(GILT, 0, 123.6, mid, 0.9, 0.9, 0.9, { round: 8, rows: 5 }).rod(GILT, [0, 124, mid], [0, 126.6, mid], 0.18, { sides: 4 });
  weathercock(b.facing(Math.PI, 0, 0, mid), 0, 126.2, 0);

  // the square: a fountain, the mayor with a chain round the neck, and pigeons that know neither
  b.facing(Math.PI);
  const water = paint('#9fb8b3', 'bare');
  lathe(b, STONE, [[6, 0.5], [6, 4], [5.2, 4.4], [5.2, 3.3]], -36.6, 21.6, 10);
  b.rod(water, [-36.6, 3.2, 21.6], [-36.6, 3.6, 21.6], 5.4, { sides: 10 });
  lathe(b, TRIM, [[1.4, 3.2], [1, 8.6], [2.6, 10.4], [2.7, 11], [2.4, 10.5]], -36.6, 21.6, 8);
  b.rod(water, [-36.6, 10.4, 21.6], [-36.6, 10.8, 21.6], 2.5, { sides: 8 }).ball(GILT, -36.6, 12.4, 21.6, 1.1, 1.4, 1.1, { round: 7, rows: 5 });
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * (Math.PI / 2);
    b.rod(water, [-36.6 + 2.4 * Math.cos(a), 10.6, 21.6 + 2.4 * Math.sin(a)], [-36.6 + 4 * Math.cos(a), 3.5, 21.6 + 4 * Math.sin(a)], 0.24, { sides: 4, open: true });
  }
  for (const u of [-21, -7, 7, 21]) b.rod(P.pot, [u, 0.5, 16.6], [u, 3, 16.6], 1.3, { to: 1.8, sides: 8 }).ball(P.hedge, u, 4.8, 16.6, 1.9, 2, 1.9, { round: 8, rows: 4, rough: 0.05 });
  figure(b, 3, 21.4, { top: '#5a3f5e', bottom: '#4a4a55', hair: 'grey', scarf: '#d6a63e' }, 0.2, 0.5);
  figure(b, 11, 24, { ...FOLK.mother, held: '#4f7a62' }, -2.2, 0.5);
  for (const [u, w, turn] of [[-20, 24, 0.4], [-23.4, 25.6, 2.4], [-17.6, 26.6, -0.8]]) sparrow(b, u, w, turn, 0.5, paint('#9a9fa3', 'bare'));
  b.block(OAK, 39.4, 40, 0.5, 11, 20.8, 21.4, false).block(OAK, 45.4, 46, 0.5, 11, 20.8, 21.4, false);
  b.board(sign('hall:notices', 5.2, 5.4, (pen) => {
    pen.ground('#6a4630').fill(0.4, 2.4, 0.5, 2.6, '#f0e6cf').fill(2.8, 4.8, 0.7, 2.2, '#e8cf8a').fill(0.5, 2.6, 3, 4.9, '#cfdcd4').fill(3, 4.7, 2.6, 4.9, '#efc4b4').text('FAIR', 3.85, 4.2, 0.9, '#8a3a32', { type: 'poster', max: 1.5 });
    for (const [x, y] of [[0.7, 2.1], [0.7, 1.7], [0.7, 1.3], [3.1, 1.7], [3.1, 1.3], [0.8, 4.4], [0.8, 4], [3.2, 3.4], [3.2, 3]]) pen.line([[x, y], [x + 1.3, y]], 0.1, '#6b5d50');
  }), OAK, 42.7, 5, 21.4, 0.5);
  bench(b, 24, 24, { long: 9, turn: 0.1 });
  return b;
}

/** The arms of a town that is on no map. */
const arms = (name: string, ground: string, draw: (pen: SignPen) => void): Drawing => sign(`gate:${name}`, 5, 6, (pen) => {
  pen.ground('#e8c674').poly([[0.3, 5.7], [0.3, 2.6], [1, 1.2], [2.5, 0.2], [4, 1.2], [4.7, 2.6], [4.7, 5.7]], '#4a3a30').poly([[0.65, 5.35], [0.65, 2.7], [1.3, 1.5], [2.5, 0.65], [3.7, 1.5], [4.35, 2.7], [4.35, 5.35]], ground);
  draw(pen);
});

/** The gate of an old town: a tall tower over a road, and on either side the stump of a wall that was sold as stone. */
function gate(): Site {
  const b = new Site();
  const [X, Z] = [32, 20];
  const [OPEN, BLOCK, DEEP, BASE] = [18.4, 23.4, 16, 35];
  const [plaster, red, slate] = [paint('#e8c674'), paint('#b0644a'), SLATE];
  // the road lies in the gate, so there is only ground beside it
  b.facing(0);
  for (const s of [-1, 1]) b.block(SETTS, s > 0 ? OPEN + 0.4 : -X, s > 0 ? X : -OPEN - 0.4, 0, 0.5, -Z, Z, false);
  b.facing(Math.PI, 0, 0, -DEEP);
  arcade(b, STONE, TRIM, [-BLOCK, BLOCK], [0, BASE], [-2 * DEEP, 0], [{ u: 0, half: OPEN, foot: 17, rise: 14 }], { ring: 1.8, faces: 'both', n: 14, within: STONE });
  for (const turn of [Math.PI, 0]) {
    b.facing(turn, 0, 0, turn ? -DEEP : DEEP);
    for (const s of [-1, 1]) quoins(b, TRIM, s * BLOCK, 0.5, BASE - 1.4, s < 0 ? 1 : -1, 3.2, 3.2);
    b.block(TRIM, -BLOCK - 0.6, BLOCK + 0.6, BASE - 1, BASE + 0.4, 0, 0.8, false);
    b.at(0, 0, 0, () => b.prism(TRIM, [[-1.5, 30.6], [1.5, 30.6], [1.9, 34], [-1.9, 34]], 0, 0.9, false));
  }
  // the grating that was let down when somebody unwelcome came
  b.facing(Math.PI, 0, 0, -DEEP + 6);
  for (let i = -4; i <= 4; i++) b.block(OAK, i * 2.7 - 0.3, i * 2.7 + 0.3, 25.6, 17.6 + 14 * Math.sqrt(1 - ((i * 2.7) / OPEN) ** 2), -0.3, 0.3, false);
  b.block(OAK, -13.4, 13.4, 26.4, 27, -0.42, 0.42, false);

  // over the arch the tower goes on by itself, yellow between corners of red stone
  const [HALF, SIDE, TOP] = [15.6, 12, 82];
  b.facing(0);
  slopes(b, CLAY, [BLOCK + 0.8, BASE + 0.4, DEEP + 0.8], [HALF, 42, SIDE], 0, 0, CLAY_EDGE);
  b.block(plaster, -HALF, HALF, BASE, TOP - 8, -SIDE, SIDE);
  slopes(b, paint('#b0644a', 'ribs'), [HALF, TOP - 9, SIDE], [HALF + 1.8, TOP - 6, SIDE + 1.8]);
  b.block(plaster, -HALF - 1.8, HALF + 1.8, TOP - 6, TOP + 4, -SIDE - 1.8, SIDE + 1.8).block(red, -HALF - 2.1, HALF + 2.1, TOP - 6.4, TOP - 5.2, -SIDE - 2.1, SIDE + 2.1, false).block(red, -HALF - 2.6, HALF + 2.6, TOP + 3.4, TOP + 4.6, -SIDE - 2.6, SIDE + 2.6, false);
  slopes(b, slate, [HALF + 2.8, TOP + 4.6, SIDE + 2.8], [4.4, 115, 0], 0, 0, SLATE_EDGE);
  for (const s of [-1, 1]) {
    b.rod(GILT, [s * 4.4, 114, 0], [s * 4.4, 119.6, 0], 0.2, { sides: 4 }).ball(GILT, s * 4.4, 116.6, 0, 0.8, 0.8, 0.8, { round: 7, rows: 5 });
    b.prism(GILT, [[s * 4.4, 118.6], [s * 4.4 + 3, 119], [s * 4.4 + 3, 120], [s * 4.4, 120.6]], -0.1, 0.1, false);
  }
  for (const [turn, x, z, half] of [[Math.PI, 0, -SIDE, HALF], [0, 0, SIDE, HALF], [Math.PI / 2, HALF, 0, SIDE], [-Math.PI / 2, -HALF, 0, SIDE]] as const) {
    b.facing(turn, x, 0, z);
    for (const s of [-1, 1]) quoins(b, red, s * half, 40, TOP - 9.4, s < 0 ? 1 : -1, 3, 2.8);
    const wide = half === HALF;
    for (const u of wide ? [-4.4, 4.4] : [0]) casement(b, u, 61, 3.4, 5.4, { panes: [2, 2], round: red, band: 0.8, sill: red });
    b.rect(red, -1, 1, 52.6, 57, 0.1).rect(P.dark, -0.4, 0.4, 53.2, 56.4, 0.22);
    for (const u of wide ? [-13.6, -8.2, -2.8, 2.8, 8.2, 13.6] : [-9, -3, 3, 9]) b.rect(red, u - 1.5, u + 1.5, TOP - 2.6, TOP + 1.6, 1.9).rect(P.glass, u - 1, u + 1, TOP - 2.1, TOP + 1.1, 2);
    if (wide) {
      // a dormer for the clock, and under it the arms of the town
      b.prism(slate, [[-5.4, TOP + 4], [5.4, TOP + 4], [5.4, TOP + 14], [0, TOP + 19], [-5.4, TOP + 14]], -8, 1.6).prism(SLATE_EDGE, [[-6.4, TOP + 13.4], [-5.8, TOP + 13], [0, TOP + 18.4], [0, TOP + 19.6]], -8, 2.2, false).prism(SLATE_EDGE, [[0, TOP + 18.4], [5.8, TOP + 13], [6.4, TOP + 13.4], [0, TOP + 19.6]], -8, 2.2, false);
      clock(b, 0, TOP + 9.6, 2.4, 4.4);
      b.drawn(arms('key', '#b5402f', (pen) => pen.ring(2.5, 4.1, 0.75, 0.3, '#ecd27e').line([[2.5, 3.4], [2.5, 1.3]], 0.34, '#ecd27e').line([[2.5, 1.5], [3.3, 1.5]], 0.34, '#ecd27e').line([[2.5, 2.1], [3.1, 2.1]], 0.3, '#ecd27e')), -4.4, 44.4, 0.12);
      b.drawn(arms('wheel', '#3f5f7c', (pen) => {
        pen.ring(2.5, 3.2, 1.35, 0.3, '#f0e6cf').disc(2.5, 3.2, 0.35, '#f0e6cf');
        for (let i = 0; i < 4; i++) pen.line([[2.5 + 1.2 * Math.cos((i * Math.PI) / 4), 3.2 + 1.2 * Math.sin((i * Math.PI) / 4)], [2.5 - 1.2 * Math.cos((i * Math.PI) / 4), 3.2 - 1.2 * Math.sin((i * Math.PI) / 4)]], 0.18, '#f0e6cf');
      }), 4.4, 44.4, 0.12);
    }
  }
  // a little turret at every corner, for whoever had to keep awake
  b.facing(0);
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const [x, z] = [s * (HALF + 1), t * (SIDE + 1)];
    turned(b, slate, 8, [[2.4, TOP + 4], [3.5, TOP + 5.6], [3.5, TOP + 11]], x, z);
    turned(b, slate, 8, [[4.2, TOP + 10.6], [2.4, TOP + 15], [0.01, TOP + 21]], x, z);
    b.ball(GILT, x, TOP + 21, z, 0.6, 0.6, 0.6, { round: 6, rows: 4 });
  }

  // the wall: a walk behind its battlements, ivy, and a lamp for those who come home late
  for (const s of [-1, 1]) {
    const [a, c] = s > 0 ? [BLOCK, X - 0.2] : [-X + 0.2, -BLOCK];
    b.facing(0).block(STONE, a, c, 0.5, 24, -8, 6);
    battlements(b, STONE, a, c, 24, [-8, -6], { low: 2.6, high: 3.2, tooth: 2.6 });
    b.block(OAK, a, c, 23.8, 24.5, 5.8, 9, false).block(COPING, s > 0 ? X - 1.4 : -X, s > 0 ? X : -X + 1.4, 0.5, 21, -8.4, 6.4, false);
    b.facing(Math.PI, 0, 0, -8);
    b.shape(TRIM, [[-s * 27.8 - 0.9, 13], [-s * 27.8 + 0.9, 13], [-s * 27.8 + 0.9, 18], [-s * 27.8 - 0.9, 18]], 0.12).rect(P.dark, -s * 27.8 - 0.35, -s * 27.8 + 0.35, 13.6, 17.4, 0.24);
  }
  b.facing(Math.PI, 0, 0, -8);
  ivy(b, [[25.4, 4, 2.6], [28, 7.4, 2.8], [25.6, 11, 2.4], [30, 3, 2.2], [27, 15, 2], [30, 12, 1.8]], 0.62);
  b.facing(Math.PI);
  bush(b, -27.2, 0.8, 13.6, 3);
  bush(b, -29.4, 0.8, 9.8, 1.8);
  b.block(P.crate, 25.4, 30.4, 0.5, 3.4, 14.6, 17.6, false);
  for (const u of [26.8, 29]) posy(b, u, 3.2, 16.1, 1.3, ROSES);
  b.facing(Math.PI, 0, 0, -DEEP);
  b.at(-20.9, 13, 0.1, () => wallLantern(b, 0, 0, 2.6));
  b.facing(0, 0, 0, DEEP);
  b.at(20.9, 13, 0.1, () => wallLantern(b, 0, 0, 2.6));
  b.drawn(sign('gate:year', 5, 1.8, (pen) => pen.ground('#e4d8ba').text('1477', 2.5, 0.9, 1.5, '#5d3f22', { type: 'roman' })), 0, 32, 0.95);
  b.facing(0);
  b.at(27.6, 0, 9.6, () => bench(b, 0, 0, { long: 7, coat: OAK }));
  return b;
}

export const EUROPE_TOWN: Kinds = { 'town-hall-west': { '': townHall }, 'gate-west': { '': gate } };
