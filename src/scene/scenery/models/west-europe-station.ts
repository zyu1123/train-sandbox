import { atWindow, paint } from '../../drawing/ink';
import {
  BRICK, CAST_IRON, COPING, GERANIUMS, GILT, GREEN, LEAD, OAK, SETTS, SLATE, SLATE_EDGE, TRIM, type Casement,
  arc, arched, beam, casement, chimney, dormer, quoins, roundDormer, sign, slopes,
} from '../kit/europe';
import { bench, cafeTable, streetLamp, wallLantern } from '../kit/europe-yard';
import { P, awning, bush, gable, posy } from '../kit/parts';
import { FOLK, figure } from '../kit/people';
import type { SignPen } from '../kit/pen';
import type { Drawing } from '../kit/sheet';
import { INKS } from '../kit/shell';
import { type Kinds, Site } from '../kit/site';
import { ROMAN, clock, nameBoard, timetable } from '../kit/station';

/** The station of a town that the railway reached before 1880, when a station had to look like a small palace. */

const { cream, gold, green } = INKS;

const [X, Z] = [82, 33];
/** Where the fronts of the middle, of the wings and of the pavilions at their ends stand, and the one wall behind them all. */
const [FRONT, WING, END, BACK] = [-14, -10, -12, 16];
/** Half the width of the middle, and where the pavilions begin and end. */
const [MIDDLE, INNER, OUTER] = [28, 59.6, 80.2];
/** The heights of their eaves. */
const [EAVE, LOW, TALL] = [41, 21.6, 27.4];

const WALL = paint('#dfb67c');
const DOOR = paint('#59705a');
const ARCHED: Casement = { round: TRIM, arch: 2.7, panes: [2, 2], sill: null };

/** How far the course of cut stone at the foot of the walls stands out: the doors reach as far. */
const BASE = 0.5;

/** Two leaves and a fan of glass over them, in an arch of cut stone. */
function portal(b: Site, u: number, half: number, foot: number, v = 1.9): void {
  b.at(0, 0, BASE, () => leaves(b, u, half, foot, v));
}

function leaves(b: Site, u: number, half: number, foot: number, v: number): void {
  const glass = atWindow(P.glass, u, v);
  b.shape(TRIM, arched(u, half + 1.3, 0.6, foot), 0.12).shape(DOOR, arched(u, half, v, foot), 0.22);
  b.shape(glass, [[u - half + 0.6, foot + 0.4], [u + half - 0.6, foot + 0.4], ...arc(u, half - 0.6, foot + 0.4).slice(1, -1)], 0.32);
  for (const a of [0.27, 0.5, 0.73]) beam(b, DOOR, [u, foot + 0.2], [u + (half - 0.4) * Math.cos(a * Math.PI), foot + (half - 0.4) * Math.sin(a * Math.PI)], 0.32, 0.45);
  for (const s of [-1, 1]) b.rect(glass, u + s * (half / 2) - half * 0.36, u + s * (half / 2) + half * 0.36, v + 4, foot - 0.7, 0.32).rect(GILT, u + s * 0.7 - 0.14, u + s * 0.7 + 0.14, v + 3.6, v + 6, 0.45);
  b.rect(OAK, u - 0.12, u + 0.12, v, foot - 0.2, 0.4);
}

/** The board over the doors, with the name cut in stone and gilded. */
const name = (): Drawing => sign('station', 34, 4.6, (pen) => pen.ground('#e4d8ba').frame(0.2, 33.8, 0.2, 4.4, 0.24, '#a8926a').text(ROMAN, 17, 2.3, 3.7, '#5d3f22', { type: 'roman', apart: 0.34 }));
const small = (what: string): Drawing => sign(`station:${what}`, 11, 2.3, (pen) => pen.ground(green).frame(0.12, 10.88, 0.12, 2.18, 0.12, gold).text(what, 5.5, 1.15, 1.6, gold, { type: 'roman', apart: 0.14, max: 9.6 }));

/** The middle: three doors under three windows, a steep roof, and the clock that the whole town goes by. */
function middle(b: Site): void {
  const [deep, mid] = [(BACK - FRONT) / 2, (BACK + FRONT) / 2];
  b.facing(0).block(WALL, -MIDDLE, MIDDLE, 0.5, EAVE, FRONT, BACK).block(COPING, -MIDDLE - 0.5, MIDDLE + 0.5, 0.5, 4, FRONT - BASE, BACK + BASE, false);
  b.block(TRIM, -MIDDLE - 0.7, MIDDLE + 0.7, 25.6, 26.6, FRONT - 0.7, BACK + 0.7, false).block(TRIM, -MIDDLE - 0.8, MIDDLE + 0.8, 38.4, 39.4, FRONT - 0.8, BACK + 0.8, false).block(TRIM, -MIDDLE - 1.7, MIDDLE + 1.7, EAVE - 1.6, EAVE + 0.4, FRONT - 1.7, BACK + 1.7);
  slopes(b, SLATE, [MIDDLE + 1.1, EAVE + 0.4, deep + 1.1], [MIDDLE - 4, 57, deep - 4], 0, mid, SLATE_EDGE);
  b.block(LEAD, -MIDDLE + 3.6, MIDDLE - 3.6, 56.7, 57.7, mid - deep + 3.6, mid + deep - 3.6, false);
  slopes(b, SLATE, [MIDDLE - 4, 57.7, deep - 4], [15, 62.4, 0], 0, mid, SLATE_EDGE);
  for (let i = 0; i <= 8; i++) b.rod(CAST_IRON, [-15 + i * 3.75, 62.4, mid], [-15 + i * 3.75, i % 4 ? 64.8 : 67.6, mid], 0.24, { to: 0.1, sides: 3 });
  b.block(CAST_IRON, -15, 15, 63.6, 63.9, mid - 0.12, mid + 0.12, false);
  for (const s of [-1, 1]) chimney(b, BRICK, s * 21, 50, 67.4, mid + 5, 3.2, 7, 2);

  // --- the square
  b.facing(Math.PI, 0, 0, FRONT);
  for (const [v, w] of [[0.5, 7], [1.2, 5.2]]) b.block(COPING, -24, 24, v, v + 0.7, 0, w, false);
  for (const u of [-15, 0, 15]) {
    portal(b, u, 4.5, 12.6);
    casement(b, u, 28.6, 6.6, 7, { round: TRIM, band: 1, arch: 1.4, panes: [2, 2], curtains: u !== 0, flowers: u ? undefined : GERANIUMS });
  }
  for (const u of [-22.6, -7.5, 7.5, 22.6]) {
    b.block(TRIM, u - 1.3, u + 1.3, 1.9, 19.2, 0, 1.2, false);
    if (Math.abs(u) < 10) b.at(u, 14.2, 1.2, () => wallLantern(b, 0, 0, 2.6));
  }
  b.block(TRIM, -25, 25, 19.2, 20.4, 0, 1.6, false).board(name(), TRIM, 0, 20.5, 0, 1);
  for (const s of [-1, 1]) {
    quoins(b, TRIM, s * MIDDLE, 4, 25.4, s < 0 ? 1 : -1);
    quoins(b, TRIM, s * MIDDLE, 26.8, 38.2, s < 0 ? 1 : -1);
    b.rect(BRICK, s * 7.5 - 1.7, s * 7.5 + 1.7, 28.2, 36.6, 0.1);
    dormer(b, s * 17, EAVE + 0.4, 0.2, { wide: 7.4, high: 8, rise: 3, deep: 9, wall: TRIM, tiles: SLATE_EDGE, window: { panes: [2, 2] } });
  }
  // the clock stands on the cornice, between two scrolls, under an arch of its own
  b.block(TRIM, -6.6, 6.6, EAVE + 0.4, 55, -7, 1).prism(TRIM, [[-7.8, 55], [7.8, 55], ...arc(0, 7.8, 55, 4).slice(1, -1)], -7.4, 1.8);
  for (const s of [-1, 1]) {
    const scroll = [[6.6, EAVE + 0.4], [11, EAVE + 0.4], [8.8, 44.4], [7.4, 47], [6.6, 50]] as const;
    b.prism(TRIM, s > 0 ? scroll : scroll.map(([u, v]) => [-u, v] as const).reverse(), -1.4, 0.6, false);
  }
  b.disc(COPING, 0, 48.6, 5.5, 1.1, 20);
  clock(b, 0, 48.6, 2, 4.7);
  b.ball(TRIM, 0, 60, -2.6, 1.2, 1.3, 1.2, { round: 8, rows: 5 });

  // --- the trains
  b.facing(0, 0, 0, BACK);
  for (const u of [-15, 0, 15]) {
    portal(b, u, 4.5, 12, 0.9);
    casement(b, u, 28.6, 6.6, 7, { round: TRIM, band: 1, arch: 1.4, panes: [2, 2], curtains: true, sill: null });
    if (u) dormer(b, u, EAVE + 0.4, 0.2, { wide: 7.4, high: 8, rise: 3, deep: 9, wall: TRIM, tiles: SLATE_EDGE, window: { panes: [2, 2] } });
  }
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * MIDDLE, 0, mid);
    casement(b, 0, 31.4, 5, 4.6, { round: TRIM, panes: [2, 2], sill: null });
    b.facing(0, 0, 0, BACK);
  }
}

/** One of the wings with the pavilion that ends it, on the right or on the left of somebody in the square. */
function wing(b: Site, s: 1 | -1): void {
  const at = (from: number, to: number): [number, number] => [Math.min(s * from, s * to), Math.max(s * from, s * to)];
  b.facing(Math.PI);
  const [a, c] = at(MIDDLE, INNER);
  b.block(WALL, a, c, 0.5, LOW, -BACK, -WING).block(COPING, a, c, 0.5, 4, -BACK - BASE, -WING + BASE, false).block(TRIM, a, c, LOW - 1.4, LOW + 0.4, -BACK - 1, -WING + 1.2, false);
  b.facing(0);
  gable(b, SLATE, { width: INNER - MIDDLE, depth: BACK - WING, eave: LOW + 0.4, rise: 9.6, over: 1.4, x: (-s * (MIDDLE + INNER)) / 2, z: (BACK + WING) / 2, thick: 0.8, verge: SLATE_EDGE, ridge: LEAD });
  b.facing(Math.PI, 0, 0, WING);
  for (const u of [34.4, 43.8, 53.2]) {
    casement(b, s * u, 6.4, 5.4, 6.4, ARCHED);
    if (u > 40) b.rect(BRICK, s * (u - 4.7) - 0.8, s * (u - 4.7) + 0.8, 4.2, 20, 0.1);
  }
  for (const u of [39, 48.6]) roundDormer(b, s * u, LOW + 2.6, -1.2, 2.1, 8);

  // the pavilion, with a roof like a helmet
  b.facing(Math.PI);
  const [d, e] = at(INNER, OUTER);
  b.block(WALL, d, e, 0.5, TALL, -BACK - 1, -END).block(COPING, d - BASE, e + BASE, 0.5, 4, -BACK - 1 - BASE, -END + BASE, false).block(TRIM, d - 1.4, e + 1.4, TALL - 1.6, TALL + 0.4, -BACK - 2.4, -END + 1.4);
  const [mid, half, deep] = [(-s * (INNER + OUTER)) / 2, (OUTER - INNER) / 2 + 0.9, (BACK + 1 - END) / 2 + 0.9];
  b.facing(0);
  const z = (BACK + 1 + END) / 2;
  slopes(b, SLATE, [half, TALL + 0.4, deep], [4.4, 43, deep - 7], mid, z, SLATE_EDGE);
  b.block(LEAD, mid - 4.9, mid + 4.9, 42.8, 43.8, z - deep + 6.5, z + deep - 6.5, false);
  slopes(b, SLATE, [4.4, 43.8, deep - 7], [0, 46.4, deep - 10], mid, z);
  for (const k of [-1, 1]) b.rod(CAST_IRON, [mid, 45.6, z + k * (deep - 10)], [mid, 51.6, z + k * (deep - 10)], 0.55, { to: 0.1, sides: 5 });
  chimney(b, BRICK, mid + s * 10.4, 26, 41, 3, 3, 5.4, 2);
  b.facing(Math.PI, 0, 0, END);
  const u = -mid;
  for (const k of [-1, 1] as const) quoins(b, TRIM, u + k * (half - 0.9), 4, TALL - 1.8, k < 0 ? 1 : -1);
  b.rect(BRICK, u - 6, u + 6, 21.6, 24.8, 0.1);
  b.facing(0, 0, 0, BACK + 1);
  casement(b, mid, 6.4, 7, 7, { ...ARCHED, arch: 3.5 });
  b.facing((-s * Math.PI) / 2, -s * OUTER, 0, z);
  casement(b, 0, 6.4, 7, 7, { ...ARCHED, arch: 3.5 });
  b.facing(0, 0, 0, BACK);
  casement(b, -s * 43.8, 6.4, 5.4, 6.4, ARCHED);
}

/** A roof of glass on columns of cast iron, over the first platform. */
function canopy(b: Site): void {
  const [half, near, far] = [78.6, 1.4, 14.6];
  const [high, low] = [LOW - 0.6, LOW - 3.4];
  const at = (w: number): number => high + ((low - high) * (w - near)) / (far - near);
  b.facing(0, 0, 0, BACK);
  b.facet(P.pane, [[-half, low, far], [half, low, far], [half, high, near], [-half, high, near]]).facet(P.pane, [[half, low - 0.3, far], [-half, low - 0.3, far], [-half, high - 0.3, near], [half, high - 0.3, near]], false);
  const ribs = 17;
  for (let i = 0; i <= ribs; i++) {
    const u = -half + (i * 2 * half) / ribs;
    b.rod(CAST_IRON, [u, at(near) + 0.1, near], [u, at(far) + 0.1, far], 0.24, { sides: 4, open: true });
  }
  b.block(GREEN, -half - 0.4, half + 0.4, low - 1, low + 0.4, far, far + 0.6, false);
  // the wooden lace along its edge
  const teeth = 58;
  const step = (2 * half) / teeth;
  b.afar(1, () => {
    for (let i = 0; i < teeth; i++) b.shape(GREEN, [[-half + i * step, low - 1], [-half + (i + 0.5) * step, low - 2.6], [-half + (i + 1) * step, low - 1]], far + 0.4);
  }, () => b.rect(GREEN, -half, half, low - 1.9, low - 1, far + 0.4));
  for (let i = 0; i < 6; i++) {
    const u = -72.5 + i * 29;
    b.rod(GREEN, [u, 0.9, 12.4], [u, 4.4, 12.4], 1.1, { to: 0.6, sides: 7 }).rod(GREEN, [u, 4.4, 12.4], [u, at(12.4) - 0.4, 12.4], 0.6, { to: 0.45, sides: 7, casts: true });
    for (const du of [4.4, -4.4]) b.rod(GREEN, [u, at(12.4) - 5, 12.4], [u + du, at(12.4) - 0.5, 12.4], 0.26, { sides: 4, open: true });
  }
  b.board(nameBoard(), CAST_IRON, 0, low - 2.4, far + 0.5, 0.7);
}

/** Who and what waits under it. */
function platform(b: Site): void {
  b.facing(0, 0, 0, BACK);
  b.block(paint('#c4b79c'), -X, X, 0.5, 0.9, 0.6, Z - BACK, false).block(TRIM, -X, X, 0.9, 1.2, Z - BACK - 2.4, Z - BACK, false);
  bench(b, 43.6, 3.4, { long: 13, v: 0.9 });
  b.board(timetable(), CAST_IRON, 22.6, 5, 0.1, 0.4);
  // trunks on a cart
  const [leather, wood] = [paint('#a3653c'), paint('#8a6a48', 'boards')];
  b.block(wood, -36, -26, 3, 3.6, 5.4, 10.4, false).block(CAST_IRON, -26, -25.6, 3.4, 8.4, 5.8, 10, false);
  for (const u of [-33.6, -28.4]) b.rod(P.dark, [u, 2.1, 5.7], [u, 2.1, 10.1], 1.2, { sides: 8 });
  b.block(leather, -35.4, -31, 3.6, 6.8, 6, 9.8, false).block(paint('#5f7a94'), -30.6, -27, 3.6, 5.8, 6.2, 9.6, false).block(paint('#c08a4a'), -34.6, -31.4, 6.8, 8.6, 6.6, 9.2, false);
  for (const u of [-34.4, -32]) b.rect(P.brown, u - 0.2, u + 0.2, 3.6, 6.8, 9.9);
  figure(b, 9.4, 9.4, FOLK.stationmaster, 0.4, 0.9);
}

/** A little tree cut round, in a tub of oak. */
function tub(b: Site, u: number, w: number, v = 0.5): void {
  b.rod(OAK, [u, v, w], [u, v + 3, w], 1.5, { to: 1.8, sides: 7 }).rod(P.brown, [u, v + 3, w], [u, v + 6, w], 0.3, { sides: 3, open: true });
  bush(b, u, v + 4.6, w, 2.3, 0.95);
}

const poster = (title: string, ground: string, ink: string, picture: (pen: SignPen) => void): Drawing => sign(`poster:${title}`, 4.4, 6.4, (pen) => {
  pen.ground(ground);
  picture(pen);
  pen.text(title, 2.2, 5.5, 1.15, ink, { type: 'poster', max: 3.9 });
});

/** A column for bills, with a little dome. */
function column(b: Site, u: number, w: number): void {
  b.rod(COPING, [u, 0.5, w], [u, 2, w], 3.1, { sides: 12 }).rod(GREEN, [u, 2, w], [u, 15.4, w], 2.7, { sides: 12, casts: true }).rod(GREEN, [u, 15.4, w], [u, 16.4, w], 3.4, { sides: 12 });
  b.rod(GREEN, [u, 16.4, w], [u, 18.4, w], 2.9, { to: 1, sides: 12 }).rod(GILT, [u, 18.4, w], [u, 20, w], 0.6, { to: 0.1, sides: 5 });
  const BILLS = [
    poster('CIRCUS', '#d9572f', cream, (pen) => pen.poly([[0.6, 0.6], [3.8, 0.6], [3.4, 2.6], [2.2, 4.4], [1, 2.6]], cream).poly([[1.7, 0.6], [2.7, 0.6], [2.5, 2.8], [2.2, 4.4], [1.9, 2.8]], '#c5372a')),
    poster('THE SEA', '#e9d9a8', '#22406b', (pen) => pen.disc(3.1, 3.9, 0.7, '#e0a02f').fill(0, 4.4, 0, 1.9, '#4f8396').poly([[1.2, 1.5], [3, 1.5], [2, 3.9]], cream).poly([[0.9, 1.4], [3.3, 1.4], [2.8, 0.8], [1.3, 0.8]], '#8a4a2f')),
    poster('OPERA', '#35505a', gold, (pen) => pen.disc(2.2, 2.4, 1.3, gold).disc(1.75, 2.7, 0.22, '#35505a').disc(2.65, 2.7, 0.22, '#35505a').ring(2.2, 2.3, 0.7, 0.16, '#35505a')),
  ];
  for (let i = 0; i < 6; i++) b.at(u, 0, w, () => b.drawn(BILLS[i % 3], 0, i % 2 ? 7.8 : 4, 2.74, 2.7, 6.2), (i / 6) * Math.PI * 2);
}

/** What goes on before the doors: somebody has just arrived, somebody waits for a letter, and there is coffee in the sun. */
function square(b: Site): void {
  b.facing(Math.PI);
  for (const u of [-33, 33]) streetLamp(b, u, 27.6);
  column(b, 56, 25);
  for (const u of [-26, 26]) tub(b, u, 23.4);
  // a bed of flowers with a kerb round it
  b.block(COPING, -56, -36.6, 0.5, 1.7, 20.4, 28.6, false).block(P.hedge, -55.2, -37.4, 1.7, 2.3, 21.2, 27.8, false);
  for (const s of [-1, 1]) posy(b, -46.3 + s * 3.9, 2.2, 24.5, 2.7, s < 0 ? ['#efc33a', '#f1e8d3', '#cf3d34'] : GERANIUMS, 3.5);
  // the buffet, on the left
  b.facing(Math.PI, 0, 0, END);
  const [buffet, parcels] = [-69.9, 69.9];
  portal(b, buffet - 4, 2.7, 9.6, 0.6);
  casement(b, buffet + 4, 4.4, 6.4, 8.6, { round: TRIM, panes: [2, 2] });
  b.board(small('BUFFET'), DOOR, buffet, 18.9, 0.1, 0.6);
  awning(b, ['#b5402f', '#f0e6cd'], buffet - 9, buffet + 9, 18, 7, 3.6);
  b.facing(Math.PI);
  cafeTable(b, buffet - 4.4, 24, [-Math.PI / 2, Math.PI / 2]);
  figure(b, buffet - 0.7, 24, { top: '#c9687a', bottom: '#6d6258', hair: 'brown', long: true, sits: true }, -Math.PI / 2, 3.6);
  // luggage, on the right, through a gate as wide as a cart
  b.facing(Math.PI, 0, 0, END);
  b.at(parcels, 0, BASE, () => b.shape(TRIM, arched(0, 6.6, 0.6, 11.4, 4.2), 0.12).shape(paint('#7a5a3c', 'ribs'), arched(0, 5.5, 0.6, 11.4, 3.2), 0.22).rect(OAK, -0.2, 0.2, 0.6, 14.4, 0.36));
  b.board(small('LUGGAGE'), DOOR, parcels, 18.4, 0.1, 0.6);
  b.facing(Math.PI);
  for (const [u, v, w, wide, high, colour] of [[64, 0.5, 15.6, 5, 3.4, '#8f6f46'], [64.4, 3.9, 15.6, 3.6, 2.4, '#a3653c'], [76.4, 0.5, 15.8, 4, 4.4, '#7f8a6a']] as const) b.block(paint(colour, 'boards'), u - wide / 2, u + wide / 2, v, v + high, w - 1.8, w + 1.8, false);
  figure(b, 8, 25, FOLK.traveller, 2.8, 0.5);
}

function station(): Site {
  const b = new Site().open();
  b.facing(0).block(SETTS, -X, X, 0, 0.5, -Z, Z, false);
  middle(b);
  wing(b, 1);
  wing(b, -1);
  canopy(b);
  platform(b);
  square(b);
  return b;
}

export const EUROPE_STATION: Kinds = {
  'station-west': { '': station },
};
