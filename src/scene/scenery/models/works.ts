import { paint } from '../../drawing/ink';
import { here } from '../kit/country';
import { P, airCon, bars, bush, gable, hut, parapet, ribbon, sash } from '../kit/parts';
import { FOLK, figure } from '../kit/people';
import type { SignPen } from '../kit/pen';
import { drawing } from '../kit/sheet';
import { INKS, slidingDoors } from '../kit/shell';
import { type Kinds, Site, type Spot } from '../kit/site';
import { TOWN, badge } from '../kit/town';
import { digger } from '../kit/vehicles';
import { lattice } from './railway';

/** Where things are made, kept and sent off from, and where the current comes from. */

const { red, cream, navy } = INKS;
const YARD = paint('#aca392', 'plain', 0.4);
const EARTH = paint('#b79c74', 'ground');
const CONCRETE = paint('#bdb5a4');
const BRICK = paint('#a5654d', 'bricks');
const BRICK_DARK = paint('#8a5541');
const RAIL = paint('#8d9391');
const GALVANISED = paint('#a3a8a4');
const CRIMSON = paint('#c1503c');

const sign = (name: string, width: number, height: number, draw: (pen: SignPen) => void, px = 14) => drawing(`works:${name}`, width, height, draw, px);

/** A ladder up a round wall, inside hoops that keep whoever climbs from falling. */
function ladder(b: Site, r: number, v0: number, v1: number, turn: number): void {
  b.at(0, 0, 0, () => {
    b.at(0, 0, r, () => {
      for (const s of [-1, 1]) b.rod(RAIL, [s * 0.9, v0, 0.6], [s * 0.9, v1 + 2, 0.6], 0.16, { sides: 4 });
      for (let v = v0 + 1.2; v < v1; v += 2) b.rod(RAIL, [-0.9, v, 0.6], [0.9, v, 0.6], 0.12, { sides: 3 });
      for (let v = v0 + 9; v < v1; v += 5) b.rod(RAIL, [-1.3, v, 0.7], [-1.1, v, 2.4], 0.14, { sides: 3 }).rod(RAIL, [-1.1, v, 2.4], [1.1, v, 2.4], 0.14, { sides: 3 }).rod(RAIL, [1.1, v, 2.4], [1.3, v, 0.7], 0.14, { sides: 3 });
    });
  }, turn);
}

/** Railings round a circle. */
function railing(b: Site, r: number, v: number, high: number, posts: number, coat = RAIL): void {
  const at = (i: number, up: number): Spot => [r * Math.cos((i / posts) * Math.PI * 2), v + up, r * Math.sin((i / posts) * Math.PI * 2)];
  b.dear(2, () => {
    for (let i = 0; i < posts; i++) {
      b.rod(coat, at(i, 0), at(i, high), 0.17, { sides: 4 });
      for (const up of [high * 0.5, high]) b.rod(coat, at(i, up), at(i + 1, up), 0.17, { sides: 4 });
    }
  });
}

// ---------------------------------------------------------------------------
// A factory, and what stands beside it

/** Light falls in from the north through a roof like the teeth of a saw. */
function factory(): Site {
  const b = new Site();
  const [X, Z] = [60, 42];
  const [glass, roof, trim, green] = [paint('#8fa3a4', 'ribs'), paint('#7a6f66', 'ribs'), paint('#d9ceb4'), paint('#5f7f76', 'ribs')];
  const [HX, FRONT, BACK, EAVE] = [54, -24, 38, 30];
  b.facing(0).block(YARD, -X, X, 0, 0.6, -Z, Z, false).block(BRICK, -HX, 26, 0.6, EAVE, FRONT, BACK).block(CONCRETE, -HX - 0.6, 26.6, 0.6, 3, FRONT - 0.6, BACK + 0.6, false);
  // five teeth: the steep side is all glass
  const teeth = 5;
  const long = (HX + 26) / teeth;
  for (let i = 0; i < teeth; i++) {
    const [x0, x1] = [-HX + i * long, -HX + (i + 1) * long];
    b.facing(0).prism(BRICK, [[x0, EAVE], [x1, EAVE], [x0 + 1.4, EAVE + 13]], FRONT, BACK);
    b.facet(roof, [[x0 + 1.2, EAVE + 13.6, BACK + 1], [x1 + 0.4, EAVE + 0.5, BACK + 1], [x1 + 0.4, EAVE + 0.5, FRONT - 1], [x0 + 1.2, EAVE + 13.6, FRONT - 1]]);
    b.facet(glass, [[x0 - 0.2, EAVE + 1, FRONT + 1], [x0 - 0.2, EAVE + 1, BACK - 1], [x0 + 1.2, EAVE + 12.4, BACK - 1], [x0 + 1.2, EAVE + 12.4, FRONT + 1]]);
    b.facet(trim, [[x0 + 0.9, EAVE + 12.4, FRONT - 1], [x0 + 0.9, EAVE + 12.4, BACK + 1], [x0 + 1.2, EAVE + 13.8, BACK + 1], [x0 + 1.2, EAVE + 13.8, FRONT - 1]]);
    for (const z of [FRONT - 1, BACK + 1]) b.rod(trim, [x0 + 1.2, EAVE + 13.4, z], [x1, EAVE + 0.4, z], 0.6, { sides: 4 });
    b.rod(GALVANISED, [x0 + 8, EAVE + 7, 6], [x0 + 8, EAVE + 13, 6], 1.5, { sides: 9 }).rod(GALVANISED, [x0 + 8, EAVE + 13, 6], [x0 + 8, EAVE + 14.4, 6], 2.3, { to: 1.2, sides: 9 });
  }
  for (const [turn, z] of [[Math.PI, FRONT], [0, BACK]]) {
    b.facing(turn, -14, 0, z);
    for (let i = 0; i <= teeth; i++) b.block(BRICK, -40 + i * long - 1.1, -40 + i * long + 1.1, 3, EAVE, 0, 1, false);
    for (let i = 0; i < teeth; i++) {
      const u = -40 + (i + 0.5) * long;
      if (turn && i === 1) {
        // a gate for lorries
        b.rect(BRICK_DARK, u - 6.6, u + 6.6, 0.6, 22, 0.08).rect(green, u - 5.8, u + 5.8, 0.6, 20, 0.2).block(GALVANISED, u - 6.4, u + 6.4, 20, 22.4, 0, 1.6, false);
        continue;
      }
      for (const k of [-3.4, 3.4]) {
        b.rect(BRICK_DARK, u + k - 2.8, u + k + 2.8, 8, 21.4, 0.08).disc(BRICK_DARK, u + k, 21.4, 2.8, 0.08, 14).rect(P.dim, u + k - 2.2, u + k + 2.2, 8.8, 21.4, 0.2).disc(P.dim, u + k, 21.4, 2.2, 0.2, 14).rect(P.ivory, u + k - 0.15, u + k + 0.15, 8.8, 23.4, 0.32);
        for (const v of [13, 17.2, 21.4]) b.rect(P.ivory, u + k - 2.2, u + k + 2.2, v - 0.12, v + 0.12, 0.32);
      }
    }
  }
  b.facing(Math.PI, -14, 0, FRONT);
  b.board(sign('factory', 34, 4, (pen) => badge(pen.ground('#efe6d0'), 4, 2, 1.4).text(here(`${TOWN}製作所`, '第一机械厂', 'MACHINE WORKS'), 20, 2, 3, navy, { type: 'heavy', max: 26, apart: 0.2 })), GALVANISED, 8, 25, 0.8, 0.6);
  // the office
  b.facing(0).block(trim, 27, 56, 0.6, 33, FRONT - 8, 12);
  b.at(41.5, 0, -10, () => {
    parapet(b, trim, 29, 44, 33, 0, 2);
    airCon(b, 0, 33.4, 6);
    airCon(b, 8, 33.4, 6);
    hut(b, trim, -6, 33.4, 12, 11, 9, 9);
  });
  b.facing(Math.PI, 41.5, 0, FRONT - 8);
  slidingDoors(b, 0, 9, 13, 0.15, P.bronze);
  b.block(BRICK_DARK, -7, 7, 14.4, 15.6, 0, 4.4, false);
  for (const u of [-9.8, 9.8]) sash(b, u, 6, 6, 6.6, { inside: 'blind' });
  ribbon(b, -13, 13, 21, 7.6, 6, 'nhnnch');
  b.facing(Math.PI / 2, 56, 0, -10);
  for (const v of [6, 21]) ribbon(b, -18, 18, v, 7, 8, v > 9 ? 'nnhnncnn' : 'nhnn');
  b.facing(0, 41.5, 0, 12);
  sash(b, -5, 21, 8, 6.6);
  b.rect(P.bronze, 4, 9, 0.6, 13, 0.15);
  // tanks behind the office, joined by pipes to the hall
  b.facing(0);
  for (const [x, z, r, high] of [[36, 27, 6, 24], [50, 29, 5, 18]]) {
    b.rod(CONCRETE, [x, 0, z], [x, 1.6, z], r + 0.8, { sides: 14 }).rod(GALVANISED, [x, 1.6, z], [x, high, z], r, { sides: 16, casts: true }).rod(GALVANISED, [x, high, z], [x, high + 2.6, z], r, { to: 0.6, sides: 16, casts: true });
    for (const v of [high * 0.35, high * 0.7]) b.rod(RAIL, [x, v, z], [x, v + 0.5, z], r + 0.15, { sides: 16 });
  }
  b.rod(CRIMSON, [26, 20, 27], [30.4, 20, 27], 0.8, { sides: 7 }).rod(paint('#dba63d'), [41.8, 13, 27.6], [45.2, 13, 28.6], 0.7, { sides: 7 }).rod(paint('#dba63d'), [26, 10, 33], [47, 10, 33], 0.7, { sides: 7 });
  // the yard in front: crates, drums, a man with a list
  b.facing(Math.PI);
  for (const [u, v, w] of [[36, 0.6, 33], [43, 0.6, 34], [39.4, 6.2, 33.4]]) b.block(P.crate, u - 3, u + 3, v, v + 5.6, w - 3, w + 3);
  for (let i = 0; i < 5; i++) b.rod(paint(['#4c7f94', '#c1503c', '#5f7f76'][i % 3]), [48.6 + (i % 3) * 3.6, 0.6, 29 + Math.floor(i / 3) * 3.6], [48.6 + (i % 3) * 3.6, 6, 29 + Math.floor(i / 3) * 3.6], 1.7, { sides: 10, casts: true });
  figure(b, 32, 36, FOLK.worker, 0.9, 0.6);
  figure(b, -34, 38, FOLK.clerk, 0.2, 0.6);
  for (const u of [-54, -20]) bush(b, u, 0.6, 38.6, 2);
  return b;
}

/** It stands beside a factory or a bath house, and smokes only in stories. */
function chimney(): Site {
  const b = new Site();
  b.facing(Math.PI);
  b.block(CONCRETE, -9, 9, 0, 2, -9, 9).block(BRICK, -7.6, 7.6, 2, 18, -7.6, 7.6).block(CONCRETE, -8.2, 8.2, 18, 20, -8.2, 8.2, false);
  const r = (v: number): number => 7 - (v - 20) * 0.0165;
  const TOP = 216;
  const bands = 7;
  for (let i = 0; i < bands; i++) {
    const [v0, v1] = [20 + (i * (TOP - 20)) / bands, 20 + ((i + 1) * (TOP - 20)) / bands];
    b.rod(BRICK, [0, v0, 0], [0, v1, 0], r(v0), { to: r(v1), sides: 14, casts: true }).rod(paint('#5d5b57'), [0, v1 - 1, 0], [0, v1, 0], r(v1) + 0.25, { sides: 14 });
  }
  b.rod(BRICK_DARK, [0, TOP - 8, 0], [0, TOP, 0], r(TOP) + 0.2, { to: r(TOP) + 1.6, sides: 14, casts: true }).rod(CONCRETE, [0, TOP, 0], [0, TOP + 1.6, 0], r(TOP) + 1.8, { sides: 14 }).rod(P.dark, [0, TOP + 1.6, 0], [0, TOP + 1.7, 0], r(TOP) - 0.4, { sides: 14 });
  ladder(b, r(110) + 0.4, 21, TOP - 10, Math.PI * 0.75);
  b.rod(P.iron, [0, TOP, r(TOP) + 1.8], [0, TOP + 7, r(TOP) + 1.8], 0.2, { sides: 4 });
  const down = sign('chimney', 5.4, 30, (pen) => pen.ground('#a5654d').down(here(`${TOWN}製作所`, '安全生产', 'WORKS'), 2.7, 29, 4.6, '#f0e6cf', { type: 'heavy', max: 28, apart: 0.24 }));
  for (const turn of [0, Math.PI]) b.at(0, 158, 0, () => b.drawn(down, 0, 0, r(158) + 0.1), turn);
  b.rect(P.iron, -3, 3, 2, 11, 7.8).rect(paint('#7b7d79'), -2.4, 2.4, 2.4, 10.4, 7.95).disc(P.dark, 1.4, 6.4, 0.4, 8.05);
  return b;
}

/** Long walls of brick, a row of doors, and a platform for carts. */
function warehouse(): Site {
  const b = new Site();
  const [X, Z] = [60, 25];
  const [stone, door, tiles] = [paint('#cbbfa5'), paint('#5d7064', 'boards'), paint('#5f666a', 'pantiles')];
  const [HX, FRONT, BACK, EAVE] = [56, -13, 21, 40];
  b.facing(0).block(YARD, -X, X, 0, 0.5, -Z, Z, false).block(BRICK, -HX, HX, 0.5, EAVE, FRONT, BACK).block(stone, -HX - 0.5, HX + 0.5, 0.5, 3.4, FRONT - 0.5, BACK + 0.5, false);
  b.at(0, 0, (FRONT + BACK) / 2, () => gable(b, tiles, { width: 2 * HX, depth: BACK - FRONT, eave: EAVE, rise: 13, over: 2, thick: 1.4, wall: BRICK, verge: stone, ridge: paint('#525a5e') }));
  const bays = 7;
  const wide = (2 * HX) / bays;
  for (const [turn, z] of [[Math.PI, FRONT], [0, BACK]]) {
    b.facing(turn, 0, 0, z);
    for (let i = 0; i <= bays; i++) b.block(BRICK, Math.max(-HX, -HX + i * wide - 1.2), Math.min(HX, -HX + i * wide + 1.2), 3.4, EAVE - 3, 0, 1, false);
    b.block(stone, -HX, HX, 22, 23, 0, 1.2, false).block(stone, -HX - 0.4, HX + 0.4, EAVE - 3, EAVE - 1.6, 0, 1.4, false);
    for (let i = 0; i < bays; i++) {
      const u = -HX + (i + 0.5) * wide;
      if (turn && i % 2) {
        // doors that slide on a rail, a number over each
        b.rect(P.dark, u - 5, u + 5, 5, 19.4, 0.1).block(door, u - 5, u + (i === 3 ? 0.4 : 5), 5, 19, 0.2, 0.9, false).block(P.iron, u - 6, u + 6, 19.2, 20, 0.2, 1.1, false);
        b.drawn(sign(`door-${i}`, 3, 3, (pen) => pen.ground('#cbbfa5').text(String((i + 1) / 2), 1.5, 1.5, 2.6, '#4a3325', { type: 'latin' })), i === 3 ? u - 2.4 : u + 2.6, 13.4, 0.95);
        if (i === 3) b.block(P.box, u + 1.4, u + 4.6, 5, 9, 0.15, 0.7, false);
      } else {
        b.rect(stone, u - 2.8, u + 2.8, 8, 17.4, 0.1).disc(stone, u, 17.4, 2.8, 0.1, 14).rect(P.dim, u - 2, u + 2, 9, 17.4, 0.2).disc(P.dim, u, 17.4, 2, 0.2, 14);
        bars(b, P.iron, u - 2, u + 2, 9, 18.8, 0.3, 4, 0.22);
      }
      b.rect(stone, u - 2.4, u + 2.4, 26, 33.6, 0.1).rect(P.dim, u - 1.7, u + 1.7, 26.8, 33, 0.2);
      bars(b, P.iron, u - 1.7, u + 1.7, 26.8, 33, 0.3, 3, 0.22);
    }
    if (turn) {
      b.block(CONCRETE, -46, 46, 0.5, 5, 0, 7).block(stone, -46.3, 46.3, 5, 5.6, 0, 7.4, false);
      // a roof over the platform
      b.facet(paint('#7f8a84', 'ribs'), [[-47, 23, 8.4], [47, 23, 8.4], [47, 26, 0.6], [-47, 26, 0.6]]).facet(P.iron, [[47, 22.4, 8.4], [-47, 22.4, 8.4], [-47, 25.4, 0.6], [47, 25.4, 0.6]]).facet(P.iron, [[-47, 22.4, 8.4], [47, 22.4, 8.4], [47, 23, 8.4], [-47, 23, 8.4]]);
      for (const u of [-40, -24, -8, 8, 24, 40]) b.rod(P.iron, [u, 16.4, 0.4], [u, 22.8, 7], 0.35, { sides: 5 });
      b.board(sign('warehouse', 30, 3.4, (pen) => pen.ground('#4a3325').text(here(`${TOWN}倉庫`, '第三仓库', 'WAREHOUSE 3'), 15, 1.7, 2.6, cream, { type: 'clerk', apart: 0.7, max: 27 })), stone, 0, 28.4, 1.2, 0.5);
    }
  }
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * HX, 0, (FRONT + BACK) / 2);
    b.disc(stone, 0, 43.6, 3.4, 0.1, 16).disc(P.dim, 0, 43.6, 2.6, 0.2, 16);
    for (const u of [-9, 9]) b.rect(stone, u - 2.8, u + 2.8, 9, 18.6, 0.1).rect(P.dim, u - 2, u + 2, 9.8, 17.8, 0.2);
    b.disc(paint('#e9dfc6'), 0, 28, 5.4, 0.1, 20).disc(BRICK, 0, 28, 4.6, 0.2, 20).drawn(sign('mark', 5.4, 5.4, (pen) => pen.ground('#a5654d').text(here(TOWN[0], '仓', 'W'), 2.7, 2.7, 4.4, '#f0e6cf', { type: 'heavy' })), 0, 25.3, 0.3);
  }
  b.facing(Math.PI);
  for (const [u, v, w] of [[-38, 5.6, 16.6], [-34.4, 5.6, 17], [-36.2, 9, 16.8], [30, 5.6, 17], [18.6, 5.6, 16.4]]) b.block(P.crate, u - 1.7, u + 1.7, v, v + 3.4, w - 1.7, w + 1.7);
  figure(b, 6.4, 16.8, FOLK.worker, 1.4, 5.6);
  figure(b, 24, 22, FOLK.clerk, -0.5, 0.5);
  return b;
}

// ---------------------------------------------------------------------------
// Oil and gas, grain and wood

/** White, with a stair that winds round it, and a wall to catch what runs out. */
function oilTank(): Site {
  const b = new Site();
  const [white, band] = [paint('#e6dfcd'), paint('#c8c0ac')];
  const [R, HIGH] = [22, 36];
  b.facing(Math.PI);
  b.rod(paint('#b9ae95', 'ground'), [0, 0, 0], [0, 0.5, 0], 30.4, { sides: 24 });
  for (let i = 0; i < 24; i++) b.at(0, 0, 0, () => b.block(CONCRETE, -4.05, 4.05, 0, 4, 29.4, 30.7, false), (i / 24) * Math.PI * 2);
  b.rod(CONCRETE, [0, 0.5, 0], [0, 1.8, 0], R + 1, { sides: 28 }).rod(white, [0, 1.8, 0], [0, HIGH, 0], R, { sides: 28, casts: true }).rod(white, [0, HIGH, 0], [0, HIGH + 4.4, 0], R, { to: 1.4, sides: 28, casts: true });
  for (const v of [10.4, 19, 27.6]) b.rod(band, [0, v, 0], [0, v + 0.3, 0], R + 0.08, { sides: 28 });
  b.rod(CRIMSON, [0, HIGH - 3, 0], [0, HIGH - 1.4, 0], R + 0.1, { sides: 28 });
  railing(b, R - 0.6, HIGH, 3.2, 22);
  // the stair climbs a third of the way round
  const steps = 26;
  const spot = (i: number, r: number, up: number): Spot => {
    const a = Math.PI * 0.62 - (i / steps) * Math.PI * 0.72;
    return [r * Math.cos(a), 1.8 + (i / steps) * (HIGH - 1.8) + up, r * Math.sin(a)];
  };
  for (let i = 0; i < steps; i++) {
    const tread = (k: number, r: number): Spot => [spot(k, r, 0)[0], spot(i, r, 0.4)[1], spot(k, r, 0)[2]];
    b.dear(2, () => b.facet(RAIL, [tread(i, R), tread(i, R + 2.6), tread(i + 1, R + 2.6), tread(i + 1, R)], false));
    b.rod(RAIL, spot(i, R + 2.6, 0.2), spot(i + 1, R + 2.6, 0.2), 0.28, { sides: 4 }).rod(RAIL, spot(i, R + 2.6, 3.6), spot(i + 1, R + 2.6, 3.6), 0.2, { sides: 4 });
    if (i % 3 === 0) b.rod(RAIL, spot(i, R + 2.6, 0), spot(i, R + 2.6, 3.6), 0.18, { sides: 4 });
  }
  const mark = sign('tank', 14, 9, (pen) => badge(pen.ground('#e6dfcd'), 4.8, 4.4, 2.3).text('1', 11.4, 4.5, 7.2, '#4a4139', { type: 'latin' }));
  for (const a of [-0.5, 2.7]) b.at(0, 14, 0, () => b.board(mark, white, 0, 0, R - 0.6, 0.9), a);
  // pipes out through the wall, with a wheel to shut them
  b.rod(GALVANISED, [6, 3.4, 18], [6, 3.4, 30.4], 1, { sides: 8 }).rod(CRIMSON, [6, 6.4, 25], [6, 6.8, 25], 1.5, { sides: 10 }).rod(RAIL, [6, 3.4, 25], [6, 6.4, 25], 0.3, { sides: 5 }).rod(GALVANISED, [10, 2.6, 17], [10, 2.6, 30.4], 0.7, { sides: 8 });
  return b;
}

/** A ball of steel on legs, painted light so that it stays cool. */
function gasHolder(): Site {
  const b = new Site();
  const [skin, line] = [paint('#b9cbbd'), paint('#93a99c')];
  const [R, MID] = [23, 37];
  b.facing(Math.PI);
  b.rod(YARD, [0, 0, 0], [0, 0.6, 0], 26.4, { sides: 22 });
  b.ball(skin, 0, MID, 0, R, R, R, { round: 26, rows: 16, casts: true });
  // plates: rings round it and lines from top to bottom
  for (const e of [-0.6, 0.6]) b.rod(line, [0, MID + R * Math.sin(e) - 0.15, 0], [0, MID + R * Math.sin(e) + 0.15, 0], R * Math.cos(e) + 0.12, { sides: 26 });
  b.rod(paint('#8f9c94'), [0, MID - 0.8, 0], [0, MID + 0.8, 0], R + 0.5, { sides: 26 });
  const legs = 10;
  for (let i = 0; i < legs; i++) {
    const [a, c] = [(i / legs) * Math.PI * 2, ((i + 1) / legs) * Math.PI * 2];
    const at = (k: number, v: number, r = R - 0.4): Spot => [r * Math.cos(k), v, r * Math.sin(k)];
    b.rod(CONCRETE, at(a, 0.6), at(a, 2.2), 1.8, { sides: 8 }).rod(GALVANISED, at(a, 2.2), at(a, MID + 1), 1, { sides: 8, casts: true });
    b.dear(2.5, () => b.rod(RAIL, at(a, 4), at(c, 24), 0.24, { sides: 4 }).rod(RAIL, at(c, 4), at(a, 24), 0.24, { sides: 4 }));
  }
  // a stair to the top along the skin, a railing round the crown
  const stair = (t: number, out: number): Spot => {
    const e = -0.05 + t * 1.4;
    const a = 0.9 + t * 1.9;
    return [(R + out) * Math.cos(e) * Math.cos(a), MID + (R + out) * Math.sin(e), (R + out) * Math.cos(e) * Math.sin(a)];
  };
  for (let i = 0; i < 26; i++) {
    b.dear(2.5, () => b.rod(RAIL, stair(i / 26, 0.6), stair((i + 1) / 26, 0.6), 0.5, { sides: 4 })).rod(RAIL, stair(i / 26, 3), stair((i + 1) / 26, 3), 0.2, { sides: 4 });
    if (i % 2 === 0) b.rod(RAIL, stair(i / 26, 0.6), stair(i / 26, 3), 0.18, { sides: 4 });
  }
  b.rod(GALVANISED, [0, MID + R - 0.6, 0], [0, MID + R + 0.6, 0], 5, { sides: 14 });
  railing(b, 4.8, MID + R + 0.6, 2.8, 10);
  b.rod(GALVANISED, [0, MID + R + 0.6, 0], [0, MID + R + 5, 0], 0.7, { sides: 7 });
  const from = stair(0, 0.6);
  b.rod(RAIL, [from[0] * 1.06, 0.6, from[2] * 1.06], [from[0] * 1.02, MID, from[2] * 1.02], 0.4, { sides: 5 });
  const mark = sign('gas', 15, 8, (pen) => pen.ground('#b9cbbd').text(here(`${TOWN}ガス`, '煤气公司', 'CITY GAS'), 7.5, 4, 3.7, '#3f6a5a', { type: 'round', max: 14 }));
  b.at(0, MID - 4, 0, () => b.board(mark, skin, 0, 0, R - 0.9, 1.4));
  return b;
}

/** Grain goes up in the tower and into eight cylinders, and out at the bottom into wagons. */
function silos(): Site {
  const b = new Site();
  const [X, Z] = [43, 20];
  const [grey, dark, blue] = [paint('#cfc7b4'), paint('#a69f8f'), paint('#5f7f8c', 'ribs')];
  b.facing(0).block(YARD, -X, X, 0, 0.5, -Z, Z, false);
  const [R, HIGH] = [8.6, 92];
  for (let i = 0; i < 4; i++) {
    for (const z of [-7.8, 9.4]) {
      const x = -32 + i * 17.2;
      b.rod(grey, [x, 0.5, z], [x, HIGH, z], R, { sides: 16, casts: true });
      for (const v of [23, 46, 69]) b.rod(dark, [x, v, z], [x, v + 0.3, z], R + 0.06, { sides: 16 });
    }
  }
  // the gallery along the top, and the tower with the lift
  b.block(grey, -41, 30, HIGH, HIGH + 2, -17, 18.6).block(blue, -39, 28, HIGH + 2, HIGH + 13, -6, 8).block(dark, -39.6, 28.6, HIGH + 13, HIGH + 14, -6.8, 8.8, false);
  b.block(grey, 28.4, 42, 0.5, 124, -12, 13).block(dark, 27.8, 42.6, 124, 125.6, -12.6, 13.6, false);
  hut(b, grey, 35, 125.6, 0, 8, 10, 6);
  b.facing(Math.PI);
  for (let i = 0; i < 6; i++) b.rect(P.dim, -25 + i * 11, -19 + i * 11, HIGH + 5, HIGH + 10, 6.2);
  for (let v = 12; v < 118; v += 15) b.facing(Math.PI, 35.2, 0, -12).rect(P.dim, -2.4, 2.4, v, v + 6, 0.12).rect(P.white, -0.15, 0.15, v, v + 6, 0.25);
  b.facing(Math.PI / 2, 42, 0, 0);
  for (let v = 12; v < 118; v += 15) b.rect(P.dim, -2.4, 2.4, v, v + 6, 0.12);
  // painted along the cylinders, a sign to each
  b.facing(Math.PI);
  [...here(`${TOWN}穀物`, '丰收粮库', 'MILL')].forEach((letter, i) => b.at(19.6 - 17.2 * (3 - i) + 12.4, 58, 7.8, () => b.drawn(sign(`grain-${i}`, 7, 8.4, (pen) => pen.ground('#cfc7b4').text(letter, 3.5, 4.2, 6.8, '#3f6470', { type: 'heavy' })), 0, 0, R + 0.06)));
  // a roof where lorries are filled
  b.block(blue, -22, 26, 17, 18.6, 15, 19.6).block(dark, -22, 26, 0.5, 1.2, 16, 19.6, false);
  for (const u of [-20, 2, 24]) b.rod(P.steel, [u, 0.5, 19], [u, 17, 19], 0.5, { sides: 6 });
  for (const u of [-9, 13]) b.rod(P.steel, [u, 19, 16], [u, 10, 17], 0.9, { to: 1.5, sides: 8 });
  // the pipe outside the tower, and grain that was spilt
  b.rod(GALVANISED, [-41, 0.5, 13.6], [-41, 118, 13.6], 0.8, { sides: 7 });
  b.rod(paint('#d9b866', 'ground'), [6, 0.5, 17.6], [6, 3, 17.6], 2.4, { to: 0.2, sides: 10 });
  figure(b, -13, 17.4, FOLK.worker, 0.4, 1.2);
  return b;
}

/** Logs in heaps, sawn boards that dry in the wind, and a loader between them. */
function timberYard(): Site {
  const b = new Site();
  const [X, Z] = [50, 30];
  const [bark, ends, plank] = [paint('#8a6a4c', 'ribs'), paint('#d8b57f'), paint('#d3ab70', 'planks')];
  b.facing(0).block(EARTH, -X, X, 0, 0.5, -Z, Z, false);
  b.facing(Math.PI);
  // logs, five below and one on top
  const heap = (u: number, w: number, rows: number, r: number, long: number, turn = 0): void => {
    b.at(u, 0.5, w, () => {
      for (let row = 0; row < rows; row++) for (let i = 0; i < rows - row; i++) {
        const [z, y] = [(i - (rows - row - 1) / 2) * 2 * r, r + row * r * 1.73];
        const off = ((i * 3 + row * 5) % 4) - 1.5;
        b.rod(bark, [-long / 2 + off, y, z], [long / 2 + off, y, z], r, { sides: 10, casts: true }).rod(ends, [-long / 2 + off - 0.06, y, z], [long / 2 + off + 0.06, y, z], r * 0.82, { sides: 10 });
      }
      for (const s of [-1, 1]) for (const k of [-1, 1]) b.rod(P.timber, [k * long * 0.32, 0, s * (rows * r + 0.8)], [k * long * 0.32, r * 4, s * (rows * r + 0.8)], 0.5, { sides: 5 });
    }, turn);
  };
  heap(-26, 12, 5, 2.1, 34);
  heap(-26, -14, 4, 2.6, 36);
  // boards laid crosswise so that the air gets through
  for (const [u, w, layers] of [[14, 19, 5], [36, 19, 7]]) {
    for (let k = 0; k < layers; k++) b.block(P.timber, u - 8, u + 8, 0.5 + k * 2.2, 1.3 + k * 2.2, w - 5, w - 4, false).block(P.timber, u - 8, u + 8, 0.5 + k * 2.2, 1.3 + k * 2.2, w + 4, w + 5, false).block(plank, u - 9, u + 9, 1.3 + k * 2.2, 2.7 + k * 2.2, w - 6.6, w + 6.6);
  }
  // the saw stands under a roof
  b.facing(0);
  for (const x of [-46, -26, -6]) for (const z of [13.4, 27]) b.block(P.timber, x - 0.8, x + 0.8, 0.5, 19, z - 0.8, z + 0.8);
  b.at(-26, 0, 20.2, () => gable(b, paint('#8b5f4a', 'ribs'), { width: 42, depth: 13.6, eave: 19, rise: 6, over: 2, thick: 0.9, wall: paint('#b8996b', 'boards'), verge: P.timber }));
  b.block(P.steel, -36, -14, 0.5, 5.6, 18, 22).rod(GALVANISED, [-25, 6.4, 19.9], [-25, 6.4, 20.1], 3.4, { sides: 20 }).rod(bark, [-43, 7.6, 20], [-30, 7.6, 20], 2, { sides: 10, casts: true }).rod(ends, [-43.1, 7.6, 20], [-29.9, 7.6, 20], 1.7, { sides: 10 });
  b.rod(paint('#e2c791', 'ground'), [-10, 0.5, 19], [-10, 4.4, 19], 4.6, { to: 0.6, sides: 10 });
  b.facing(0, -26, 0, 13);
  b.board(sign('timber', 18, 3, (pen) => pen.ground('#6d5138').text(here(`${TOWN}木材`, '木材加工', 'TIMBER'), 9, 1.5, 2.3, cream, { type: 'clerk', apart: 0.4 })), P.timber, 0, 15.4, 0, 0.5);
  b.facing(Math.PI);
  figure(b, 0, 22, FOLK.worker, 0.8, 0.5);
  figure(b, 38, 6, FOLK.worker, -1.2, 0.5);
  // the loader with a log in its fork
  const yellow = paint('#dba63d');
  b.at(22, 0.5, 0, () => {
    for (const s of [-1, 1]) for (const z of [-4.6, 4.6]) b.rod(P.dark, [s * 3.2, 2.6, z], [s * 5, 2.6, z], 2.6, { sides: 12 }).rod(yellow, [s * 3, 2.6, z], [s * 5.1, 2.6, z], 1.2, { sides: 10 });
    b.block(yellow, -3.2, 3.2, 2.4, 6, -8, 6).block(yellow, -3, 3, 6, 8, -8, -1).block(yellow, -2.8, 2.8, 13.4, 14.4, -2, 4.4, false);
    for (const [x, z] of [[-2.6, -1.6], [2.6, -1.6], [-2.6, 4], [2.6, 4]]) b.block(yellow, x - 0.3, x + 0.3, 6, 13.4, z - 0.3, z + 0.3, false);
    b.block(P.dim, -2.4, 2.4, 9, 13, -1.6, 3.8, false);
    for (const s of [-1, 1]) b.rod(yellow, [s * 2.4, 6.4, 5], [s * 2.4, 4.4, 11], 0.6, { sides: 5 }).rod(P.steel, [s * 2.4, 3, 11], [s * 2.4, 3, 15.4], 0.4, { sides: 5 });
    b.rod(bark, [-9, 5, 13.2], [9, 5, 13.2], 1.9, { sides: 10, casts: true }).rod(ends, [-9.06, 5, 13.2], [9.06, 5, 13.2], 1.6, { sides: 10 });
  }, -Math.PI / 2);
  return b;
}

// ---------------------------------------------------------------------------
// Going up

/** Storeys that wait for their walls, scaffolding round them, and a crane over it all. */
function buildingSite(): Site {
  const b = new Site();
  const [X, Z] = [42, 37];
  const [fence, girder, netting, crane] = [paint('#e5ddc8', 'ribs'), paint('#a8553f'), paint('#7f9d8f', 'bare', 0.4), paint('#dba63d')];
  b.facing(0).block(EARTH, -X, X, 0, 0.5, -Z, Z, false);
  // the frame: posts and floors
  const [x0, x1, z0, z1, STOREY] = [-32, 14, -14, 26, 17];
  const floors = 5;
  for (let f = 0; f <= floors; f++) {
    const v = 0.5 + f * STOREY;
    if (f < floors) b.block(CONCRETE, x0 - 1, x1 + 1, v, v + 1.4, z0 - 1, z1 + 1);
    else for (const z of [z0, (z0 + z1) / 2, z1]) b.block(girder, x0, x1, v - 1.6, v, z - 0.6, z + 0.6);
    if (f === floors) for (const x of [x0, -9, x1]) b.block(girder, x - 0.6, x + 0.6, v - 1.6, v, z0, z1);
    if (f < floors) for (const x of [x0, -9, x1]) for (const z of [z0, (z0 + z1) / 2, z1]) b.block(f < 3 ? CONCRETE : girder, x - 1.2, x + 1.2, v + 1.4, v + STOREY + (f === floors - 1 ? 3 : 0), z - 1.2, z + 1.2);
  }
  // walls and windows have come as far as the second floor
  for (let f = 0; f < 2; f++) {
    b.facing(Math.PI, (x0 + x1) / 2, 0, z0 - 1);
    b.rect(paint('#d9ceb4'), -24, 24, 1.9 + f * STOREY, (f + 1) * STOREY + 0.5, 0);
    for (const u of [-17, -5.6, 5.6, 17]) sash(b, u, 6 + f * STOREY, 7, 7, { glass: f ? P.dim : P.glass });
  }
  // scaffolding in front and at one side, with a net over part of it
  const scaffold = (half: number, storeys: number, net: [number, number]): void => {
    const count = Math.round((2 * half) / 9);
    for (let i = 0; i <= count; i++) for (const w of [2, 5]) b.rod(P.steel, [-half + (i * 2 * half) / count, 0.5, w], [-half + (i * 2 * half) / count, storeys * 8.5 + 4, w], 0.28, { sides: 4 });
    for (let k = 1; k <= storeys; k++) {
      b.block(P.box, -half, half, k * 8.5, k * 8.5 + 0.5, 2, 5, false).rod(P.steel, [-half, k * 8.5 + 4, 5], [half, k * 8.5 + 4, 5], 0.22, { sides: 4 });
      for (let i = (k % 2); i < count; i += 2) b.rod(P.steel, [-half + (i * 2 * half) / count, k * 8.5 - 8, 5.2], [-half + ((i + 1) * 2 * half) / count, k * 8.5, 5.2], 0.2, { sides: 4 });
    }
    b.facet(netting, [[net[0], 34, 5.5], [net[1], 34, 5.5], [net[1], storeys * 8.5 + 3, 5.5], [net[0], storeys * 8.5 + 3, 5.5]], false);
  };
  b.facing(Math.PI, (x0 + x1) / 2, 0, z0 - 1);
  scaffold(24.6, 8, [-24.6, 6]);
  b.at(0, 0, 0, () => b.board(sign('safety', 18, 5, (pen) => pen.ground('#efe8d4').text(here('安全第一', '安全第一', 'SAFETY FIRST'), 9, 2.5, 3.6, '#2c7440', { type: 'heavy', apart: here(0.16, 0.16, 0.04), max: 16.4 })), P.white, -8, 48, 5.6, 0.4));
  b.facing(-Math.PI / 2, x0 - 1, 0, 6);
  scaffold(19, 6, [-19, 0]);
  // the crane: a mast of lattice, a cab, a long arm and a short one with weights
  b.facing(0);
  const [CX, CZ, TOP] = [27, 14, 156];
  b.block(CONCRETE, CX - 7, CX + 7, 0.5, 3, CZ - 7, CZ + 7);
  lattice(b, CX, CZ, 3, TOP, 3, crane, 3, 20);
  b.block(crane, CX - 3.6, CX + 3.6, TOP, TOP + 3, CZ - 3.6, CZ + 3.6).block(P.white, CX - 6.6, CX - 2, TOP + 3, TOP + 11, CZ - 3, CZ + 3).block(P.pane, CX - 6.8, CX - 6.4, TOP + 5.4, TOP + 10, CZ - 2.4, CZ + 2.4, false);
  const reach = (from: number, to: number, v: number, high: number): void => {
    const n = Math.round(Math.abs(to - from) / 6);
    const step = (to - from) / n;
    for (const z of [-1.4, 1.4]) b.rod(crane, [CX + from, v, CZ + z], [CX + to, v, CZ + z], 0.35, { sides: 4, casts: true });
    b.rod(crane, [CX + from, v + high, CZ], [CX + to, v + high * 0.7, CZ], 0.35, { sides: 4, casts: true });
    for (let i = 0; i < n; i++) for (const z of [-1.4, 1.4]) {
      const mid = v + high * (1 - 0.3 * ((i + 0.5) / n));
      b.rod(crane, [CX + from + i * step, v, CZ + z], [CX + from + (i + 0.5) * step, mid, CZ], 0.2, { sides: 3 }).rod(crane, [CX + from + (i + 0.5) * step, mid, CZ], [CX + from + (i + 1) * step, v, CZ + z], 0.2, { sides: 3 });
    }
  };
  reach(-3, -67, TOP + 6, 4);
  reach(0, 14, TOP + 6, 3);
  b.rod(crane, [CX, TOP + 3, CZ], [CX, TOP + 24, CZ], 1.2, { to: 0.5, sides: 4, casts: true });
  b.rod(P.iron, [CX, TOP + 23.6, CZ], [CX - 46, TOP + 9.3, CZ], 0.2, { sides: 4 }).rod(P.iron, [CX, TOP + 23.6, CZ], [CX + 13, TOP + 8.2, CZ], 0.2, { sides: 4 }).block(CONCRETE, CX + 9.6, CX + 14, TOP + 1, TOP + 6, CZ - 2.4, CZ + 2.4);
  // girders hang on its hook
  b.block(P.iron, CX - 37, CX - 33, TOP + 4.6, TOP + 6, CZ - 1.8, CZ + 1.8, false);
  for (const z of [-0.8, 0.8]) b.rod(P.iron, [CX - 35, TOP + 4.6, CZ + z], [CX - 35, TOP - 24, CZ + z * 0.3], 0.14, { sides: 3 });
  b.block(CRIMSON, CX - 36, CX - 34, TOP - 27, TOP - 24, CZ - 1, CZ + 1, false);
  for (const s of [-1, 1]) b.rod(P.iron, [CX - 35, TOP - 27, CZ], [CX - 35 + s * 8, TOP - 33, CZ], 0.14, { sides: 3 });
  b.block(girder, CX - 47, CX - 23, TOP - 35, TOP - 33, CZ - 1, CZ + 1);
  // the fence round the site, a digger, a hut, bags and pipes
  b.facing(Math.PI, 0, 0, -Z);
  b.block(fence, -42, 4, 0.5, 12, -1, 0).block(fence, 24, 42, 0.5, 12, -1, 0);
  for (let u = -42; u <= 4; u += 11.5) b.block(P.steel, u - 0.4, u + 0.4, 0.5, 12.6, -1.8, -1, false);
  b.drawn(sign('site', 13, 7, (pen) => {
    pen.ground('#efe8d4').frame(0.2, 12.8, 0.2, 6.8, 0.25, navy).text(here('建設中', '正在施工', 'NEW FLATS'), 6.5, 4.7, 2.4, navy, { type: 'heavy', max: 11 }).text(here('ご迷惑をおかけします', '给您添麻烦了，请谅解', 'Sorry for the noise'), 6.5, 2.2, 1.05, red, { type: 'round', max: 11.6 });
  }), -30, 3, 0.1);
  // a bar across the gate
  for (let i = 0; i < 5; i++) b.block(paint(i % 2 ? '#3b3a36' : '#e2b238', 'bare'), 4 + i * 4, 8 + i * 4, 7, 8.4, -0.7, -0.3, false);
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * X, 0, 0);
    b.block(fence, -37, 37, 0.5, 12, -1, 0);
  }
  b.facing(0, 0, 0, Z);
  b.block(fence, -42, 42, 0.5, 12, -1, 0);
  b.facing(Math.PI);
  b.at(-27, 0.5, 17, () => digger(b, '#c8743c', 0.7), 0.4);
  b.block(paint('#8fa7b0', 'ribs'), 20, 38, 0.5, 13, 21, 31).block(P.white, 19.4, 38.6, 13, 14, 20.4, 31.6, false);
  b.rect(P.dim, 23, 29, 6, 10.4, 31.15).rect(P.bronze, 31.4, 35.4, 0.5, 11, 31.15);
  figure(b, 12, 29, FOLK.worker, 0.4, 0.5);
  figure(b, 7, 24, FOLK.worker, 2, 0.5);
  for (let i = 0; i < 6; i++) b.rod(GALVANISED, [-4 + (i % 3) * 2.2 + (i > 2 ? 1.1 : 0), 1.6 + (i > 2 ? 1.9 : 0), 20], [-4 + (i % 3) * 2.2 + (i > 2 ? 1.1 : 0), 1.6 + (i > 2 ? 1.9 : 0), 33], 1, { sides: 8 });
  return b;
}

// ---------------------------------------------------------------------------
// Current

/** Three blades turn high up in the wind. */
function windTurbine(): Site {
  const b = new Site();
  const [white, tip] = [paint('#eae5d8'), CRIMSON];
  const HUB = 226;
  b.facing(Math.PI);
  b.rod(CONCRETE, [0, 0, 0], [0, 1.2, 0], 8.8, { sides: 14 }).rod(white, [0, 1.2, 0], [0, HUB - 4, 0], 5, { to: 2.6, sides: 16, casts: true });
  for (const v of [74, 148]) b.rod(paint('#c8c3b5'), [0, v, 0], [0, v + 0.6, 0], 5 - (v / HUB) * 2.4 + 0.12, { sides: 16 });
  b.rect(P.bronze, -1.8, 1.8, 3.4, 10, 5.05).block(P.steel, -2.6, 2.6, 1.2, 3.2, 4.6, 8, false);
  // the engine house, and the hub in front of it
  b.block(white, -3.4, 3.4, HUB - 4, HUB + 3.6, -12, 5.4).rod(white, [0, HUB, 5.4], [0, HUB, 9], 3, { to: 2.6, sides: 12, casts: true }).ball(white, 0, HUB, 9, 2.6, 2.6, 2.4, { round: 12, rows: 7 });
  b.rod(P.steel, [0, HUB + 3.6, -9], [0, HUB + 7, -9], 0.25, { sides: 4 }).ball(tip, 0, HUB + 7, -9, 0.7);
  const blade = [[-1.5, 0], [1.5, 0], [3.2, 14], [2.4, 40], [1, 84], [-0.6, 96], [-1, 84], [-1.5, 40], [-1.9, 14]] as const;
  for (let i = 0; i < 3; i++) {
    const a = 0.32 + (i * Math.PI * 2) / 3;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const turned = (list: ReadonlyArray<readonly [number, number]>): (readonly [number, number])[] => list.map(([x, y]) => [x * c + (y + 1.6) * s, HUB - x * s + (y + 1.6) * c] as const);
    // the outline runs anticlockwise, and so does every part of it
    b.prism(white, turned(blade), 7, 7.9);
    b.prism(tip, turned([[2.0 - 0.62, 72], [1.32, 72], [1.12, 80], [-1.02, 80], [-1.18, 72]]), 6.9, 8);
  }
  return b;
}

/** Four legs of lattice, three pairs of arms, and the wires go on in the mind. */
function pylon(): Site {
  const b = new Site();
  const [steel, glass] = [paint('#9aa09c'), paint('#8c5f45')];
  b.facing(Math.PI);
  for (const [x, z] of [[-18, -18], [18, -18], [-18, 18], [18, 18]]) b.block(CONCRETE, x - 2, x + 2, 0, 2.6, z - 2, z + 2);
  // the legs lean in as far as a waist, and go up from there almost straight
  const half = (v: number): number => (v < 120 ? 18 - (v / 120) * 12.4 : 5.6 - ((v - 120) / 108) * 3.2);
  const levels = [2.6, 30, 56, 79, 100, 120, 136, 151, 165, 178, 190, 201, 211, 220, 228];
  b.dear(2.5, () => {
    for (let i = 0; i < levels.length - 1; i++) {
      const [v0, v1] = [levels[i], levels[i + 1]];
      const [h0, h1] = [half(v0), half(v1)];
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      const thick = i < 5 ? 0.6 : 0.42;
      corners.forEach(([sx, sz], k) => {
        const [nx, nz] = corners[(k + 1) % 4];
        b.rod(steel, [sx * h0, v0, sz * h0], [sx * h1, v1, sz * h1], thick, { sides: 4, casts: true });
        b.rod(steel, [sx * h0, v0, sz * h0], [nx * h1, v1, nz * h1], thick * 0.5, { sides: 3 }).rod(steel, [nx * h0, v0, nz * h0], [sx * h1, v1, sz * h1], thick * 0.5, { sides: 3 }).rod(steel, [sx * h1, v1, sz * h1], [nx * h1, v1, nz * h1], thick * 0.5, { sides: 3 });
      });
    }
  });
  b.rod(steel, [0, 228, 0], [0, 235, 0], 0.9, { to: 0.2, sides: 4 });
  for (const s of [-1, 1]) for (const z of [-2.4, 2.4]) b.rod(steel, [s * half(228), 228, z * (half(228) / 2.4)], [0, 235, 0], 0.3, { sides: 3 });
  // the arms, with strings of insulators at their ends
  for (const [v, long] of [[148, 19], [176, 17], [204, 15]]) {
    for (const s of [-1, 1]) {
      const h = half(v);
      for (const z of [-1, 1]) b.rod(steel, [s * h, v, z * h], [s * long, v, 0], 0.36, { sides: 4, casts: true }).rod(steel, [s * half(v + 9), v + 9, z * half(v + 9)], [s * long, v, 0], 0.32, { sides: 4 });
      for (const t of [0.35, 0.68]) {
        const x = h + (long - h) * t;
        for (const z of [-1, 1]) b.rod(steel, [s * x, v, z * h * (1 - t)], [s * x, v + 9 * (1 - t), z * h * (1 - t)], 0.2, { sides: 3 });
      }
      b.rod(P.iron, [s * long, v, 0], [s * long, v - 10, 0], 0.16, { sides: 4 });
      for (let i = 0; i < 6; i++) b.rod(glass, [s * long, v - 2 - i * 1.3, 0], [s * long, v - 2.7 - i * 1.3, 0], 1, { to: 0.5, sides: 8 });
    }
  }
  b.board(sign('pylon', 5, 3.4, (pen) => pen.ground('#e2b238').text(here('高圧危険', '高压危险', 'DANGER'), 2.5, 2.2, 1.05, '#38332e', { type: 'heavy', max: 4.6 }).text(here('のぼるな', '禁止攀登', 'KEEP OFF'), 2.5, 0.9, 0.9, red, { type: 'round', max: 4.6 })), P.white, 0, 8, 16.6, 0.3);
  b.rod(steel, [-17, 9.4, 17], [17, 9.4, 17], 0.3, { sides: 4 });
  return b;
}

/** Red and white, with a room to look out of half way up, and everybody's television comes from it. */
function tvTower(): Site {
  const b = new Site();
  const [orange, white, dark] = [paint('#c65a3a'), paint('#ece5d3'), paint('#6e6660')];
  b.facing(0).block(P.pavement, -28, 28, 0, 0.6, -28, 28, false);
  // a hall between its feet
  b.block(P.ivory, -14, 14, 0.6, 15, -12, 14).block(dark, -15, 15, 15, 16.4, -13, 15);
  b.facing(Math.PI, 0, 0, -12);
  b.rect(P.dim, -13, 13, 2, 11, 0.1);
  for (let u = -13; u <= 13; u += 5.2) b.rect(P.white, u - 0.2, u + 0.2, 2, 11, 0.2);
  slidingDoors(b, 0, 9, 10.4, 0.3, P.bronze);
  b.drawn(sign('tower', 20, 2.6, (pen) => pen.ground('#c65a3a').text(here('ゴブリンタワー', '广播电视塔', 'GOBLIN TOWER'), 10, 1.3, 1.9, cream, { type: 'heavy', max: 18.6 })), 0, 12, 0.2);
  // six legs swing in to a round shaft: this one has never stood anywhere
  b.facing(Math.PI);
  const at = (v: number): number => 3.4 + 20.6 * Math.exp(-v / 46);
  const [DECK, legs] = [128, 6];
  const n = 14;
  for (let i = 0; i < n; i++) {
    const [v0, v1] = [0.6 + (i / n) ** 1.1 * (DECK - 0.6), 0.6 + ((i + 1) / n) ** 1.1 * (DECK - 0.6)];
    const coat = i % 4 < 2 ? orange : white;
    for (let k = 0; k < legs; k++) {
      const [a, c] = [(k / legs) * Math.PI * 2 + 0.26, ((k + 1) / legs) * Math.PI * 2 + 0.26];
      const p = (r: number, v: number, t: number): Spot => [r * Math.cos(t), v, r * Math.sin(t)];
      b.rod(coat, p(at(v0), v0, a), p(at(v1), v1, a), 0.95 - i * 0.03, { sides: 5, casts: true });
      if (i) b.rod(coat, p(at(v0), v0, a), p(at(v1), v1, c), 0.34, { sides: 3 }).rod(coat, p(at(v0), v0, c), p(at(v1), v1, a), 0.34, { sides: 3 });
      b.rod(coat, p(at(v1), v1, a), p(at(v1), v1, c), 0.42, { sides: 4 });
    }
  }
  b.rod(paint('#b9b3a4'), [0, 16.4, 0], [0, DECK, 0], 2.2, { sides: 10, casts: true });
  // the room: a lens of glass between two saucers
  b.rod(white, [0, DECK - 4, 0], [0, DECK, 0], 5, { to: 13, sides: 20, casts: true }).rod(P.glass, [0, DECK, 0], [0, DECK + 7, 0], 13, { to: 14.4, sides: 20, casts: true }).rod(white, [0, DECK + 7, 0], [0, DECK + 8.4, 0], 15, { sides: 20, casts: true }).rod(orange, [0, DECK + 8.4, 0], [0, DECK + 13, 0], 14, { to: 5, sides: 20, casts: true });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    b.rod(white, [13.1 * Math.cos(a), DECK, 13.1 * Math.sin(a)], [14.5 * Math.cos(a), DECK + 7, 14.5 * Math.sin(a)], 0.3, { sides: 4 });
  }
  // above it a smaller one, and then the mast in rings of red and white
  b.rod(white, [0, DECK + 13, 0], [0, 176, 0], 4, { to: 3, sides: 12, casts: true }).rod(white, [0, 176, 0], [0, 178, 0], 3, { to: 7, sides: 16, casts: true }).rod(P.glass, [0, 178, 0], [0, 182, 0], 7, { sides: 16 }).rod(orange, [0, 182, 0], [0, 185, 0], 7.6, { to: 2.4, sides: 16, casts: true });
  const rings = 8;
  for (let i = 0; i < rings; i++) b.rod(i % 2 ? white : orange, [0, 185 + i * 13, 0], [0, 198 + i * 13, 0], 2.3 - i * 0.24, { to: 2.06 - i * 0.24, sides: 9, casts: true });
  b.rod(dark, [0, 289, 0], [0, 299, 0], 0.3, { sides: 4 }).ball(paint('#d3a53c'), 0, 299, 0, 1);
  for (const v of [204, 217, 230]) for (let k = 0; k < 4; k++) b.at(0, v, 0, () => b.block(dark, -1.4, 1.4, 0, 5, 2.6, 3.2, false).block(dark, -0.3, 0.3, 2.2, 2.8, 0, 2.6, false), (k * Math.PI) / 2);
  for (const [u, w] of [[-22, 24], [22, 24]]) bush(b, u, 0.6, w, 2.4);
  figure(b, 8, 20, FOLK.traveller, 0.3, 0.6);
  figure(b, -7, 22, FOLK.photographer, 2.8, 0.6);
  return b;
}

export const WORKS: Kinds = {
  factory: { '': factory },
  chimney: { '': chimney },
  warehouse: { '': warehouse },
  'oil-tank': { '': oilTank },
  'gas-holder': { '': gasHolder },
  silos: { '': silos },
  'timber-yard': { '': timberYard },
  'building-site': { '': buildingSite },
  'wind-turbine': { '': windTurbine },
  pylon: { '': pylon },
  'tv-tower': { '': tvTower },
};
