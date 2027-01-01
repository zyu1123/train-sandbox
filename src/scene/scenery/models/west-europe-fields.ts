import { type Paint, paint } from '../../drawing/ink';
import { CLAY, CLAY_EDGE, GILT, GRAVEL, GREEN, LAWN, OAK, ROSES, STONE, TRIM, arched, casement, sign } from '../kit/europe';
import { barrel, bench, churn, cypress, sparrow, wildflowers } from '../kit/europe-yard';
import { P, bush, gable, posy, sapling } from '../kit/parts';
import { FOLK, dog, figure } from '../kit/people';
import { type Kinds, Site, type Spot } from '../kit/site';

/** Fields of Europe. They join on all sides like the others, so that their ground is as high as theirs. u goes to the right, w to the viewer. */

const [X, Z, TOP] = [70, 50, 0.6];
const WHITE = paint('#efe6d2', 'plain', 0.6);
const WICKER = paint('#c39a5c', 'boards');
const GRAPES = paint('#5d4a78', 'bare');

// ---------------------------------------------------------------------------
// Vines

/** A row of vines on wires from w0 to w1, with bunches hanging on both sides. */
function vines(b: Site, u: number, w0: number, w1: number, luck: number): void {
  b.block(paint('#a98a62', 'ground'), u - 2, u + 2, 0.3, TOP + 0.12, w0 - 2, w1 + 2, false);
  const [stem, greens] = [paint('#6d5138'), ['#7f9444', '#8f9d4a', '#738b45', '#a39a48']];
  const spans = Math.round((w1 - w0) / 21);
  for (let i = 0; i <= spans; i++) {
    const w = w0 + (i * (w1 - w0)) / spans;
    // the last ones lean away from what pulls at them
    const lean = i === 0 ? -1.4 : i === spans ? 1.4 : 0;
    b.rod(P.timber, [u, TOP - 0.2, w], [u, TOP + 11.6, w + lean], 0.38, { sides: 4 });
  }
  for (const v of [5, 10.6]) b.rod(P.steel, [u, v, w0], [u, v, w1], 0.12, { sides: 3, open: true });
  const count = Math.round((w1 - w0) / 8.4);
  const each = (w1 - w0) / count;
  const leaves = (i: number): Paint => paint(greens[(i * 3 + luck) % 4], 'leaves');
  b.afar(1.2, () => {
    for (let i = 0; i < count; i++) {
      const w = w0 + (i + 0.5) * each;
      const k = ((i * 7 + luck * 3) % 5) / 5;
      b.rod(stem, [u, TOP, w], [u + 0.3, 5.4, w + 0.4], 0.42, { to: 0.3, sides: 3, open: true });
      b.ball(leaves(i), u, 8 + k * 0.5, w, 1.9 + k * 0.3, 3.5, each * 0.57, { round: 7, rows: 4, casts: true, rough: 0.16 });
      for (const s of [-1, 1]) b.rod(GRAPES, [u + s * 1.35, 3.5 + k * 0.6, w + s * 1.7], [u + s * 1.5, 5.8 + k * 0.6, w + s * 1.7], 0.12, { to: 0.75, sides: 4, open: true });
    }
  }, () => {
    for (let i = 0; i < 3; i++) b.block(leaves(i), u - 1.6, u + 1.6, 4.8, 11, w0 + (i * (w1 - w0)) / 3, w0 + ((i + 1) * (w1 - w0)) / 3, false);
  });
}

/** Who cannot reach the grapes will say that they were sour. Looks to the right at turn 0. */
function fox(b: Site, u: number, w: number, turn: number): void {
  const red = paint('#c8703a', 'bare');
  b.at(u, TOP, w, () => {
    b.ball(red, -0.9, 1.3, 0, 1.3, 1.3, 1, { round: 7, rows: 4 }).rod(red, [-0.7, 1.4, 0], [0.7, 3.9, 0], 1, { to: 0.6, sides: 6, open: true });
    b.ball(red, 0.9, 4.4, 0, 0.85, 0.75, 0.75, { round: 7, rows: 4 }).rod(red, [1.3, 4.5, 0], [2.7, 5.3, 0], 0.42, { to: 0.1, sides: 5 });
    for (const s of [-1, 1]) {
      b.rod(red, [0.6, 5, s * 0.45], [0.4, 6.2, s * 0.6], 0.32, { to: 0.02, sides: 4, open: true }).rod(P.dark, [0.8, 2.6, s * 0.4], [1.1, 0, s * 0.45], 0.24, { sides: 4, open: true });
    }
    b.rod(red, [-1.7, 0.7, 0], [-3.6, 0.8, 1], 0.35, { to: 0.65, sides: 5, open: true }).rod(WHITE, [-3.6, 0.8, 1], [-4.9, 1.1, 1.6], 0.65, { to: 0.05, sides: 5, open: true });
    b.ball(WHITE, 0.55, 2.7, 0, 0.55, 1, 0.5, { round: 6, rows: 3 });
  }, turn);
}

/** The hut of the vineyard: tools in winter, and in autumn a table before the door. */
function hut(b: Site, u: number, w: number): void {
  const [half, deep, eave] = [9, 14, 12.6];
  b.facing(Math.PI).block(STONE, u - half, u + half, 0.3, eave, w - deep, w).block(TRIM, u - half - 0.2, u + half + 0.2, 0.3, 1.9, w - deep - 0.2, w + 0.2, false);
  b.facing(0);
  gable(b, CLAY, { width: half * 2, depth: deep, eave, rise: 7, over: 1.8, x: -u, z: deep / 2 - w, wall: STONE, verge: CLAY_EDGE, ridge: CLAY_EDGE });
  b.facing(Math.PI, 0, 0, -w);
  b.shape(TRIM, arched(u - 3.4, 3.1, TOP, 8.4, 2.6), 0.3).shape(OAK, arched(u - 3.4, 2.4, TOP, 8.4, 2), 0.42).rect(P.dark, u - 3.5, u - 3.3, TOP, 10.3, 0.54);
  casement(b, u + 4.4, 5, 3, 4, { panes: [2, 2], shutters: GREEN, sill: TRIM, flowers: ['#cf3d34', '#e08a92'] });
  for (const turn of [Math.PI / 2, -Math.PI / 2]) b.facing(turn, turn > 0 ? half - u : -half - u, 0, deep / 2 - w).at(0, 0, 0, () => casement(b, 0, 5.6, 2.6, 3.6, { panes: [2, 2] }));
  b.facing(Math.PI);
  b.rod(STONE, [u + 5, 17, w - deep / 2 - 2.6], [u + 5, 22.4, w - deep / 2 - 2.6], 1.5, { sides: 4 }).rod(CLAY_EDGE, [u + 5, 22.4, w - deep / 2 - 2.6], [u + 5, 23.2, w - deep / 2 - 2.6], 1.9, { sides: 4 });
  // the board at the beginning of the lane
  const name = sign('vineyard', 13, 3.8, (pen) => {
    pen.ground('#5a3f2c').frame(0.4, 12.6, 0.4, 3.4, 0.22, '#d9b45e');
    pen.text('WEINGUT GOBLIN', 6.5, 1.9, 1.7, '#efd9a0', { type: 'roman', max: 11.2 });
  });
  for (const s of [-1, 1]) b.rod(P.timber, [28 + s * 5.4, TOP - 0.2, 46.4], [28 + s * 5.4, TOP + 10.4, 46.4], 0.42, { sides: 5 });
  b.board(name, OAK, 28, TOP + 6, 46.8, 0.8).at(28, TOP + 6, 46, () => b.drawn(name, 0, 0, 0), Math.PI);
}

function vineyard(): Site {
  const b = new Site();
  b.facing(0).block(LAWN, -X, X, 0, TOP, -Z, Z, false);
  b.facing(Math.PI);
  for (let i = 0; i < 10; i++) {
    const u = -63 + i * 14;
    vines(b, u, i > 6 ? -4 : -44, 43, i);
    if (i % 2 === 0) b.rod(P.leaves, [u, TOP, 47.4], [u, TOP + 2.4, 47.4], 0.3, { sides: 4, open: true }).dear(3, () => posy(b, u, TOP + 1.6, 47.4, 1.8, ROSES));
  }
  b.block(GRAVEL, 31, 68, 0.3, TOP + 0.1, -47, -10, false).block(GRAVEL, 25.4, 31, 0.3, TOP + 0.14, -47, 49.4, false);
  hut(b, 50, -30);
  for (const [u, w, high] of [[36.4, -40, 30], [65, -42, 27]]) cypress(b, u, w, high, 3.1, TOP);
  sapling(b, 62.4, TOP, -17.4, 15.6, 6.4, paint('#8c9a50', 'leaves'));

  // the table under the tree: what the work is for
  b.block(P.timber, 50, 58, 4.6, 5.1, -20.4, -16.8, false);
  for (const u of [51, 57]) b.block(P.timber, u - 0.3, u + 0.3, TOP, 4.6, -20, -17.2, false);
  b.rod(paint('#4f6b4a', 'bare'), [54.6, 5.1, -18.8], [54.6, 7.2, -18.8], 0.5, { sides: 6 }).rod(paint('#4f6b4a', 'bare'), [54.6, 7.2, -18.8], [54.6, 8.3, -18.8], 0.2, { sides: 5 });
  for (const u of [52.4, 56.6]) b.rod(paint('#a8443a', 'bare'), [u, 5.1, -18.2], [u, 6.4, -18.2], 0.12, { to: 0.45, sides: 6 });
  bench(b, 54, -22.6, { v: TOP, coat: P.timber });
  figure(b, 52.2, -21.9, { ...FOLK.grandfather, holds: undefined, sits: true }, 0.2, TOP + 3.1);
  figure(b, 43, -14.6, { top: '#efe0c0', bottom: '#6a5f50', hair: 'brown', hat: { kind: 'brim', colour: '#d3b978' } }, 0.9, TOP);
  for (const [u, w] of [[35, -32], [37.4, -29], [34, -27.6]]) barrel(b, u, w, { r: 2.1, high: 5, v: TOP });

  // the cart, with a tub full to the brim
  b.at(28.2, TOP, 2, () => {
    b.block(P.timber, -2.6, 2.6, 2.6, 3.2, -5, 5, false);
    for (const s of [-1, 1]) b.rod(OAK, [s * 3.2, 2.2, -0.6], [s * 2.7, 2.2, -0.6], 2.2, { sides: 10 }).rod(OAK, [s * 1.2, 2.9, 4.6], [s * 1.4, 0.4, 9.6], 0.3, { sides: 4 });
    b.rod(WICKER, [0, 3.2, -1.6], [0, 7, -1.6], 2.3, { to: 2.8, sides: 10, open: true, casts: true }).ball(GRAPES, 0, 6.8, -1.6, 2.7, 1, 2.7, { round: 9, rows: 4, rough: 0.14 });
  });
  const picker = { bottom: '#5f7080', hair: 'brown', skirt: true, hat: { kind: 'brim', colour: '#dcbf7c' } } as const;
  figure(b, -10.4, 29, { ...picker, top: '#c9687a', holds: 'bag', held: '#c39a5c' }, Math.PI / 2, TOP);
  for (const [u, w] of [[-13.6, 25.4], [-14.6, 34]]) b.block(P.crate, u - 1.6, u + 1.6, TOP, TOP + 1.9, w - 2.4, w + 2.4, false).ball(GRAPES, u, TOP + 1.9, w, 1.3, 0.8, 2.1, { round: 8, rows: 4, rough: 0.16 });
  // somebody carries the harvest out on their back
  figure(b, 14.6, 33, { top: '#8aa3ae', bottom: '#6a5f50', hair: 'black', walks: true, hat: { kind: 'cap', colour: '#7a6a52' } }, 0.2, TOP);
  b.at(14.6, TOP, 33, () => b.rod(WICKER, [0, 4.6, -2], [0, 10.4, -2.6], 0.9, { to: 1.7, sides: 8, open: true }).ball(GRAPES, 0, 10.4, -2.6, 1.6, 0.7, 1.6, { round: 7, rows: 3, rough: 0.14 }), 0.2);
  fox(b, -54, 38.6, 0.15);
  b.facing(0);
  return b;
}

// ---------------------------------------------------------------------------
// Cows

interface Cow {
  /** What she is doing. */
  does?: 'stands' | 'grazes' | 'lies';
  coat?: string;
  /** Against a grown one. */
  k?: number;
  /** The one that goes in front when the herd comes down from the mountains wears flowers and the largest bell. */
  leads?: boolean;
}

/** A cow of the brown and white kind, looking to the right at turn 0. */
function cow(b: Site, u: number, w: number, turn: number, { does = 'stands', coat: colour = '#a8643c', k = 1, leads }: Cow = {}): void {
  const [coat, pink, horn] = [paint(colour, 'plain', 0.7), paint('#dfae9c', 'bare'), paint('#ddd0ae', 'bare')];
  const down = does === 'lies' ? 3.7 : 0;
  b.at(u, TOP - 0.1, w, () => {
    // how far along, half the width, and between which heights
    const rings: [number, number, number, number][] = [[-6.8, 0.4, 8.1, 7], [-6.4, 1.7, 9, 5], [-4.3, 2.3, 9.2, 4.2], [-0.5, 2.6, 8.8, 3.7], [3, 2.2, 9.3, 4], [5.4, 1.5, 9.5, 5], [6.3, 0.3, 8.6, 6.8]];
    const soft = (x: number): number => Math.sign(x) * Math.abs(x) ** 0.8;
    b.skin(coat, rings.length - 1, 9, (i, n) => {
      const [x, half, top, foot] = rings[n];
      const a = ((i % 9) / 9) * Math.PI * 2;
      return [x * k, ((top + foot) / 2 + (soft(Math.cos(a)) * (top - foot)) / 2 - down) * k, soft(Math.sin(a)) * half * k];
    });
    // white across the shoulders, under the belly and in one place on the flank
    b.ball(WHITE, -1.8 * k, (6.4 - down) * k, 0, 3.4 * k, 2.9 * k, 3 * k, { round: 9, rows: 4 }).ball(WHITE, 3.9 * k, (6.6 - down) * k, 0, 1.7 * k, 3 * k, 2.36 * k, { round: 9, rows: 4 });
    if (does === 'lies') {
      for (const [x, z, long] of [[-3.6, 2.2, 2.4], [3.6, 1.6, 2.2], [3.8, -1.7, 2.2]]) b.ball(coat, x * k, 0.7 * k, z * k, long * k, 0.8 * k, 0.8 * k, { round: 6, rows: 3 });
    } else {
      for (const [x, z, step] of [[-5.2, 1.3, -0.5], [-4.8, -1.3, 0.5], [4, 1.2, 0.5], [3.6, -1.2, -0.4]]) {
        b.rod(coat, [x * k, 5.4 * k, z * k], [(x + step * 0.5) * k, 2.7 * k, z * k], 1.05 * k, { to: 0.55 * k, sides: 5, open: true });
        b.rod(WHITE, [(x + step * 0.5) * k, 2.8 * k, z * k], [(x + step) * k, 0, z * k], 0.55 * k, { to: 0.45 * k, sides: 5, open: true });
      }
      if (k > 0.8) b.ball(pink, -3.4, 3.9, 0, 1.4, 0.95, 1.1, { round: 7, rows: 3 });
    }
    b.rod(coat, [-6.5 * k, (8.6 - down) * k, 0], [-7.3 * k, (4.4 - down * 0.8) * k, 0], 0.24 * k, { sides: 3, open: true }).ball(WHITE, -7.4 * k, (3.8 - down * 0.8) * k, 0, 0.45 * k, 1 * k, 0.45 * k, { round: 5, rows: 3 });

    const [hx, hy, tilt] = does === 'grazes' ? [8.9, 3.6, -1.1] : [8.2, 10.6 - down, does === 'lies' ? 0 : -0.15];
    b.rod(coat, [4.7 * k, (7.6 - down) * k, 0], [hx * k, hy * k, 0], 1.7 * k, { to: 0.95 * k, sides: 7, open: true });
    b.at(hx * k, hy * k, 0, () => {
      b.ball(coat, 0, 0.2 * k, 0, 1.05 * k, 1 * k, 1 * k, { round: 7, rows: 4 }).rod(WHITE, [0, 0.15 * k, 0.1 * k], [0, -0.3 * k, 3 * k], 1 * k, { to: 0.66 * k, sides: 7, open: true }).ball(pink, 0, -0.32 * k, 3 * k, 0.74 * k, 0.62 * k, 0.6 * k, { round: 7, rows: 4 });
      for (const s of [-1, 1]) {
        b.ball(coat, s * 1.5 * k, 0.35 * k, -0.2 * k, 0.85 * k, 0.42 * k, 0.3 * k, { round: 5, rows: 3 });
        b.at(s * 0.86 * k, 0.3 * k, 1.1 * k, () => b.disc(P.dark, 0, 0, 0.24 * k, 0.08, 6), (s * Math.PI) / 2);
        if (k > 0.8) b.rod(horn, [s * 0.6, 0.9, 0], [s * 1.5, 1.6, 0.1], 0.26, { to: 0.2, sides: 4, open: true }).rod(horn, [s * 1.5, 1.6, 0.1], [s * 1.5, 2.6, 0.4], 0.2, { to: 0.03, sides: 4, open: true });
      }
      if (leads) for (let i = 0; i < 5; i++) b.ball(paint(['#cf3d34', '#e2b83a', '#efe6d2', '#d9687a', '#8d7bb5'][i], 'bare'), (i - 2) * 0.62, 1.7 - Math.abs(i - 2) * 0.24, 0.3, 0.52, 0.52, 0.52, { round: 6, rows: 3 });
    }, Math.PI / 2, tilt);
    if (leads) b.rod(paint('#b0382a'), [6.3, 7.8, 0], [6.9, 7.2, 0], 1.75, { to: 1.7, sides: 8 }).rod(GILT, [7.4, 6.9, 0], [7.4, 4.9, 0], 0.55, { to: 1, sides: 7 });
  }, turn);
}

/** Split rails on posts from one point to another. */
function rails(b: Site, [u0, w0]: readonly [number, number], [u1, w1]: readonly [number, number]): void {
  const count = Math.round(Math.hypot(u1 - u0, w1 - w0) / 13.4);
  const at = (i: number, v: number): Spot => [u0 + ((u1 - u0) * i) / count, v, w0 + ((w1 - w0) * i) / count];
  for (let i = 0; i < count; i++) {
    b.rod(P.timber, at(i, 0.3), at(i, TOP + 7.2), 0.5, { sides: 5 });
    for (const v of [3, 6]) b.rod(P.timber, at(i, TOP + v + (i % 2) * 0.24), at(i + 1, TOP + v + ((i + 1) % 2) * 0.24), 0.32, { sides: 4, open: true });
  }
}

/** Hay rolled up, its ends to the left and to the right at turn 0. */
function bale(b: Site, u: number, w: number, turn: number): void {
  const [straw, dark] = [paint('#d2b46a', 'boards'), paint('#b8984f', 'plain', 0.6)];
  b.at(u, TOP, w, () => {
    b.rod(straw, [-4, 4.7, 0], [4, 4.7, 0], 4.9, { sides: 14, casts: true });
    for (const turnTo of [-Math.PI / 2, Math.PI / 2]) b.at(0, 4.7, 0, () => {
      for (const [r, coat] of [[4, dark], [3.4, straw], [2.3, dark], [1.7, straw]] as const) b.disc(coat, 0, 0, r, 4.1 + (4.9 - r) * 0.05, 12);
    }, turnTo);
  }, turn);
}

function pasture(): Site {
  const b = new Site();
  b.facing(0).block(paint('#9aae66', 'lawn'), -X, X, 0, TOP, -Z, Z, false);
  b.facing(Math.PI);
  const [x, z] = [67.4, 47.4];
  rails(b, [x, z], [x, -z]);
  rails(b, [x, -z], [-x, -z]);
  rails(b, [-x, -z], [-x, z]);
  rails(b, [-x, z], [14, z]);
  rails(b, [38, z], [x, z]);
  b.rod(P.timber, [x, 0.3, z], [x, TOP + 7.2, z], 0.5, { sides: 5 });
  // the gate stands a little open, as always
  b.block(paint('#b7a26f', 'ground'), 15, 37, 0.3, TOP + 0.08, 38, Z - 0.2, false);
  for (const u of [14, 38]) b.rod(OAK, [u, 0.3, z], [u, TOP + 9, z], 0.9, { sides: 6 });
  b.at(14.8, TOP, z, () => {
    for (const v of [1, 3, 5, 7]) b.block(P.timber, 0.4, 22, v, v + 0.8, -0.25, 0.25, false);
    for (const u of [0.4, 21.2]) b.block(P.timber, u, u + 0.9, 0.7, 8.2, -0.4, 0.4, false);
    for (const w of [-0.38, 0.38]) b.at(0, 0, w, () => b.shape(P.timber, w > 0 ? [[1.3, 1], [2.4, 1], [21.2, 7.4], [20.4, 7.8]] : [[-2.4, 1], [-1.3, 1], [-20.4, 7.8], [-21.2, 7.4]], 0), w > 0 ? 0 : Math.PI);
  }, 0.42);

  cow(b, -26, 20, 0.2, { does: 'grazes' });
  cow(b, 2, 30, 2.7, { leads: true, coat: '#9c5a36' });
  cow(b, -52, 4, -0.7, { does: 'grazes', coat: '#b3713f' });
  cow(b, 24, 4, -2.5, { coat: '#a8643c' });
  cow(b, 13, 15.6, -2.4, { k: 0.62, coat: '#bb7a48' });
  cow(b, -36, -21, 0.4, { does: 'lies', coat: '#9c5a36' });
  cow(b, -14, -33, 2.9, { does: 'lies', coat: '#b3713f' });
  b.at(-52, TOP - 0.1, 4, () => sparrow(b, -1.6, 0, 0.6, 9, P.dark), -0.7);

  sapling(b, -46, TOP, -32, 24, 11, paint('#7c9049', 'leaves'));
  b.rod(P.brown, [-46, TOP, -32], [-46, TOP + 6, -32], 2, { to: 1.2, sides: 7, open: true });

  // a trunk hollowed out, and a spring that never stops
  const water = paint('#9fb8b3', 'bare');
  b.at(50, TOP, 22, () => {
    b.block(OAK, -7.4, 7.4, 0, 3.6, -2, 2).block(water, -6.6, 6.6, 3.5, 3.72, -1.3, 1.3, false);
    b.block(OAK, 7.4, 9.2, 0, 8, -0.9, 0.9, false).rod(P.iron, [7.6, 6.6, 0], [5.2, 6.3, 0], 0.3, { sides: 5 }).rod(water, [5.2, 6.3, 0], [4.8, 3.6, 0], 0.2, { sides: 4, open: true });
    b.block(paint('#a08e6a', 'ground'), -9, 6, 0, 0.1, 2, 5, false);
  }, -0.5);

  for (const [u, w, turn] of [[44, -30, 0.25], [54.6, -26.6, 0.4], [51, -38.6, -0.2]]) bale(b, u, w, turn);
  figure(b, 44.4, -30, { ...FOLK.girl, hair: 'brown', top: '#d9a13a', bottom: '#5f7080', skirt: false, sits: true }, 0.25, TOP + 9.5);
  figure(b, 40.4, 41.4, { ...FOLK.farmer, holds: 'stick' }, -0.6, TOP);
  dog(b, 35, 36.4, '#4a4440', -1.1, TOP);
  for (const [u, w] of [[46, 43], [48.8, 43.6]]) churn(b, u, w, TOP);

  // the mole does not care whose meadow it is
  const earth = paint('#8a6a48', 'ground');
  for (const [u, w, r] of [[-8, 4, 2.2], [-13.4, 7.4, 1.7], [-4, -2.4, 1.8]]) b.rod(earth, [u, TOP - 0.1, w], [u, TOP + r * 0.62, w], r, { to: r * 0.35, sides: 8 });
  b.ball(P.dark, -8, TOP + 1.7, 4, 0.62, 0.8, 0.62, { round: 6, rows: 4 }).ball(paint('#dfae9c', 'bare'), -8, TOP + 2.1, 4.6, 0.2, 0.18, 0.2, { round: 5, rows: 3 });

  wildflowers(b, Array.from({ length: 38 }, (_, i) => [-62 + ((i * 37.7) % 124), -43 + ((i * 23.3) % 85)]), TOP);
  for (const [u, w, size] of [[-63, -20, 3.4], [-60, -42, 3], [-25, -44, 3.2], [17, -44.4, 2.8], [64, 0, 3]]) bush(b, u, TOP + 0.2, w, size);
  b.facing(0);
  return b;
}

export const EUROPE_FIELDS: Kinds = { 'vineyard-west': { '': vineyard }, 'pasture-west': { '': pasture } };
