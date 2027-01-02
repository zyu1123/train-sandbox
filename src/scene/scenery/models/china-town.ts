import { paint } from '../../drawing/ink';
import { BLUE, CREAM, GILT, GREEN, GREY, GREY_DARK, LACQUER, PAVING, RED, STONE, TILES, VERGE, couplets, lantern, luck, sign, sunHeater } from '../kit/china';
import { P, airCon, bars, bicycle, bush, gable, guard, hut, parapet, posy, ribbon, sapling, sash, washing } from '../kit/parts';
import { FOLK, figure, folk } from '../kit/people';
import { INKS, slidingDoors } from '../kit/shell';
import { type Kinds, Site } from '../kit/site';

/** What a town in China has: the station with its name on the roof, homes, shops, a stall with papers, and the tower that the water comes from. */

const { cream, gold } = INKS;

// ---------------------------------------------------------------------------
// The station

/** A high hall between two wings, its name in red on the roof and a clock under it. */
function station(): Site {
  const b = new Site().open();
  const [X, Z] = [82, 33];
  const [HALL, WING, FRONT, BACK] = [54, 31, -10, 29];
  b.facing(0).block(PAVING, -X, X, 0, 0.6, -Z, Z, false);
  b.block(CREAM, -31, 31, 0.6, HALL, FRONT, BACK).block(CREAM, -78, -30.5, 0.6, WING, FRONT + 7, BACK - 3).block(CREAM, 30.5, 78, 0.6, WING, FRONT + 7, BACK - 3);
  b.at(0, 0, (FRONT + BACK) / 2, () => {
    parapet(b, CREAM, 62, BACK - FRONT, HALL, 0, 3);
    hut(b, CREAM, 20, HALL + 0.4, 8, 13, 10, 9);
  });
  for (const x of [-54.5, 54.5]) b.at(x, 0, (FRONT + 4 + BACK) / 2, () => parapet(b, CREAM, 47.4, BACK - FRONT - 10, WING, 0, 2.4));
  const [trim, dado] = [paint('#cbb892'), paint('#a8765a')];
  b.facing(0).block(dado, -78.4, 78.4, 0.6, 4, FRONT + 6.6, BACK - 2.6, false).block(dado, -31.4, 31.4, 0.6, 4, FRONT - 0.4, BACK + 0.4, false);
  // the hall: six pillars with tall windows between them
  b.facing(Math.PI, 0, 0, FRONT);
  b.block(trim, -32, 32, HALL - 3, HALL - 0.1, 0, 1.6, false);
  for (let i = 0; i <= 5; i++) b.block(trim, -29.6 + i * 11.84 - 1.4, -29.6 + i * 11.84 + 1.4, 0.6, HALL - 3, 0, 1.6);
  for (let i = 0; i < 5; i++) {
    const u = -23.7 + i * 11.84;
    b.rect(P.white, u - 4, u + 4, 21, HALL - 6, 0.1).rect(P.glass, u - 3.5, u + 3.5, 21.6, HALL - 6.6, 0.22);
    for (const v of [28, 34.6, 41.2]) b.rect(P.white, u - 3.5, u + 3.5, v - 0.2, v + 0.2, 0.36);
    b.rect(P.white, u - 0.2, u + 0.2, 21.6, HALL - 6.6, 0.36);
    slidingDoors(b, u, 7.6, 12.6, 0.15, P.bronze);
  }
  b.block(trim, -34, 34, 15.4, 18, 0, 10).block(paint(RED), -34.2, 34.2, 16.1, 17.2, 0, 10.2, false);
  for (const u of [-31, 31]) b.block(trim, u - 1.2, u + 1.2, 0.6, 15.4, 7, 9.4);
  b.drawn(sign('entrance', 15, 2.4, (pen) => pen.ground(RED).text('候 车 室', 7.5, 1.2, 1.9, cream, { type: 'hei' })), 0, 18.3, 1.7);
  // the clock, and under it what the house is, in letters as high as a man
  b.at(0, HALL + 13.4, 0.6, () => {
    b.block(CREAM, -8.6, 8.6, -11.4, 13, -5, 0).block(trim, -9.4, 9.4, 13, 14.6, -5.8, 0.8, false);
    b.disc(P.dark, 0, 6.4, 5.4, 0.1, 22);
    b.roundel(sign('clock', 9.6, 9.6, (pen) => {
      pen.ground('#f3eddb');
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        pen.line([[4.8 + Math.sin(a) * 3.6, 4.8 + Math.cos(a) * 3.6], [4.8 + Math.sin(a) * 4.2, 4.8 + Math.cos(a) * 4.2]], i % 3 ? 0.25 : 0.5, '#3b332d');
      }
      pen.line([[4.8, 4.8], [6.6, 6.4]], 0.55, '#3b332d').line([[4.8, 4.8], [3.1, 7.8]], 0.36, '#3b332d');
    }), 0, 6.4, 4.8, 0.2, 18, true);
  });
  b.board(sign('name', 42, 10.4, (pen) => pen.ground('#eadfc6').text('火车站', 21, 5.2, 9.4, RED, { type: 'kai', apart: 0.42, max: 40 }), 12), P.steel, 0, HALL + 4, 0.6, 0.9);
  for (const u of [-17, -12, 12, 17]) b.rod(P.steel, [u, HALL + 2, 0.3], [u, HALL + 4.6, 0.3], 0.4, { sides: 5 });
  for (const s of [-1, 1]) {
    // the wings: tickets on one side, luggage on the other
    b.facing(Math.PI, 0, 0, FRONT + 7);
    b.block(trim, Math.min(s * 32, s * 78.6), Math.max(s * 32, s * 78.6), WING - 2, WING - 0.1, 0, 1, false);
    for (let i = 0; i < 4; i++) {
      const u = s * (39.4 + i * 10.8);
      b.block(trim, u - 5.7, u - 5.1, 4, WING - 2, 0, 0.7, false).rect(P.white, u - 3.9, u + 3.9, 7, 21.4, 0.1).rect(P.glass, u - 3.4, u + 3.4, 7.6, 20.8, 0.22).rect(P.white, u - 0.2, u + 0.2, 7.6, 20.8, 0.35).rect(P.white, u - 3.4, u + 3.4, 15.6, 16, 0.35);
    }
    b.drawn(sign(s < 0 ? 'tickets' : 'luggage', 12, 2.4, (pen) => pen.ground(RED).text(s < 0 ? '售 票 处' : '行 李 房', 6, 1.2, 1.8, cream, { type: 'hei' })), s * 55.6, 23.6, 0.8);
    b.facing((s * Math.PI) / 2, s * 78, 0, (FRONT + 4 + BACK) / 2);
    for (const u of [-9, 0, 9]) sash(b, u, 9, 6, 9, { frame: P.white });
    b.facing((s * Math.PI) / 2, s * 31, 0, (FRONT + BACK) / 2);
    for (const u of [-12, 0, 12]) sash(b, u, 36, 5.4, 9, { frame: P.white });
    b.facing(Math.PI, 0, 0, FRONT);
  }
  // the side towards the platforms
  b.facing(0, 0, 0, BACK);
  for (let i = 0; i < 5; i++) sash(b, -23.6 + i * 11.8, 22, 7, 24, { frame: P.white });
  slidingDoors(b, 0, 16, 13, 0.15, P.bronze, 4);
  b.block(trim, -31.6, 31.6, 16, 17.4, 0, 3, false);
  b.facing(0, 0, 0, BACK - 3);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) sash(b, s * (39.4 + i * 10.8), 8, 7, 12, { frame: P.white });
  // steps, flower beds, and people with everything they own
  b.facing(Math.PI);
  for (let i = 0; i < 3; i++) b.block(STONE, -34, 34, 0.6 + i * 0.7, 0.6 + (i + 1) * 0.7, 10, 24 - i * 1.6, false);
  for (const s of [-1, 1]) {
    b.block(STONE, Math.min(s * 40, s * 74), Math.max(s * 40, s * 74), 0.6, 2.4, 14, 20, false);
    for (let i = 0; i < 6; i++) posy(b, s * (43 + i * 5.6), 2.6, 17, 2.3, i % 2 ? ['#d9705a', '#e6c04e'] : ['#e6c04e', '#efe6d2']);
    lantern(b, s * 31, 12.4, 9.4, 2.2);
  }
  figure(b, -14, 27, FOLK.traveller, 0.6, 0.6);
  figure(b, 6, 28.6, { top: '#5d6a74', bottom: '#4a4f58', holds: 'suitcase', held: '#a8623f' }, 2.9, 0.6);
  figure(b, 20, 27, { ...FOLK.mother, holds: 'bag' }, -0.6, 0.6);
  figure(b, 23.4, 27.6, folk('child'), -0.4, 0.6);
  return b;
}

// ---------------------------------------------------------------------------
// Houses

/** Four homes under one long roof, each with its door, its window, its coal and its jar of pickles. */
function rowHouse(): Site {
  const b = new Site();
  const [X, Z, HX, FRONT, BACK, EAVE] = [42, 20, 39, -5, 17, 19];
  b.facing(0).block(paint('#b5a88c', 'ground'), -X, X, 0, 0.5, -Z, Z, false).block(GREY, -HX, HX, 0.5, EAVE, FRONT, BACK).block(STONE, -HX - 0.3, HX + 0.3, 0.5, 3, FRONT - 0.3, BACK + 0.3, false);
  b.at(0, 0, (FRONT + BACK) / 2, () => gable(b, TILES, { width: 2 * HX, depth: BACK - FRONT, eave: EAVE, rise: 9, over: 2, thick: 1.1, wall: GREY, verge: VERGE, ridge: VERGE }));
  const homes = 4;
  const wide = (2 * HX) / homes;
  for (let i = 0; i < homes; i++) {
    b.facing(Math.PI, 0, 0, FRONT);
    const u = -HX + (i + 0.5) * wide;
    const [door, wood] = [u + (i % 2 ? 4.6 : -4.6), paint(['#4f7a68', '#8a5a3f', '#4a6f8c', '#7d8a5a'][i])];
    b.rect(VERGE, door - 2.7, door + 2.7, 0.5, 13.4, 0.1).rect(wood, door - 2.2, door + 2.2, 0.8, 12.8, 0.2).rect(P.dim, door - 1.6, door + 1.6, 9.2, 12, 0.3);
    couplets(b, door, 0.5, 2.7, 12.9, 0.3);
    b.drawn(luck(), door, 5.4, 0.35);
    const w = u + (i % 2 ? -4 : 4);
    b.block(STONE, w - 4.4, w + 4.4, 5.6, 6.4, 0, 0.9, false).rect(wood, w - 3.9, w + 3.9, 6.4, 13.4, 0.1).rect(P.glass, w - 3.5, w + 3.5, 6.8, 13, 0.2).rect(wood, w - 0.3, w + 0.3, 6.4, 13.4, 0.32).rect(wood, w - 3.9, w + 3.9, 10.6, 11, 0.32);
    b.rect(P.curtain, w - 3.4, w - 1.6, 6.9, 12.9, 0.25).rect(P.curtain, w + 1.6, w + 3.4, 6.9, 12.9, 0.25);
    // the stovepipe comes out over the window, and a chimney out of the roof
    b.rod(P.iron, [w + 3, 15, 0], [w + 3, 15, 3], 0.55, { sides: 7 }).rod(P.iron, [w + 3, 14.6, 3], [w + 3, 17.6, 3], 0.55, { sides: 7 });
    b.facing(0).block(GREY, -u - 1.6, -u + 1.6, EAVE + 4, EAVE + 13, 8, 11).block(VERGE, -u - 1.9, -u + 1.9, EAVE + 13, EAVE + 14, 7.7, 11.3, false);
    b.facing(0, -u, 0, BACK);
    sash(b, 0, 9, 5, 4.6, { frame: P.timber, glass: P.dim });
  }
  b.facing(Math.PI);
  // honeycomb coal, a jar, corn and chillies hung up to dry, a line of washing, a bicycle
  const [coal, jar, corn, chilli] = [paint('#47413c'), paint('#7a5238'), paint('#dba63d'), paint(RED)];
  for (let i = 0; i < 9; i++) b.rod(coal, [-30.6 + (i % 3) * 1.9, 0.5 + Math.floor(i / 3) * 1.5, 6.4], [-30.6 + (i % 3) * 1.9, 1.9 + Math.floor(i / 3) * 1.5, 6.4], 0.9, { sides: 10 });
  for (const [u, r] of [[-11, 1.9], [30, 1.7]]) b.ball(jar, u, 2, 7, r, r * 1.05, r, { round: 10, rows: 6 }).rod(jar, [u, 3.4, 7], [u, 4.6, 7], r * 0.7, { to: r * 0.86, sides: 10 }).rod(P.brown, [u, 4.6, 7], [u, 5, 7], r * 0.95, { sides: 10 });
  for (const [u, coat] of [[-19.4, corn], [-18, corn], [-0.6, chilli], [0.8, chilli], [19.6, corn]] as const) for (let k = 0; k < 4; k++) b.ball(coat, u, 15 - k * 1.7, 5.6, 0.62, 1, 0.55, { round: 6, rows: 4 });
  for (const u of [8, 27]) b.rod(P.timber, [u, 0.5, 14], [u, 11, 14], 0.35, { sides: 5 });
  washing(b, 8, 27, 10.6, 14, 0, null);
  bicycle(b, -23, 9, '#3f4a55', 0.3);
  figure(b, 16, 9.4, FOLK.grandmother, 0.5, 0.5);
  figure(b, -6, 13, folk('child'), -0.6, 0.5);
  sapling(b, -36, 0.5, 13.6, 15, 5);
  return b;
}

/** Four houses round a yard with a tree in it. The gate is in a corner, and behind it a wall, so that nobody looks in. */
function courtyard(): Site {
  const b = new Site();
  const [X, Z] = [58, 56];
  b.facing(0).block(PAVING, -X, X, 0, 0.6, -Z, Z, false);
  /** A house `wide` by `deep` whose front looks to `turn`, its middle at (x, z). */
  const house = (x: number, z: number, turn: number, wide: number, deep: number, eave: number, rise: number, bays: number, front = true): void => {
    b.facing(turn, x, 0, z);
    const [h, d] = [wide / 2, deep / 2];
    b.block(STONE, -h - 1, h + 1, 0.6, 2.4, -d - 0.6, d + 3).block(GREY, -h, h, 2.4, eave, -d, d);
    b.at(0, 0, 0, () => gable(b, TILES, { width: wide, depth: deep, eave, rise, over: 2.6, thick: 1.2, wall: GREY, verge: VERGE, ridge: VERGE }));
    for (const s of [-1, 1]) b.rod(VERGE, [s * (h + 2.4), eave + rise + 1, 0], [s * (h + 4.6), eave + rise + 4, 0], 0.7, { to: 0.3, sides: 6 });
    if (!front) return;
    // the whole front is of wood and paper, between red pillars
    b.rect(LACQUER, -h + 0.6, h - 0.6, 2.4, eave - 0.6, d + 0.1);
    const each = (wide - 2) / bays;
    for (let i = 0; i < bays; i++) {
      const u = -h + 1 + (i + 0.5) * each;
      const open = i === (bays - 1) / 2;
      b.rect(CREAM, u - each / 2 + 1, u + each / 2 - 1, open ? 3 : 7.4, eave - 3.4, d + 0.22);
      bars(b, open ? LACQUER : GREEN, u - each / 2 + 1, u + each / 2 - 1, open ? 6 : 7.4, eave - 3.4, d + 0.32, Math.round(each / 1.7), 0.28);
      if (open) b.rect(LACQUER, u - each / 2 + 1, u + each / 2 - 1, 2.8, 6, d + 0.3).rect(LACQUER, u - 0.3, u + 0.3, 2.8, eave - 3.4, d + 0.44);
    }
    b.rect(BLUE, -h + 0.6, h - 0.6, eave - 2.8, eave - 1.2, d + 0.3).rect(GILT, -h + 0.6, h - 0.6, eave - 2.2, eave - 1.8, d + 0.4);
    for (let i = 0; i <= bays; i++) b.rod(LACQUER, [-h + 1 + i * each, 2.4, d + 1.9], [-h + 1 + i * each, eave - 1.8, d + 1.9], 0.7, { sides: 8 });
  };
  house(0, 38, Math.PI, 66, 24, 22, 11, 5);
  house(40, -2, -Math.PI / 2, 44, 20, 18, 8.6, 3);
  house(-40, -2, Math.PI / 2, 44, 20, 18, 8.6, 3);
  house(12, -43, 0, 66, 17, 16.6, 7.6, 5);
  // walls close the corners
  b.facing(0);
  const wall = (x0: number, x1: number, z0: number, z1: number, high = 14): void => {
    b.block(GREY, x0, x1, 0.6, high, z0, z1);
    const along = x1 - x0 > z1 - z0;
    b.block(TILES, x0 - (along ? 0 : 0.9), x1 + (along ? 0 : 0.9), high, high + 1, z0 - (along ? 0.9 : 0), z1 + (along ? 0.9 : 0), false).block(VERGE, x0 + (along ? 0 : 0.3), x1 - (along ? 0 : 0.3), high + 1, high + 1.8, z0 + (along ? 0.3 : 0), z1 - (along ? 0.3 : 0), false);
  };
  for (const s of [-1, 1]) {
    wall(Math.min(s * 49, s * 51), Math.max(s * 49, s * 51), 20, 50);
    wall(Math.min(s * 34, s * 49), Math.max(s * 34, s * 49), 48, 50);
    wall(Math.min(s * 49, s * 51), Math.max(s * 49, s * 51), -51.4, -24);
  }
  wall(45, 50, -51.4, -49.4);
  // the gate: a roof of its own, red doors with rings, a pair of stones
  b.facing(Math.PI, -35, 0, -43);
  b.block(GREY, -14, -7, 0.6, 20, -7, 8).block(GREY, 7, 14, 0.6, 20, -7, 8).block(STONE, -7, 7, 0.6, 1.8, -6, 10, false);
  b.at(0, 0, 0.5, () => gable(b, TILES, { width: 28, depth: 15, eave: 20, rise: 7.4, over: 2.2, thick: 1.2, wall: GREY, verge: VERGE, ridge: VERGE }));
  b.rect(LACQUER, -7, 7, 1.8, 15, 4).rect(paint('#8f2f24'), -5.6, 5.6, 1.8, 13.4, 4.15).rect(P.dark, -0.15, 0.15, 1.8, 13.4, 4.3).rect(BLUE, -7, 7, 15, 20, 4.1).rect(GILT, -6, 6, 16.4, 16.9, 4.25);
  for (const s of [-1, 1]) {
    b.disc(GILT, s * 1.5, 7.6, 0.75, 4.35, 10).disc(P.dark, s * 1.5, 7.2, 0.4, 4.45, 8);
    for (const x of [-3.2, 3.2]) b.disc(GILT, x, 14.3, 0.55, 4.25, 8);
    b.block(STONE, s * 7.4 - 1.2, s * 7.4 + 1.2, 0.6, 3, 8.4, 11.4).rod(STONE, [s * 7.4 - 0.9, 4.8, 9.9], [s * 7.4 + 0.9, 4.8, 9.9], 1.9, { sides: 14 });
    lantern(b, s * 4.6, 16.6, 7.6, 1.6, 20.4);
  }
  b.drawn(sign('gate', 7, 1.9, (pen) => pen.ground('#2f3a36').text('勤俭持家', 3.5, 0.95, 1.4, gold, { type: 'kai', apart: 0.08 })), 0, 17.4, 4.3);
  // the screen behind it
  b.facing(0).block(GREY, 29, 43, 0.6, 13, -27.4, -25.4).block(TILES, 28, 44, 13, 14, -28.4, -24.4, false).block(VERGE, 28.4, 43.6, 14, 14.8, -26.9, -25.9, false);
  b.facing(Math.PI, 36, 0, -27.4);
  b.rect(CREAM, -5.4, 5.4, 3, 11.4, 0.1).rect(paint(RED), -2.6, 2.6, 4.6, 9.8, 0.2).drawn(sign('screen', 5, 5, (pen) => pen.ground(RED).text('福', 2.5, 2.5, 4.2, gold, { type: 'kai' })), 0, 4.7, 0.3);
  // the yard: a date tree, a tank with goldfish, a table to play chess at, a bird in a cage
  b.facing(Math.PI);
  sapling(b, 9, 0.6, -6, 27, 11);
  b.rod(STONE, [-12, 0.6, 0], [-12, 5.4, 0], 2.8, { to: 3.6, sides: 12, casts: true }).rod(paint('#93b0b2', 'bare'), [-12, 5.3, 0], [-12, 5.5, 0], 3.1, { sides: 12 });
  for (const [u, w] of [[-13, 0.6], [-11.2, -0.8]]) b.ball(paint('#d9703a', 'bare'), u, 5.6, w, 0.8, 0.3, 0.45);
  b.rod(STONE, [2, 0.6, 14], [2, 5.4, 14], 1, { sides: 9 }).rod(STONE, [2, 5.4, 14], [2, 6.2, 14], 3.4, { sides: 14 });
  for (const [u, w] of [[-3, 14], [7, 14]]) b.rod(STONE, [u, 0.6, w], [u, 3.4, w], 1.2, { to: 1.4, sides: 9 });
  figure(b, -3, 14, { ...FOLK.grandfather, holds: undefined, sits: true }, -Math.PI / 2 + Math.PI, 3.4);
  figure(b, 7, 14, { top: '#6b7a8a', bottom: '#4f4a45', hair: 'white', sits: true }, -Math.PI / 2, 3.4);
  for (const [u, w] of [[-20, -18], [20, -18], [-20, 20], [20, 20]]) {
    b.rod(paint('#a8613f'), [u, 0.6, w], [u, 3, w], 1.5, { to: 2, sides: 10 });
    posy(b, u, 3.6, w, 2, ['#d9705a', '#e6c04e']);
  }
  bicycle(b, -21, 4, '#3f4a55', 1.2);
  bush(b, 53.6, 0.6, 52, 1.8);
  bush(b, -54, 0.6, -50, 2);
  return b;
}

/** Six floors and three stairs, and no two balconies closed in alike. */
function flats(): Site {
  const b = new Site();
  const [X, Z, HX, FRONT, BACK, STOREY] = [66, 23, 63, -8, 17, 18.6];
  const [wall, band, base] = [paint('#dccbaa'), paint('#c08a6a'), paint('#a69c8a')];
  const TALL = 0.6 + 6 * STOREY;
  b.facing(0).block(P.pavement, -X, X, 0, 0.6, -Z, Z, false).block(wall, -HX, HX, 0.6, TALL, FRONT, BACK).block(base, -HX - 0.3, HX + 0.3, 0.6, 4.4, FRONT - 0.3, BACK + 0.3, false);
  b.at(0, 0, (FRONT + BACK) / 2, () => {
    parapet(b, wall, 2 * HX, BACK - FRONT, TALL, 0, 3);
    for (const x of [-42, 0, 42]) hut(b, wall, x, TALL + 0.4, 5, 11, 9, 8);
    for (const x of [-56, -28, -15, 14, 28, 56]) sunHeater(b, x, TALL + 0.4, -2);
  });
  const glazed = ['open', 'white', 'green', 'open', 'white', 'cage', 'white', 'open', 'green', 'cage'];
  for (let stair = 0; stair < 3; stair++) {
    const middle = -42 + stair * 42;
    for (let floor = 0; floor < 6; floor++) {
      const v = 0.6 + floor * STOREY;
      b.facing(Math.PI, middle, 0, FRONT);
      for (const s of [-1, 1]) {
        // a balcony to each home, and a bedroom beside it
        const [u, look] = [s * 6.6, glazed[(stair * 7 + floor * 3 + (s > 0 ? 1 : 0)) % glazed.length]];
        b.block(band, u - 5.6, u + 5.6, v, v + 7, 0, 5.6);
        b.block(wall, u - 5.6, u + 5.6, v + STOREY - 1.2, v + STOREY, 0, 5.6, false);
        if (look === 'open') {
          b.rect(P.dim, u - 5, u + 5, v + 7, v + 15.4, 0.1).rect(P.white, u - 0.2, u + 0.2, v + 7, v + 15.4, 0.2);
          washing(b, u - 4.6, u + 4.6, v + 15, 4.4, stair + floor, v + 7);
        } else {
          const frame = { white: P.white, green: GREEN, cage: P.steel }[look] ?? P.white;
          b.rect(P.glass, u - 5.5, u + 5.5, v + 7, v + STOREY - 1.2, 5.5);
          for (const k of [-5.4, -1.8, 1.8, 5.4]) b.rect(frame, u + k - 0.25, u + k + 0.25, v + 7, v + STOREY - 1.2, 5.62);
          b.rect(frame, u - 5.6, u + 5.6, v + 14.2, v + 14.6, 5.62);
          if (look === 'cage') guard(b, P.steel, u - 5.4, u + 5.4, v + 7, v + STOREY - 1.2, 6, 9, 0.18, 5.55);
          for (const side of [-1, 1]) b.at(u + side * 5.6, v + 7, 2.8, () => b.rect(P.glass, -2.6, 2.6, 0, STOREY - 8.2, 0.05), (side * Math.PI) / 2);
        }
        sash(b, s * 16, v + 6, 6.4, 7.6, { frame: P.white, inside: (floor + stair) % 3 ? 'both' : 'one', sill: base });
        if ((floor * 2 + stair + (s > 0 ? 1 : 0)) % 3) airCon(b, s * 16 + 1, v + 1, 0.4);
      }
      // the back: kitchens on both sides of the stairs
      b.facing(0, -middle, 0, BACK);
      b.rect(band, -3.4, 3.4, v, v + STOREY, 0.05);
      if (floor) sash(b, 0, v + 1, 4.4, 5, { frame: P.white, glass: P.dim });
      for (const s of [-1, 1]) {
        sash(b, s * 9.4, v + 6.6, 5.4, 6.4, { frame: P.white, inside: 'one' });
        sash(b, s * 17, v + 8, 3, 4.4, { frame: P.white, leaves: 1, glass: P.dim });
        if ((floor + stair + (s > 0 ? 1 : 0)) % 4 === 0) airCon(b, s * 14, v + 2, 0.3);
      }
    }
    // the way in, under a slab, with bills stuck beside it
    b.facing(0, -middle, 0, BACK);
    b.rect(P.dark, -2.8, 2.8, 0.6, 12.4, 0.2).block(base, -4.4, 4.4, 13, 14, 0, 4.6, false);
    b.board(sign(`stair-${stair}`, 5.4, 1.8, (pen) => pen.ground('#3f6a8c').text(`${stair + 1}单元`, 2.7, 0.9, 1.3, cream, { type: 'hei' })), P.white, 0, 14.4, 0.1, 0.3);
    b.drawn(sign('bills', 3, 3, (pen) => pen.ground('#e8dfc6').fill(0.2, 1.4, 1.4, 2.8, '#d98a3a').fill(1.7, 2.8, 1.1, 2.6, '#8fb0b8').fill(0.4, 1.6, 0.2, 1.1, '#c9d08a')), 5, 6, 0.1);
  }
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * HX, 0, (FRONT + BACK) / 2);
    for (let floor = 1; floor < 7; floor++) b.rect(band, -12.5, 12.5, floor * STOREY - 0.6, floor * STOREY + 0.6, 0.08);
    b.drawn(sign('block', 7, 7, (pen) => pen.ground('#dccbaa').disc(3.5, 3.5, 3.2, RED).disc(3.5, 3.5, 2.8, '#efe6cf').text('3', 3.5, 3.5, 4.4, RED, { type: 'latin' })), 0, 88, 0.15);
    b.drawn(sign('estate', 6, 22, (pen) => pen.ground('#dccbaa').down('向阳新村', 3, 21.4, 4.6, RED, { type: 'hei', apart: 0.1 }), 9), 0, 62, 0.15);
  }
  b.facing(Math.PI);
  for (const u of [-58, -21, 21, 58]) sapling(b, u, 0.6, 17.6, 15, 5);
  for (const [u0, u1] of [[-54, -26], [-16, 16], [26, 54]]) b.block(P.hedge, u0, u1, 0.6, 4, 16, 18.4, false);
  figure(b, -3, 21, FOLK.mother, 1.2, 0.6);
  figure(b, 1, 21.4, FOLK.girl, 1.2, 0.6);
  bicycle(b, 40, 20.4, '#3f4a55', 0.1);
  bicycle(b, 45, 20.6, '#8a4a3a', 0.1);
  return b;
}

// ---------------------------------------------------------------------------
// Shops

/** Noodles, haircuts, buckets and brooms, and fruit: four shops below and somebody's curtains above. */
function shops(): Site {
  const b = new Site();
  const [X, Z, HX, FRONT, BACK, GROUND, TALL] = [50, 22, 48, -8, 20, 24, 43];
  const wall = paint('#e2d6bb');
  b.facing(0).block(P.pavement, -X, X, 0, 0.6, -Z, Z, false).block(wall, -HX, HX, 0.6, TALL, FRONT, BACK);
  b.at(0, 0, (FRONT + BACK) / 2, () => {
    parapet(b, wall, 2 * HX, BACK - FRONT, TALL, 0, 2.6);
    hut(b, wall, -24, TALL + 0.4, 5, 10, 9, 8);
    for (const x of [16, 24]) b.rod(P.steel, [x, TALL + 0.4, 4], [x, TALL + 7, 4], 2.4, { sides: 12, casts: true });
  });
  b.facing(Math.PI, 0, 0, FRONT);
  const SHOPS = [
    { name: '老张面馆', small: '手工拉面 炒菜 凉菜', ground: RED, ink: '#f7df8a', type: 'kai' },
    { name: '发型工作室', small: '剪发 烫发 染发', ground: '#3a4350', ink: cream, type: 'hei' },
    { name: '五金日杂', small: '水暖 电料 锁具 油漆', ground: '#2f6496', ink: cream, type: 'hei' },
    { name: '鲜果多', small: '批发 零售', ground: '#4f8a4a', ink: '#f7e28a', type: 'hei' },
  ] as const;
  SHOPS.forEach(({ name, small, ground, ink, type }, i) => {
    const u = -36 + i * 24;
    b.block(GREY_DARK, u - 12, u - 11.2, 0.6, GROUND, 0, 0.8, false).block(GREY_DARK, u + 11.2, u + 12, 0.6, GROUND, 0, 0.8, false);
    b.board(sign(`shop-${i}`, 22, 5.4, (pen) => pen.ground(ground).text(name, 11, 3.2, 3.2, ink, { type, max: 17, apart: 0.06 }).text(small, 11, 0.95, 1.1, ink, { type: 'hei', max: 19 })), P.steel, u, 17.4, 0.2, 1.2);
    b.rect(paint('#5b5148', 'bare'), u - 11, u + 11, 0.6, 17, 0.1);
    b.facing(Math.PI, 0, 0, FRONT);
    if (i < 3) slidingDoors(b, u + (i === 1 ? 4 : 0), 8, 13.4, 0.25, i === 1 ? P.dark : P.alu);
    ribbon(b, u - 9, u + 9, 27.4, 8.4, 4, ['ncnh', 'cnnc', 'nhcn', 'nncn'][i], { frame: P.white });
    airCon(b, u + 6, 36.4, 0.4);
  });
  // noodles: steam from the pot, stools outside, a lantern each side
  const wood = paint('#a9774a');
  for (const u of [-44.6, -27.4]) lantern(b, u, 13.4, 3, 1.9, 16.8, true);
  for (const [u, w] of [[-42, 7], [-31, 8]]) {
    b.block(wood, u - 2.2, u + 2.2, 4.6, 5.2, w - 2.2, w + 2.2, false).rod(P.iron, [u, 0.6, w], [u, 4.6, w], 0.4, { sides: 5 });
    for (const s of [-1, 1]) b.rod(paint(RED), [u + s * 3.6, 0.6, w], [u + s * 3.6, 3, w], 1, { to: 0.8, sides: 8 });
    b.rod(P.white, [u, 5.2, w], [u, 6, w], 0.7, { to: 1, sides: 8 });
  }
  figure(b, -45.6, 7, { ...FOLK.clerk, holds: undefined, sits: true }, Math.PI / 2, 3);
  // the barber's pole turns in three colours
  b.block(P.dark, -21.8, -20, 6, 6.8, 0.2, 2.6, false).block(P.dark, -21.8, -20, 14, 14.8, 0.2, 2.6, false).rod(P.white, [-20.9, 6.8, 1.6], [-20.9, 14, 1.6], 0.8, { sides: 9 });
  for (let k = 0; k < 4; k++) b.rod(paint(k % 2 ? '#3f6a8c' : RED), [-20.9, 7.2 + k * 1.7, 1.6], [-20.9, 7.9 + k * 1.7, 1.6], 0.86, { sides: 9 });
  b.drawn(sign('haircut', 5, 7, (pen) => pen.ground('#efe6d0').text('剪发', 2.5, 5, 2, '#3a4350', { type: 'hei' }).text('15元', 2.5, 2.2, 2, RED, { type: 'hei' })), -15.4, 5, 0.3);
  // hardware: buckets, brooms, a ladder
  for (let i = 0; i < 4; i++) b.rod(paint([RED, '#4a6f8c', '#dba63d', '#4f7a68'][i]), [4 + (i % 2) * 3, 0.6, 3.4 + Math.floor(i / 2) * 3], [4 + (i % 2) * 3, 3.4, 3.4 + Math.floor(i / 2) * 3], 1.05, { to: 1.4, sides: 10 });
  for (let i = 0; i < 4; i++) b.rod(wood, [19 + i * 0.9, 0.8, 3], [19 + i * 0.7, 13, 0.6], 0.2, { sides: 4 }).rod(paint(['#dba63d', '#8f6a4a'][i % 2], 'ribs'), [19 + i * 0.9, 0.8, 3], [19 + i * 0.86, 3.6, 2.5], 0.7, { to: 0.4, sides: 6 });
  // fruit: a wall of colour in boxes, melons on the ground
  const [boxes, FRUIT] = [P.crate, ['#d9703a', '#b8392b', '#dcc04a', '#8fa84a', '#7a5a7f', '#e0a55a']];
  for (let row = 0; row < 3; row++) b.block(wood, 25, 46.4, 0.6, 1.4 + row * 2.4, 8 - row * 2.4, 10.2 - row * 2.4, false);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
    const u = 27.6 + i * 5.4;
    b.block(boxes, u - 2.5, u + 2.5, 1.4 + row * 2.4, 3 + row * 2.4, 7.4 - row * 2.4, 10.4 - row * 2.4, false);
    for (let k = 0; k < 6; k++) b.ball(paint(FRUIT[(row * 2 + i) % 6]), u - 1.6 + (k % 3) * 1.6, 3.2 + row * 2.4, 8.2 - row * 2.4 + Math.floor(k / 3) * 1.4, 0.78, 0.78, 0.78, { round: 6, rows: 4 });
  }
  for (const u of [26, 28.8, 31.4]) b.ball(paint('#6f8a4a', 'ribs'), u, 1.9, 12.4, 1.5, 1.3, 1.3, { round: 9, rows: 6 });
  b.facet(paint('#4f8a4a', 'ribs'), [[24.6, 14, 11], [47.4, 14, 11], [47.4, 17, 0.4], [24.6, 17, 0.4]]).facet(P.white, [[47.4, 13.6, 11], [24.6, 13.6, 11], [24.6, 16.6, 0.4], [47.4, 16.6, 0.4]], false);
  for (const u of [25.4, 46.6]) b.rod(P.steel, [u, 0.6, 10.6], [u, 14, 10.6], 0.25, { sides: 5 });
  figure(b, 21, 11.6, FOLK.mother, -1.8, 0.6);
  // the ends and the back
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * HX, 0, (FRONT + BACK) / 2);
    sash(b, -4, 28, 6, 7, { frame: P.white, inside: 'one' });
    b.drawn(sign('wall', 18, 5, (pen) => pen.ground('#e2d6bb').text(s < 0 ? '文明经营' : '诚信为本', 9, 2.5, 3.6, RED, { type: 'hei', apart: 0.1 }), 10), 0, 14, 0.1);
  }
  b.facing(0, 0, 0, BACK);
  for (let i = 0; i < 4; i++) {
    const u = -36 + i * 24;
    b.rect(P.bronze, u - 8, u - 3, 0.6, 13, 0.12);
    sash(b, u + 4, 6, 6, 6, { frame: P.white, glass: P.dim });
    sash(b, u, 28, 8, 7, { frame: P.white, inside: 'both' });
    airCon(b, u + 9, 27, 0.3);
  }
  return b;
}

/** Papers, maps, telephone cards and cold drinks, all through one window. */
function newsStand(): Site {
  const b = new Site();
  const [green, roof] = [paint('#4f7a68'), paint('#3f6456', 'ribs')];
  b.facing(0).block(P.pavement, -12, 12, 0, 0.5, -8, 8, false).block(green, -9, 9, 0.5, 14.6, -2, 6.4);
  b.block(roof, -11, 11, 14.6, 16, -7, 7.6).block(green, -9.6, 9.6, 16, 16.8, -4, 6.8, false);
  b.facing(Math.PI, 0, 0, -2);
  b.rect(paint('#efe4c8', 'window'), -8, 8, 6, 14, 0.1).rect(P.dark, -3, 3, 8, 13.4, 0.2);
  b.board(sign('papers', 19, 3, (pen) => pen.ground('#3f6456').text('书 报 亭', 9.5, 1.5, 2.2, cream, { type: 'hei' })), roof, 0, 16, 4, 0.5);
  const COVERS = [RED, '#4c6d86', '#dcae45', '#7f9a5a', '#d98aa0', '#efe6d2', '#8a6f9a', '#c8743c'];
  for (const s of [-1, 1]) for (let row = 0; row < 3; row++) for (let i = 0; i < 3; i++) b.rect(paint(COVERS[(row * 3 + i + (s > 0 ? 4 : 0)) % 8], 'bare'), s * 5.6 - 2.1 + i * 1.5, s * 5.6 - 0.8 + i * 1.5, 6.6 + row * 2.4, 8.6 + row * 2.4, 0.22);
  b.block(P.box, -8.6, 8.6, 5, 5.7, 0, 3.4, false);
  for (let i = 0; i < 9; i++) b.block(paint(COVERS[(i * 3) % 8], 'bare'), -7.8 + i * 1.75, -6.5 + i * 1.75, 5.7, 6.1, 0.8, 2.8, false);
  // the freezer, with an umbrella over it
  b.block(P.white, 5, 10.6, 0.5, 5, 3.8, 5.9).rect(paint('#5d8ba0'), 5.2, 10.4, 1.4, 3.8, 6);
  figure(b, -3.4, 5.2, { ...FOLK.grandfather, holds: undefined }, Math.PI, 0.5);
  figure(b, 0, 0.6, { top: '#8a5a6f', bottom: '#4a4139' }, 0, 1);
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * 9, 0, 2.2);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) b.rect(paint(COVERS[(row * 5 + i * 3) % 8], 'bare'), -3.4 + i * 1.8, -1.9 + i * 1.8, 5 + row * 2.9, 7.4 + row * 2.9, 0.12);
  }
  b.facing(0, 0, 0, 6.4);
  b.rect(P.dark, -2, 2, 0.5, 11, 0.1);
  return b;
}

/** A bowl of concrete on a stalk of brick, with good advice down its side. */
function waterTower(): Site {
  const b = new Site();
  const [bowl, brick] = [paint('#c9c0ac'), paint('#a5654d', 'bricks')];
  b.facing(Math.PI);
  b.rod(STONE, [0, 0, 0], [0, 2, 0], 13.4, { sides: 16, casts: true }).rod(brick, [0, 2, 0], [0, 104, 0], 9.4, { to: 7.4, sides: 16, casts: true });
  for (const v of [30, 58, 86]) b.rod(paint('#8a5541'), [0, v, 0], [0, v + 1.6, 0], 9.6 - (v / 102) * 2, { sides: 16 });
  b.rod(bowl, [0, 104, 0], [0, 118, 0], 7.6, { to: 14.4, sides: 20, casts: true }).rod(bowl, [0, 118, 0], [0, 136, 0], 14.4, { sides: 20, casts: true }).rod(bowl, [0, 136, 0], [0, 142, 0], 14.8, { to: 3, sides: 20, casts: true });
  b.rod(paint(RED), [0, 119.4, 0], [0, 121, 0], 14.5, { sides: 20 }).rod(paint(RED), [0, 133, 0], [0, 134.6, 0], 14.5, { sides: 20 });
  b.rod(bowl, [0, 142, 0], [0, 146, 0], 2.4, { sides: 10 }).rod(P.iron, [0, 146, 0], [0, 152, 0], 0.25, { sides: 4 });
  for (const turn of [0, Math.PI]) {
    b.at(0, 0, 0, () => {
      b.drawn(sign('advice', 6, 40, (pen) => pen.ground('#a5654d').down('节约用水', 3, 38.6, 5.4, '#f0e6cf', { type: 'hei', apart: 0.7 }), 9), 0, 40, 8.9);
      b.at(0, 123, 0, () => b.drawn(sign('waterworks', 13, 7, (pen) => pen.ground('#c9c0ac').text('水厂', 6.5, 3.5, 5.6, RED, { type: 'hei', apart: 0.1 }), 10), 0, 0.6, 14.5));
    }, turn);
  }
  b.rect(P.dark, -2.4, 2.4, 2, 12, 9.3).rect(paint('#6f7f6c'), -2, 2, 2, 11.4, 9.4);
  for (const [v, turn] of [[24, 1.5], [52, 1.5], [80, 1.5], [24, -1.5], [52, -1.5], [80, -1.5]]) b.at(0, v, 0, () => b.rect(P.white, -1.5, 1.5, 0, 5, 9.4 - (v / 102) * 2).rect(P.dim, -1.1, 1.1, 0.4, 4.6, 9.5 - (v / 102) * 2), turn);
  // a ladder up to the bowl, which keeps to the shaft as that grows thinner
  const out = (v: number): number => 9.9 - ((v - 2) / 102) * 2;
  b.at(0, 0, 0, () => {
    for (const u of [-0.8, 0.8]) {
      b.rod(P.steel, [u, 13, out(13)], [u, 104, out(104)], 0.16, { sides: 4 });
      for (let v = 16; v < 104; v += 14.5) b.rod(P.steel, [u, v, out(v) - 0.8], [u, v, out(v)], 0.14, { sides: 3 });
    }
    for (let v = 14; v < 104; v += 2) b.rod(P.steel, [-0.8, v, out(v)], [0.8, v, out(v)], 0.14, { sides: 3 });
  }, -0.7);
  return b;
}

export const CHINA_TOWN: Kinds = {
  'station-cn': { '': station },
  'row-house-cn': { '': rowHouse },
  'courtyard-cn': { '': courtyard },
  'flats-cn': { '': flats },
  'shops-cn': { '': shops },
  'news-stand-cn': { '': newsStand },
  'water-tower-cn': { '': waterTower },
};
