import { type Paint, paint } from '../../drawing/ink';
import { CAST_IRON, GREEN, OAK, PAINTED, type Point, SETTS, TRIM, lathe, sign } from '../kit/europe';
import { apron, streetLamp } from '../kit/europe-yard';
import { P, bicycle, easel, posy, slack } from '../kit/parts';
import { FOLK, type Figure, dog, figure } from '../kit/people';
import { type Kinds, Site, type Spot } from '../kit/site';

/** The market on Saturdays: five stalls round three sides of the square, and the flowers in the middle. u goes to the right, w to the viewer. */

type Goods = (b: Site) => void;

const WICKER = paint('#c39a5c', 'boards');

/** Canvas in stripes over two slopes, with a hem that hangs from both eaves. */
function canopy(b: Site, half: number, colours: readonly [string, string], [back, ridge, front]: Spot, eave: number, top: number): void {
  const count = Math.round((half * 2) / 2.5);
  const each = (half * 2) / count;
  for (let i = 0; i < count; i++) {
    const coat = paint(colours[i % 2], 'plain', 0.6);
    const [a, c] = [-half + i * each, -half + (i + 1) * each];
    b.facet(coat, [[a, eave, front], [c, eave, front], [c, top, ridge], [a, top, ridge]]).facet(coat, [[c, eave, back], [a, eave, back], [a, top, ridge], [c, top, ridge]]);
    const hem: Point[] = [[a, eave], [a, eave - 1.2], [(a + c) / 2, eave - 2], [c, eave - 1.2], [c, eave]];
    for (const w of [front, back]) b.shape(coat, hem, w).at(0, 0, w, () => b.shape(coat, hem.map(([u, v]): Point => [-u, v]).reverse(), 0), Math.PI);
  }
  const shade = paint(colours[1], 'plain', 0.6);
  b.facet(shade, [[half, eave - 0.1, front], [-half, eave - 0.1, front], [-half, top - 0.1, ridge], [half, top - 0.1, ridge]], false).facet(shade, [[-half, eave - 0.1, back], [half, eave - 0.1, back], [half, top - 0.1, ridge], [-half, top - 0.1, ridge]], false);
}

/** One stall: whoever sells stands behind the counter, and whoever buys comes to w = 9. */
function stall(b: Site, u: number, w: number, turn: number, colours: readonly [string, string], cloth: string, goods: Goods): void {
  b.at(u, 0.5, w, () => {
    const half = 11.4;
    for (const s of [-1, 1]) {
      for (const z of [-5.2, 4]) b.block(P.timber, s * (half - 0.6) - 0.3, s * (half - 0.6) + 0.3, 0, 15, z - 0.3, z + 0.3, false);
      b.block(P.timber, s * (half - 0.6) - 0.25, s * (half - 0.6) + 0.25, 13.6, 14.2, -5.2, 4, false);
    }
    b.block(paint(cloth, 'plain', 0.7), -half + 1.2, half - 1.2, 0, 4.4, -0.4, 5.6).block(P.timber, -half + 1, half - 1, 4.4, 4.8, -0.6, 5.8, false);
    canopy(b, half, colours, [-6.2, -0.8, 5], 14.6, 19.4);
    goods(b);
  }, turn);
}

const fruit = (colour: string): Paint => paint(colour, 'bare');

/** A long tray leaning towards the buyer, with a heap of something in each part of it and a card that says what it costs. */
function tray(b: Site, half: number, v: number, w: number, heaps: readonly Paint[]): void {
  const each = (half * 2) / heaps.length;
  b.at(0, v, w, () => {
    b.block(P.box, -half, half, -0.4, 1.1, -1.6, 1.6, false);
    heaps.forEach((what, i) => {
      const u = -half + (i + 0.5) * each;
      b.ball(what, u, 1.1, 0, each * 0.44, 0.95, 1.35, { round: 8, rows: 3, rough: 0.16 }).rect(PAINTED, u - 0.6, u + 0.6, 1.7, 2.6, -1.3);
      if (i) b.block(P.timber, u - each / 2 - 0.15, u - each / 2 + 0.15, 0.9, 1.35, -1.7, 1.7, false);
    });
  }, 0, 0.3);
}

const vegetables: Goods = (b) => {
  b.block(P.timber, -10, 10, 4.8, 6, 0, 3, false);
  tray(b, 9.8, 5.4, 5.4, [fruit('#cf3d34'), paint('#8fa84e', 'leaves'), fruit('#dd8a3a'), fruit('#6d4a70'), fruit('#e6c53e'), fruit('#c9d08a')]);
  tray(b, 9.8, 6.4, 1.6, [paint('#a5c060', 'leaves'), fruit('#c2483a'), fruit('#efe0c4'), fruit('#8f3a52'), paint('#7f9a48', 'leaves')]);
  // pumpkins, which are too heavy for any table
  for (const [u, w, r] of [[-9.4, 8.4, 1.8], [-6, 7.9, 1.4]]) b.ball(fruit('#dd8a3a'), u, r * 0.7, w, r, r * 0.75, r, { round: 8, rows: 3, rough: 0.06 }).rod(P.leaves, [u, r * 1.3, w], [u + 0.2, r * 1.9, w], 0.2, { sides: 3, open: true });
};

const cheeses: Goods = (b) => {
  const [wax, rind, white] = [paint('#e2b041', 'plain', 0.6), paint('#c9843c', 'plain', 0.6), paint('#efe6d2', 'plain', 0.6)];
  const wheel = (coat: Paint, u: number, v: number, w: number, r: number, high: number): void => void b.rod(coat, [u, v, w], [u, v + high, w], r, { sides: 9 });
  for (const [u, count, coat] of [[-8, 3, wax], [-3, 2, rind], [6.6, 3, rind]] as const) for (let i = 0; i < count; i++) wheel(coat, u + (i % 2) * 0.3, 4.8 + i * 1.45, 1.6, 2.1, 1.4);
  for (const u of [-9, -6.8, -4.6]) wheel(u === -6.8 ? rind : white, u, 4.8, 4.7, 0.95, 0.9);
  // one that has been cut, because everybody wants to taste
  b.at(1.8, 4.8, 2.6, () => {
    for (const k of [0, 1]) b.at(k * 2.6, 0, k * 1.6, () => b.prism(wax, [[-1.9, 0], [1.9, 0], [1.9, 1.5], [-1.9, 0.9]], -0.9, 0.9, false).disc(P.timber, 0.8, 0.7, 0.26, 0.95, 6).disc(P.timber, -0.5, 0.4, 0.18, 0.95, 6), k * 0.5);
  });
  for (const [u, w] of [[7, 4.8], [8.8, 4.6]]) b.rod(P.pot, [u, 4.8, w], [u, 6.4, w], 0.75, { sides: 7 }).rod(PAINTED, [u, 6.4, w], [u, 6.7, w], 0.85, { sides: 7 });
};

const loaves: Goods = (b) => {
  const [crust, pale, dark] = [paint('#c98a48', 'plain', 0.7), paint('#dcae6c', 'plain', 0.7), paint('#8f5d38', 'plain', 0.7)];
  for (const [i, u] of [-8.6, -5.4, -2.2].entries()) b.ball([crust, dark, crust][i], u, 5.5, 4, 1.45, 0.95, 1.2, { round: 8, rows: 4 }).rect(PAINTED, u - 0.4, u + 0.4, 5, 5.7, 5.9);
  for (const u of [-7, -3.8]) b.ball(pale, u, 5.6, 1.4, 1.5, 1, 1.2, { round: 8, rows: 4 });
  for (const [u, coat] of [[2, WICKER], [7, WICKER]] as const) b.rod(coat, [u, 4.8, 3.4], [u, 6.4, 3.4], 1.7, { to: 2.1, sides: 9 });
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047;
    b.rod(i % 2 ? crust : pale, [2 + 0.7 * Math.cos(a), 5.6, 3.4 + 0.7 * Math.sin(a)], [2 + 1.7 * Math.cos(a), 11, 3.4 + 1.5 * Math.sin(a)], 0.42, { to: 0.3, sides: 5 });
  }
  b.ball(pale, 7, 6.5, 3.4, 1.8, 0.9, 1.8, { round: 9, rows: 4, rough: 0.16 });
};

const fishes: Goods = (b) => {
  b.at(0, 5.2, 3, () => {
    b.block(P.alu, -9.4, 9.4, -0.4, 0.8, -2.6, 2.8, false).ball(paint('#dfe7e4', 'bare'), 0, 0.7, 0.1, 9, 0.5, 2.4, { round: 16, rows: 4, rough: 0.05 });
    for (let i = 0; i < 9; i++) {
      const [u, w] = [-7.6 + i * 1.9, (i % 2) * 1.1 - 0.5];
      const coat = fruit(['#9fb0b8', '#8d9ea8', '#d08a78'][i % 3]);
      b.at(u, 1.35, w, () => {
        b.ball(coat, 0, 0, 0, 1.4, 0.35, 0.6, { round: 6, rows: 3 });
        for (const tail of [[[-1.2, 0, 0], [-2.1, 0.1, 0.6], [-2.1, 0.1, -0.6]]] as Spot[][]) b.facet(coat, tail).facet(coat, [...tail].reverse());
      }, 1.2 + (i % 3) * 0.2);
    }
  }, 0, 0.25);
};

const pottery: Goods = (b) => {
  const [glaze, blue, clay] = [paint('#efe6d2', 'plain', 0.6), paint('#54749a', 'plain', 0.6), paint('#b9694a', 'plain', 0.6)];
  b.block(P.timber, -9, 9, 7.6, 8, -0.2, 0.8, false);
  for (const u of [-8.6, 0, 8.6]) b.block(P.timber, u - 0.3, u + 0.3, 4.8, 7.6, 0, 0.6, false);
  for (let i = 0; i < 6; i++) b.at(-7.5 + i * 3, 8, 0.4, () => b.disc(i % 2 ? blue : glaze, 0, 1.4, 1.35, 0.1, 10).disc(i % 2 ? glaze : blue, 0, 1.4, 0.7, 0.18, 8), 0, 0.12);
  for (const [i, u] of [-8, -4.6, 0.4, 4.4, 7.8].entries()) lathe(b, [blue, clay, glaze, clay, blue][i], i % 2 ? [[0.7, 4.8], [1.5, 6.2], [0.4, 5.4]] : [[0.8, 4.8], [1.25, 6], [0.6, 7.4], [0.8, 8], [0.01, 7.6]], u, 3.6 + (i % 3) * 0.6, 8);
};

/** Buckets of flowers under a large umbrella. */
function flowers(b: Site, u: number, w: number): void {
  b.at(u, 0.5, w, () => {
    b.rod(P.timber, [0, 0, 0], [0, 1.6, 0], 5.4, { sides: 12 }).rod(P.timber, [0, 1.6, 0], [0, 4, 0], 2.8, { sides: 10 }).rod(P.timber, [0, 4, 0], [0, 19, 0], 0.35, { sides: 6 });
    const bucket = (r: number, v: number, a: number, colours: readonly string[]): void => {
      const [x, z] = [r * Math.sin(a), r * Math.cos(a)];
      b.rod(P.steel, [x, v, z], [x, v + 2.4, z], 0.95, { to: 1.2, sides: 7, open: true });
      posy(b, x, v + 2.2, z, 1.75, colours);
    };
    const bunches = [['#cf3d34'], ['#efe6d2', '#e2b83a'], ['#d9687a', '#efc4bd'], ['#e2b83a'], ['#8d7bb5', '#b7a6d2'], ['#e08a4a', '#cf3d34'], ['#c9687a', '#efe6d2']];
    bunches.forEach((colours, i) => bucket(4.1, 1.6, (i * Math.PI * 2) / bunches.length, colours));
    for (let i = 0; i < 3; i++) bucket(1.5, 4, 0.5 + i * 2.094, bunches[(i * 3 + 4) % 7]);
    // the umbrella, in eight pieces of two colours
    const at = (i: number, r: number, v: number): Spot => [r * Math.sin((i * Math.PI) / 4), v, r * Math.cos((i * Math.PI) / 4)];
    for (let i = 0; i < 8; i++) {
      const coat = paint(i % 2 ? '#efe6d2' : '#5c8a6a', 'plain', 0.6);
      const piece = [at(i, 7.6, 14.4), at(i + 1, 7.6, 14.4), at(0, 0, 18.4)];
      b.facet(coat, piece).facet(coat, [...piece].reverse(), false);
      const hem = [at(i, 7.6, 13.2), at(i + 1, 7.6, 13.2), at(i + 1, 7.6, 14.4), at(i, 7.6, 14.4)];
      b.facet(coat, hem, false).facet(coat, [...hem].reverse(), false);
    }
  });
}

/** Somebody who plays, with a hat on the ground before them. */
function musician(b: Site, u: number, w: number, turn: number): void {
  figure(b, u, w, { top: '#7a5a44', bottom: '#4b5866', hair: 'grey', hat: { kind: 'cap', colour: '#5f6b4c' } }, turn, 0.5);
  b.at(u, 0.5, w, () => {
    const [red, folds] = [paint('#b0382a', 'bare'), paint('#efe6d2', 'ribs')];
    b.block(red, -2, -1.1, 5.4, 8.6, 1.1, 2.4, false).block(folds, -1.1, 1.1, 5.6, 8.4, 1.2, 2.3, false).block(red, 1.1, 2, 5.4, 8.6, 1.1, 2.4, false);
    b.rod(P.dark, [0.4, 0, 6], [0.4, 0.2, 6], 1.5, { sides: 9 }).rod(P.dark, [0.4, 0.2, 6], [0.4, 0.9, 6], 0.8, { sides: 8 });
  }, turn);
}

/** Small flags of all colours on a line from one lamp to the other. */
function bunting(b: Site, [u0, u1]: Point, v: number, w: number, sag: number): void {
  slack(b, [u0, v, w], [u1, v, w], sag, 0.14);
  const count = 22;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    // the line is drawn in five straight lengths
    const [k, rest] = [Math.floor(t * 5), (t * 5) % 1];
    const drop = (x: number): number => sag * 4 * x * (1 - x);
    const high = v - drop(k / 5) * (1 - rest) - drop((k + 1) / 5) * rest;
    const u = u0 + (u1 - u0) * t;
    const coat = paint(['#c4483a', '#efe0c0', '#5c8a6a', '#e0b040', '#54749a'][i % 5], 'plain', 0.6);
    b.at(u, high, w, () => b.shape(coat, [[-1.2, 0], [0, -2.6], [1.2, 0]], 0).at(0, 0, 0, () => b.shape(coat, [[-1.2, 0], [0, -2.6], [1.2, 0]], 0), Math.PI));
  }
}

function market(): Site {
  const b = new Site();
  const [X, Z] = [48, 30];
  b.facing(Math.PI).block(SETTS, -X, X, 0, 0.5, -Z, Z, false);
  for (const s of [-1, 1]) b.block(TRIM, -X + 2, X - 2, 0.4, 0.62, s * 28 - 0.6, s * 28 + 0.6, false).block(TRIM, s * 46 - 0.6, s * 46 + 0.6, 0.4, 0.6, -27.4, 27.4, false);

  stall(b, -24.6, -20, 0, ['#4f8a62', '#f0e6cf'], '#8aa06a', vegetables);
  stall(b, 0, -20, 0, ['#dba63c', '#f0e6cf'], '#efe0c0', cheeses);
  stall(b, 24.6, -20, 0, ['#c4483a', '#f0e6cf'], '#e9dcc0', loaves);
  stall(b, -39, 6, Math.PI / 2, ['#54749a', '#f0e6cf'], '#c9d4d2', fishes);
  stall(b, 39, 6, -Math.PI / 2, ['#d98a5a', '#f0e6cf'], '#b9694a', pottery);
  flowers(b, 1, 8);

  const seller = (look: Figure, u: number, w: number, turn: number, coat: Paint): void => {
    figure(b, u, w, look, turn, 0.5);
    apron(b, u, w, turn, coat);
  };
  seller({ top: '#c9b48a', bottom: '#5b6b7c', hair: 'brown', hat: { kind: 'cap', colour: '#7a6a52' } }, -21, -22.6, 0.2, GREEN);
  seller({ top: '#d9c7a8', bottom: '#6d6258', hair: 'brown', hat: { kind: 'cap', colour: '#efe6d2' }, skirt: true }, 4, -22.6, -0.2, PAINTED);
  seller({ top: '#efe6d2', bottom: '#7a6a55', hair: 'black', tall: 1.05 }, -42, 9, Math.PI / 2, paint('#46688a'));
  seller({ top: '#b7708a', bottom: '#5f7a5a', hair: 'grey', hat: { kind: 'brim', colour: '#dcbf7c' }, skirt: true }, 9.6, 5, 1.1, GREEN);

  figure(b, -26, -10.4, { ...FOLK.mother, hair: 'brown', held: '#c39a5c' }, 2.9, 0.5);
  figure(b, -30.2, -9.6, { ...FOLK.girl, hair: 'brown' }, -2.6, 0.5);
  figure(b, 21, -10.6, FOLK.grandmother, -2.9, 0.5);
  figure(b, 29.4, 9.6, { ...FOLK.traveller, holds: 'bag', held: '#5f7a5a' }, 1.4, 0.5);
  musician(b, -16.4, 17, 0.5);
  figure(b, -8.6, 23, { ...FOLK.boy, hair: 'brown' }, -2.2, 0.5);
  dog(b, -20.4, 15, '#9a7048', 0.9, 0.5);

  for (const s of [-1, 1]) streetLamp(b, s * 43, 25.6, 25);
  bunting(b, [-43, 43], 21.6, 25.6, 3.4);
  easel(b, sign('market-day', 5.4, 5.6, (pen) => {
    pen.ground('#39433e').frame(0.2, 5.2, 0.2, 5.4, 0.3, '#a5794a');
    pen.text('MARKET', 2.7, 4.3, 1.1, '#efe6d2', { type: 'roman', max: 4.3 }).text('Saturdays', 2.7, 2.9, 1.2, '#e6c46a', { type: 'script', max: 4.3 }).text('8 – 1', 2.7, 1.4, 1.2, '#efe6d2', { type: 'roman', max: 4 });
  }, 16), 24, 23.4, OAK);
  b.at(-40.4, 0.1, 21, () => bicycle(b, 0, 0, '#5c8a6a', 0), 1.2);
  // what came full and goes home empty
  for (const [u, v, w, turn] of [[-10.6, 0.5, -27.4, 0], [-11.4, 3, -27.2, 0.1], [14.4, 0.5, -27.4, 0], [33.4, 0.5, -26.6, 0.1]]) b.at(u, v, w, () => b.block(P.box, -2, 2, 0, 2.4, -1.4, 1.4, false).rect(P.brown, -1.7, 1.7, 0.7, 0.95, 1.5).rect(P.brown, -1.7, 1.7, 1.5, 1.75, 1.5), turn);
  b.rod(CAST_IRON, [12.4, 0.5, -10.6], [12.4, 0.66, -10.6], 1.7, { sides: 12 });
  b.facing(0);
  return b;
}

export const EUROPE_MARKET: Kinds = { 'market-west': { '': market } };
