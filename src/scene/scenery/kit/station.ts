import { paint } from '../../drawing/ink';
import { here } from './country';
import { P } from './parts';
import type { SignPen } from './pen';
import { type Drawing, drawing } from './sheet';
import { INKS } from './shell';
import type { Site } from './site';
import { goblin } from './town';

/** The railway company of a town that does not exist, and what there is on all its stations and platforms: its signs, clocks, seats and bins. */

/** Its name is the mark of whoever this table belongs to. */
export const NAME = 'ゴブリン';
export const ROMAN = 'GOBLIN';
/** The line's two letters, and the number of the station on it. */
const NUMBER = ['GB', '05'] as const;
/** The next stations to the left and the right of somebody who reads the sign. */
const NEXT = ['はなぞの', 'かぜのおか'] as const;

const { red, cream, navy } = INKS;
/** The colour of the company, and the stripe that goes with it. */
export const [LINE, STRIPE] = ['#24696b', '#e29a3a'];

/** The badge of the company: its first stationmaster. */
export const badge = (pen: SignPen, x: number, y: number, r: number): void => void goblin(pen.disc(x, y, r, cream), x, y - r * 0.12, r * 0.6);

/** Ten past ten, as on every clock that wants to look its best. */
const face = (): Drawing =>
  drawing('clock', 6, 6, (pen) => {
    pen.ground('#4a4641').disc(3, 3, 2.65, '#f4eedd');
    for (let i = 0; i < 12; i++) {
      const [s, c] = [Math.sin((i * Math.PI) / 6), Math.cos((i * Math.PI) / 6)];
      pen.line([[3 + 2 * s, 3 + 2 * c], [3 + 2.38 * s, 3 + 2.38 * c]], i % 3 ? 0.16 : 0.34, '#2a2420');
    }
    pen.line([[3, 3], [1.75, 3.72]], 0.36, '#2a2420').line([[3, 3], [4.7, 3.95]], 0.24, '#2a2420').disc(3, 3, 0.22, red);
  });

/** A clock in a ring of iron, its face so far in front of the wall. */
export const clock = (b: Site, u: number, v: number, w: number, r: number): Site => b.rod(P.dark, [u, v, w - 1.2], [u, v, w], r, { sides: 18, open: true }).roundel(face(), u, v, r, w, 18, true);

/** Four seats of moulded plastic on a rail, facing the viewer. */
export function seats(b: Site, u: number, v: number, w: number, colours: readonly string[]): void {
  colours.forEach((colour, i) => {
    const [coat, x] = [paint(colour), u + (i - (colours.length - 1) / 2) * 3.5];
    b.block(coat, x - 1.5, x + 1.5, v + 2.5, v + 3, w - 1.4, w + 1.5, false).block(coat, x - 1.5, x + 1.5, v + 3, v + 6.2, w - 1.9, w - 1.4, false);
  });
  const half = colours.length * 1.75;
  b.block(P.steel, u - half, u + half, v + 2, v + 2.5, w - 0.3, w + 0.3, false);
  for (const x of [-half + 1, half - 1]) b.block(P.steel, u + x - 0.3, u + x + 0.3, v, v + 2, w - 1.2, w + 1.2, false);
}

/** Three bins, one for each sort of rubbish. */
export function bins(b: Site, u: number, v: number, w: number): void {
  ['#5b86ad', '#c9705a', '#8fa77a'].forEach((colour, i) => b.block(paint(colour), u - 3.6 + i * 2.5, u - 1.3 + i * 2.5, v, v + 5.4, w - 1.1, w + 1.1, false).rect(P.dark, u - 3.1 + i * 2.5, u - 1.8 + i * 2.5, v + 4, v + 4.6, w + 1.15));
}

/** In China the station has no other name than what it is: white on blue, with the next ones below. */
function chineseNameBoard(pen: SignPen): void {
  pen.ground('#2b5a92').frame(0.25, 26.75, 0.25, 8.75, 0.22, cream);
  pen.text('火车站', 13.5, 6.4, 3.4, cream, { type: 'hei', apart: 0.35 }).text('HUOCHEZHAN', 13.5, 4.1, 0.95, cream, { type: 'latin', apart: 0.2 });
  pen.fill(1, 26, 3.15, 3.32, cream).text('花园', 4.9, 2.1, 1.35, cream, { type: 'hei' }).text('HUAYUAN', 4.9, 0.95, 0.62, cream, { type: 'latin' }).text('风口', 22.1, 2.1, 1.35, cream, { type: 'hei' }).text('FENGKOU', 22.1, 0.95, 0.62, cream, { type: 'latin' });
  for (const s of [-1, 1]) pen.poly([[13.5 + s * 12.3, 1.7], [13.5 + s * 10.9, 2.4], [13.5 + s * 10.9, 1]], cream);
}

/** In Europe and America there is little on it but the name, large. */
function westernNameBoard(pen: SignPen): void {
  pen.ground('#2c4f7c').frame(0.3, 26.7, 0.3, 8.7, 0.3, cream).text(ROMAN, 13.5, 4.8, 5.2, cream, { type: 'latin', apart: 0.12, max: 22.5 });
  pen.fill(4, 23, 1.35, 1.6, cream);
}

/** The sign every station has, with the ones before and after it. */
export const nameBoard = (): Drawing =>
  drawing('name:board', 27, 9, (pen) => {
    const other = here(null, chineseNameBoard, westernNameBoard);
    if (other) return other(pen);
    pen.ground('#f3ecd8').fill(0, 27, 1.7, 3.5, LINE).fill(0, 27, 1.3, 1.7, STRIPE);
    pen.text(NAME, 13.5, 6.6, 3.5, navy, { type: 'round', apart: 0.18, max: 19 }).text(ROMAN, 13.5, 4.3, 0.95, navy, { type: 'latin', apart: 0.25 });
    pen.text(NEXT[0], 4.7, 2.6, 1.15, cream, { type: 'round', max: 6.4 }).text(NEXT[1], 22.3, 2.6, 1.15, cream, { type: 'round', max: 6.4 });
    pen.poly([[0.5, 2.6], [1.2, 3], [1.2, 2.2]], cream).poly([[26.5, 2.6], [25.8, 3], [25.8, 2.2]], cream).fill(12.6, 14.4, 1.7, 3.5, STRIPE);
    pen.round(1, 4.2, 5, 8.2, 0.5, LINE).round(1.35, 3.85, 5.35, 7.85, 0.3, '#f3ecd8').text(NUMBER[0], 2.6, 7.1, 1, LINE, { type: 'latin' }).text(NUMBER[1], 2.6, 6, 1.25, navy, { type: 'latin' });
    pen.text('HANAZONO', 4.7, 0.65, 0.6, navy, { type: 'latin' }).text('KAZENOOKA', 22.3, 0.65, 0.6, navy, { type: 'latin' });
  }, 14);

/** Blue enamel on the pillars, with the name for whoever looks out of a window just in time. */
const enamel = (): Drawing => drawing('name:enamel', 2.4, 11, (pen) => pen.ground('#2a5590').frame(0.12, 2.28, 0.12, 10.88, 0.1, cream).down(here(NAME, '火车站', ROMAN), 1.2, here(10.2, 9.7, 10.2), here(1.7, 1.9, 1.6), cream, { type: 'round', max: 9.4, apart: here(0.4, 0.7, 0.1) }), 14);

/** What a stop for the bus is known by. */
export const busSign = (): Drawing =>
  drawing('sign:bus', 4.6, 4.6, (pen) => pen.ground('#e9a93a').disc(2.3, 2.3, 1.75, cream).text(here('バス', '公交', 'BUS'), 2.3, 2.75, 1.25, red, { type: 'heavy' }).text(here('のりば', '车站', 'stop'), 2.3, 1.5, 0.75, navy, { type: 'round' }));

/** Which line goes where: the trains on the first track one way, and those on the second the other. */
const WAYS = {
  1: { japan: ['花園・風の丘 方面', 'for Hanazono & Kazenooka'], china: ['1 站台 开往 风口方向', 'Platform 1  to Fengkou'], west: ['Hillside & Lakeside', 'all stations to the mountains'] },
  2: { japan: ['潮見・かもめ島 方面', 'for Shiomi & Kamomejima'], china: ['2 站台 开往 花园方向', 'Platform 2  to Huayuan'], west: ['Old Mill & Harbour', 'all stations to the coast'] },
} as const;
export const lineSign = (number: 1 | 2 = 1): Drawing =>
  drawing(`sign:line:${number}`, 24, 4, (pen) => {
    const [name, latin] = here<readonly string[]>(WAYS[number].japan, WAYS[number].china, WAYS[number].west);
    pen.ground(navy).fill(0, 24, 0, 0.45, STRIPE).round(0.7, 3.9, 0.8, 3.6, 0.4, LINE).text(`${number}`, 2.3, 2.2, 2.6, cream, { type: 'latin' });
    pen.text(name, 13.6, 2.7, 1.55, cream, { type: 'round', max: 17 }).text(latin, 13.6, 1.05, 0.72, '#cfd8d0', { type: 'latin', max: 16 });
  }, 14);

/** Black on yellow, over the way out. */
export const exitSign = (): Drawing =>
  drawing('sign:way-out', 11, 2.8, (pen) => pen.ground('#efc13a').text(here('出口', '出站', 'WAY OUT'), 3.2, 1.4, 1.9, '#2a2420', { type: 'heavy', apart: 0.2 }).text(here('Exit', 'Exit', ''), 7.2, 1.4, 1.4, '#2a2420', { type: 'latin' }).poly([[9.1, 1.7], [9.6, 1.7], [9.6, 2.3], [10, 2.3], [10, 1.7], [10.5, 1.7], [9.8, 0.6]], '#2a2420'));

/** At the foot of the stairs that lead up to the trains. */
export const entrySign = (): Drawing =>
  drawing('sign:way-in', 11, 2.8, (pen) => pen.ground(LINE).text(here('のりば', '进站', 'To the'), 3.3, 1.4, 1.75, cream, { type: 'heavy', max: 5 }).text('Trains', 7.5, 1.4, 1.2, cream, { type: 'latin' }).poly([[9.6, 0.6], [10, 0.6], [10, 1.4], [10.5, 1.4], [9.8, 2.4], [9.1, 1.4], [9.6, 1.4]], cream));

/** The next two trains, in lights. */
const NEXT_TRAINS = {
  1: { japan: [['特急', '10:24', '花園'], ['普通', '10:31', '風の丘']], china: [['G1024', '10:24', '风口'], ['D305', '10:31', '花园']], west: [['Express', '10:24', 'Hillside'], ['Local', '10:31', 'Lakeside']] },
  2: { japan: [['快速', '10:26', 'かもめ島'], ['普通', '10:38', '潮見']], china: [['G77', '10:26', '花园'], ['K518', '10:38', '风口']], west: [['Express', '10:26', 'Harbour'], ['Local', '10:38', 'Old Mill']] },
} as const;
export const ledSign = (number: 1 | 2): Drawing =>
  drawing(`sign:led:${number}`, 22, 4.4, (pen) => {
    pen.ground('#2c2b29').round(0.5, 3.7, 0.6, 3.8, 0.35, navy).text(`${number}`, 2.1, 2.2, 2.5, cream, { type: 'latin' });
    here<readonly (readonly string[])[]>(NEXT_TRAINS[number].japan, NEXT_TRAINS[number].china, NEXT_TRAINS[number].west).forEach(([sort, at, to], i) => {
      const y = 3.2 - i * 1.95;
      pen.text(sort, 6.3, y, 1.35, i ? '#9fd07a' : '#ee6a55', { type: 'round', max: 4 }).text(at, 11.1, y, 1.35, '#efc13a', { type: 'latin' }).text(to, 17.3, y, 1.4, '#efc13a', { type: 'round', max: 7.6 });
    });
  }, 14);

/** Where a platform ends, and nobody but those who work here goes on. */
export const noEntrySign = (): Drawing =>
  drawing('sign:no-entry', 12, 4.2, (pen) => {
    pen.ground('#f3ecd8').frame(0.1, 11.9, 0.1, 4.1, 0.2, red).disc(2.2, 2.1, 1.45, red).fill(1.2, 3.2, 1.8, 2.4, cream);
    pen.text(here('この先立入禁止', '旅客止步', 'NO ENTRY'), 7.7, 2.7, 1.3, red, { type: 'heavy', max: 7.4 }).text('Staff only', 7.7, 1, 0.85, '#4a4641', { type: 'latin', max: 7 });
  }, 14);

/** Where the front of a train with so many cars comes to a stop. */
export const haltSign = (): Drawing => drawing('sign:halt', 3.4, 3.4, (pen) => pen.ground('#e9b23a').round(0.4, 3, 0.4, 3, 0.2, '#f3ecd8').text('8', 1.7, 1.7, 2.3, '#2a2420', { type: 'latin' }));

/** What there is on the shelves of a kiosk, on its counter, and over it. */
export const wares = (): Drawing =>
  drawing('kiosk', 13.4, 8.6, (pen) => {
    const colours = ['#c5372a', '#2f6fb0', '#e9c33c', '#3f8a4e', '#efe6cf', '#d9692b', '#8a6fae', '#d98fa0'];
    pen.ground('#e8d6a8');
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < 13; i++) pen.fill(0.25 + i * 1.02, 1.1 + i * 1.02, 0.3 + r * 2.15, 1.5 + r * 2.15 + ((i * 7 + r) % 3) * 0.18, colours[(i * 3 + r * 5) % 8]);
      pen.fill(0, 13.4, r * 2.15, r * 2.15 + 0.2, '#8a6340');
    }
  }, 12);
export const papers = (): Drawing =>
  drawing('papers', 13, 2, (pen) => {
    pen.ground('#cdbf9f');
    for (let i = 0; i < 6; i++) pen.fill(0.3 + i * 2.1, 2.1 + i * 2.1, 0.2, 1.8, i % 3 ? '#efe9d8' : '#f3dc84').fill(0.5 + i * 2.1, 1.9 + i * 2.1, 1.1, 1.5, i % 2 ? red : '#4a4641');
  }, 12);
export const kioskSign = (): Drawing => drawing('sign:kiosk', 9, 2, (pen) => pen.ground('#3f8a5e').text(here('売店', '小卖部', 'KIOSK'), 4.5, 1, 1.35, cream, { type: 'heavy', apart: here(0.5, 0.2, 0.1) }));

export const timetable = (): Drawing =>
  drawing('timetable', 7, 8, (pen) => {
    pen.ground('#f1ead6').fill(0, 7, 7, 8, LINE).text(here('時刻表', '列车时刻表', 'DEPARTURES'), 3.5, 7.5, 0.66, cream, { type: 'round', apart: 0.3 });
    for (let r = 0; r < 12; r++) {
      pen.fill(0.3, 1.1, 0.3 + r * 0.55, 0.75 + r * 0.55, r % 2 ? '#b9c9bd' : '#d9dcc6');
      for (let i = 0; i < 4 + ((r * 5) % 4); i++) pen.fill(1.4 + i * 0.7, 1.85 + i * 0.7, 0.38 + r * 0.55, 0.62 + r * 0.55, (i + r) % 5 ? '#4a4641' : red);
    }
  }, 14);

/** The big sign with the name on its two legs. */
export function signpost(b: Site, u: number, w: number): void {
  for (const turn of [0, Math.PI]) b.at(u, 5.6, w, () => b.drawn(nameBoard(), 0, 0, 0.4), turn);
  b.block(P.white, u - 13.6, u + 13.6, 5.5, 14.8, w - 0.3, w + 0.3);
  for (const s of [-1, 1]) b.block(P.steel, u + s * 14, u + s * 14 + s * 0.01 + 0.6, 0, 15.2, w - 0.35, w + 0.35, false);
}

/** The name down both sides of a post. */
export function plates(b: Site, u: number, v: number, w: number, half: number): void {
  for (const turn of [0, Math.PI]) b.at(u, v, w, () => b.board(enamel(), paint('#2a5590'), 0, 0, half, 0.2), turn);
}
