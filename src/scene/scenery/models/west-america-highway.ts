import { paint } from '../../drawing/ink';
import { BRICK, IRON, LAMP, NEON_BLUE, NEON_RED, REDDISH, WHITE, ZINC, door, hung, lawnChair, picketFence, sign, trashCan, wing } from '../kit/america';
import { cruiser } from '../kit/america-cars';
import { P, gable, posy, ribbon, washing } from '../kit/parts';
import { FOLK, figure } from '../kit/people';
import { INKS } from '../kit/shell';
import { type Kinds, Site, type Spot } from '../kit/site';

/** What waits for travellers where the highway comes into town: something to eat at any hour, and a bed with a door of its own. */

const { cream, gold } = INKS;
const ASPHALT = paint('#9a948a');
const LINE = paint('#e6dcc4', 'bare', 0.5);

// ---------------------------------------------------------------------------
// The diner

/** Half the length and depth of the car, how round its corners are, and where its floor, its sills, the top of its windows and its eaves are. */
const [LONG, DEEP, ROUND] = [31, 10, 4.4];
const [FLOOR, SILL, HEAD, EAVE] = [2.6, 9.2, 15.4, 18.4];

/** The outline of the car as seen from above, so far inside its walls: to the right along the front, and on round it. */
function outline(inside: number): [u: number, w: number][] {
  const [x, z, r] = [LONG - inside, DEEP - inside, Math.max(ROUND - inside, 0)];
  return [[x - r, z - r, 0], [x - r, r - z, 1], [r - x, r - z, 2], [r - x, z - r, 3]].flatMap(([u, w, quarter]) =>
    [0, 1, 2, 3].map((i): [number, number] => {
      const a = ((quarter + i / 3) * Math.PI) / 2;
      return [u + r * Math.sin(a), w + r * Math.cos(a)];
    }),
  );
}

/** A band round the car between two heights, a little in front of its walls or behind them. */
function band(b: Site, coat: ReturnType<typeof paint>, v0: number, v1: number, inside = 0, casts = true): void {
  const at = outline(inside);
  b.skin(coat, 1, at.length, (i, k) => [at[i % at.length][0], k ? v1 : v0, at[i % at.length][1]], casts);
}

/** Those who sit at the counter are seen from behind through the window, as flat as they look there. */
function guest(b: Site, u: number, w: number, shirt: string | null, hair = '#5b4331'): void {
  b.rect(ZINC, u - 0.2, u + 0.2, SILL, SILL + 0.5, w).rect(NEON_RED, u - 1.2, u + 1.2, SILL + 0.4, SILL + 1, w);
  if (!shirt) return;
  b.shape(paint(shirt, 'bare'), [[u - 1.2, SILL + 1], [u + 1.2, SILL + 1], [u + 1.6, SILL + 3.4], [u + 0.9, SILL + 4], [u - 0.9, SILL + 4], [u - 1.6, SILL + 3.4]], w).disc(paint(hair, 'bare'), u, SILL + 4.9, 1, w, 8);
}

/** A diner of stainless steel, built like a railway car and brought here on wheels, with its name in neon on the roof. */
function diner(): Site {
  const b = new Site().open();
  const [steel, enamel, roof, tiles] = [paint('#b9beb8', 'boards'), paint('#b8402f'), paint('#a9b0ab', 'boards'), paint('#7f4a3c', 'bricks')];
  b.facing(0).block(P.pavement, -50, 50, 0, 0.5, -24, 24, false).block(ASPHALT, -50, -17.4, 0.5, 0.62, -24, 24, false);
  // to the right of the car, as one comes from the street, there is room for two
  b.facing(Math.PI, 16, 0, -2);
  for (const [coat, v0, v1, inside] of [[tiles, 0.5, FLOOR, 0.5], [steel, FLOOR, SILL - 0.6, 0], [paint('#cfd0c5'), SILL - 0.6, HEAD + 0.6, 0.5], [steel, HEAD + 0.6, EAVE, 0]] as const) band(b, coat, v0, v1, inside);
  for (const [v0, v1] of [[4, 5], [6.2, 7.2], [EAVE - 1.7, EAVE - 0.7]]) band(b, enamel, v0, v1, -0.14, false);
  band(b, ZINC, SILL - 0.9, SILL - 0.3, -0.5, false);
  // the ledges between the bands
  for (const [v, inside, up] of [[SILL - 0.3, -0.5, 1], [SILL - 0.9, -0.5, -1]] as const) {
    const rim = outline(inside);
    const shelf = rim.map(([u, w]): Spot => [u, v, w]);
    b.facet(ZINC, up > 0 ? shelf : shelf.reverse(), false);
  }
  // windows between posts, and round the corners
  const at = outline(0.5);
  at.forEach(([u, w], i) => {
    const [x, z] = at[(i + 1) % at.length];
    const [wide, turn] = [Math.hypot(x - u, z - w), Math.atan2(w - z, x - u)];
    const panes = Math.max(1, Math.round(wide / 7));
    b.at((u + x) / 2, 0, (w + z) / 2, () => {
      for (let k = 0; k < panes; k++) {
        const [a, c] = [-wide / 2 + (wide * k) / panes + (panes > 1 ? 0.5 : 0.25), -wide / 2 + (wide * (k + 1)) / panes - (panes > 1 ? 0.5 : 0.25)];
        b.rect(P.glass, a, c, SILL, HEAD, 0.1);
        if (panes > 1 && k % 3 === 1) b.rect(P.curtain, a, c, HEAD - 2.4, HEAD, 0.18);
      }
    }, turn);
  });
  b.at(0, 0, DEEP - 0.5, () => {
    for (const [u, shirt, hair] of [[-22.6, '#8fa3b5', '#4a3a2e'], [-18.6, null], [-15, '#c98a4a', '#8a6340'], [10.4, '#e6dcc4', '#3b332d'], [14.6, '#a5564a', '#b5a078'], [19, null], [22.8, null]] as const) guest(b, u, 0.26, shirt, hair);
  });
  // the roof is round in both directions
  const rise = [[0, 0], [0.6, 1.6], [2.4, 3.1], [6, 4.3], [DEEP, 4.7]];
  const rings = rise.map(([inside]) => outline(inside - 0.5));
  b.skin(roof, 4, rings[0].length, (i, k) => [rings[k][i % rings[0].length][0], EAVE + rise[k][1], rings[k][i % rings[0].length][1]]);
  const under = outline(-0.5).map(([u, w]): Spot => [u, EAVE, w]);
  b.facet(roof, under.reverse(), false);

  // the way in: two doors of glass in a porch of steel, up two steps
  b.at(0, 0, DEEP, () => {
    b.block(steel, -5, 5, FLOOR, HEAD + 1.4, -1, 4.4).block(enamel, -5.6, 5.6, HEAD + 1.4, HEAD + 2.6, -0.4, 5.4);
    b.rect(P.glass, -4.2, -0.3, FLOOR + 0.6, HEAD - 0.4, 4.5).rect(P.glass, 0.3, 4.2, FLOOR + 0.6, HEAD - 0.4, 4.5).rect(ZINC, -4.2, -0.3, 7.6, 8.2, 4.6).rect(ZINC, 0.3, 4.2, 7.6, 8.2, 4.6);
    for (const s of [-1, 1]) b.at(s * 5, 0, 2, () => b.rect(P.glass, -1.8, 1.8, SILL, HEAD, 0.1), (s * Math.PI) / 2);
    b.block(P.concrete, -4.6, 4.6, 0.5, FLOOR, 0, 6.4, false).block(P.concrete, -4.6, 4.6, 0.5, 1.5, 6.4, 8.2, false);
    for (const s of [-1, 1]) b.rod(ZINC, [s * 4.4, 0.5, 8], [s * 4.4, 7.4, 6], 0.2, { sides: 4 }).rod(ZINC, [s * 4.4, 7.4, 6], [s * 4.4, 8.6, 4.4], 0.2, { sides: 4 });
    b.board(sign('open', 5, 1.7, (pen) => pen.ground('#23456f').text('OPEN', 2.5, 0.85, 1.35, '#f0d27a', { type: 'poster', apart: 0.15 })), P.iron, 0, HEAD + 2.6, 4.2, 0.4);
  });

  // its name, on a frame of iron
  b.at(0, EAVE + 4.4, 1, () => {
    const [wide, high] = [41, 7.4];
    const board = sign('diner', wide, high, (pen) => {
      pen.ground('#2f5f63').round(0.4, wide - 0.4, 0.4, high - 0.4, 0.8, '#a83c2c').round(0.7, wide - 0.7, 0.7, high - 0.7, 0.6, '#2f5f63');
      pen.text("Dot's", 8.4, 3.8, 5.2, '#f0d27a', { type: 'script', max: 12.4 }).text('DINER', 26.4, 3.6, 6, cream, { type: 'poster', apart: 0.16, max: 25, edge: ['#a83c2c', 0.07] });
    });
    b.block(paint('#a83c2c'), -wide / 2, wide / 2, 1.8, 1.8 + high, -0.6, 0.6).drawn(board, 0, 1.8, 0.65);
    b.at(0, 0, 0, () => b.drawn(board, 0, 1.8, 0.65), Math.PI);
    b.shine([-wide / 2 + 4, 6, 6], 40, { to: [wide / 2 - 4, 6, 6], hue: REDDISH, strong: 0.55, air: 0.2 });
    for (const v of [1.4, high + 2.2]) b.rod(NEON_RED, [-wide / 2 - 0.3, v, 0], [wide / 2 + 0.3, v, 0], 0.45, { sides: 6 });
    for (const u of [-16, -5.4, 5.4, 16]) b.rod(IRON, [u, -0.8, 0], [u, 1.8, 0], 0.3, { sides: 4 }).rod(IRON, [u, -1.4, -4], [u, high, -0.6], 0.22, { sides: 3 });
    // a cup that never gets cold
    b.at(-wide / 2 + 3.4, high + 2.2, 0, () => {
      b.rod(WHITE, [0, 0, 0], [0, 0.5, 0], 2.9, { sides: 12 }).rod(WHITE, [0, 0.5, 0], [0, 3.6, 0], 1.3, { to: 2.1, sides: 12 }).rod(paint('#6a4a2f'), [0, 3.55, 0], [0, 3.66, 0], 1.8, { sides: 12 });
      b.rod(WHITE, [1.7, 2.9, 0], [3.1, 2.6, 0], 0.25, { sides: 4 }).rod(WHITE, [3.1, 2.7, 0], [1.6, 1.2, 0], 0.25, { sides: 4 });
      for (const [x, h] of [[-0.8, 3], [0.7, 3.8]]) b.rod(NEON_BLUE, [x, 3.6, 0], [x + 0.6, 3.6 + h / 2, 0], 0.32, { sides: 5 }).rod(NEON_BLUE, [x + 0.6, 3.6 + h / 2, 0], [x, 3.6 + h, 0], 0.32, { sides: 5 });
    });
  });
  b.rod(ZINC, [22, EAVE + 3, -4], [22, EAVE + 6.6, -4], 0.9, { sides: 8 }).rod(ZINC, [22, EAVE + 6.6, -4], [22, EAVE + 7.6, -4], 1.5, { to: 0.5, sides: 8 });

  // --- the kitchen behind it
  b.facing(0, 16, 0, 6);
  b.block(BRICK, -19, 14, 0.5, 15, 0, 11).block(P.roofing, -19.4, 14.4, 15, 15.8, 0, 11.6, false).rod(ZINC, [-12, 15.8, 5], [-12, 25, 5], 1.2, { sides: 9, casts: true }).rod(ZINC, [-12, 25, 5], [-12, 26.4, 5], 2, { to: 0.6, sides: 9 });
  b.at(0, 0, 11, () => {
    door(b, -7, 0.5, paint('#5f7a6c'), { glass: 'none' });
    hung(b, 3, 7.4, 6, 5, { frame: WHITE, glass: P.glass, bars: 1, plain: true });
    b.rod(IRON, [-7, 16, 0], [-7, 15.4, 1.6], 0.2, { sides: 4 }).ball(LAMP, -7, 14.8, 1.6, 0.6, 0.6, 0.6, { round: 6, rows: 4 }).shine([-7, 14.4, 2.4], 26);
    trashCan(b, 9.4, 0.5, 2);
    trashCan(b, 12.8, 0.5, 2.2);
    b.block(P.crate, -14.6, -11, 0.5, 4, 0.8, 4.2, false);
    figure(b, -13, 2.6, { top: '#ece4d0', bottom: '#d9d0ba', hat: { kind: 'cap', colour: '#ece4d0' }, sits: true }, 0.2, 4);
  });

  // --- outside
  b.facing(Math.PI);
  for (const u of [18.6, 33.8, 49]) b.rect(LINE, u - 0.3, u + 0.3, 0.7, 0.7, 0).at(u, 0.62, 0, () => b.rect(LINE, -0.3, 0.3, -20, 14, 0.05), 0, Math.PI / 2);
  cruiser(b, '#5f9c98', { u: 26.2, v: 0.6, w: 0 });
  for (const s of [26.2, 41.4]) b.block(P.concrete, s - 5, s + 5, 0.6, 1.8, -19.6, -18.2, false);
  b.block(paint('#9b8f78'), -46, -23.4, 0.5, 2, 9.6, 13.4, false).block(P.hedge, -45.4, -24, 2, 5, 10.2, 12.8);
  figure(b, 3.4, 17.6, { top: '#8a9fb0', bottom: '#4f5763', hat: { kind: 'brim', colour: '#6d5b45' }, walks: true }, 2.7, 0.5);
  figure(b, 41, 6, { ...FOLK.mother, top: '#d9a441', bottom: '#4f6f86', skirt: false }, -1.2, 0.6);
  b.at(-9, 0.5, 13, () => {
    // papers for whoever eats alone
    b.block(paint('#4f7f95'), -1.7, 1.7, 1.6, 6.2, -1.2, 1.2, false).rect(P.glass, -1.3, 1.3, 3.8, 5.8, 1.25).rect(paint(gold), -1.3, 1.3, 2.2, 3.2, 1.25);
    for (const s of [-1.3, 1.3]) b.block(IRON, s - 0.2, s + 0.2, 0, 1.6, -0.8, 0.8, false);
  });
  return b;
}

// ---------------------------------------------------------------------------
// The motel

/** Where the rooms at the back stand and those that come forward on the left, their eaves, and how far the roof reaches out over the walk before them. */
const [ROOMS, SPAN, EAVES, RISE, WALK] = [-14, 18, 16.6, 4.6, 4.6];
/** The middle of the wing on the left, and the line of its front. */
const [WING, OFFICE] = [-51, 17];
const TURQUOISE = paint('#4f938f');
const DOORS = ['#4f938f', '#d9a441', '#c4604a'];

/** One room: its door with a number on it, a window with the curtains half drawn, a lamp, and a chair to sit out on. Given from in front of the wall, with the door on one side. */
function room(b: Site, u: number, number: number, chair: string): void {
  door(b, u - 6, 1.3, paint(DOORS[number % 3]), { wide: 5.4, high: 12.4, glass: 'none' });
  b.drawn(sign(`motel:${number}`, 1.5, 1.8, (pen) => pen.ground(cream).text(`${number}`, 0.75, 0.88, 1.5, '#7a4a33', { type: 'poster' })), u - 6, 10.2, 0.56);
  ribbon(b, u - 0.6, u + 7.6, 6, 7, 2, number % 2 ? 'cb' : 'hc', { frame: WHITE });
  b.block(WHITE, u - 1.2, u + 8.2, 5, 5.6, 0, 0.8, false).block(IRON, u - 2.4, u - 1.9, 12.2, 12.6, 0, 0.7, false).ball(LAMP, u - 2.15, 11.8, 0.9, 0.55, 0.7, 0.55, { round: 6, rows: 4 }).shine([u - 2.15, 11.4, 2.2], 20, { strong: 0.8, air: 0.15 });
  lawnChair(b, u + 4.4, 1.3, 2.4, number % 2 ? 0.2 : -0.25, chair);
}

/** Points of an outline, turned about the middle. */
const turned = (points: readonly (readonly [number, number])[], angle: number): [number, number][] => points.map(([u, v]) => [u * Math.cos(angle) - v * Math.sin(angle), u * Math.sin(angle) + v * Math.cos(angle)]);

/** The arrow over the road, with a bulb at every step, that ends where one is to turn in. */
function arrow(b: Site, coat: ReturnType<typeof paint>): void {
  const [from, to, steps] = [0.75, 3.76, 9];
  const at = (a: number, k: number): [number, number] => [(18.4 + k) * Math.cos(a), 36 + (13 + k) * Math.sin(a)];
  for (let i = 0; i < steps; i++) {
    const [a, c] = [from + ((to - from) * i) / steps, from + ((to - from) * (i + 1)) / steps];
    b.prism(coat, [at(a, -1.5), at(a, 1.5), at(c, 1.5), at(c, -1.5)], -0.5, 0.5, false);
    for (const turn of [0, Math.PI]) {
      b.at(0, 0, 0, () => {
        const [x, v] = at((a + c) / 2, 0);
        b.disc(LAMP, turn ? -x : x, v, 0.62, 0.6, 7);
      }, turn);
    }
  }
  // its head goes on the way that the bow was going
  const [[x, v], way] = [at(to, 0), Math.atan2(13 * Math.cos(to), -18.4 * Math.sin(to))];
  const [c, d] = [Math.cos(way), Math.sin(way)];
  b.prism(coat, ([[0, -3.4], [6.4, 0], [0, 3.4]] as const).map(([along, side]): [number, number] => [x + along * c - side * d, v + along * d + side * c]), -0.6, 0.6, false);
}

/** As tall as three storeys, so that whoever is tired sees it in time. */
function tallSign(b: Site): void {
  const [coral, yellow] = [paint('#c4553f'), paint('#e0b04a')];
  for (const u of [-3.6, 3.6]) b.rod(paint('#e4dac2'), [u, 0.5, 0], [u, 46, 0], 0.7, { sides: 8, casts: true });
  arrow(b, yellow);
  const boards = [
    [sign('motel:name', 24, 6, (pen) => pen.ground('#3f827f').frame(0.3, 23.7, 0.3, 5.7, 0.2, cream).text('Prairie Moon', 10.4, 3.1, 4, cream, { type: 'script', max: 18.4 }).disc(21.4, 3.1, 1.6, '#f0d27a').disc(22.1, 3.5, 1.35, '#3f827f')), TURQUOISE, 40.6],
    [sign('motel:motel', 28, 9, (pen) => pen.ground('#b84a36').frame(0.35, 27.65, 0.35, 8.65, 0.24, '#f0d27a').text('MOTEL', 14, 4.6, 7.4, cream, { type: 'poster', apart: 0.16, max: 25 })), coral, 31],
    [sign('motel:vacancy', 17, 3.4, (pen) => pen.ground('#3b3a38').text('VACANCY', 8.5, 1.7, 2.3, '#ee7a5c', { type: 'latin', apart: 0.14, max: 15.4 })), paint('#3b3a38'), 26.9],
    [sign('motel:offers', 17, 2.6, (pen) => pen.ground('#efe3c6').text('POOL · TV · AIR COOLED', 8.5, 1.3, 1.4, '#3f6f6c', { type: 'poster', max: 15.6 })), WHITE, 23.6],
  ] as const;
  for (const [board, coat, v] of boards) {
    b.block(coat, -board.width / 2, board.width / 2, v, v + board.height, -1.1, 1.1);
    for (const turn of [0, Math.PI]) b.at(0, v, 0, () => b.drawn(board, 0, 0, 1.15), turn);
  }
  b.shine([-10, 35, 0], 62, { to: [10, 35, 0], hue: REDDISH, strong: 0.8, air: 0.3 });
  for (const v of [30.4, 40.3]) b.rod(NEON_RED, [-14.2, v, 0], [14.2, v, 0], 0.4, { sides: 6 });
  // a star with eight points, as the time liked them
  b.rod(yellow, [0, 48, 0], [0, 51, 0], 0.4, { sides: 5 });
  for (let i = 0; i < 4; i++) {
    const long = i % 2 ? 2.6 : 4;
    b.at(0, 52.6, (i - 1.5) * 0.12, () => b.prism(i % 2 ? coral : WHITE, turned([[0, -long], [0.8, 0], [0, long], [-0.8, 0]], (i * Math.PI) / 4), -0.3, 0.3, false));
  }
}

/** A pool no longer than two cars, with a board to jump from, and somebody in it. */
function pool(b: Site, u: number, w: number): void {
  const [water, rim] = [paint('#83b7b6', 'bare'), paint('#e4dac2')];
  const oval = (x: number, z: number, bulge: number): [number, number][] =>
    Array.from({ length: 20 }, (_, i): [number, number] => {
      const a = (i / 20) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      return [x * Math.sign(c) * Math.abs(c) ** bulge, z * Math.sign(s) * Math.abs(s) ** bulge];
    });
  b.at(u, 0.5, w, () => {
    b.at(0, 0, 0, () => b.prism(rim, oval(18.6, 10.4, 0.6), 0, 0.9, false).shape(water, oval(16.4, 8.4, 0.6), 0.96), 0, Math.PI / 2);
    b.block(rim, -19.6, -15, 0.9, 2, -1.5, 1.5, false).block(paint('#efe6d2'), -18.6, -10.6, 2, 2.4, -1.1, 1.1, false);
    for (const z of [-1, 1]) b.rod(ZINC, [14.6, 0.9, z], [14.6, 4.2, z], 0.2, { sides: 4 }).rod(ZINC, [14.6, 4.2, z], [17.4, 4.2, z], 0.2, { sides: 4 }).rod(ZINC, [17.4, 4.2, z], [17.4, 0.9, z], 0.2, { sides: 4 });
    // on a ring of rubber
    b.rod(paint('#d95f48'), [4, 0.7, -2], [4, 1.5, -2], 2.4, { to: 2.1, sides: 12 }).ball(paint('#e3bd98', 'bare', 0.5), 4, 2.4, -2, 1, 0.9, 1.4, { round: 7, rows: 4 }).ball(paint('#e3bd98', 'bare', 0.5), 4, 3, -3.6, 0.85, 0.85, 0.85, { round: 7, rows: 4 }).ball(paint('#8a5a35', 'bare'), 4, 3.3, -3.9, 0.9, 0.75, 0.8, { round: 7, rows: 4 });
  });
}

/** Under a shade of cloth, on two long chairs. */
function sunny(b: Site, u: number, w: number): void {
  b.at(u, 0.5, w, () => {
    b.rod(WHITE, [0, 0, 0], [0, 13, 0], 0.3, { sides: 5 });
    for (let i = 0; i < 8; i++) {
      const at = (k: number): Spot => [6.4 * Math.sin((k * Math.PI) / 4), 10.4, 6.4 * Math.cos((k * Math.PI) / 4)];
      const coat = i % 2 ? paint('#e9dfc8') : paint('#c4604a');
      b.facet(coat, [at(i), at(i + 1), [0, 13.4, 0]]).facet(coat, [[0, 13.2, 0], at(i + 1), at(i)], false);
    }
    for (const [x, colour] of [[-4, '#d9a441'], [4, '#4f938f']] as const) {
      b.at(x, 0, 1, () => {
        b.block(paint(colour), -1.4, 1.4, 2, 2.4, -1, 6.4, false).at(0, 2.2, -1, () => b.block(paint(colour), -1.4, 1.4, 0, 4.4, -0.2, 0.2, false), 0, 0.85);
        for (const z of [-0.6, 5.6]) for (const s of [-1.1, 1.1]) b.block(WHITE, s - 0.15, s + 0.15, 0, 2, z - 0.15, z + 0.15, false);
      });
    }
  });
}

/** Rooms round two sides of a yard, each with its own door and a place for the car before it. */
function motel(): Site {
  const b = new Site();
  const [X, Z] = [65, 37];
  const [walls, band, roof, grass] = [paint('#e6d8bc', 'boards'), paint('#d08c74'), paint('#8e9c92', 'tiles'), paint('#a9b27a', 'lawn')];
  b.facing(Math.PI);
  b.block(ASPHALT, -X, X, 0, 0.5, -Z, Z, false).block(grass, 12, X - 0.6, 0.5, 0.9, 1.4, Z - 0.6, false).block(grass, -X + 0.6, X - 0.6, 0.5, 0.9, -Z + 0.6, ROOMS - SPAN, false);
  // walls in two colours, the walk before them, and one roof over both wings
  for (const [u0, u1, w0, w1] of [[-60, 60, ROOMS - SPAN, ROOMS], [WING - SPAN / 2, WING + SPAN / 2, ROOMS, OFFICE]]) b.block(band, u0, u1, 0.5, 5, w0, w1).block(walls, u0, u1, 5, EAVES, w0, w1);
  b.block(P.pavement, WING + SPAN / 2, 60, 0.5, 1.3, ROOMS, ROOMS + WALK + 0.6, false).block(P.pavement, WING + SPAN / 2, WING + SPAN / 2 + WALK + 0.6, 0.5, 1.3, ROOMS + WALK + 0.6, OFFICE + 4, false);
  b.at(0, 0, ROOMS - SPAN / 2, () => {
    gable(b, roof, { width: 120, depth: SPAN, eave: EAVES, rise: RISE, over: WALK, wall: walls, verge: WHITE, ridge: roof });
    wing(b, roof, { depth: SPAN, eave: EAVES, rise: RISE }, { u: WING, width: SPAN, eave: EAVES, rise: RISE, out: OFFICE - ROOMS + SPAN / 2, over: WALK, wall: walls, verge: WHITE });
  });
  b.at(0, 0, ROOMS, () => {
    for (let i = 0; i < 5; i++) {
      room(b, -26.6 + i * 19.8, i + 2, ['#d9a441', '#4f938f', '#c4604a', '#4f938f', '#d9a441'][i]);
      b.rod(WHITE, [-18 + i * 19.8, 1.3, WALK - 0.3], [-18 + i * 19.8, 14.4, WALK - 0.3], 0.34, { sides: 5 });
    }
  });
  // the wing on the left: one more room, then ice, lemonade, and somebody at the desk all night
  b.facing(-Math.PI / 2, -(WING + SPAN / 2), 0, 0);
  b.at(5.4, 0, 0, () => room(b, 0, 1, '#c4604a'));
  for (const u of [-16.6, -4, 9.6]) b.rod(WHITE, [u, 1.3, WALK - 0.3], [u, 14.4, WALK - 0.3], 0.34, { sides: 5 });
  b.block(WHITE, -8.4, -4.4, 1.3, 9.8, 0.2, 3.2).drawn(sign('ice', 3.8, 3, (pen) => pen.ground('#4f86a8').fill(0, 3.8, 2.3, 3, '#ece4d0').text('ICE', 1.9, 1.1, 1.8, '#ece4d0', { type: 'poster', apart: 0.1 })), -6.4, 6, 3.25).rect(P.dark, -7.8, -5, 3, 5.2, 3.25);
  ribbon(b, -16, -10.4, 5, 9.6, 1, '.', { frame: WHITE });
  b.facing(Math.PI, 0, 0, -OFFICE);
  b.block(paint('#a99a84', 'stones'), WING - 10.4, WING - 5.6, 0.5, 23, -6, 1.6).block(P.concrete, WING - 10.8, WING - 5.2, 23, 23.8, -6.4, 2, false);
  door(b, WING + 5.4, 0.5, TURQUOISE, { glass: 'full', wide: 5.4 });
  ribbon(b, WING - 4.6, WING + 1.4, 4, 10.4, 1, '.', { frame: WHITE });
  b.board(sign('office', 9, 2, (pen) => pen.ground('#b84a36').text('OFFICE', 4.5, 1, 1.5, cream, { type: 'poster', apart: 0.18 })), WHITE, WING + 0.6, 15.4, 0, 0.6);
  b.facing(Math.PI / 2, -(WING - SPAN / 2), 0, 2);
  for (const u of [-8, 6]) hung(b, u, 7.6, 4.6, 5.4, { plain: true, inside: 'blind' });

  // --- the yard
  b.facing(Math.PI);
  for (let i = 0; i < 3; i++) b.at(-36.4 + i * 19.8 + 3.4, 0.5, 0, () => b.rect(LINE, -0.3, 0.3, 8, 26, 0.05), 0, -Math.PI / 2);
  b.at(-26.6, 0, 0, () => cruiser(b, '#c4604a', { roof: null, v: 0.5, u: 1, w: 11, turn: Math.PI }));
  b.at(-6.8, 0, 0, () => cruiser(b, '#d8b85a', { v: 0.5, u: 1, w: 11.4, turn: Math.PI + 0.04 }));
  figure(b, -14.6, 9, { ...FOLK.traveller, top: '#e4dcc6', bottom: '#6a7a86', hat: { kind: 'brim', colour: '#8a6a4a' }, walks: true }, 2.9, 0.5);
  pool(b, 40, 18);
  sunny(b, 54, 5.4);
  figure(b, 26, 4.4, { top: '#c4604a', bottom: '#e0b690', hair: 'brown', skirt: true, long: true, tall: 0.94 }, -0.9, 0.9);
  for (const [u0, u1, w] of [[12.2, 28, 36.2], [33, 64.4, 36.2]]) picketFence(b, u0, u1, w);
  b.at(12.2, 0, 0, () => picketFence(b, 1.6, 36, 0), -Math.PI / 2);
  b.at(-26, 0, 30.6, () => {
    b.block(paint('#a99a84', 'stones'), -7.4, 7.4, 0.5, 2.6, -2.6, 2.6, false);
    [-5.4, 0, 5.4].forEach((u, i) => posy(b, u, 2.6, 0, 2, [['#d9705a', '#efe0c0'], ['#e6b84a', '#d9705a'], ['#efe0c0', '#d58aa0']][i], 2.4));
    tallSign(b);
  });

  // --- behind the rooms
  b.facing(0, 0, 0, SPAN - ROOMS);
  for (let i = 0; i < 6; i++) hung(b, -52 + i * 20.4, 8.6, 3, 4, { plain: true, glass: P.dim });
  b.rod(WHITE, [-6, 3, 2.2], [6, 3, 2.2], 1.5, { sides: 10, casts: true });
  for (const u of [-4, 4]) b.block(P.concrete, u - 0.6, u + 0.6, 0.5, 2, 1, 3.4, false);
  washing(b, 14, 38, 11.4, 2.4, 0, 0.9);
  return b;
}

export const AMERICAN_HIGHWAY: Kinds = {
  'diner-west': { '': diner },
  'motel-west': { '': motel },
};
