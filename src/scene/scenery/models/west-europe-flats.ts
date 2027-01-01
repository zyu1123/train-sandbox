import { type Paint, paint } from '../../drawing/ink';
import {
  CAST_IRON, COPING, GERANIUMS, GILT, LEAD, OAK, PAINTED, ROSES, SETTS, SLATE, TRIM, ZINC,
  arc, arched, casement, chimney, flowerBox, quoins, shopfront, sign,
} from '../kit/europe';
import { chair, sparrow, streetLamp, wallLantern } from '../kit/europe-yard';
import { P, awning, bars, bicycle, guard, pent, posy, sapling } from '../kit/parts';
import { figure } from '../kit/people';
import { type Kinds, Site } from '../kit/site';
import { cat } from './country-station';

/** A block of flats on a boulevard: shops, four floors of tall windows behind iron, and rooms for artists under a roof of zinc. */

const [X, Z] = [50, 23];
const [FRONT, BACK, CORNICE, ROOF] = [-15, 14, 72, 82.6];
/** Where the four floors over the shops begin, and how high the windows in them are. */
const FLOORS = [[20, 9.4], [33.6, 9], [46.8, 8.4], [59.6, 8]] as const;
const BAYS = [-42, -28, -14, 0, 14, 28, 42];

/** The street: what is in the windows, and who looks after it. */
function shops(b: Site): void {
  b.facing(Math.PI, 0, 0, FRONT);
  const [green, blue, ochre] = [paint('#46705a'), paint('#3d5a72'), paint('#a9542f')];
  const board = (what: string, wide: number, ground: string, gold = '#efd08a') => sign(`flats:${what}`, wide, 2.8, (pen) => pen.ground(ground).frame(0.16, wide - 0.16, 0.16, 2.64, 0.12, gold).text(what, wide / 2, 1.4, 1.9, gold, { type: 'roman', apart: 0.3, max: wide - 2 }));
  shopfront(b, green, [-49, -20], board('FLEURS', 20, '#355645'), { windows: [[-47.4, -37], [-32, -21.6]], door: [-35.6, -33.4 + 0.8], high: 14, panel: paint('#355645') });
  shopfront(b, blue, [-7, 18.4], board('CHAPEAUX', 20, '#2c4356'), { windows: [[-5.4, 4.4], [10.8, 16.8]], door: [5.8, 9.4], high: 14, panel: paint('#2c4356') });
  shopfront(b, ochre, [20.4, 49], board('ÉPICERIE', 22, '#7f3c22'), { windows: [[22, 31.4], [37.6, 47.4]], door: [32.8, 36.2], high: 14, panel: paint('#7f3c22') });
  awning(b, ['#5f8a6c', '#f1e8d2'], -48.6, -20.4, 14.2, 5.6, 2.8, 9);
  awning(b, ['#d9a441', '#f3ead4'], 20.8, 48.6, 14.2, 5.6, 2.8, 9);
  // hats on their stands
  for (const [u, colour] of [[-3.6, '#4a4039'], [-0.6, '#c9a24a'], [2.4, '#a8443a'], [13.8, '#6f7f8f']] as const) {
    const felt = paint(colour, 'bare');
    b.rect(P.brown, u - 0.12, u + 0.12, 4.8, 7, 1.2).shape(felt, [[u - 1.5, 7], [u + 1.5, 7], [u + 1.4, 7.5], [u - 1.4, 7.5]], 1.2).shape(felt, [[u - 0.9, 7.5], [u + 0.9, 7.5], [u + 0.75, 9.1], [u - 0.75, 9.1]], 1.2);
  }
  // the door to the stairs, high enough for a carriage
  b.shape(TRIM, arched(-13.4, 5, 0.5, 12.6, 4.4), 0.12).shape(paint('#4d6670', 'boards'), arched(-13.4, 3.9, 0.5, 12.6, 3.5), 0.24).rect(OAK, -13.55, -13.25, 0.5, 12.6, 0.36).shape(P.glass, arched(-13.4, 3.3, 13, 13, 2.6), 0.36);
  for (const s of [-1, 1]) b.rect(GILT, -13.4 + s * 0.9 - 0.2, -13.4 + s * 0.9 + 0.2, 6, 6.8, 0.36);
  b.drawn(sign('flats:number', 2, 1.3, (pen) => pen.ground('#33507a').frame(0.08, 1.92, 0.08, 1.22, 0.08, '#efe8d6').text('12', 1, 0.65, 0.9, '#efe8d6', { type: 'plain' })), -8.2, 9.4, 0.14);

  // flowers in pails, and fruit in the crates that it came in
  b.facing(Math.PI);
  for (const [u, w, colours] of [[-46, 21.4, ROSES], [-42.6, 20.6, ['#e6b84a', '#f0e8d6']], [-39.4, 21.4, ['#8d7bb5', '#efc4bd']], [-29.6, 21.2, GERANIUMS], [-26, 20.6, ['#f0e8d6', '#d98aa0']]] as const) {
    b.rod(P.steel, [u, 0.5, w], [u, 3, w], 0.9, { to: 1.2, sides: 7, open: true });
    posy(b, u, 2.8, w, 1.5, colours);
  }
  for (const [i, u] of [23.4, 27.4, 40.6, 44.6].entries()) {
    b.block(P.crate, u - 1.9, u + 1.9, 2.8, 4.6, 19.4, 22, false).block(OAK, u - 1.7, u + 1.7, 0.5, 2.8, 19.8, 21.6, false);
    const fruit = paint(['#c94a34', '#d98a35', '#8fa04a', '#e0bd4a'][i], 'bare');
    for (const [du, dw] of [[-1, 0.5], [0, -0.4], [1, 0.5]]) b.ball(fruit, u + du, 4.8, 20.7 + dw, 0.75, 0.6, 0.75, { round: 6, rows: 3 });
  }
  streetLamp(b, -13.4, 21, 28);
  figure(b, 6, 20.6, { top: '#a8443a', bottom: '#5c5a68', hair: 'brown', long: true, skirt: true, hat: { kind: 'brim', colour: '#5c5a68' }, holds: 'bag', held: '#caa25a', walks: true }, 1.4, 0.5);
}

/** The roof, with rooms in the steep part of it and nothing but chimneys and pigeons on the flat one. */
function roof(b: Site): void {
  b.facing(Math.PI / 2);
  const slope: [number, number][] = [[-BACK, CORNICE], [-FRONT, CORNICE], [-FRONT - 3.8, ROOF], [-BACK + 3.8, ROOF]];
  b.prism(SLATE, slope, -X + 1.6, X - 1.6);
  b.prism(ZINC, [[-BACK + 3, ROOF], [-FRONT - 3, ROOF], [0.5, ROOF + 3]], -X + 1.6, X - 1.6);
  const wall = paint('#dccba6');
  for (const s of [-1, 1]) b.prism(wall, [[-BACK, CORNICE], [-FRONT, CORNICE], [-FRONT - 3, ROOF + 1.4], [0.5, ROOF + 4.2], [-BACK + 3, ROOF + 1.4]], s > 0 ? X - 1.6 : -X, s > 0 ? X : -X + 1.6);
  b.facing(0);
  for (const [x, v] of [[-X + 1.7, 91], [-14, 90], [21, 90], [X - 1.7, 91]] as const) chimney(b, wall, x, ROOF - 4, v, -0.5, 2.6, 13, 6);

  // tall windows with a rounded hood, one over every bay
  for (const turn of [Math.PI, 0]) {
    b.facing(turn, 0, 0, turn ? FRONT : BACK);
    for (const u of turn ? BAYS : [-35, -21, 7, 35]) {
      b.prism(turn ? TRIM : ZINC, [[u - 3, CORNICE], [u + 3, CORNICE], ...arc(u, 3, CORNICE + 6.4, 2.4, { n: 4 })], -5, -0.5);
      casement(b, u, CORNICE + 1.2, 3.8, 5.4, { panes: [2, 2], arch: 1.5, sill: null, w: -0.5, curtains: u % 28 === 0 && turn > 0 });
    }
  }
  // the painter on the top floor wanted light from the north
  b.facing(0);
  b.prism(ZINC, [[-2, ROOF + 1], [14, ROOF + 1], [14, ROOF + 5.6], [-2, ROOF + 5.6]], 0.5, 7, false);
  b.facet(P.glass, [[-1.4, ROOF + 1.6, 9.6], [13.4, ROOF + 1.6, 9.6], [13.4, ROOF + 5.8, 6.9], [-1.4, ROOF + 5.8, 6.9]]).facet(ZINC, [[14, ROOF + 1, 9.8], [14, ROOF + 1, 6.8], [14, ROOF + 5.8, 6.8]]).facet(ZINC, [[-2, ROOF + 1, 6.8], [-2, ROOF + 1, 9.8], [-2, ROOF + 5.8, 6.8]]);
  for (const x of [2.3, 6, 9.7]) b.facet(PAINTED, [[x - 0.15, ROOF + 1.7, 9.72], [x + 0.15, ROOF + 1.7, 9.72], [x + 0.15, ROOF + 5.9, 7.02], [x - 0.15, ROOF + 5.9, 7.02]]);
  cat(b, -29, ROOF + 2.9, -0.4, 2.6);
  for (const [x, turn] of [[32, 0.3], [34.4, 2.9], [37.4, 0.2]]) sparrow(b, x, -0.5, turn, ROOF + 3, paint('#8f969b', 'bare'));
}

/** What the street does not get to see: plain windows, and a workshop with a roof of glass in the yard. */
function yard(b: Site, stone: Paint): void {
  b.facing(0, 0, 0, BACK);
  const plain = (u: number, v: number, wide: number, high: number): void => void b.rect(PAINTED, u - wide / 2, u + wide / 2, v, v + high, 0.12).rect(P.glass, u - wide / 2 + 0.4, u + wide / 2 - 0.4, v + 0.4, v + high - 0.4, 0.24).rect(PAINTED, u - 0.14, u + 0.14, v, v + high, 0.36);
  for (const [v, high] of FLOORS) for (const u of BAYS) if (u) plain(u, v + 3, 4.2, high - 2);
  // the stairs have windows between the floors
  for (const v of [15, 28, 41, 54, 66]) plain(0, v, 3.4, 4);
  b.rod(P.iron, [7, 0.5, 0.6], [7, CORNICE - 1, 0.6], 0.4, { sides: 5 });
  b.rect(paint('#4d6670', 'ribs'), -2.4, 2.4, 0.5, 11.6, 0.12);
  b.block(stone, 12, 46, 0.5, 8.4, 0, 7.6);
  pent(b, P.pane, 11.4, 46.6, 13.6, 8.4, 5, 0.6, CAST_IRON);
  for (let i = 1; i < 8; i++) b.facet(CAST_IRON, [[11.4 + i * 4.4 - 0.15, 8.72, 8.4], [11.4 + i * 4.4 + 0.15, 8.72, 8.4], [11.4 + i * 4.4 + 0.15, 13.72, 0], [11.4 + i * 4.4 - 0.15, 13.72, 0]]);
  b.at(0, 0, 7.6, () => {
    b.rect(paint('#4d6670', 'ribs'), 15, 19.4, 0.5, 8, 0.12);
    for (const u of [26, 33, 40]) plain(u, 3.4, 5, 4.4);
  });
  b.at(-13, 0, 1.4, () => bicycle(b, 0, 0, '#46705a'));
  sapling(b, -28, 0.5, 4.8, 21, 4.2);
  for (const u of [-42, -38.6]) b.block(P.steel, u - 1.4, u + 1.4, 0.5, 5.4, 1, 3.6, false).block(P.dark, u - 1.6, u + 1.6, 5.4, 6, 0.8, 3.8, false);
}

function flats(): Site {
  const b = new Site();
  const [stone, hood] = [paint('#e6d7b4'), paint('#d5c298')];
  b.facing(0).block(SETTS, -X, X, 0, 0.5, -Z, Z, false).block(stone, -X, X, 0.5, CORNICE, FRONT, BACK);
  shops(b);
  b.facing(Math.PI, 0, 0, FRONT);
  b.block(TRIM, -X, X, 18.4, 19.8, 0, 1.6, false).block(TRIM, -X, X, CORNICE - 1.8, CORNICE + 0.3, 0, 2.2, false).block(LEAD, -X, X, CORNICE + 0.3, CORNICE + 1, -0.4, 1.4, false);
  for (const s of [-1, 1]) quoins(b, TRIM, s * X, 20, CORNICE - 2, s < 0 ? 1 : -1, 3.2, 3);
  FLOORS.forEach(([v, high], floor) => {
    for (const [i, u] of BAYS.entries()) {
      casement(b, u, v + 2, 4.8, high, { panes: [2, 3], round: TRIM, band: 1, sill: null, curtains: (i * 3 + floor) % 4 === 0 });
      if (floor === 1) b.prism(hood, i % 2 ? [[u - 3.8, v + 11.4], [u + 3.8, v + 11.4], [u, v + 13.2]] : [[u - 3.8, v + 11.4], [u + 3.8, v + 11.4], [u + 3.8, v + 12.5], [u - 3.8, v + 12.5]], 0, 1, false);
      if (floor === 0 || floor === 2) {
        b.block(TRIM, u - 3.6, u + 3.6, v + 0.9, v + 1.6, 0, 1, false);
        bars(b, CAST_IRON, u - 3, u + 3, v + 1.6, v + 5, 0.9, 7, 0.2);
        b.rect(CAST_IRON, u - 3.1, u + 3.1, v + 5, v + 5.35, 0.9);
      }
    }
    if (floor === 1 || floor === 3) {
      b.block(TRIM, -46.6, 46.6, v + 0.3, v + 1.3, 0, 2.8, false);
      guard(b, CAST_IRON, -46.4, 46.4, v + 1.3, v + 5.2, 2.7, 46, 0.2, 2.45);
    }
  });
  // life on the balconies: geraniums, somebody's chair, and a little box tree
  flowerBox(b, -28, 36.2, 6, GERANIUMS, 0.7);
  flowerBox(b, 14, 23, 5.6, ROSES, 1);
  b.at(33.6, 34.4, 1.5, () => chair(b, 0, 0, -0.7, OAK));
  for (const u of [-35, 7]) b.rod(P.pot, [u, 60.9, 1.4], [u, 62.4, 1.4], 0.7, { to: 1, sides: 7 }).ball(P.hedge, u, 63.4, 1.4, 1.2, 1.5, 1.1, { round: 7, rows: 4, rough: 0.06 });
  b.at(-7, 0, 0, () => wallLantern(b, 0, 14.6, 2.6));
  roof(b);
  yard(b, stone);
  b.facing(Math.PI, 0, 0, FRONT).block(COPING, -18.6, -8.2, 0.5, 1.1, 0, 1.2, false);
  return b;
}

export const EUROPE_FLATS: Kinds = { 'flats-west': { '': flats } };
