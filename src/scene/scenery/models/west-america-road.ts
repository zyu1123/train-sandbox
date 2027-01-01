import { paint } from '../../drawing/ink';
import { IRON, LAMP, WHITE, ZINC, cat, lawnChair, newspaper, sign } from '../kit/america';
import { type Load, type Rib, mirrored, pickup, shell, whitewalls } from '../kit/america-cars';
import { P, awning } from '../kit/parts';
import { FOLK, figure } from '../kit/people';
import { type Kinds, Site, type Spot, each } from '../kit/site';
import type { Drawing } from '../kit/sheet';
import { ROMAN } from '../kit/station';
import { UNDER, flanks, hull, wheels, lightsRoad } from '../kit/vehicles';

/** What drives on the roads of America, and what is drawn behind it. */

const RED = paint('#bb3f30', 'bare');

// ---------------------------------------------------------------------------
// The school bus

const YELLOW = '#e2a126';
const INK = '#3b362f';
const [SKIN, BROWN, FAIR] = [paint('#e3bd98', 'bare'), paint('#6b4c35', 'bare'), paint('#d3a860', 'bare')];

/** What is painted on a school bus is the same from one ocean to the other. */
const onBus = (name: string, width: number, height: number, text: string, size = height * 0.72, frame = false) =>
  sign(`bus-${name}`, width, height, (pen) => {
    pen.ground(YELLOW).text(text, width / 2, height / 2, size, INK, { type: 'plain', max: width * 0.92 });
    if (frame) pen.frame(0.1, width - 0.1, 0.1, height - 0.1, 0.16, INK);
  }, 13);

/** Somebody behind a window who looks out, some of them with a bow in their hair. */
function face(b: Site, u: number, v: number, w: number, hair = UNDER, bow = false): void {
  b.disc(hair, u, v + 0.25, 0.95, w, 9).disc(SKIN, u, v, 0.74, w + 0.05, 9);
  if (bow) b.shape(RED, [[u - 0.8, v + 0.8], [u, v + 1.05], [u + 0.8, v + 0.8], [u + 0.8, v + 1.5], [u, v + 1.25], [u - 0.8, v + 1.5]], w + 0.1);
}

function schoolBus(): Site {
  const b = new Site();
  const [coat, half, rear, nose] = [paint(YELLOW), 8, -32.6, 18];
  b.facing(Math.PI);

  // --- the body, with the edges of its roof rounded, and the bonnet before it
  const rib = (w: number, wide: number, low: number): Rib => [w, mirrored([[7.8 * wide, 4.2], [half * wide, 5], [half * wide, 16 - low * 0.5], [7.5 * wide, 18 - low], [5.9 * wide, 19.4 - low * 1.1], [3 * wide, 20 - low * 1.15]])];
  shell(b, [rib(rear, 0.95, 2.4), rib(rear + 1.4, 0.99, 0.5), rib(rear + 3, 1, 0), rib(14, 1, 0), rib(16, 0.99, 0.6), rib(nose, 0.95, 3)], [coat, coat, coat, coat, coat, coat]);
  const hood = (w: number, wide: number, high: number): Rib => [w, mirrored([[wide, 4.4], [wide + 0.1, high - 2.2], [wide - 0.5, high - 0.7], [wide - 1.6, high]])];
  shell(b, [hood(nose - 0.4, 5, 11.6), hood(23, 4.4, 11.3), hood(30, 3.9, 10.6), hood(31, 3.6, 10)], [coat, coat, coat, coat]);
  hull(b, UNDER, [[rear + 1, 2.8], [30.6, 2.8], [30.6, 4.6], [rear + 1, 4.6]], 5.6, false);

  // --- its face: a grille like a waffle, lamps on the fenders, and what it is in letters that nobody can miss
  const waffle = sign('bus-grille', 5.6, 4.6, (pen) => {
    pen.ground('#45403a');
    for (let i = 0; i <= 7; i++) pen.fill(i * 0.78, i * 0.78 + 0.16, 0, 4.6, YELLOW);
    for (let i = 0; i <= 8; i++) pen.fill(0, 5.6, i * 0.555, i * 0.555 + 0.14, YELLOW);
  }, 14);
  b.drawn(waffle, 0, 4.9, 31.12);
  b.block(UNDER, -7.9, 7.9, 3, 4.8, 31.6, 32.8, false).rect(paint('#e6d9b4', 'bare'), -1.5, 1.5, 3.2, 4.5, 32.88);
  for (const s of [-1, 1]) {
    b.at(0, 0, 0, () => b.prism(coat, [[18.6, 3.8], [31, 3.8], [31.2, 5.4], [30.4, 7.2], [28, 8.5], [24.6, 8.8], [21.4, 7.6], [19.2, 5.6]], s > 0 ? 3.8 : -7.7, s > 0 ? 7.7 : -3.8, false), -Math.PI / 2);
    b.block(UNDER, s * 7.4 - 0.5, s * 7.4 + 0.5, 3.1, 4.7, 28.4, 31.6, false);
    b.rod(coat, [s * 6, 7.3, 28.4], [s * 6, 7.3, 31], 1.35, { sides: 10 }).disc(ZINC, s * 6, 7.3, 1.2, 31.08, 10).disc(LAMP, s * 6, 7.3, 0.92, 31.16, 10);
    b.disc(RED, s * 6.3, 10, 0.7, nose + 0.14, 9);
    // the mirrors, and the two lamps that hold up everybody else
    b.rod(UNDER, [s * 7.4, 12.6, nose - 0.4], [s * 7.9, 12.6, nose + 1.6], 0.16, { sides: 3 }).block(UNDER, s * 7.8 - 0.6, s * 7.8 + 0.6, 11.4, 13.8, nose + 1.4, nose + 1.8, false);
    b.ball(RED, s * 5.8, 17.2, nose - 0.5, 0.85, 0.85, 0.6, { round: 8, rows: 4 });
  }
  for (const s of [-1, 1]) b.rect(P.pane, s > 0 ? 0.2 : -6.9, s > 0 ? 6.9 : -0.2, 12, 15.2, nose + 0.14);
  face(b, 3.6, 13.2, nose + 0.2);
  b.at(0, 15.5, nose + 0.1, () => b.board(onBus('front', 9.6, 2.2, 'SCHOOL BUS', 1.75, true), coat, 0, 0, -0.5, 1), 0, 0.5);
  lightsRoad(b, 31, 7.3);
  for (const u of [-1.6, 0, 1.6]) b.ball(paint('#dd8434', 'bare'), u, 19.4, 15.9, 0.5, 0.5, 0.5, { round: 6, rows: 3 });

  // --- both sides: rails to rub along, a row of windows that slide down, and whose bus it is
  flanks(b, half, (side) => {
    for (const v of [5.4, 7.2, 10.8]) side.rect(UNDER, rear + 1.6, 10.6, v, v + 0.4, 0.1);
    for (let i = 0; i < 7; i++) side.rect(P.pane, -30.2 + i * 5.8, -25.2 + i * 5.8, 11.8, 15.4).rect(coat, -30.2 + i * 5.8, -25.2 + i * 5.8, 13.6, 13.9, 0.24);
    side.drawn(onBus('county', 25, 2.3, `${ROMAN} COUNTY SCHOOLS`, 1.75), -9, 8.05).drawn(onBus('number', 2.6, 2.3, '7', 2), 8, 8.05);
    for (const [x, r, foot, out] of [[-17.5, 4.1, 4.2, 0.06], [25, 3.9, 3.8, -0.24]]) side.shape(UNDER, Array.from({ length: 9 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 8), foot + r * 0.86 * Math.sin((i * Math.PI) / 8)]), out);
  });
  // on its right they get in, by a door that folds
  b.at(0, 0, 0, () => {
    b.rect(UNDER, 11.4, 17.2, 4.4, 15.6, half + 0.08);
    for (const x of [11.7, 14.4]) b.rect(coat, x, x + 2.5, 4.6, 15.4, half + 0.14).rect(P.pane, x + 0.4, x + 2.1, 11.2, 15, half + 0.2).rect(P.pane, x + 0.4, x + 2.1, 5.4, 10, half + 0.2);
    face(b, -27.8, 12.7, half + 0.16, FAIR, true);
    face(b, -21, 12.7, half + 0.16, BROWN);
    face(b, -10.4, 12.7, half + 0.16);
    face(b, 2, 12.7, half + 0.16, BROWN, true);
  }, -Math.PI / 2);
  // on its left is the driver, and the board that swings out
  b.at(0, 0, 0, () => {
    b.rect(P.pane, -16.8, -11.4, 11.8, 15.4, half + 0.12).rect(coat, -14.2, -13.9, 11.8, 15.4, half + 0.2);
    face(b, -7, 12.7, half + 0.16, FAIR);
    face(b, 4.6, 12.7, half + 0.16, BROWN, true);
    face(b, 16.4, 12.7, half + 0.16);
    const corner = (i: number): [number, number] => [-13.8 + 1.9 * Math.cos((i + 0.5) * (Math.PI / 4)), 8.9 + 1.9 * Math.sin((i + 0.5) * (Math.PI / 4))];
    b.prism(RED, Array.from({ length: 8 }, (_, i) => corner(i)), half, half + 0.35, false).drawn(sign('bus-stop', 3, 1.2, (pen) => pen.ground('#bb3f30').text('STOP', 1.5, 0.6, 1.1, '#f0e6d0', { type: 'plain', max: 2.8 }), 14), -13.8, 8.3, half + 0.42);
    // somebody waves, although it is not allowed
    b.rod(paint('#5f8f8a'), [10.6, 12.6, half - 0.5], [11.2, 13.4, half + 0.1], 0.3, { sides: 4 }).ball(SKIN, 11.2, 13.7, half + 0.1, 0.38, 0.45, 0.36, { round: 5, rows: 3 });
  }, Math.PI / 2);

  // --- its back, with a door for the day when something happens
  b.at(0, 0, 0, () => {
    const back = -rear;
    b.rect(UNDER, -2.7, 2.7, 4.6, 15.4, back + 0.06).rect(coat, -2.45, 2.45, 4.8, 15.2, back + 0.12).rect(P.pane, -1.9, 1.9, 11.4, 14.6, back + 0.2).rect(P.pane, -1.9, 1.9, 7.6, 9.4, back + 0.2).drawn(onBus('exit', 4, 1.1, 'EMERGENCY DOOR', 0.8), 0, 9.9, back + 0.2).block(ZINC, 1.2, 2.2, 6.6, 6.9, back + 0.1, back + 0.5, false);
    for (const s of [-1, 1]) b.rect(P.pane, s * 5 - 1.9, s * 5 + 1.9, 11.4, 14.6, back + 0.12).disc(RED, s * 5.6, 6, 0.8, back + 0.12, 9).disc(RED, s * 5.4, 16, 0.85, back + 0.14, 9).rect(UNDER, s * 5 - 1.9, s * 5 + 1.9, 9.9, 10.3, back + 0.1);
    b.drawn(onBus('front', 9.6, 2.2, 'SCHOOL BUS', 1.75, true), 0, 15.7, back + 0.14, 8, 1.8).block(UNDER, -7.9, 7.9, 3, 4.6, back - 0.4, back + 0.7, false);
    face(b, -5, 12.4, back + 0.2, BROWN);
  }, Math.PI);

  // --- its number, for those who look down on it, and a ball that has been up there since spring
  b.at(0, 20, -2, () => b.drawn(onBus('roof', 5, 6, '7', 6), 0, -3, 0.06), 0, Math.PI / 2);
  for (const w of [-14, 8]) b.block(ZINC, -1.4, 1.4, 20, 20.6, w - 1.2, w + 1.2, false);
  b.ball(paint('#c4553f'), 2, 20.6, -26, 0.75, 0.75, 0.75, { round: 7, rows: 5 });
  const hub = paint('#b8432f', 'bare');
  wheels(b, 7.8, 3.2, [25], 2.4, hub);
  wheels(b, 8.1, 3.2, [-17.5], 2.6, hub);
  return b;
}

// ---------------------------------------------------------------------------
// The pick-up, and what one lives in on the road

const COATS: Record<Exclude<Load, 'grain'>, string> = { hay: '#5f8f8a', crates: '#a4574a', dog: '#c9a968' };

function truck(load: Exclude<Load, 'grain'>): Site {
  const b = new Site();
  b.facing(Math.PI);
  pickup(b, COATS[load], load);
  return b;
}

/** A round grill on three legs, with its lid leaning on it and dinner on top. */
function grill(b: Site, u: number, w: number): void {
  b.at(u, 0.5, w, () => {
    for (const a of [0, 2.1, 4.2]) b.rod(ZINC, [1.3 * Math.sin(a), 0, 1.3 * Math.cos(a)], [0.7 * Math.sin(a), 3.2, 0.7 * Math.cos(a)], 0.17, { sides: 3 });
    b.ball(P.dark, 0, 4.2, 0, 1.7, 1.3, 1.7, { round: 10, rows: 4 }).rod(P.dark, [0, 4.2, 0], [0, 4.75, 0], 1.75, { sides: 10 });
    for (const x of [-0.7, 0, 0.7]) b.rod(paint('#a8523a'), [x, 4.95, -0.8], [x, 4.95, 0.8], 0.24, { sides: 4 });
  });
}

/** A bird of plastic on two wires. No lawn is complete without it. */
function flamingo(b: Site, u: number, w: number, turn: number): void {
  const pink = paint('#dd8a8c');
  b.at(u, 0.5, w, () => {
    for (const x of [-0.3, 0.4]) b.rod(IRON, [x, 0, 0], [x, 3, 0], 0.1, { sides: 3 });
    b.ball(pink, 0, 3.5, 0, 1.5, 0.85, 0.7, { round: 8, rows: 5 }).rod(pink, [1.1, 3.8, 0], [1.7, 5.4, 0], 0.3, { sides: 5 }).rod(pink, [1.7, 5.4, 0], [1.3, 6.1, 0], 0.28, { sides: 5 }).rod(pink, [1.3, 6.1, 0], [2.1, 6, 0], 0.32, { to: 0.2, sides: 5 }).rod(P.dark, [2.1, 6, 0], [2.4, 5.5, 0], 0.2, { to: 0.06, sides: 4 });
  }, turn);
}

/** What one brings home from a place in the mountains, by the sea, in the desert, or under the ground. */
const sticker = (i: number): Drawing =>
  sign(`sticker-${i}`, 1.8, 1.8, (pen) => {
    const [sky, land, sun] = [['#7fa3ab', '#5f7a5a', '#ece2ca'], ['#e0b45a', '#4f7f8f', '#c4553f'], ['#d98f5a', '#a04c36', '#ecd9a0'], ['#4f4a52', '#8a6f7a', '#e0b45a']][i];
    pen.ground(sky).disc(1.25, 1.25, 0.28, sun).poly([[0, 0.3], [0.55, i % 2 ? 0.7 : 1.2], [0.95, 0.6], [1.3, i % 2 ? 0.75 : 0.95], [1.8, 0.4], [1.8, 0], [0, 0]], land);
  }, 14);

/** A house of riveted aluminium on two wheels, for people who want to wake up somewhere else every day. */
function camper(): Site {
  const b = new Site();
  const [X, Z] = [22, 8.5];
  b.facing(Math.PI).block(paint('#a3ad74', 'lawn'), -X, X, 0, 0.5, -Z, Z, false);
  // polished, so that the sky and the grass are to be seen in it
  const [grass, sky, gilt, roof, seam] = [paint('#a7b092'), paint('#b3c1c3'), paint('#c9bb9b'), paint('#c5cac6'), paint('#8b9493', 'bare')];
  const [half, floor] = [5.7, 3];
  const front = -2.4 + half;

  // --- its body lies along the plot, and its nose looks to the left
  b.at(2.5, 0.5, -2.4, () => {
    const rib = (w: number, wide: number, high: number): Rib => {
      const at = (v: number): number => floor + (v - floor) * high;
      return [w, mirrored([[half * wide, floor], [half * wide, at(6.4)], [half * wide, at(9.4)], [half * wide * 0.96, at(11.6)], [half * wide * 0.8, at(13.6)], [half * wide * 0.5, at(14.8)], [half * wide * 0.2, at(15.2)]])];
    };
    shell(b, [rib(-16.5, 0.62, 0.55), rib(-15.8, 0.76, 0.72), rib(-14.2, 0.9, 0.87), rib(-11.4, 1, 0.97), rib(-8, 1, 1), rib(8, 1, 1), rib(11.4, 1, 0.97), rib(14.2, 0.9, 0.87), rib(15.8, 0.76, 0.72), rib(16.5, 0.62, 0.55)], [grass, sky, gilt, roof, roof, roof, roof]);
    flanks(b, half, (side) => {
      side.disc(UNDER, -5, 2.6, 3, 0.05, 12);
      for (const x of [-11, 11]) side.rect(seam, x - 0.08, x + 0.08, 3.2, 9.2, 0.06);
    });
    hull(b, UNDER, [[-12, 1.8], [12, 1.8], [12, 3.1], [-12, 3.1]], 4, false);
    whitewalls(b, half, 2.2, [-5]);
    wheels(b, half, 2.2, [-5], 1.4);
    // the panes at its nose, and at its other end its lamps
    b.rect(ZINC, -2.9, 2.9, 5.4, 8.8, 16.56).rect(P.glass, -2.6, -0.15, 5.7, 8.5, 16.64).rect(P.glass, 0.15, 2.6, 5.7, 8.5, 16.64);
    b.at(0, 0, 0, () => {
      b.rect(ZINC, -2.4, 2.4, 6.2, 8.9, 16.56).rect(P.curtain, -2.1, 2.1, 6.5, 8.6, 16.64);
      for (const s of [-1, 1]) b.disc(RED, s * 2.7, 4.3, 0.5, 16.62, 8);
      b.rect(paint('#d9b04a', 'bare'), -1.2, 1.2, 3.6, 4.8, 16.6).block(ZINC, -4, 4, 2.4, 3, 15.6, 17.2, false);
    }, Math.PI);
    // what it is drawn by, on its own little wheel now, and the gas for the stove
    for (const s of [-1, 1]) b.rod(UNDER, [s * 3, 2.5, 14.5], [0, 2.5, 22.6], 0.35, { sides: 4 });
    b.rod(ZINC, [0, 0.1, 21.4], [0, 4.4, 21.4], 0.35, { sides: 6 }).ball(ZINC, 0, 2.7, 22.8, 0.65, 0.6, 0.65, { round: 7, rows: 4 });
    for (const s of [-1, 1]) b.rod(paint('#d8d0bb'), [s * 1, 2.6, 18.2], [s * 1, 5.6, 18.2], 0.95, { sides: 9 }).ball(paint('#d8d0bb'), s * 1, 5.6, 18.2, 0.95, 0.6, 0.95, { round: 9, rows: 4 });
    // hatches in the roof, one of them open
    for (const w of [-7, 5]) b.block(ZINC, -1.7, 1.7, 15, 15.6, w - 1.5, w + 1.5, false);
    b.at(0, 15.6, 3.6, () => b.block(ZINC, -1.7, 1.7, 0, 0.3, 0, 3, false), 0, 0).at(0, 15.6, 3.6, () => b.block(ZINC, -1.6, 1.6, 0.4, 0.6, 0.2, 2.8, false), 0, -0.3);
  }, -Math.PI / 2);

  // --- the side where one lives: a door that stands open, a pane propped up, and an awning
  b.at(0, 0.5, front, () => {
    const arch = (u: number, wide: number, v0: number, v1: number): [number, number][] => [[u - wide, v0], [u + wide, v0], [u + wide, v1 - 1.2], [u + wide * 0.6, v1 - 0.2], [u, v1], [u - wide * 0.6, v1 - 0.2], [u - wide, v1 - 1.2]];
    b.shape(ZINC, arch(0, 2.5, 3.1, 12.9), 0.08).shape(P.dark, arch(0, 2.1, 3.3, 12.5), 0.14).shape(LAMP, arch(0.5, 0.7, 8.6, 10.6), 0.2).rect(paint('#b0705a', 'bare'), -2.1, 2.1, 5.8, 7, 0.2);
    b.at(-2.4, 0, 0.1, () => b.prism(paint('#d6d6cb'), arch(-2.1, 2, 3.3, 12.4), 0, 0.4, false).rect(P.curtain, -3.4, -0.9, 7.4, 10.6, 0.46).disc(ZINC, -3.6, 6.4, 0.3, 0.48, 6).at(-2.1, 0, 0, () => b.rect(P.curtain, -1.3, 1.3, 7.4, 10.6, 0.06), Math.PI), -0.5);
    b.block(ZINC, -1.8, 1.8, 0.9, 1.3, 1, 2.6, false);
    for (const s of [-1.4, 1.4]) b.block(IRON, s - 0.15, s + 0.15, 0, 0.9, 1.1, 2.5, false);
    for (const [u, wide] of [[-10, 3], [8.4, 3.2]]) {
      b.block(ZINC, u - wide - 0.3, u + wide + 0.3, 6.6, 10.9, -0.9, 0.12, false).rect(P.glass, u - wide, u + wide, 6.9, 10.6, 0.2);
      for (const s of [-1, 1]) b.shape(P.curtain, s < 0 ? [[u - wide, 6.9], [u - wide * 0.7, 6.9], [u - wide * 0.3, 10.6], [u - wide, 10.6]] : [[u + wide * 0.7, 6.9], [u + wide, 6.9], [u + wide, 10.6], [u + wide * 0.3, 10.6]], 0.28);
      if (u < 0) b.at(u, 10.7, 0.2, () => b.facet(ZINC, [[-wide - 0.2, -3.3, 1.8], [wide + 0.2, -3.3, 1.8], [wide + 0.2, 0, 0], [-wide - 0.2, 0, 0]], false).facet(ZINC, [[wide + 0.2, -3.4, 1.7], [-wide - 0.2, -3.4, 1.7], [-wide - 0.2, -0.1, -0.1], [wide + 0.2, -0.1, -0.1]], false).facet(P.glass, [[-wide + 0.2, -2.9, 1.66], [wide - 0.2, -2.9, 1.66], [wide - 0.2, -0.35, 0.27], [-wide + 0.2, -0.35, 0.27]], false));
    }
    b.at(0, 0, -0.5, () => awning(b, ['#c9553f', '#ece2ca'], -3.4, 12.6, 13, 5.2, 1.8));
    for (const u of [-2.9, 12.1]) b.rod(WHITE, [u, 0, 4.5], [u, 11, 4.5], 0.24, { sides: 5 });
  });

  // --- its back, with a sticker of every place where it has been
  b.at(0, 0.5, -2.4 - half, () => {
    for (const [u, wide] of [[8.6, 2.8], [-7, 3.4]]) b.block(ZINC, u - wide - 0.3, u + wide + 0.3, 6.6, 10.9, -0.9, 0.12, false).rect(P.glass, u - wide, u + wide, 6.9, 10.6, 0.2).rect(P.curtain, u - wide, u + wide, 9, 10.6, 0.28);
    b.rect(seam, -0.6, 3.6, 3.7, 6.3, 0.07).rect(grass, -0.45, 3.45, 3.85, 6.15, 0.13).block(ZINC, 1, 2, 5.4, 5.7, 0, 0.35, false);
    for (const [i, [u, v]] of [[0.2, 7.3], [2.5, 7.6], [1, 9.3], [3.4, 9.6]].entries()) b.roundel(sticker(i), u, v, 0.9, 0.12, 10);
  }, Math.PI);

  // --- the evening: two chairs, one with grandfather in it and one with the cat, and lamps on a string
  b.at(0, 0.5, 5.6, () => {
    lawnChair(b, -15.6, 0, -1.6, 0.3, '#4f8f8a');
    figure(b, -15.6, -1.4, { ...FOLK.grandfather, holds: undefined, top: '#c98a4a', sits: true }, 0.3, 2.9);
    newspaper(b, -15.32, 3.6, -0.49, 0.3);
    lawnChair(b, -7.4, 0, 0.3, -0.3, '#c4553f');
    cat(b, -7.4, 2.8, 0.4, '#d08a45', -0.3);
    b.rod(ZINC, [-11.3, 0, 0], [-11.3, 3, 0], 0.2, { sides: 4 }).rod(WHITE, [-11.3, 3, 0], [-11.3, 3.4, 0], 1.6, { sides: 10 }).rod(paint('#e3c25a'), [-11.8, 3.4, 0.3], [-11.8, 5, 0.3], 0.45, { sides: 6 }).block(paint('#7a4f38'), -11.2, -10, 3.4, 4.6, -0.8, -0.2, false);
  });
  grill(b, 15.6, 5.4);
  flamingo(b, 19.2, 6.2, 0.5);
  const [from, to]: [Spot, Spot] = [[-2.9, 11.2, 7.7], [-20.6, 12.4, 7.7]];
  b.rod(P.timber, [to[0], 0.5, to[2]], [to[0], to[1] + 0.4, to[2]], 0.28, { sides: 5 });
  const line = (t: number): Spot => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - 6 * t * (1 - t), from[2]];
  for (let i = 0; i < 7; i++) {
    b.rod(P.dark, line(i / 7), line((i + 1) / 7), 0.1, { sides: 3, open: true });
    if (i) b.ball([LAMP, RED, LAMP, paint('#d9a441', 'bare')][i % 4], line(i / 7)[0], line(i / 7)[1] - 0.45, from[2], 0.42, 0.5, 0.42, { round: 6, rows: 4 });
  }
  return b;
}

export const AMERICAN_ROAD: Kinds = {
  'school-bus-west': { '': schoolBus },
  'pickup-west': each(['hay', 'crates', 'dog'], truck),
  'camper-west': { '': camper },
};
