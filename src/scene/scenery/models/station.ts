import { type Paint, paint } from '../../drawing/ink';
import { P, airCon, awning, gable, pent, posy, sapling, sash, vending } from '../kit/parts';
import type { SignPen } from '../kit/pen';
import { type Drawing, drawing } from '../kit/sheet';
import { INKS, fascia } from '../kit/shell';
import { Site } from '../kit/site';
import { LINE, NAME, ROMAN, STRIPE, badge, busSign, clock, kioskSign, nameBoard, papers, seats, timetable, wares } from '../kit/station';

/** The station of a town that does not exist, on a line of its own. */

const { red, cream, navy, brown } = INKS;

/** One of the posters that make people want to be somewhere else. */
const poster = (which: 'fuji' | 'fireworks' | 'sea'): Drawing =>
  drawing(`poster:${which}`, 5, 7, (pen) => {
    if (which === 'fuji') {
      pen.ground('#e9b98a').disc(3.8, 5.4, 0.7, '#d9583a').poly([[0, 1.6], [2.3, 4.9], [2.8, 4.9], [5, 1.8], [5, 0], [0, 0]], '#5a7f96').poly([[1.7, 4.05], [2.3, 4.9], [2.8, 4.9], [3.35, 4.1], [2.9, 4.3], [2.5, 3.9], [2.1, 4.25]], cream);
      pen.fill(0, 5, 0, 1.5, '#7d9a5a').down('春の旅', 0.95, 6.6, 1.15, '#7d2f26', { type: 'brush', max: 3.6 });
    } else if (which === 'fireworks') {
      pen.ground('#2f4468');
      for (const [x, y, r, c] of [[1.6, 5.2, 1.3, '#e9b64c'], [3.6, 4.2, 1.1, '#d9788c'], [2.2, 2.9, 0.9, '#9dc0c4']] as const) for (let i = 0; i < 10; i++) pen.line([[x + 0.3 * r * Math.cos(i * 0.628), y + 0.3 * r * Math.sin(i * 0.628)], [x + r * Math.cos(i * 0.628), y + r * Math.sin(i * 0.628)]], 0.12, c);
      pen.fill(0, 5, 0, 1.5, '#1f2f4a').text('夏まつり', 2.5, 0.8, 0.95, '#f3d98a', { type: 'brush', max: 4.2 });
    } else {
      pen.ground('#8fbcc4').fill(0, 5, 0, 3, '#3f7f96').poly([[0.8, 2], [4.2, 2], [3.6, 1.2], [1.4, 1.2]], '#b5553f').poly([[2.4, 2.1], [2.4, 5], [4, 2.4]], cream).poly([[2.2, 2.1], [2.2, 4.6], [1, 2.4]], cream);
      pen.text('かもめ島', 2.5, 6.1, 1.05, '#23406a', { type: 'round', max: 4.5 });
    }
  }, 14);

/** The board with the lines and fares above the ticket machines. */
const fares = (): Drawing =>
  drawing('fares', 12, 5, (pen) => {
    pen.ground('#f1ead6').fill(0, 12, 4.1, 5, LINE).text('きっぷうりば  Tickets', 6, 4.55, 0.56, cream, { type: 'round', max: 11 });
    const [a, c]: [number, number][][] = [[[0.9, 2.4], [4, 2.4], [6.2, 1.4], [10.9, 1.4]], [[2, 1.1], [5, 2.4], [8, 3.3], [10.9, 3.3]]];
    pen.line(a, 0.28, LINE).line(c, 0.28, STRIPE);
    for (const [x, y] of [[0.9, 2.4], [2.4, 2.4], [4, 2.4], [6.2, 1.4], [7.8, 1.4], [9.4, 1.4], [10.9, 1.4], [2, 1.1], [6.5, 2.85], [8, 3.3], [9.5, 3.3], [10.9, 3.3]]) pen.disc(x, y, 0.3, cream).ring(x, y, 0.3, 0.12, '#4a4641').text(`${140 + Math.round(x * 13) * 10}`, x, y - 0.62, 0.5, '#4a4641', { type: 'latin' });
    pen.disc(5, 2.4, 0.42, red);
  }, 14);

const ticketMachine = (): Drawing =>
  drawing('machine:tickets', 4.4, 9, (pen) => {
    pen.ground('#d5d2c4').fill(0, 4.4, 8, 9, LINE).text('きっぷ', 2.2, 8.5, 0.62, cream, { type: 'round', apart: 0.1 });
    pen.round(0.4, 4, 4.7, 7.6, 0.15, '#3d5a66');
    for (let i = 0; i < 9; i++) pen.fill(0.65 + (i % 3) * 1.1, 1.5 + (i % 3) * 1.1, 5 + Math.floor(i / 3) * 0.85, 5.6 + Math.floor(i / 3) * 0.85, i % 4 ? '#e9c66a' : '#d9788c');
    pen.fill(0.5, 1.7, 3.6, 4.1, '#4a4641').fill(2.2, 3.9, 3.4, 4.2, '#8fa77a').fill(0.7, 3.7, 2.2, 2.9, '#4a4641').disc(3.6, 1.5, 0.35, '#c9503e').fill(0, 4.4, 0, 0.5, '#8d8a7d');
  }, 14);

// ---------------------------------------------------------------------------

const PLOT = [52, 29] as const;
/** The front and back of the building, and the height of its eaves. */
const [FRONT, REAR, EAVE] = [-16, 22, 23];

export function station(): Site {
  const b = new Site().open();
  const [plaster, boards, tiles, beam] = [paint('#ecdfc0'), paint('#9a7450', 'boards'), paint('#5d6b73', 'pantiles'), paint('#6d4f38')];
  const depth = REAR - FRONT;
  b.facing(0).block(paint('#b9ae98'), -PLOT[0], PLOT[0], 0, 0.6, -PLOT[1], PLOT[1], false);
  // two wings, and between them a hall that is open from the street to the trains
  b.block(plaster, -48, -15, 0.6, EAVE, FRONT, REAR).block(plaster, 15, 48, 0.6, EAVE, FRONT, REAR).block(plaster, -15, 15, 16, EAVE, FRONT, REAR);
  b.facet(paint('#cdbf9f', 'bricks'), [[-15, 0.7, REAR], [15, 0.7, REAR], [15, 0.7, FRONT], [-15, 0.7, FRONT]], false);
  gable(b, tiles, { width: 96, depth, eave: EAVE, rise: 11.5, over: 3, z: (FRONT + REAR) / 2, wall: plaster, verge: beam });
  // the gable over the entrance stands across it, and dies into it just below the ridge
  b.facing(Math.PI / 2);
  gable(b, tiles, { width: 24.5, depth: 36, eave: EAVE + 1.6, rise: 9.6, over: 2, x: 11.25, wall: plaster, verge: beam });

  b.facing(Math.PI, 0, 0, FRONT);
  b.block(plaster, -18, 18, 16.6, EAVE + 1.6, 0, 7.5);
  for (const u of [-16.8, 16.8]) b.block(P.concrete, u - 1.5, u + 1.5, 0.6, 4, 4.6, 7.6).block(beam, u - 1, u + 1, 4, 16.6, 5.1, 7.1);
  b.at(0, 0, 7.5, () => {
    b.rect(beam, -18, 18, 16.4, 17.4, 0.15).rect(beam, -18, 18, EAVE + 0.8, EAVE + 1.8, 0.15);
    for (const u of [-11, 11]) b.rect(beam, u - 0.4, u + 0.4, EAVE + 1.8, EAVE + 5.2, 0.15);
    b.board(drawing('name:station', 31, 6.2, (pen) => {
      pen.ground('#c98f4e');
      for (let y = 0.4; y < 6.2; y += 0.8) pen.line([[0, y], [8, y + 0.22], [17, y - 0.12], [25, y + 0.2], [31, y]], 0.09, '#ab7438');
      pen.text(`${NAME}駅`, 14.6, 3.15, 4.8, '#2a1c14', { type: 'clerk', apart: 0.08, max: 27 }).round(29, 30.3, 0.6, 1.9, 0.12, '#a82c22').text(NAME[0], 29.65, 1.25, 0.95, cream, { type: 'mincho' });
    }), brownWood, 0, 17.5, 0.1, 0.9);
    clock(b, 0, EAVE + 5.7, 1.1, 2.8);
  });

  // along the wings a canopy in the company's colours
  const canopy = (u: number, width: number, name: string, draw: (pen: SignPen) => void): void => {
    b.block(P.ivory, u - width / 2, u + width / 2, 15.6, 18.6, 0, 7, false);
    b.drawn(fascia(name, width, 3, (pen) => {
      pen.ground(LINE).fill(0, width, 0, 0.5, STRIPE);
      draw(pen);
    }), u, 15.6, 7.05);
    for (const s of [-1, 1]) b.at(u + (s * width) / 2, 0, 3.5, () => b.rect(paint(LINE), -3.5, 3.5, 15.6, 18.6, 0.05), (s * Math.PI) / 2);
  };
  canopy(-32.6, 28, 'station:left', (pen) => {
    badge(pen, 2.6, 1.8, 1.05);
    pen.text(`${NAME}電鉄`, 8.9, 1.8, 1.7, cream, { type: 'round', apart: 0.04, max: 9.8 }).text(`${ROMAN} STATION`, 20.6, 1.8, 1.15, cream, { type: 'latin', apart: 0.06, max: 12 });
  });
  canopy(32.6, 28, 'station:right', (pen) => {
    pen.text('待合室', 5, 1.8, 1.6, cream, { type: 'round', apart: 0.12 }).text('Waiting Room', 12.4, 1.8, 1, cream, { type: 'latin', max: 7 }).text('観光案内', 22.4, 1.8, 1.6, cream, { type: 'round', apart: 0.12 });
  });
  for (const u of [-47.4, -31.4, -15.6, 15.6, 47.4]) b.block(beam, u - 0.6, u + 0.6, 0.6, EAVE, 0, 0.5, false);

  // to the left the ticket machines with the fares above them, and the kiosk
  for (const u of [-27, -21.8]) b.board(ticketMachine(), P.steel, u, 0.6, 0, 1);
  b.board(fares(), P.steel, -24.4, 10.2, 0, 0.4);
  b.rect(paint('#8a7a62', 'window'), -46.4, -32.4, 5.4, 14.6, 0.2).drawn(wares(), -39.4, 5.7, 0.3);
  b.block(boards, -46.8, -32, 0.6, 5.4, 0, 2.6).at(-39.4, 5.45, 1.6, () => b.drawn(papers(), 0, -1, 0), 0, Math.PI / 2);
  awning(b, ['#3f8a5e', cream], -47, -31.8, 15.6, 4.6, 2.6, 7);
  b.board(kioskSign(), P.steel, -39.4, 1.8, 2.6, 0.3);

  // to the right the waiting room, posters of other places, and a machine with drinks
  b.rect(beam, 17, 31, 0.6, 14.6, 0.1).rect(paint('#d9c087', 'inner'), 17.8, 30.2, 3.6, 13.8, 0.25);
  for (const u of [20.9, 24, 27.1]) b.rect(beam, u - 0.35, u + 0.35, 0.6, 14.6, 0.4);
  b.rect(beam, 17.8, 30.2, 8.4, 8.9, 0.4);
  (['fuji', 'fireworks'] as const).forEach((which, i) => b.block(P.steel, 31.6 + i * 4.4, 35.7 + i * 4.4, 5.6, 11.6, 0, 0.3, false).drawn(poster(which), 33.65 + i * 4.4, 5.7, 0.4, 3.9, 5.8));
  b.rect(boards, 32, 47, 0.6, 4.4, 0.15).rect(boards, -31, -16, 0.6, 1.4, 0.15);
  vending(b, 44, 0.5, '#e9e4d6');
  // in the hall the gates, with somebody watching over them
  b.at(0, 0.7, -15, () => {
    [-6.6, -2.2, 2.2, 6.6].forEach((u, i) => {
      b.block(P.ivory, u - 0.7, u + 0.7, 0, 6.4, -4.6, 4.6, false).block(paint(i === 1 ? red : LINE), u - 0.7, u + 0.7, 6.4, 6.8, -4.6, 4.6, false).rect(P.dark, u - 0.4, u + 0.4, 4, 5.6, 4.65);
      if (i < 3) b.rect(paint('#d98a3a'), u + 0.7, u + 1.9, 2.6, 5, 0).rect(paint('#d98a3a'), u + 2.5, u + 3.7, 2.6, 5, 0);
    });
    b.block(paint('#c9b58c'), 8.6, 15, 0, 14.8, -4.6, 4.6).rect(P.glass, 9.4, 14.2, 6.4, 12.4, 4.75).block(P.steel, -15, -8.6, 0, 6, -0.3, 0.3, false);
    b.board(drawing('sign:gates', 16, 2.8, (pen) => pen.ground(navy).fill(0, 16, 0, 0.35, STRIPE).text('改札口', 4.6, 1.55, 1.8, cream, { type: 'round', apart: 0.15 }).text('Ticket Gate', 11.6, 1.55, 1.15, cream, { type: 'latin', max: 7 })), P.dark, 0, 11.4, 4.8, 0.5);
    for (const u of [-6, 6]) b.block(P.dark, u - 0.15, u + 0.15, 14.2, 15.3, 4.9, 5.2, false);
  });

  // the forecourt: a pillar box, a telephone, a stop for the bus, flowers and a tree
  b.rod(paint('#b9382a'), [-31.4, 0.6, 9.4], [-31.4, 7.8, 9.4], 1.6, { sides: 14, casts: true }).rod(paint('#b9382a'), [-31.4, 7.8, 9.4], [-31.4, 8.5, 9.4], 2, { sides: 14 }).rod(paint('#b9382a'), [-31.4, 8.5, 9.4], [-31.4, 9.7, 9.4], 2, { to: 0.5, sides: 14 });
  b.rect(P.dark, -32.2, -30.6, 6.4, 6.9, 11.02).rect(P.white, -32.1, -30.7, 4, 5.6, 11.02);
  b.at(49, 0.6, 6, () => {
    const alu = paint('#cfd3c4');
    b.block(alu, -2.4, 2.4, 14, 15.4, -2.4, 2.4, false).block(P.concrete, -2.4, 2.4, 0, 0.6, -2.4, 2.4, false);
    for (const [u, w] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) b.block(alu, u - 0.2, u + 0.2, 0.6, 14, w - 0.2, w + 0.2, false);
    b.block(alu, -2, 2, 4.4, 4.8, 2.1, 2.3, false).block(alu, -2.2, 2.2, 4.9, 5.4, -2.2, -0.4, false).block(paint('#5f9a5a'), -1.1, 1.1, 5.4, 9, -2, -0.6, false).rect(P.ivory, -0.7, 0.8, 7.2, 8.5, -0.55);
    b.drawn(drawing('sign:telephone', 4.8, 1.4, (pen) => pen.ground('#5f9a5a').text('公衆電話', 2.4, 0.7, 0.82, cream, { type: 'round', apart: 0.08 })), 0, 14, 2.45);
  });
  b.rod(P.white, [20, 0.6, 11.4], [20, 13, 11.4], 0.35, { sides: 6 }).at(20, 14.6, 11.4, () => {
    b.rod(P.white, [0, 0, -0.2], [0, 0, 0.2], 2.3, { sides: 18, open: true });
    for (const turn of [0, Math.PI]) b.at(0, 0, 0, () => b.roundel(busSign(), 0, 0, 2.3, 0.25), turn);
  });
  b.block(P.white, 18.4, 21.6, 5.4, 11, 11.3, 11.7, false).drawn(timetable(), 20, 5.6, 11.75, 2.9, 5.2).block(P.concrete, 18.8, 21.2, 0.6, 1.4, 10.4, 12.4, false);
  b.block(paint('#b5714f', 'bricks'), 30.4, 41, 0.6, 3, 9.6, 12.4);
  for (const k of [-3.4, 0, 3.4]) posy(b, 35.7 + k, 2.8, 11, 1.6, k ? ['#d9566a', '#f0b8b0', '#f1e8d3'] : ['#efc33a', '#f1e8d3'], 1.9);
  b.rod(P.pot, [-16.8, 0.6, 10.4], [-16.8, 3.4, 10.4], 1.3, { to: 1.8, sides: 10 });
  posy(b, -16.8, 3.2, 10.4, 1.8, ['#efc33a', '#f1e8d3', '#d9566a']);
  sapling(b, -49.2, 0.6, 8.6, 16, 4.2);

  // the side of the trains
  b.facing(0, 0, 0, REAR);
  pent(b, paint('#8d9a8e', 'ribs'), -48, 48, 18.6, 6.4, 1.4, 0.7);
  for (const u of [-46, -16.6, 16.6, 46]) b.block(beam, u - 0.5, u + 0.5, 0.6, 16.6, 5, 6, false);
  b.board(drawing('sign:exit', 15, 2.8, (pen) => pen.ground('#efc13a').text('出口', 4.2, 1.4, 1.9, '#2a2420', { type: 'heavy', apart: 0.2 }).text('Exit', 9, 1.4, 1.5, '#2a2420', { type: 'latin' }).poly([[11.6, 1.7], [13, 1.7], [13, 2.2], [14.2, 1.4], [13, 0.6], [13, 1.1], [11.6, 1.1]], '#2a2420')), P.dark, 0, 13.2, 5.6, 0.5);
  for (const u of [-6.5, 6.5]) b.block(P.dark, u - 0.15, u + 0.15, 16, 16.8, 5.7, 6, false);
  for (const u of [-39, -25]) sash(b, u, 6.6, 9, 6.6, { frame: beam, inside: 'both', leaves: 4 });
  sash(b, 42.6, 6.6, 7.4, 6.6, { frame: beam, inside: 'one', leaves: 3 });
  b.block(P.steel, 16.7, 37.3, 5.4, 12.6, 0, 0.4, false).drawn(nameBoard(), 27, 5.6, 0.5, 20.1, 6.7);
  b.rect(boards, -48, -15, 0.6, 5, 0.15).rect(boards, 15, 48, 0.6, 5, 0.15);
  seats(b, -31.6, 0.6, 3, ['#d98a3a', '#5a8f9a', '#d98a3a', '#5a8f9a']);
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * 48, 0, (FRONT + REAR) / 2);
    b.rect(boards, -19, 19, 0.6, 5, 0.15);
    for (const u of [-9, 7]) sash(b, u, 6.6, 8, 7, { frame: beam, inside: 'one' });
    airCon(b, 15, 1, 0.3, 7);
    b.disc(plaster, 0, EAVE + 3.4, 2, 0.15, 14).disc(P.dim, 0, EAVE + 3.4, 1.5, 0.3, 14);
  }
  return b;
}

const brownWood: Paint = paint(brown);
