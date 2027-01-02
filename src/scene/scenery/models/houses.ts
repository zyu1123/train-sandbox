import { type Paint, homely, paint } from '../../drawing/ink';
import { car, carport, fruitTree, gas, kitchenGarden, path, steps, stoneLantern, yard } from '../kit/garden';
import { Site, type Spot, choose, pick } from '../kit/site';
import { P, aerial, airCon, balcony, bars, bedding, bicycle, bush, gable, guard, hip, hippedGable, pent, pine, posy, potted, powerPole, sapling, sash, washing } from '../kit/parts';
import { type Drawing, drawing } from '../kit/sheet';
import { TOWN } from '../kit/town';

/**
 * Houses on plots of 52 by 42, with what grows, hangs and stands about them.
 * Each can be had in a `second` set of colours, so that two of a kind in one
 * street do not look like twins; the roof keeps its colour.
 */

/** Colours of roofs: glazed tiles and slates of a blue grey, brown tiles, red tiles and iron, dark slates. */
const [BLUE, BROWN, RED, DARK] = ['#5f707d', '#84604a', '#9c5140', '#55585a'];

const PAPER = paint('#ead9ae', 'window');
const LAMPLIT = paint('#dcc084', 'window');

const front = (b: Site, z: number): Site => b.facing(Math.PI, 0, 0, z);
/** The side to the left (-1) or right (1) of somebody in front of the house, its foot at x (as the house has it) and z. */
const flank = (b: Site, s: number, u: number, z: number): Site => b.facing((-s * Math.PI) / 2, -u, 0, z);

/** A front door: panelled, or the sliding lattice of an older house. */
function door(b: Site, u: number, w: number, kind: 'panel' | 'lattice', coat: Paint, v = 1.2): void {
  if (kind === 'panel') {
    b.rect(P.white, u - 3.9, u + 3.9, v, v + 14.2, w).rect(coat, u - 3.4, u + 3.4, v, v + 13.7, w + 0.15);
    b.rect(P.glass, u - 1.9, u - 1, v + 3, v + 12, w + 0.3).rect(P.steel, u + 2.1, u + 2.6, v + 5.2, v + 8.4, w + 0.3);
    return;
  }
  b.rect(coat, u - 6, u + 6, v, v + 13.6, w).rect(PAPER, u - 5.3, u - 0.3, v + 2.6, v + 12.8, w + 0.15).rect(PAPER, u + 0.3, u + 5.3, v + 2.6, v + 12.8, w + 0.15);
  bars(b, coat, u - 5.3, u + 5.3, v + 2.6, v + 12.8, w + 0.3, 12, 0.24);
}

/** The box beside a window into which the wooden shutters are pushed by day. */
const shutterBox = (b: Site, u: number, v: number, high: number, wide = 4.6): Site =>
  b.block(paint('#97724e', 'ribs'), u - wide / 2, u + wide / 2, v - 0.8, v + high + 0.8, 0, 0.9, false);

/** Iron bars before a small window. */
function grille(b: Site, u: number, v: number, wide: number, high: number, coat = P.iron): void {
  sash(b, u, v, wide, high, { frame: P.bronze, glass: P.curtain });
  guard(b, coat, u - wide / 2, u + wide / 2, v - 0.3, v + high + 0.3, 0.9, Math.round(wide / 1.1));
}

/** A roof round the ground floor, on which the walls of the upper one stand. */
function skirt(b: Site, tiles: Paint, outer: readonly [w: number, d: number], inner: readonly [w: number, d: number], eave: number, rise: number, z: number, verge: Paint): void {
  const [X, Z, x, y] = [outer[0] / 2, outer[1] / 2, inner[0] / 2, inner[1] / 2];
  for (const s of [1, -1]) {
    const at = (px: number, v: number, pz: number): Spot => [s * px, v, z + s * pz];
    b.facet(tiles, [at(-X, eave, Z), at(X, eave, Z), at(x, eave + rise, y), at(-x, eave + rise, y)]).facet(tiles, [at(X, eave, Z), at(X, eave, -Z), at(x, eave + rise, -y), at(x, eave + rise, y)]);
    b.facet(verge, [at(-X, eave - 0.9, Z), at(X, eave - 0.9, Z), at(X, eave, Z), at(-X, eave, Z)]).facet(verge, [at(X, eave - 0.9, Z), at(X, eave - 0.9, -Z), at(X, eave, -Z), at(X, eave, Z)]);
    for (const side of [1, -1]) b.rod(tiles, at(X - 0.2, eave + 0.1, side * (Z - 0.2)), at(x, eave + rise, side * y), 0.8, { sides: 5, casts: true });
  }
  b.facet(verge, [[-X, eave - 0.9, z - Z], [X, eave - 0.9, z - Z], [X, eave - 0.9, z + Z], [-X, eave - 0.9, z + Z]]);
}

/** Gutters are white, and so are the pipes down the corners. */
const downpipe = (b: Site, u: number, v0: number, v1: number): Site => b.block(P.white, u - 0.4, u + 0.4, v0, v1, 0, 0.7);

// ---------------------------------------------------------------------------
// Two storeys

/** The house of a family that has been here for long: roofs upon roofs, a pine, a wall of round stones. */
function manor(second = false): Site {
  const b = new Site();
  const [tiles, plaster, wood] = [paint(BLUE, 'pantiles'), paint(second ? '#d9b981' : '#ecdfc2'), paint(second ? '#6b4b36' : '#86613f')];
  yard(b, { street: 'stones', gate: [6, 13], name: '植木' });
  b.facing(0).block(plaster, -20, 20, 0.4, 17, -8, 18).block(plaster, -14, 14, 17, 35, -3.6, 14.6);
  skirt(b, tiles, [46, 31.6], [28.6, 18.8], 16.8, 5, 5, wood);
  hippedGable(b, tiles, { width: 28, depth: 18.2, eave: 35, rise: 8.4, over: 3.2, z: 5.5, wall: plaster, verge: wood }, 17);

  front(b, -8);
  for (const u of [-19.6, -3.4, 2.4, 19.6]) b.block(wood, u - 0.5, u + 0.5, 0.4, 16.6, 0, 0.4);
  // the room that looks out on the garden, with paper screens behind the glass
  b.block(wood, -19.4, -3.6, 0.4, 2.6, 0, 3).rect(wood, -19, -4, 2.6, 15.4, 0.15).rect(PAPER, -18.4, -4.6, 3.2, 14.6, 0.3);
  for (const u of [-14.95, -11.5, -8.05]) b.rect(wood, u - 0.3, u + 0.3, 2.6, 15.4, 0.5);
  b.rect(wood, -18.4, -4.6, 7.6, 7.95, 0.45);
  door(b, 9.6, 0.15, 'lattice', wood, 1.4);
  b.block(P.concrete, 3, 16, 0.4, 1.4, 0, 3, false);
  front(b, -3.6);
  sash(b, -5, 24.6, 13, 7.6, { frame: P.bronze, inside: 'one', leaves: 4 });
  shutterBox(b, 4.4, 24.6, 7.6);
  sash(b, 10.4, 26, 4, 5, { frame: P.bronze, glass: P.curtain });
  b.block(wood, -12, 7, 23, 23.6, 0, 1.4, false).block(wood, -12, 7, 26, 26.5, 1, 1.4, false);
  bars(b, wood, -11.8, 6.8, 23.4, 26.2, 1.4, 12, 0.35);
  // the garden
  front(b, -8);
  pine(b, -19.4, 0.4, 7.4, 21, 0.75);
  steps(b, [[9.6, 11.4], [9.2, 8], [10, 4.8]]);
  stoneLantern(b, 0, 7);
  bush(b, -11, 0.4, 7.6, 2.4);
  bush(b, 19.6, 0.4, 6.4, 2.6);
  // the back and the ends
  b.facing(0, 0, 0, 18);
  sash(b, -9, 6.6, 11, 6.6, { frame: P.bronze, inside: 'both' });
  grille(b, 8, 7.6, 6, 4.8);
  b.facing(0, 0, 0, 14.6);
  sash(b, -5, 25, 11, 6.6, { frame: P.bronze, inside: 'one' });
  for (const s of [-1, 1]) {
    flank(b, s, s * 20, 5);
    sash(b, 0, 6.6, 9, 6.6, { frame: P.bronze, inside: 'both' });
    airCon(b, s * 8.6, 0.5, 0.6);
    flank(b, s, s * 14, 5.5);
    sash(b, 0, 25.4, 7, 6, { frame: P.bronze });
  }
  return b;
}

/** New and tidy, its walls in two colours, with a balcony and the car beside it. */
function sided(second = false): Site {
  const b = new Site();
  const [light, dark, tiles] = [paint(second ? '#ead9b8' : '#e4dcc6', 'boards'), paint(second ? '#b07a5a' : '#8d9796', 'boards'), paint(BLUE, 'tiles')];
  yard(b, { street: 'mesh', gate: [-5.4, 0.6], drive: [6.4, 25.7], name: '岡本', ground: paint('#bfb6a0') });
  b.facing(0).block(dark, -7, 23, 0.4, 17.4, -8, 17).block(light, -7, 23, 17.4, 35, -8, 17).rect(P.white, -7, 23, 16.9, 17.6, 17.2);
  hip(b, tiles, { width: 30, depth: 25, eave: 35, rise: 7, over: 2.4, x: 8, z: 4.5, verge: P.white }, 7);
  front(b, -8);
  b.rect(P.white, -23, 7, 16.9, 17.6, 0.2);
  // a balcony over the way in
  b.block(dark, -22.6, -6, 17, 23.6, 0, 5.4).block(P.white, -22.8, -5.8, 23.6, 24.2, 0, 5.6);
  sash(b, -14.6, 23, 12, 10.6, { frame: P.bronze, inside: 'both' });
  bedding(b, -18, 24.2, 5.4, second ? '#d9a35f' : '#7fa0b4', 5.4);
  washing(b, -13, -6.6, 32, 3.4, 0, 24.2);
  sash(b, 0.6, 24.6, 6.4, 7.4, { frame: P.bronze, inside: 'blind' });
  door(b, -2.4, 0.15, 'panel', paint('#5f4a3c'), 1.4);
  b.block(P.concrete, -7.4, 3, 0.4, 1.4, 0, 4, false);
  sash(b, -15, 2.4, 11, 11.6, { frame: P.bronze, inside: 'both' });
  sash(b, 4.6, 5, 2, 8, { frame: P.bronze, leaves: 1 });
  downpipe(b, 6.4, 0.4, 34.6);
  path(b, -2.4, 4, 12.6);
  car(b, 16.4, -2.4, second ? '#7f9db0' : '#c9d0c6');
  carport(b, 7.4, 25, -14, 8.6);
  posy(b, -21, 0.4, 8.4, 1.7, ['#e2788a', '#f3dfd0'], 2.4);
  posy(b, -15.4, 0.4, 8.6, 1.6, ['#efc33a', '#f3dfd0'], 2.6);
  sapling(b, -23, 0.4, 5.6, 13, 3.2);
  b.facing(0, 0, 0, 17);
  sash(b, -1, 6, 9, 6.6, { frame: P.bronze, inside: 'one' });
  grille(b, 12, 7.4, 5, 4.6);
  sash(b, 1, 24, 9, 7, { frame: P.bronze, inside: 'both' });
  sash(b, 15, 25, 5, 5, { frame: P.bronze, glass: P.curtain });
  airCon(b, 6.6, 0.6, 0.5);
  gas(b, 19.6);
  for (const s of [-1, 1]) {
    flank(b, s, s < 0 ? -23 : 7, 4.5);
    b.rect(P.white, -12.5, 12.5, 16.9, 17.6, 0.2);
    sash(b, 1, 24.6, 7, 6.6, { frame: P.bronze, inside: 'one' });
    sash(b, -3, 6.6, 7, 6, { frame: P.bronze });
  }
  return b;
}

/** From the years when everybody moved to town: mortar walls, wooden shutters, an aerial, and a persimmon by the wall. */
function mortar(second = false): Site {
  const b = new Site();
  const [walls, tiles] = [paint(second ? '#c6cdb6' : '#dcc397'), paint(BROWN, 'pantiles')];
  yard(b, { street: 'blocks', gate: [-2.6, 3.4], name: '田中' });
  b.facing(0).block(walls, -20.5, 20.5, 0.4, 35, -8.4, 17.6);
  gable(b, tiles, { width: 41, depth: 26, eave: 35, rise: 9, over: 2.6, z: 4.6, wall: walls, verge: P.timber });
  aerial(b, -9, 44, 4.6, 9);
  front(b, -8.4);
  b.rect(paint('#9a7450', 'boards'), -20.5, 20.5, 0.4, 5, 0.12);
  pent(b, tiles, -21.8, 21.8, 20, 5, 2.9, 0.8, P.timber);
  door(b, 0.6, 0.15, 'lattice', paint('#86613f'), 1.2);
  sash(b, -13, 5.4, 9.4, 9.4, { inside: 'both' });
  shutterBox(b, -5.8, 5.4, 9.4, 3.4);
  sash(b, 13.6, 7, 8, 6.6, { glass: P.curtain });
  guard(b, P.steel, 9.6, 17.6, 6.6, 14, 0.9, 7);
  sash(b, -11.6, 23.6, 11, 8.6, { inside: 'one' });
  shutterBox(b, -3.4, 23.6, 8.6, 3.8);
  sash(b, 11, 24.6, 8.6, 7.4, { inside: 'both' });
  shutterBox(b, 17.8, 24.6, 7.4, 3.4);
  // a stand of iron pipes for drying the bedding
  b.block(P.steel, -17.6, -5.4, 22.2, 22.7, 0, 4.4, false);
  bars(b, P.steel, -17.4, -5.6, 22.6, 27.4, 4.4, 9, 0.35);
  b.block(P.steel, -17.6, -5.4, 27.2, 27.7, 4, 4.4, false);
  bedding(b, -13.6, 27.6, 4.4, second ? '#8fa9c0' : '#c98f86', 5);
  bedding(b, -8.4, 27.6, 4.4, second ? '#d99a8c' : '#d9b75f', 4.6);
  downpipe(b, 20.2, 0.4, 34);
  path(b, 0.4, 0.6, 12.2);
  fruitTree(b, 20, 0.4, 7, 15.4, 4.4, paint('#8a8a45', 'leaves'), '#dd7a2c', 15);
  bush(b, -20, 0.4, 7.6, 2.8);
  potted(b, -5.4, 2.6, 1.4);
  potted(b, 6.8, 2.4, 1.2);
  powerPole(b, -24, 11.2, { high: 62, wire: [-16, 33.2, 3] });
  b.facing(0, 0, 0, 17.6);
  sash(b, -10, 6.6, 10, 7, { inside: 'both' });
  grille(b, 6, 7.6, 6, 5, P.steel);
  sash(b, 9.4, 24.4, 10, 7, { inside: 'one' });
  sash(b, -10, 24.4, 10, 7);
  airCon(b, 14, 0.6, 0.5);
  gas(b, -18);
  for (const s of [-1, 1]) {
    flank(b, s, s * 20.5, 4.6);
    b.rect(paint('#9a7450', 'boards'), -13, 13, 0.4, 5, 0.12);
    sash(b, s * 3, 7.4, 7, 6);
    sash(b, s * -3, 24.6, 7, 6.6, { inside: 'one' });
  }
  return b;
}

/** One of a row put up all at once: a tall box in brown boards, bars on the windows below, gas in bottles. */
function estate(second = false): Site {
  const b = new Site();
  const [boards, pale, tiles] = [paint(second ? '#8797a0' : '#a07a5c', 'boards'), paint(second ? '#e9e0cc' : '#dfd0b0', 'boards'), paint('#7a5a47', 'tiles')];
  yard(b, { street: 'mesh', gate: [9.4, 15.4], drive: [15.6, 25.7], name: '小林', ground: paint('#beb49c') });
  b.facing(0).block(boards, -10, 18, 0.4, 36, -7, 17).block(pale, -19, -10, 0.4, 36, -3, 17);
  hip(b, tiles, { width: 37, depth: 24, eave: 36, rise: 8, over: 2.2, x: -0.5, z: 5, verge: P.white }, 14);
  front(b, -7);
  pent(b, tiles, -19.4, 11.4, 20.4, 4.6, 3, 0.7, P.white);
  for (const u of [-13.4, -2.6]) grille(b, u, 5.4, u < -5 ? 8.6 : 5, 8.6, P.bronze);
  sash(b, -11, 24, 10.4, 8.6, { frame: P.bronze, inside: 'both' });
  sash(b, 3.4, 25, 5, 7, { frame: P.bronze, leaves: 1 });
  downpipe(b, 9.6, 0.4, 35);
  b.block(P.steel, 4.8, 7.2, 8, 11.4, 0, 1);
  gas(b, 6.2);
  front(b, -3);
  door(b, 14.4, 0.15, 'panel', paint('#6a4634'), 1.6);
  b.block(P.concrete, 10, 19, 0.4, 1.6, 0, 6, false);
  sash(b, 14.4, 24.6, 5, 7.4, { frame: P.bronze, leaves: 1, inside: 'blind' });
  // the post with bell, lamp and letter box that all of them have
  b.block(P.dark, 21.4, 22.6, 0.4, 11, 11, 12.2).block(P.steel, 20.8, 23.2, 6.4, 8.6, 11.6, 13);
  bicycle(b, 21.6, 4, second ? '#3f8a5e' : '#c5372a', 0.5);
  front(b, -7);
  for (const [u, r] of [[-21.6, 1.8], [-17.4, 1.5], [-13, 1.7]]) posy(b, u, 0.4, 10.4, r, r > 1.6 ? ['#e9e0ca', '#d98fb0'] : ['#efc33a'], r * 1.3);
  b.facing(0, 0, 0, 17);
  for (const [u, v] of [[-12, 6], [6, 6], [-12, 24.4], [6, 24.4]]) sash(b, u, v, 9, 7, { frame: P.bronze, inside: u < 0 ? 'both' : 'one' });
  airCon(b, 14, 0.6, 0.5);
  airCon(b, -3, 19, 0.3, 5);
  for (const s of [-1, 1]) {
    flank(b, s, s < 0 ? -18 : 19, s < 0 ? 5 : 7);
    sash(b, 0, 24.6, 6, 6.6, { frame: P.bronze });
    sash(b, 3, 7.4, 6, 5.4, { frame: P.bronze, glass: P.curtain });
  }
  return b;
}

/** A dream of the south: white stucco, red tiles, an arch and flowers on the balcony. */
function villa(second = false): Site {
  const b = new Site();
  const [stucco, tiles, trim] = [paint(second ? '#ecc79c' : '#f0e2c4'), paint(RED, 'pantiles'), paint(second ? '#d9cbb0' : '#b98a5c', 'bricks')];
  yard(b, { street: 'hedge', gate: [5, 12], name: '白石' });
  b.facing(0).block(stucco, -19, 19, 0.4, 34, -6, 18);
  // the gable with the balcony looks at the street, the rest of the house lies behind it
  b.facing(0).block(stucco, 1, 17, 0.4, 34, -10, -6);
  b.facing(0);
  gable(b, tiles, { width: 38, depth: 24, eave: 34, rise: 8.4, over: 2.4, z: 6, wall: stucco, verge: P.white });
  b.facing(Math.PI / 2, 0, 0, 0);
  gable(b, tiles, { width: 14, depth: 16, eave: 34, rise: 6.4, over: 1.9, x: 5, z: 9, wall: stucco, verge: P.white });
  front(b, -10);
  const arch = (u: number, v: number, r: number, coat: Paint, w: number): Site => b.shape(coat, Array.from({ length: 11 }, (_, i): [number, number] => [u + r * Math.cos((i * Math.PI) / 10), v + r * Math.sin((i * Math.PI) / 10)]), w);
  sash(b, -9, 23, 7.4, 6.4, { frame: P.white, inside: 'both' });
  arch(-9, 29.8, 4, P.white, 0.15);
  arch(-9, 29.8, 3.4, P.glass, 0.3);
  // the gable stands out a little over what is under it
  b.block(P.white, -17, -1, 33.2, 34, 0, 2.1, false).disc(P.white, -9, 37, 1.5, 2.15, 12).disc(P.glass, -9, 37, 1.1, 2.3, 12);
  balcony(b, P.white, P.white, -16, -2, 21.4, 3.6, 5, P.white);
  for (const u of [-13.4, -9, -4.6]) posy(b, u, 21.6, 3, 1.4, ['#d9566a', '#f0b8b0'], 1.9);
  sash(b, -9, 4.6, 10, 9.4, { frame: P.white, inside: 'both', leaves: 3 });
  b.block(trim, -16, -2, 0.4, 3.4, 0, 0.7);
  front(b, -6);
  // the way in through an arch
  b.block(stucco, 2, 4.2, 0.4, 16, 0, 5).block(stucco, 12.8, 15, 0.4, 16, 0, 5).block(stucco, 2, 15, 15.4, 18.4, 0, 5);
  pent(b, tiles, 1, 16, 20.8, 6, 2.4, 0.7, P.white);
  door(b, 8.5, 0.15, 'panel', paint('#8a5a3a'), 1.6);
  b.block(trim, 2, 15, 0.4, 1.6, 0, 6.6, false);
  sash(b, 8.5, 24.4, 8, 7, { frame: P.white, inside: 'both' });
  for (const s of [-1, 1]) b.block(paint(second ? '#6f8f9a' : '#7d8a68', 'boards'), 8.5 + s * 5.8 - 1.4, 8.5 + s * 5.8 + 1.4, 24, 31.8, 0.1, 0.5, false);
  path(b, 8.5, 6.6, 14.6, trim);
  sapling(b, 21.4, 0.4, 7, 14, 3.4);
  bush(b, -21.6, 0.4, 7, 2.4);
  for (const u of [17.4, 1]) potted(b, u, 7, 1.6, P.pot);
  b.facing(0).block(trim, -13, -9, 36, 47, 9, 13).block(P.white, -13.4, -8.6, 47, 47.8, 8.6, 13.4);
  b.facing(0, 0, 0, 18);
  for (const [u, v] of [[-10, 5.4], [8, 5.4], [-10, 23.6], [8, 23.6]]) sash(b, u, v, 8, 8, { frame: P.white, inside: 'both' });
  for (const s of [-1, 1]) {
    flank(b, s, s * 19, 6);
    airCon(b, s * 7.6, 0.5, 0.6);
    for (const v of [5.6, 24]) sash(b, 0, v, 7, 7.4, { frame: P.white, inside: 'one' });
  }
  return b;
}

/** Rooms to let: a wooden house with an outside stair, rusty iron on the roof, and four front doors. */
function lodgings(second = false): Site {
  const b = new Site();
  const [boards, iron, rail] = [paint(second ? '#a3b0a2' : '#b08c62', 'boards'), paint(RED, 'ribs'), paint(second ? '#a5643f' : '#5f7f7a')];
  yard(b, { street: 'blocks', gate: [-24, -12], name: `${TOWN}荘`, ground: paint('#bcae8e') });
  b.facing(0).block(boards, -16, 24, 0.4, 34, -4, 17);
  gable(b, iron, { width: 40, depth: 21, eave: 34, rise: 5, over: 2.4, x: 4, z: 6.5, thick: 0.7, wall: boards, verge: P.brown });
  front(b, -4);
  // upstairs an open passage along the doors, which the roof only just covers
  b.block(P.steel, -24.1, 16.1, 16.8, 17.6, 0, 6.4).block(rail, -24, 16, 24, 24.5, 6, 6.4);
  bars(b, rail, -23.8, 15.8, 17.6, 24, 6.3, 22, 0.32);
  for (const u of [-23.6, -10.4, 2.8, 15.6]) b.block(rail, u - 0.4, u + 0.4, 0.4, 34, 5.6, 6.5);
  for (const v of [0.4, 17.6]) {
    for (const u of [-18.6, 1.4]) {
      b.rect(paint('#7d5a41'), u - 3, u + 3, v + 0.4, v + 13, 0.2).rect(P.steel, u + 1.8, u + 2.4, v + 6, v + 7, 0.35);
      grille(b, u + 8.6, v + 6, 6, 5.4, P.steel);
      b.block(P.ivory, u + 13, u + 15.2, v + 9.4, v + 13, 0, 1.1, false); // a meter
      if (v < 1) b.block(P.white, u + 11, u + 15.4, v, v + 6.2, 0.4, 4.4).block(P.steel, u + 11, u + 15.4, v + 6.2, v + 6.7, 0.4, 4.4, false); // and a washing machine
    }
  }
  // the stair
  for (const w of [3.2, 6.2]) {
    const side: Spot[] = [[24.4, 0.4, w], [25.8, 0.4, w], [16, 17.6, w], [14.8, 17.2, w]];
    b.facet(rail, side, false).facet(rail, [...side].reverse(), false).facet(rail, [[25.4, 7, w], [25.4, 7.5, w], [16, 24.5, w], [16, 24, w]], false);
  }
  for (let i = 0; i < 8; i++) b.block(rail, 15.6 + i * 1.18, 17.2 + i * 1.18, 15.6 - i * 2.05, 16 - i * 2.05, 3.2, 6.2, false);
  for (const i of [0, 3.5, 7]) for (const w of [3.2, 6.2]) b.block(rail, 16.2 + i * 1.18, 16.6 + i * 1.18, 15.8 - i * 2.05, 23.6 - i * 2.13, w - 0.2, w + 0.2, false);
  // a board with the name, and letter boxes
  b.board(drawing('board:lodgings', 4, 10, (pen) => pen.ground('#e9dcba').frame(0.2, 3.8, 0.2, 9.8, 0.15, '#7d5a41').down(`${TOWN}荘`, 2, 9.2, 2.7, '#4a3325', { type: 'clerk', max: 8.4 })), P.timber, 11.6, 22.6 - 3.6, 6.5, 0.4);
  b.board(drawing('boxes:lodgings', 7, 3.6, (pen) => {
    pen.ground('#8f9a94');
    for (let i = 0; i < 4; i++) pen.fill(0.2 + (i % 2) * 3.4, 3.4 + (i % 2) * 3.4, 0.2 + Math.floor(i / 2) * 1.7, 1.7 + Math.floor(i / 2) * 1.7, '#c3c6b6').text(`${[101, 102, 201, 202][i]}`, 1.8 + (i % 2) * 3.4, 0.7 + Math.floor(i / 2) * 1.7, 0.7, '#4a4641', { type: 'latin' }).fill(0.7 + (i % 2) * 3.4, 2.9 + (i % 2) * 3.4, 1.25 + Math.floor(i / 2) * 1.7, 1.4 + Math.floor(i / 2) * 1.7, '#4a4641');
  }, 14), P.steel, 18.6, 4.4, 11.4, 0.8);
  for (const u of [15.8, 21.4]) b.block(P.steel, u - 0.3, u + 0.3, 0.4, 4.4, 11.5, 12.1);
  washing(b, -10.6, 3, 30, 5.2, 1, null);
  bicycle(b, 10, 10.4, '#5b7f8f', 0.25);
  bicycle(b, -2, 10.8, '#c5372a', 0.2);
  bush(b, 20.8, 0.4, 13, 2.2);
  b.facing(0, 0, 0, 17);
  for (const v of [2, 19.6]) {
    for (const u of [-5.6, 14]) {
      sash(b, u, v, 10.6, 11, { inside: v > 9 ? 'both' : 'one' });
      airCon(b, u + 8.4, v > 9 ? 20 : 0.6, 0.4);
    }
  }
  balcony(b, P.steel, P.steel, -12, 20.4, 18.6, 2.6, 5, P.steel);
  washing(b, -11, 0, 31, 2, 3, 18.6);
  bedding(b, 12, 23.6, 2.6, '#a9b98a', 5);
  for (const s of [-1, 1]) {
    flank(b, s, s < 0 ? -24 : 16, 6.5);
    sash(b, -2, 24, 6, 6, { frame: P.alu });
    downpipe(b, 9, 0.4, 33);
  }
  return b;
}

const cells = (): Drawing =>
  drawing('solar', 13, 11, (pen) => {
    pen.ground('#4d6076');
    for (let x = 0; x <= 13; x += 13 / 6) pen.fill(x - 0.08, x + 0.08, 0, 11, '#93a5b3');
    for (let y = 0; y <= 11; y += 11 / 3) pen.fill(0, 13, y - 0.12, y + 0.12, '#c9d0cb');
    for (let y = 11 / 6; y <= 11; y += 11 / 3) pen.fill(0, 13, y - 0.04, y + 0.04, '#93a5b3');
  }, 11);

/** Built last year: pale walls with a panel of cedar, power from the roof, no wall round it but herbs. */
function solar(second = false): Site {
  const b = new Site();
  const [pale, cedar, slates] = [paint(second ? '#8fa3ae' : '#ece4d0', second ? 'ribs' : 'plain'), paint('#b98656', 'ribs'), paint(DARK, 'tiles')];
  yard(b, { street: 'pickets', sides: 'hedge', gate: [-3.4, 2.6], drive: [2.8, 25.7], name: '森', ground: paint('#b9b18f') });
  const [eave, rise, z, depth] = [33, 10, 5.4, 25];
  b.facing(0).block(pale, -20, 20, 0.4, eave, z - depth / 2, z + depth / 2);
  gable(b, slates, { width: 40, depth, eave, rise, over: 2.4, z, thick: 0.8, wall: pale, verge: P.white });
  // panels on the slope to the street
  const pitch = rise / (depth / 2);
  front(b, z);
  for (const u of [-13.6, 0, 13.6]) {
    const at = (w: number): number => eave + rise + 1.2 - w * pitch;
    b.facet(P.steel, [[u - 6.5, at(12.6), 12.6], [u + 6.5, at(12.6), 12.6], [u + 6.5, at(2.8), 2.8], [u - 6.5, at(2.8), 2.8]], false, cells());
  }
  front(b, z - depth / 2);
  b.block(cedar, -6, 8, 0.4, 32, 0, 0.8);
  door(b, 0.6, 0.85, 'panel', paint('#5f6f6a'), 1.4);
  b.block(P.white, -5.6, 7.6, 16.2, 17.2, 0.8, 6).block(P.concrete, -4.6, 6, 0.4, 1.4, 0.8, 5, false);
  sash(b, 1, 21.4, 9, 8, { frame: P.white, leaves: 3 });
  // a deck to sit on, and tall windows behind it
  b.block(paint('#a97c50', 'boards'), -20, -7, 0.4, 2.6, 0, 6.4);
  sash(b, -13.4, 3, 11, 12, { frame: P.white, inside: 'one' });
  sash(b, -13.4, 21, 9.6, 8.4, { frame: P.white, inside: 'both' });
  sash(b, 14.4, 23.4, 6.6, 6, { frame: P.white, leaves: 1 });
  sash(b, 14.4, 8, 6.6, 5, { frame: P.white, leaves: 1 });
  bicycle(b, 14, 3, second ? '#c5372a' : '#d9a32c', 0.1);
  sapling(b, -22.4, 0.4, 6.4, 13.6, 3.3, paint('#7f8c4a', 'leaves'));
  for (const [u, w, k] of [[-17, 8.2, 0], [-12.4, 8, 1], [-7.6, 8.2, 2]]) posy(b, u, 0.4, w, 1.5, [['#8a6fae', '#b9a3cf'], ['#f1e8d3', '#efc33a'], ['#d9788c', '#f1e8d3']][k], 2.2);
  steps(b, [[0, 7], [0.6, 10.4]]);
  b.facing(0, 0, 0, z + depth / 2);
  for (const [u, v] of [[-11, 6], [9, 6], [-11, 22], [9, 22]]) sash(b, u, v, 8, 7, { frame: P.white, inside: v > 9 ? 'both' : 'one' });
  for (const s of [-1, 1]) {
    flank(b, s, s * 20, z);
    if (s < 0) airCon(b, 5.4, 0.5, 0.5);
    else b.block(P.ivory, -4, 1.4, 0.4, 12.4, 0.4, 3.4); // hot water comes from this
    sash(b, 0, 22, 6, 7, { frame: P.white, leaves: 1 });
    sash(b, s * 4, 7, 6, 6, { frame: P.white });
    downpipe(b, -11.6, 0.4, 32);
  }
  return b;
}

/** A town house as they have been built for three hundred years: lattice from side to side, right on the street. */
function townhouse(second = false): Site {
  const b = new Site();
  const [tiles, clay, lattice] = [paint(DARK, 'pantiles'), paint(second ? '#efe3ca' : '#d9bd8c'), paint(second ? '#a2553a' : '#7a5238')];
  const [Z, eave] = [-15.6, 33];
  b.facing(0).block(paint('#b3aa98'), -26, 26, 0, 0.5, -21, -14, false).block(paint('#bcae8e'), -26, 26, 0, 0.4, -14, 21, false);
  b.facing(0).block(clay, -23, 23, 0.4, eave, Z, 13);
  gable(b, tiles, { width: 46, depth: 28.6, eave, rise: 10.6, over: 2.4, z: -1.3, wall: clay, verge: lattice });
  front(b, Z);
  for (const u of [-22.4, -7.6, 1.6, 22.4]) b.block(lattice, u - 0.6, u + 0.6, 0.5, 16.4, 0, 0.5);
  const slats = (u0: number, u1: number, v0: number, v1: number, count: number): void => {
    b.rect(LAMPLIT, u0, u1, v0, v1, 0.15).block(lattice, u0, u1, v0 - 0.8, v0, 0, 0.9, false).block(lattice, u0, u1, v1, v1 + 0.7, 0, 0.9, false);
    bars(b, lattice, u0 + 0.3, u1 - 0.3, v0, v1, 0.8, count, 0.42);
  };
  slats(-21.6, -8.4, 4, 14.8, 14);
  slats(2.4, 21.6, 4, 14.8, 20);
  b.rect(paint('#a5835a', 'ribs'), -21.6, -8.4, 0.5, 3.2, 0.2).rect(paint('#a5835a', 'ribs'), 2.4, 21.6, 0.5, 3.2, 0.2);
  door(b, -3, 0.15, 'lattice', lattice, 0.8);
  pent(b, tiles, -24.4, 24.4, 20.6, 5, 2.8, 0.8, lattice);
  // windows like the bars of a cricket's cage in the plaster above
  for (const [u0, u1] of [[-20, -5], [2, 20]]) {
    b.rect(P.dim, u0, u1, 23.4, 29.4, 0.15);
    for (let u = u0 + 0.9; u < u1; u += 1.8) b.rect(clay, u - 0.45, u + 0.45, 23.4, 29.4, 0.35);
  }
  // reed screens against the sun, a bench that folds up, a lamp, a pot for the morning glories
  const reeds = drawing('reeds', 6, 10, (pen) => {
    pen.ground('#cdb06f');
    for (let y = 0.3; y < 10; y += 0.42) pen.fill(0, 6, y, y + 0.09, '#a98a4c');
    for (const x of [1, 3, 5]) pen.fill(x - 0.06, x + 0.06, 0, 10, '#7a5a30');
  }, 11);
  for (const u of [6, 12.6]) b.block(lattice, u - 3.2, u + 3.2, 15.2, 15.6, 0.9, 1.4, false).drawn(reeds, u, 5.4, 1.2);
  b.block(lattice, -20, -10, 4.4, 5, 1, 4.6).block(lattice, -19.4, -18.8, 0.5, 4.4, 3.8, 4.4, false).block(lattice, -11.2, -10.6, 0.5, 4.4, 3.8, 4.4, false);
  b.block(P.white, 1, 2.2, 12.4, 15, 0.6, 1.8, false);
  potted(b, 20, 3, 1.6, paint('#5b7f8f'));
  potted(b, 17, 2.8, 1.2);
  powerPole(b, 24.8, 3.6, { high: 66, wire: [15, 31.4, 2.9], address: `${TOWN}町一丁目` });
  // the garden is behind the house
  b.facing(0, 0, 0, 13);
  sash(b, -8, 2.4, 14, 11.6, { frame: lattice, glass: PAPER, leaves: 4 });
  sash(b, 11, 7, 8, 6, { frame: lattice, glass: P.curtain });
  sash(b, 0, 21.6, 16, 8, { frame: lattice, inside: 'both', leaves: 4 });
  sapling(b, 16, 0.4, 4.4, 10, 2.8);
  bush(b, -20, 0.4, 4.4, 2.2);
  for (const s of [-1, 1]) flank(b, s, s * 23, -1.3).rect(paint('#8f6a48', 'boards'), -14.3, 14.3, 0.4, 15, 0.15);
  return b;
}

// ---------------------------------------------------------------------------
// One storey

/** A farmhouse with a great tiled roof and a veranda along the garden. */
function farmhouse(second = false): Site {
  const b = new Site();
  const [tiles, plaster, wood] = [paint(BLUE, 'pantiles'), paint(second ? '#ddc18b' : '#efe5ce'), paint(second ? '#6b4b36' : '#7f5c3e')];
  yard(b, { street: 'bamboo', sides: 'hedge', gate: [8, 15], name: '山本' });
  const [z, eave] = [5.6, 18];
  b.facing(0).block(plaster, -21, 21, 0.4, eave, z - 12, z + 12);
  hippedGable(b, tiles, { width: 42, depth: 24, eave, rise: 14, over: 3.6, z, wall: plaster, verge: wood }, 24);
  front(b, z - 12);
  for (const u of [-20.5, -13.4, -6.3, 0.8, 5, 17.4, 20.5]) b.block(wood, u - 0.45, u + 0.45, 0.4, eave, 0, 0.4);
  b.block(wood, -21, 1, 2.6, 3.2, 0, 4.2).rect(P.dim, -21, 1, 0.4, 2.6, 0.2).block(P.concrete, -12, -6, 0.4, 1.6, 4.6, 7, false);
  for (let i = 0; i < 3; i++) {
    const u = -20 + i * 7.1;
    b.rect(PAPER, u + 0.1, u + 6, 3.2, 14.6, 0.2);
    for (const v of [6, 8.8, 11.6]) b.rect(wood, u + 0.1, u + 6, v, v + 0.25, 0.35);
    for (const x of [2, 3.9]) b.rect(wood, u + x, u + x + 0.25, 3.2, 14.6, 0.35);
  }
  b.rect(wood, -21, 21, 14.6, 15.4, 0.35);
  door(b, 11.2, 0.15, 'lattice', wood, 1.2);
  b.block(P.concrete, 5.6, 16.8, 0.4, 1.2, 0, 3, false).rect(paint('#9a7450', 'boards'), 17.8, 21, 0.4, 7, 0.2);
  // onions hung up to dry
  for (const u of [2.4, 3.6]) {
    b.rect(wood, u - 0.1, u + 0.1, 9.6, 14.6, 0.2);
    for (let k = 0; k < 3; k++) b.disc(paint('#c98a4a', 'bare'), u, 12.6 - k * 1.5, 0.75, 0.3 + k * 0.1, 8);
  }
  pine(b, -19.6, 0.4, 8.6, 17, 0.8);
  stoneLantern(b, -5, 9.6);
  bush(b, -11.4, 0.4, 10.4, 2);
  bush(b, 20.4, 0.4, 8, 2.8);
  steps(b, [[11.4, 13], [10.8, 9.6], [11.4, 6.2], [2, 9], [-3, 7.4]]);
  b.facing(0, 0, 0, z + 12);
  sash(b, -11, 6, 10, 7, { frame: wood, inside: 'both' });
  sash(b, 9, 7, 9, 5.6, { frame: wood, glass: P.curtain });
  flank(b, 1, 21, z);
  gas(b, -8);
  for (const s of [-1, 1]) {
    flank(b, s, s * 21, z).rect(paint('#9a7450', 'boards'), -12, 12, 0.4, 7, 0.15);
    sash(b, 0, 8, 8, 5.6, { frame: wood });
  }
  return b;
}

/** A small wooden house to let from before the war, with a hedge, a washing line, and more pots than ground. */
function bungalow(second = false): Site {
  const b = new Site();
  const [boards, tiles] = [paint(second ? '#93a58f' : '#a88258', 'boards'), paint(BROWN, 'pantiles')];
  yard(b, { street: 'hedge', gate: [-3, 3], name: '佐藤' });
  b.facing(0).block(boards, -19, 19, 0.4, 18, -4, 17).block(paint('#e2d3b0'), -19.05, 19.05, 12, 18, -4.05, 17.05);
  gable(b, tiles, { width: 38, depth: 21, eave: 18, rise: 9, over: 2.8, z: 6.5, wall: paint('#e2d3b0'), verge: P.timber });
  aerial(b, 10, 27, 6.5, 8);
  front(b, -4);
  // the porch has a gable of its own
  b.block(boards, -5, 6, 0.4, 14.6, 0, 3.6);
  b.at(0.5, 0, 0, () => {
    b.prism(tiles, [[-7.4, 14], [0, 18.6], [7.4, 14], [7.4, 14.9], [0, 19.6], [-7.4, 14.9]].reverse() as [number, number][], -1, 5.4);
    b.shape(paint('#e2d3b0'), [[-5.5, 14.6], [5.5, 14.6], [0, 18.2]], 3.7);
    b.rod(tiles, [0, 19.6, -2], [0, 19.6, 5.7], 0.8, { sides: 6 });
  });
  door(b, 0.5, 3.75, 'lattice', paint('#7f5c3e'), 1);
  sash(b, -12, 3.4, 11, 9.6, { frame: P.timber, inside: 'one' });
  shutterBox(b, 8.4, 5, 8, 3.6);
  sash(b, 13.4, 5, 7, 8, { frame: P.timber, inside: 'both' });
  const reeds = paint('#cdb06f', 'boards');
  b.facet(reeds, [[-17, 0.6, 5.6], [-10.4, 0.6, 5.6], [-10.4, 14.2, 0.8], [-17, 14.2, 0.8]], false);
  // poles for the washing
  for (const u of [8, 22]) b.rod(P.steel, [u, 0.4, 9.4], [u, 11, 9.4], 0.35, { sides: 5 });
  washing(b, 8, 22, 10, 9.2, 0, null);
  for (const [u, w, r] of [[-8.6, 3, 1.5], [-6.4, 5, 1.2], [6.8, 5.2, 1.4], [-18.6, 7, 1.7], [-21.6, 4, 1.4]]) potted(b, u, w, r, r > 1.4 ? P.pot : paint('#5b7f8f'));
  posy(b, -14, 0.4, 11, 1.6, ['#5f7fb5', '#9b86c4'], 2.6);
  path(b, 0.5, 3.6, 16.6);
  b.facing(0, 0, 0, 17);
  sash(b, -9, 6, 10, 7, { frame: P.timber, inside: 'both' });
  grille(b, 7, 7, 6, 5, P.steel);
  gas(b, 14);
  airCon(b, -16, 0.6, 0.5);
  for (const s of [-1, 1]) {
    flank(b, s, s * 19, 6.5);
    sash(b, -1, 5.6, 8, 7, { frame: P.timber, inside: 'one' });
  }
  return b;
}

/** An old farm whose thatch lies under red iron now: from the train they are everywhere in the hills. */
function ironThatch(second = false): Site {
  const b = new Site();
  const [iron, clay, wood] = [paint(RED, 'boards'), paint(second ? '#f0e6cf' : '#e6d3a6'), paint(second ? '#5f4b3c' : '#7a573b')];
  yard(b, { street: 'kerb', sides: 'hedge', gate: [2, 9.6], name: '高橋' });
  const [z, eave] = [5.6, 15.4];
  b.facing(0).block(clay, -20, 20, 0.4, eave + 1.6, z - 11, z + 11).block(wood, -20.2, 20.2, 0.4, 6, z - 11.2, z + 11.2);
  hippedGable(b, iron, { width: 40, depth: 22, eave, rise: 19, over: 3.6, z, thick: 1.6, wall: wood, verge: paint('#6e5a45') }, 21);
  // short beams across the ridge, as when it was straw
  b.facing(0);
  for (const x of [-9, -4.5, 0, 4.5, 9]) b.block(iron, x - 0.6, x + 0.6, eave + 19.4, eave + 22.2, z - 2.2, z + 2.2, false);
  front(b, z - 11.2);
  b.rect(wood, -18, -2, 2.4, 13.4, 0.2).rect(PAPER, -17.4, -2.6, 3, 12.8, 0.35);
  for (const u of [-13.7, -10, -6.3]) b.rect(wood, u - 0.3, u + 0.3, 2.4, 13.4, 0.5);
  b.block(wood, -18.6, -1.4, 1.8, 2.4, 0, 3);
  door(b, 5.8, 0.2, 'lattice', wood, 0.8);
  sash(b, 15.4, 7, 5, 5, { frame: wood, glass: P.curtain });
  // firewood under the eaves
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - (r % 2); i++) b.rod(P.timber, [13.2 + i * 1.8 + (r % 2) * 0.9, 1.3 + r * 1.5, 0.3], [13.2 + i * 1.8 + (r % 2) * 0.9, 1.3 + r * 1.5, 2.9], 0.85, { sides: 6 });
  kitchenGarden(b, -23, -4, 7.4, 14);
  fruitTree(b, 19.6, 0.4, 8.6, 15, 4.2, paint('#8a8a45', 'leaves'), '#dd7a2c', 13);
  path(b, 5.8, 0.4, 14.6, paint('#b3a17a'));
  bush(b, -21.4, 0.4, 4.4, 2.2);
  b.facing(0, 0, 0, z + 11.2);
  sash(b, -9, 6.6, 10, 5.6, { frame: wood, inside: 'both' });
  sash(b, 9, 7, 7, 5, { frame: wood, glass: P.curtain });
  gas(b, 16);
  for (const s of [-1, 1]) {
    flank(b, s, s * 20.2, z);
    sash(b, 0, 6.8, 7, 5.4, { frame: wood });
  }
  return b;
}

/** Low and new, with a shed for the little truck and rows of vegetables. */
function smallholding(second = false): Site {
  const b = new Site();
  const [pale, cedar, slates] = [paint(second ? '#d9bf93' : '#e9dfc8'), paint(second ? '#8a5f42' : '#a97c50', 'ribs'), paint(DARK, 'tiles')];
  yard(b, { street: 'pickets', sides: 'hedge', gate: [-1, 5], drive: [8, 25.7], name: '中村', ground: paint('#b9b18f') });
  b.facing(0).block(pale, -8, 24, 0.4, 18, -3, 16);
  hip(b, slates, { width: 32, depth: 19, eave: 18, rise: 7, over: 2.6, x: 8, z: 6.5, verge: P.white }, 13);
  // the shed
  const roof = paint('#8a8f88', 'ribs');
  b.block(cedar, -24.6, -23.8, 0.4, 14, -4, 14).block(cedar, -24.6, -11.4, 0.4, 13.8, 13, 14);
  b.facet(roof, [[-25.6, 14.6, 15], [-11, 14.6, 15], [-11, 16.4, -6], [-25.6, 16.4, -6]]).facet(roof, [[-25.6, 14, 15], [-25.6, 15.8, -6], [-11, 15.8, -6], [-11, 14, 15]]).facet(P.steel, [[-11, 15.8, -6], [-25.6, 15.8, -6], [-25.6, 16.4, -6], [-11, 16.4, -6]]);
  b.facet(P.steel, [[-25.6, 14, 15], [-11, 14, 15], [-11, 14.6, 15], [-25.6, 14.6, 15]]).facet(P.steel, [[-25.6, 14, 15], [-25.6, 14.6, 15], [-25.6, 16.4, -6], [-25.6, 15.8, -6]]);
  front(b, -3);
  b.block(P.timber, 11.4, 12.4, 0.4, 15.6, 0.4, 1.4, false).block(P.timber, 23.8, 24.6, 0.4, 15.6, 0.4, 1.4, false);
  // the truck, white as they all are
  const [white, glass] = [paint('#e6e4d6'), homely('#70858a')];
  b.at(18.1, 0.4, -5.4, () => {
    b.block(white, -4.8, 4.8, 2, 7, 4, 11).block(white, -4.6, 4.6, 7, 11.6, 4, 10).rect(glass, -4.1, 4.1, 7.4, 11, 10.1).rect(P.white, -4.2, -2.6, 3.8, 5, 11.1).rect(P.white, 2.6, 4.2, 3.8, 5, 11.1).rect(paint('#f0d35a', 'bare'), -1.4, 1.4, 2.4, 3.5, 11.1);
    b.block(white, -4.8, 4.8, 3.4, 6.8, -11, 3.6);
    for (const s of [-1, 1]) b.at(s * 4.8, 0, 0, () => {
      for (const x of [-7, 7]) b.disc(P.dark, x, 2.1, 2.1, 0.2, 12).disc(P.steel, x, 2.1, 1, 0.3, 8);
      b.rect(glass, s > 0 ? -9 : 5, s > 0 ? -5 : 9, 7.4, 10.8, 0.05);
    }, (s * Math.PI) / 2);
  });
  b.block(cedar, -4, 5, 0.4, 17.2, 0, 0.5);
  door(b, 0.6, 0.55, 'panel', paint('#5f7f7a'), 1.4);
  pent(b, slates, -5, 6, 18.2, 5, 1.6, 0.7, P.white);
  b.block(paint('#a97c50', 'boards'), -24, -6, 0.4, 2.4, 0, 5.4);
  sash(b, -15.4, 2.8, 14, 11.4, { frame: P.white, inside: 'one', leaves: 4 });
  kitchenGarden(b, -23.6, -5, 8, 16.6);
  steps(b, [[1, 15.6], [1.6, 12.2], [1, 8.8]]);
  sapling(b, -23, 0.4, 5.4, 10.6, 2.6);
  posy(b, 5.4, 0.4, 14.4, 1.5, ['#efc33a', '#f1e8d3'], 1.9);
  b.facing(0, 0, 0, 16);
  sash(b, 0, 6, 9, 7, { frame: P.white, inside: 'both' });
  sash(b, 16, 7, 7, 5.4, { frame: P.white, glass: P.curtain });
  airCon(b, 8, 0.6, 0.5);
  flank(b, -1, -24, 6.5);
  sash(b, 0, 6.4, 8, 6.6, { frame: P.white, inside: 'one' });
  return b;
}

/** Every look with the number of its storeys and the colour of its roof, which are what tables from before could tell apart. */
const TWO = [[manor, sided], [mortar, estate], [villa, lodgings], [solar, townhouse]] as const;
const ONE = [farmhouse, bungalow, ironThatch, smallholding] as const;

export const HOUSES = { manor, sided, mortar, estate, villa, lodgings, solar, townhouse, farmhouse, bungalow, ironThatch, smallholding } satisfies Record<string, (second?: boolean) => Site>;

export type HouseName = keyof typeof HOUSES;

const nameOf = (make: (second?: boolean) => Site): HouseName => (Object.keys(HOUSES) as HouseName[]).find((name) => HOUSES[name] === make)!;

export function houseFor(variant: number): [name: HouseName, second: boolean] {
  const roof = Math.floor(pick(variant, 3) * 4);
  return [nameOf(pick(variant, 1) > 0.4 ? choose(TWO[roof], variant, 2) : ONE[roof]), pick(variant, 5) > 0.5];
}
