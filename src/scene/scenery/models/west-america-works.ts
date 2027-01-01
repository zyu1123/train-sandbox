import { type Paint, paint } from '../../drawing/ink';
import { CLAPBOARD, IRON, LAMP, SHINGLES, WHITE, ZINC, braced, deck, door, fireEscape, hoop, hung, ladder, pigeon, sign, tower } from '../kit/america';
import { pickup } from '../kit/america-cars';
import { P, gable } from '../kit/parts';
import { FOLK, figure } from '../kit/people';
import { type Kinds, Site } from '../kit/site';
import { ROMAN } from '../kit/station';

/** What stands tall along the tracks, and can be seen for miles before the train gets there: for grain, for water and for coal. */

const GRASS = paint('#aab07a', 'lawn');
const GRAVEL = paint('#c2b08c', 'ground');
const PLANKS = paint('#b1946c');
const SACK = paint('#cbb488');
type Point = [u: number, v: number];

// ---------------------------------------------------------------------------
// Grain

const elevatorName = (): ReturnType<typeof sign> =>
  sign('elevator', 36, 12, (pen) => {
    pen.ground('#8c4a3a').frame(0.6, 35.4, 0.6, 11.4, 0.3, '#ecdfc0').text(ROMAN, 18, 7.3, 6.4, '#ecdfc0', { type: 'latin', max: 32, apart: 0.12 });
    pen.text("FARMERS' GRAIN CO-OPERATIVE", 18, 2.7, 2.1, '#ecdfc0', { type: 'latin', max: 32 });
  }, 9);

const flour = (): ReturnType<typeof sign> =>
  sign('flour', 20, 15, (pen) => {
    pen.ground('#3f6266').frame(0.5, 19.5, 0.5, 14.5, 0.35, '#e8d9b4').text('PRAIRIE ROSE', 10, 12, 2.5, '#e8d9b4', { type: 'slab', max: 17.6 }).text('FLOUR', 10, 3, 3.4, '#e8d9b4', { type: 'slab', max: 14, apart: 0.1 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
      pen.disc(10 + 1.35 * Math.cos(a), 7.6 + 1.35 * Math.sin(a), 1.15, i % 2 ? '#d98a80' : '#cf7468');
    }
    pen.disc(10, 7.6, 0.8, '#e6c25c');
    for (const s of [-1, 1]) pen.line([[10 + s * 2.6, 7], [10 + s * 5.4, 6.6]], 0.3, '#9db07c').disc(10 + s * 4.6, 7.4, 1.1, '#9db07c', 0.5);
  }, 8);

/** The tower itself: straight walls, sloping shoulders, and a narrow head for the machine that lifts the grain. */
function legHouse(b: Site, H: number, D: number): void {
  const [boards, roof] = [paint('#d3cdbd', 'boards'), paint('#7f5a4c', 'ribs')];
  const [SHOULDER, NECK, HEAD, half] = [86, 100, 114, 5.2];
  b.block(P.concrete, -H - 0.6, H + 0.6, 0.5, 3.4, -D - 0.6, D + 0.6);
  b.at(0, 0, 0, () => b.prism(boards, [[-D, 3.4], [D, 3.4], [D, SHOULDER], [half, NECK], [-half, NECK], [-D, SHOULDER]], -H, H), Math.PI / 2);
  b.block(boards, -H, H, NECK, HEAD, -half, half);
  const long = Math.hypot(D - half, NECK - SHOULDER);
  const [x, y] = [(NECK - SHOULDER) / long, (D - half) / long];
  for (const turn of [-1, 1]) b.at(0, 0, 0, () => b.prism(roof, [[D + y, SHOULDER - x * 1.4], [D + y + x, SHOULDER - x * 1.4 + y], [half + x, NECK + y], [half, NECK]], -H - 1, H + 1), (turn * Math.PI) / 2);
  gable(b, roof, { width: 2 * H, depth: 2 * half, eave: HEAD, rise: 6, over: 1.4, wall: boards, verge: WHITE });
  for (const turn of [0, Math.PI]) {
    b.at(0, 0, 0, () => {
      for (const u of [-12, 0, 12]) b.at(0, 0, half, () => hung(b, u, 105, 2.8, 4, { plain: true, bars: 1 }));
      b.drawn(elevatorName(), 0, 66, D + 0.08);
      b.rect(WHITE, -H + 0.4, H - 0.4, SHOULDER - 2.6, SHOULDER - 1.8, D + 0.1);
    }, turn);
    b.at(0, 0, 0, () => {
      // beside the ladder on the one side, and so on the other
      b.drawn(elevatorName(), turn ? -2 : 2, 68, H + 0.08, 20, 6.7);
      b.at(0, 0, H, () => hung(b, 0, 104, 2.6, 4, { plain: true, bars: 1 }));
    }, turn + Math.PI / 2);
  }
  for (const u of [-H - 0.6, H + 0.6]) b.rod(IRON, [u, HEAD + 6, 0], [u, HEAD + 14, 0], 0.16, { sides: 3 }).ball(ZINC, u, HEAD + 10.6, 0, 0.55, 0.55, 0.55, { round: 6, rows: 4 });
  for (const [u, to] of [[-13, 1], [-10.4, 1], [4, -1], [11.6, 1]] as const) pigeon(b, u, HEAD + 7.8, 0, to);
}

/** Wheat from all the farms around goes up in it on the one side, and down into the cars on the other. */
function grainElevator(): Site {
  const b = new Site();
  const [X, Z, U, W, H, D, FLOOR] = [55, 26, 1, 5, 20, 13, 11.6];
  const [red, tin, wood] = [paint('#995545', 'ribs'), paint('#8b8d86', 'ribs'), P.timber];
  b.facing(0).block(GRAVEL, -X, X, 0, 0.5, -Z, Z, false).facing(Math.PI);
  b.at(U, 0, W, () => legHouse(b, H, D));
  b.at(U - H, 0, W + 10.6, () => ladder(b, IRON, 0, 3.4, 92, 0.5, 0.5, 2.2, 2.6), -Math.PI / 2);

  // --- on the side of the track: a platform as high as the floors of the cars, and the spout
  deck(b, PLANKS, -15, 18, FLOOR - 1, FLOOR, W + D, Z - 0.2, 2.6);
  for (const u of [-14.4, -3.6, 7.2, 17.4]) b.block(wood, u - 0.6, u + 0.6, 0.5, FLOOR - 1, Z - 1.6, Z - 0.4, false).rod(wood, [u, 1, W + D + 0.6], [u, FLOOR - 1, Z - 1.4], 0.4, { sides: 4, open: true });
  for (let i = 0; i < 6; i++) b.block(wood, -16.6 - i * 1.7, -15 - i * 1.7, FLOOR - 1.9 - i * 1.8, FLOOR - 1.4 - i * 1.8, 20, 25, false);
  for (const w of [20.2, 24.8]) b.rod(wood, [-15, FLOOR - 1.2, w], [-25.6, 0.5, w], 0.4, { sides: 4 });
  b.at(U, FLOOR, W + D, () => {
    b.rect(P.dark, -9, 0, 0, 14, 0.1).block(wood, -9.6, 9, 14, 14.8, 0, 0.9, false);
    braced(b, 4.4, 0, 8.6, 13.6, red, WHITE, 0.2);
    for (const [u, v, w, turn] of [[-12.6, 0, 3, 0.3], [-9.2, 0, 2.4, -0.2], [-11, 2.4, 2.8, 0.1]]) b.at(u, v, w, () => b.ball(SACK, 0, 1.3, 0, 1.9, 1.4, 1.5, { round: 8, rows: 4 }), turn);
    figure(b, -4, 3.6, { ...FOLK.farmer, top: '#b8654a', bottom: '#50688a', holds: 'hoe', held: '#a08056' }, 0.6);
    // from the bins into the car, hinged so that it can be swung aside
    b.rod(ZINC, [11, 50, -1], [11, 48, 1.4], 1.5, { sides: 8 }).rod(ZINC, [11, 48.4, 1], [11, 26, 6], 1.3, { sides: 8 }).rod(ZINC, [11, 28, 5.6], [11, 20, 6.7], 1, { to: 1.15, sides: 8 });
    b.rod(IRON, [11, 22, 6.8], [11, 44, 0], 0.14, { sides: 3 });
    b.at(-14, 0, 0, () => hung(b, 0, 26, 3, 4.6, { plain: true, bars: 1 }));
  });

  // --- the store that was built on when the harvests grew, with a pipe down to it
  b.at(37, 0, 4, () => {
    b.block(P.concrete, -16, 14.4, 0.5, 2.4, -11.4, 11.4, false).block(red, -15.9, 14, 2.4, 47, -11, 11);
    gable(b, tin, { width: 29.9, depth: 22, x: -0.95, eave: 47, rise: 9, over: 1.4, wall: red, verge: WHITE });
    for (const v of [14, 26, 38]) b.block(wood, -15.7, 14.5, v, v + 0.9, -11.5, 11.5, false);
    b.drawn(flour(), -1, 17.6, 11.6);
    b.at(14, 0, 0, () => {
      b.rect(WHITE, -3.4, 3.4, 2.4, 13, 0.1).rect(paint('#7f4639', 'ribs'), -2.8, 2.8, 2.4, 12.4, 0.2).rect(WHITE, -2.8, 2.8, 7, 7.6, 0.3);
    }, Math.PI / 2);
    b.rod(ZINC, [-15.4, 96, 0], [-1, 57, 0], 1.3, { sides: 8, casts: true }).block(ZINC, -2.8, 1, 54.6, 58, -1.9, 1.9, false);
  });

  // --- away from the track the lorries drive up a ramp, and tip their load through a grating
  b.at(1, 0, -16.6, () => {
    b.block(P.concrete, -24, 24, 0.5, 5, -8, 8.4, false).block(CLAPBOARD, -23.6, 23.6, 5, 20, -7.6, 8.4);
    gable(b, tin, { width: 47.2, depth: 16, eave: 20, rise: 6, over: 1.4, wall: CLAPBOARD, verge: WHITE });
    b.at(0, 0, -7.6, () => {
      for (const u of [-14, 14]) hung(b, u, 10, 4, 5, { plain: true, bars: 1 });
      b.rect(WHITE, -5, 5, 5, 17.4, 0.1).rect(paint('#7f8a72', 'ribs'), -4.4, 4.4, 5, 16.8, 0.2).rect(WHITE, -0.25, 0.25, 5, 16.8, 0.3);
    }, Math.PI);
    for (const s of [-1, 1]) b.at(s * 23.6, 0, 0, () => b.rect(WHITE, -7.2, 7.2, 5, 19.2, 0.1).rect(P.dark, -6.5, 6.5, 5, 18.5, 0.2), (s * Math.PI) / 2);
    b.prism(PLANKS, [[-53, 0.5], [-24, 0.5], [-24, 5]], -7.4, 7.4);
    for (const w of [-7, 7]) b.block(wood, -52, -24, 0.5, 1.1, w - 0.4, w + 0.4, false);
    pickup(b, '#7f8f6a', 'grain', { u: -37.6, v: 2.95, w: 0, turn: Math.PI / 2 }, 0.154);
  });

  // --- where the wheat is weighed and paid for
  b.at(-43, 0, 10, () => {
    b.block(P.concrete, -9.4, 9.4, 0.5, 1.6, -7.4, 7.4, false).block(CLAPBOARD, -9, 9, 1.6, 14, -7, 7);
    b.at(0, 0, 0, () => gable(b, SHINGLES, { width: 14, depth: 18, eave: 14, rise: 5.6, over: 1.4, wall: CLAPBOARD, verge: WHITE }), Math.PI / 2);
    b.at(0, 0, 7, () => {
      door(b, -5, 1.6, paint('#4f6f58'), { wide: 4.8, high: 11 });
      hung(b, 3.6, 5, 5, 6.4, { bars: 1, inside: 'blind' });
      b.board(sign('elevator-office', 15, 2.8, (pen) => pen.ground('#ddc48a').frame(0.15, 14.85, 0.15, 2.65, 0.16, '#5b4331').text('GRAIN · FEED · COAL', 7.5, 1.4, 1.5, '#5b4331', { type: 'slab', max: 13.8 }), 13), P.brown, 0, 13.2, 1.5, 0.4);
      b.block(PLANKS, 0.6, 7, 2.6, 3.1, 1, 2.8, false);
      for (const u of [1.2, 6.4]) b.block(PLANKS, u - 0.3, u + 0.3, 0.5, 2.6, 1.2, 2.6, false);
      figure(b, 3.8, 1.8, { ...FOLK.grandfather, top: '#8fa0a8', bottom: '#6b5a48', holds: undefined, hat: { kind: 'brim', colour: '#c9ae74' }, sits: true }, 0, 3.1);
    });
    b.at(-9, 0, 0, () => hung(b, 0, 5, 5, 6.4, { bars: 1 }), -Math.PI / 2);
    b.rod(IRON, [5, 16, -3], [5, 23, -3], 0.7, { sides: 7 }).rod(IRON, [5, 23, -3], [5, 23.8, -3], 1.3, { to: 0.2, sides: 7 });
  });
  return b;
}

// ---------------------------------------------------------------------------
// Water

/** The name of the town goes round it three times, so that everybody can read it. The last letter is still being painted. */
const townName = (): ReturnType<typeof sign> =>
  sign('water-tower', 97.4, 11, (pen) => {
    const [steel, green] = ['#c3c8bc', '#3f6a5c'];
    pen.ground(steel);
    for (const k of [-1, 0, 1, 2]) pen.text(ROMAN, 31.2 + k * 32.47, 5.8, 8.2, green, { type: 'latin', max: 27, apart: 0.08 });
    pen.fill(41.4, 45.4, 0.4, 5.4, steel);
    pen.text("CLASS OF '53", 47.4, 1.2, 1.5, '#b5483a', { type: 'script' });
  }, 7);

/** The water of the whole town, so high up that it runs down to every tap by itself. */
function waterTower(): Site {
  const b = new Site();
  const [steel, legs, roof] = [paint('#c3c8bc'), paint('#a9b0a6'), paint('#96a39a', 'ribs')];
  const [R, FLOOR, EAVE, PEAK] = [15.5, 134, 163, 175];
  b.facing(Math.PI).rod(GRASS, [0, 0, 0], [0, 0.5, 0], 20.9, { sides: 28 });
  for (const s of [-1, 1]) for (const z of [-1, 1]) b.rod(P.concrete, [s * 13.2, 0.5, z * 13.2], [s * 13.2, 4, z * 13.2], 2, { to: 1.5, sides: 8 });
  tower(b, legs, { foot: 13.2, top: 10.2, v0: 4, v1: FLOOR - 1, bays: 4, leg: 1, girt: 0.6, tie: 0.2, less: 0.9 });
  b.rod(legs, [0, 0.5, 0], [0, 124, 0], 1.7, { sides: 10, casts: true });

  // --- the tank: a round bottom, plates riveted together, and a hat
  b.ball(steel, 0, FLOOR, 0, R, 14, R, { round: 20, rows: 8, casts: true });
  b.rod(steel, [0, FLOOR, 0], [0, 142, 0], R, { sides: 20, open: true, casts: true }).rod(steel, [0, 142, 0], [0, 153, 0], R, { sides: 20, open: true, casts: true, on: townName() }).rod(steel, [0, 153, 0], [0, EAVE, 0], R, { sides: 20, open: true, casts: true });
  for (const v of [141.6, 153]) b.rod(legs, [0, v, 0], [0, v + 0.4, 0], R + 0.12, { sides: 20, open: true });
  b.rod(roof, [0, EAVE, 0], [0, PEAK, 0], R + 2.2, { to: 0.8, sides: 20, casts: true }).rod(legs, [0, PEAK, 0], [0, PEAK + 1.6, 0], 1.2, { sides: 8 }).ball(paint('#c0493a'), 0, PEAK + 3, 0, 1.5, 1.5, 1.5, { round: 9, rows: 6 });

  // --- the balcony round it, and whoever has got as far as the last letter
  const rail = R + 3.2;
  b.rod(legs, [0, FLOOR - 0.9, 0], [0, FLOOR, 0], rail + 0.2, { sides: 20 });
  for (const v of [2.6, 5.2]) hoop(b, legs, FLOOR + v, rail, 0.16, 20);
  for (let i = 0; i < 20; i++) {
    const [x, z] = [rail * Math.sin((i / 20) * Math.PI * 2), rail * Math.cos((i / 20) * Math.PI * 2)];
    b.rod(legs, [x, FLOOR, z], [x, FLOOR + 5.2, z], 0.16, { sides: 3, open: true });
  }
  b.at(0, FLOOR, 0, () => {
    b.at(0, 0, R + 1.6, () => {
      figure(b, 0, 0, { top: '#e2dac4', bottom: '#e2dac4', hat: { kind: 'cap', colour: '#e2dac4' } }, Math.PI);
      b.rod(ZINC, [2.6, 0, 0], [2.6, 1.6, 0], 0.7, { to: 0.85, sides: 7 }).rod(P.timber, [-1.6, 5.4, -0.4], [-1.9, 12.4, -1.1], 0.16, { sides: 4 }).block(paint('#3f6a5c'), -2.3, -1.5, 12.2, 13.4, -1.4, -0.9, false);
    });
  }, 0.1);
  b.at(-13.2, 0, 0, () => ladder(b, legs, 0, 4, FLOOR + 1, 0.8, -2.2, 2.4, 3), -Math.PI / 2);

  // --- at its foot: the pump, the sign of the town, and somebody who would like to climb up too
  b.at(-3, 0, -5.4, () => {
    b.block(paint('#a8604a', 'bricks'), -5, 5, 0.5, 10, -4, 4);
    gable(b, SHINGLES, { width: 10, depth: 8, eave: 10, rise: 3.4, over: 1.1, wall: paint('#a8604a', 'bricks'), verge: WHITE });
    b.at(0, 0, 4, () => door(b, -1.6, 0.5, paint('#4f6f58'), { wide: 3.8, high: 8, glass: 'none' }));
    b.at(5, 0, 0, () => hung(b, 0, 4, 2.8, 3.4, { plain: true }), Math.PI / 2);
  });
  b.at(4.6, 0, 15.4, () => {
    for (const u of [-6.6, 6.6]) b.block(WHITE, u - 0.5, u + 0.5, 0.5, 10.6, -0.9, 0, false);
    b.board(sign('town-limits', 14, 6, (pen) => {
      pen.ground('#e9ddbd').frame(0.25, 13.75, 0.25, 5.75, 0.22, '#3f6a5c').text(ROMAN, 7, 4, 2.6, '#3f6a5c', { type: 'slab', max: 12.4 }).text('POP. 1,248  ·  ELEV. 3,012 FT', 7, 1.6, 1.05, '#5b4331', { type: 'latin', max: 12.4 });
    }, 13), WHITE, 0, 4, 0, 0.6);
  }, 0.12);
  figure(b, -9, 13.6, { top: '#c9604a', bottom: '#50688a', tall: 0.66, hair: 'brown' }, 0.6 + Math.PI, 0.5);
  return b;
}

/** Engines drink here: a tub of staves held together by hoops, on legs, with a spout that is let down to the tender. */
function waterTank(): Site {
  const b = new Site();
  const [staves, wood, roof] = [paint('#a4754f', 'ribs'), paint('#8a6a4c'), paint('#7d6a58', 'tiles')];
  const [R, FOOT, EAVE] = [12.2, 27.4, 50];
  b.facing(Math.PI).block(GRAVEL, -15, 15, 0, 0.5, -15, 15, false);
  for (const u of [-8.6, 0, 8.6]) {
    for (const w of [-8.6, 0, 8.6]) if (u || w) b.block(P.concrete, u - 1.5, u + 1.5, 0.5, 2, w - 1.5, w + 1.5, false).block(wood, u - 0.95, u + 0.95, 2, 24, w - 0.95, w + 0.95);
    b.block(wood, u - 0.9, u + 0.9, 24, 26, -11.6, 11.6);
  }
  for (let i = 0; i < 4; i++) {
    b.at(0, 0, 0, () => {
      for (const s of [-1, 1]) b.rod(wood, [s * 8.6, 3.4, 9.7], [0, 23, 9.7], 0.5, { sides: 4 }).rod(wood, [0, 3.4, 9.9], [s * 8.6, 23, 9.9], 0.5, { sides: 4 });
    }, (i * Math.PI) / 2);
  }
  // round the pipe is a box filled with straw, so that it does not freeze
  b.block(paint('#96755a', 'ribs'), -2.4, 2.4, 0.5, 26, -2.4, 2.4);
  b.rod(wood, [0, 26, 0], [0, FOOT, 0], R + 0.7, { sides: 20, casts: true }).rod(staves, [0, FOOT, 0], [0, EAVE, 0], R, { to: R - 0.4, sides: 20, open: true, casts: true });
  for (const v of [28.4, 30.2, 32.4, 35, 38, 41.4, 45.2, 48.8]) b.rod(IRON, [0, v, 0], [0, v + 0.45, 0], R + 0.14 - (v - FOOT) * 0.017, { sides: 20, open: true });
  b.rod(roof, [0, EAVE, 0], [0, 58.6, 0], R + 1.5, { to: 0.6, sides: 20, casts: true }).ball(wood, 0, 59.6, 0, 1, 1.3, 1, { round: 8, rows: 5 });
  b.at(0, 53, 5.6, () => b.block(roof, -1.9, 1.9, -1, 3.2, -2.4, 2.2, false).block(WHITE, -2.2, 2.2, 3.2, 3.8, -2.8, 2.8, false));

  // --- the spout, drawn up again, with its chains and the weights that balance it
  b.at(0, 30.6, R - 0.4, () => {
    b.block(IRON, -1.8, 1.8, -1.8, 1.6, 0, 1.6, false).rod(ZINC, [0, 0, 1.2], [0, 17.4, 7.4], 1.35, { to: 1.1, sides: 9, casts: true }).rod(paint('#5b4a3c'), [0, 17.2, 7.3], [0, 19.8, 8.2], 1.25, { to: 1.5, sides: 9 });
    for (const s of [-1, 1]) {
      b.rod(IRON, [s * 1, 16.6, 7.2], [s * 3.4, 18.2, 0.2], 0.14, { sides: 3 }).rod(IRON, [s * 3.4, 18.6, -0.4], [s * 3.4, 18.6, 0.8], 0.8, { sides: 8 });
      b.rod(IRON, [s * 3.9, 18.2, 0.5], [s * 3.9, 7, 0.5], 0.14, { sides: 3 }).rod(IRON, [s * 3.9, 4, 0.5], [s * 3.9, 7.4, 0.5], 0.8, { sides: 7 });
    }
  });
  // how full it is: a pointer goes down on the board as the float in the tub goes up
  b.at(0, 0, 0, () => {
    b.board(sign('tank-gauge', 2.4, 15, (pen) => {
      pen.ground('#ece1c8').frame(0.08, 2.32, 0.08, 14.92, 0.14, '#4a4641');
      for (let i = 1; i < 10; i++) pen.line([[0.35, i * 1.5], [i % 2 ? 1 : 1.6, i * 1.5]], 0.16, '#4a4641');
      pen.poly([[2.2, 9.2], [1.1, 9.9], [2.2, 10.6]], '#b5382b');
    }, 12), wood, 0, 32, R - 0.1, 0.4);
  }, -0.85);
  b.at(0, 0, 0, () => ladder(b, wood, 0, 0.5, 51, 14.6, R + 0.5, 2.2, 2.3), Math.PI);

  // --- somebody waits here for a slow goods train, and has made himself something warm
  figure(b, 11.4, 5, { top: '#7d6a4c', bottom: '#5b6470', hat: { kind: 'brim', colour: '#6b5a48' }, sits: true }, 0.2, 3.5);
  b.block(P.crate, 9.8, 13, 0.5, 3.5, 3.4, 6.2, false).rod(P.timber, [13.8, 0.6, 2.6], [9.6, 9.4, 3], 0.18, { sides: 4 }).ball(paint('#c0503f'), 9.4, 9.8, 3, 1.2, 1.1, 1.1, { round: 7, rows: 5 });
  b.at(11.4, 0.5, 11.4, () => {
    for (let i = 0; i < 3; i++) b.at(0, 0, 0, () => b.rod(P.brown, [-1.5, 0.2, 0], [1.1, 0.7, 0], 0.26, { sides: 4 }), i * 1.05);
    b.rod(paint('#e0883c', 'bare'), [0, 0.4, 0], [0, 2.4, 0], 0.7, { to: 0.05, sides: 6 }).rod(IRON, [0.2, 2.6, 0], [0.2, 4, 0], 0.75, { sides: 7 });
    for (let i = 0; i < 3; i++) b.rod(P.brown, [1.7 * Math.cos(i * 2.1), 0, 1.7 * Math.sin(i * 2.1)], [0.2, 5, 0], 0.13, { sides: 3 });
  });
  return b;
}

// ---------------------------------------------------------------------------
// Coal

const CONCRETE = paint('#b9ab96', 'paper');
const SHADOWED = paint('#9c8f7c', 'paper');
const COAL = paint('#3f3a37', 'stones');

/** A round passage: half its width, and how high its arch begins and ends. */
interface Passage {
  half: number;
  spring: number;
  crown: number;
}

/** The line of one, from its left foot to its right one. */
const arched = ({ half, spring, crown }: Passage, count: number): Point[] =>
  Array.from({ length: count + 1 }, (_, i): Point => {
    const a = Math.PI * (1 - i / count);
    return [half * Math.cos(a), spring + (crown - spring) * Math.sin(a)];
  });

/** A wall as deep as from w0 to w1, of that height and so wide to either side, with a round passage through it. */
function portal(b: Site, coat: Paint, wide: number, high: number, passage: Passage, w0: number, w1: number): void {
  const count = 12;
  const { half, spring } = passage;
  const arch = arched(passage, count);
  for (const [turn, w] of [[0, w1], [Math.PI, -w0]]) {
    b.at(0, 0, 0, () => {
      for (const s of [-1, 1]) b.rect(coat, s > 0 ? half : -wide, s > 0 ? wide : -half, 0, high, w);
      for (let i = 0; i < count; i++) b.shape(coat, [arch[i], arch[i + 1], [arch[i + 1][0], high], [arch[i][0], high]], w);
    }, turn);
  }
  for (const s of [-1, 1]) {
    for (const [u, to, way, paper] of [[half, spring, -s, SHADOWED], [wide, high, s, coat]] as const) {
      const side: [number, number, number][] = [[s * u, 0, w1], [s * u, 0, w0], [s * u, to, w0], [s * u, to, w1]];
      b.facet(paper, way > 0 ? side : side.reverse());
    }
  }
  for (let i = 0; i < count; i++) {
    const [[a, c], [d, e]] = [arch[i], arch[i + 1]];
    b.facet(SHADOWED, [[a, c, w1], [a, c, w0], [d, e, w0], [d, e, w1]]);
  }
}

/** A lamp under a shade of enamel, on an arm. */
function yardLamp(b: Site, u: number, v: number): void {
  b.rod(IRON, [u, v + 2.6, 0], [u, v + 1.8, 4.4], 0.32, { sides: 5 }).rod(paint('#4f6f62'), [u, v, 4.4], [u, v + 1.8, 4.4], 2.2, { to: 0.5, sides: 10 }).ball(LAMP, u, v - 0.1, 4.4, 0.85, 0.8, 0.85, { round: 7, rows: 4 }).shine([u, v - 1, 4.6], 52);
}

/** The train stops in it, and coal comes down from the bunker over its head. */
function coalingTower(): Site {
  const b = new Site();
  const [H, D, TOP, EAVE, RISE] = [28.2, 19, 50, 102, 23];
  // even the narrower one leaves room for a pantograph
  const [mouth, throat]: Passage[] = [{ half: 22.6, spring: 28.6, crown: 48.8 }, { half: 19.4, spring: 26.6, crown: 46.4 }];
  const [roof, panel, stain, soot, name] = [paint('#a59884', 'paper'), paint('#aa9c87', 'paper'), paint('#998b77', 'paper'), paint('#8a7e6e', 'paper'), sign('coaling-tower', 46, 5, (pen) => pen.ground('#b9ab96').text(`${ROMAN} & WESTERN`, 23, 2.5, 3.9, '#5f564a', { type: 'latin', max: 44, apart: 0.14 }), 9)];
  b.facing(Math.PI);
  for (const s of [-1, 1]) b.block(GRAVEL, s > 0 ? 18.6 : -32, s > 0 ? 32 : -18.6, 0, 0.5, -32, 32, false);
  portal(b, CONCRETE, H, TOP, mouth, -D, D);
  portal(b, SHADOWED, 22.8, TOP - 0.6, throat, -11, 11);
  b.block(CONCRETE, -H, H, TOP, EAVE, -D, D);
  b.at(0, 0, 0, () => gable(b, roof, { width: 2 * D, depth: 2 * H, eave: EAVE, rise: RISE, over: 1.6, wall: CONCRETE, verge: SHADOWED }), Math.PI / 2);
  for (const turn of [0, Math.PI]) {
    b.at(0, 0, 0, () => b.at(0, 0, D, () => {
      // smoke has blackened the edge of the passage
      const [inner, outer] = [arched(mouth, 12), arched({ half: 24.8, spring: 28.6, crown: 50.9 }, 12)];
      for (let i = 0; i < 12; i++) b.shape(soot, [inner[i], inner[i + 1], outer[i + 1], outer[i]], 0.06);
      // three panels between flat pillars, with streaks where the rain runs down, and a line wherever a day's concrete ended
      for (const u of [-19, 0, 19]) b.rect(panel, u - 9, u + 9, 57, 98.6, 0.05);
      for (const v of [65.4, 73.8, 82.2, 90.6]) b.rect(stain, -H + 2.6, H - 2.6, v, v + 0.18, 0.12);
      for (const u of [-H + 1.3, -9.8, 9.8, H - 1.3]) b.block(CONCRETE, u - 1.3, u + 1.3, 57, 98.6, 0, 0.9);
      b.block(CONCRETE, -H, H, 98.6, EAVE, 0, 0.9).block(CONCRETE, -H, H, 51, 57, 0, 0.9).drawn(name, 0, 51.5, 0.95);
      for (const [u, wide, long] of [[-21, 1.6, 26], [-16, 1, 15], [-4.6, 1.3, 20], [3, 2, 31], [15, 1.4, 17], [21.6, 1.8, 25]]) b.shape(stain, [[u - wide * 0.4, 98.6 - long], [u + wide * 0.4, 98.6 - long], [u + wide, 98.6], [u - wide, 98.6]], 0.1);
      b.rect(SHADOWED, -4, 4, EAVE + 5.4, EAVE + 13, 0.1).rect(P.dark, -3.2, 3.2, EAVE + 6.2, EAVE + 12.2, 0.2);
      for (const x of [-1.1, 1.1]) b.rect(SHADOWED, x - 0.2, x + 0.2, EAVE + 6.2, EAVE + 12.2, 0.3);
      yardLamp(b, turn ? -18 : 18, 47.6);
    }), turn);
  }
  // --- the head, where the buckets of the hoist are tipped
  b.at(-16, 0, -9.4, () => {
    b.block(CONCRETE, -11.4, 11.4, EAVE - 1, 138, -7.4, 7.4);
    b.at(0, 0, 0, () => gable(b, roof, { width: 14.8, depth: 22.8, eave: 138, rise: 10.4, over: 1.3, wall: CONCRETE, verge: SHADOWED }), Math.PI / 2);
    for (const turn of [0, Math.PI]) b.at(0, 0, 0, () => b.at(0, 0, 7.4, () => b.rect(P.dark, -2, 2, 139.6, 143.6, 0.1).rect(SHADOWED, -0.2, 0.2, 139.6, 143.6, 0.2).rect(SHADOWED, -2, 2, 141.4, 141.8, 0.2).rect(P.dark, 3, 7.4, 121, 128, 0.1).rect(SHADOWED, 5, 5.4, 121, 128, 0.2)), turn);
    b.at(-11.4, 0, 0, () => {
      for (const v of [114, 120]) for (const u of [-3, 0, 3]) b.rod(IRON, [u, v, 0], [u, v, 1.6], 0.2, { sides: 4 }).rod(WHITE, [u, v, 1.4], [u, v + 1.3, 1.4], 0.4, { sides: 6 });
      b.rect(P.dark, -2, 2, 126, 131, 0.1);
    }, -Math.PI / 2);
    // a way out onto the roof
    b.at(11.4, 0, 0, () => b.rect(SHADOWED, -3, 3, 118, 130.8, 0.1).rect(paint('#5f6b62'), -2.4, 2.4, 118, 130.2, 0.2).block(IRON, -4, 4, 117, 117.6, 0, 3.4, false).rod(IRON, [-3.8, 117.6, 3.2], [-3.8, 122.6, 3.2], 0.2, { sides: 4 }).rod(IRON, [3.8, 117.6, 3.2], [3.8, 122.6, 3.2], 0.2, { sides: 4 }).rod(IRON, [-3.8, 122.6, 3.2], [3.8, 122.6, 3.2], 0.2, { sides: 4 }), Math.PI / 2);
    b.rod(IRON, [0, 149, -7], [0, 151.6, -7], 0.2, { sides: 4 });
  });
  for (const s of [-1, 1]) b.at(s * H, 0, 0, () => {
    for (const v of [15, 32, 49, 57, 65.4, 73.8, 82.2, 90.6]) b.rect(stain, -D, D, v, v + 0.18, 0.05);
  }, (s * Math.PI) / 2);
  // --- the stairs, up to a door near the eaves
  b.at(-H, 0, 0, () => {
    fireEscape(b, -9, 9, [19, 40, 61, 82], IRON, 3.4);
    ladder(b, IRON, 7.35, 0.5, 13.4, 3.55, 3.55, 1.5);
    b.rect(SHADOWED, 2, 7.6, 82, 95, 0.1).rect(paint('#5f6b62'), 2.6, 7, 82, 94.4, 0.2);
  }, -Math.PI / 2);
  // --- behind its mouths the chutes, tipped up out of the way of the trains, each on a chain
  for (const s of [-1, 1]) {
    const chute: Point[] = [[21.3, 29.3], [22.9, 29.1], [15.6, 41.4], [14.5, 40.7]].map(([u, v]): Point => [s * u, v]);
    if (s < 0) chute.reverse();
    for (const w of [-15, 15]) b.prism(IRON, chute, w - 2.6, w + 2.6, false).rod(IRON, [s * 15.6, 40.8, w], [s * 15.2, 44, w], 0.22, { sides: 4 });
  }
  // --- round its feet: where the hoist is driven, heaps, and the man who sweeps up what falls beside
  b.block(CONCRETE, 18.8, 31, 0.5, 18, 20.4, 30.8).block(SHADOWED, 18.4, 31.6, 18, 19.4, 19.8, 31.6);
  b.at(24.9, 0, 30.8, () => b.rect(SHADOWED, -4, 4, 0.5, 14.4, 0.1).rect(paint('#5f6b62'), -3.3, 3.3, 0.5, 13.8, 0.2).rect(P.dark, -0.12, 0.12, 0.5, 13.8, 0.3));
  for (const [u, w, r, high] of [[-25.4, -25.6, 5.6, 6], [26, -26, 5, 4.6], [-28, 26.4, 3.4, 3.4]]) b.ball(COAL, u, 0.3, w, r, high, r, { round: 10, rows: 6, casts: true, rough: 0.12 });
  figure(b, -22.8, 26, { ...FOLK.worker, top: '#6f7a86', bottom: '#4b5560', hat: { kind: 'cap', colour: '#4b5560' }, holds: 'hoe', held: '#8a6a4c' }, -1.2, 0.5);
  return b;
}

export const AMERICAN_WORKS: Kinds = {
  'grain-elevator-west': { '': grainElevator },
  'water-tower-west': { '': waterTower },
  'water-tank-west': { '': waterTank },
  'coaling-tower-west': { '': coalingTower },
};
