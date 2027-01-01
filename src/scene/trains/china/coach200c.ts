import { bar, box, rod } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { st } from '../bullet';
import { type Car, M, type SidePen, type Station, buildStreamliner, loft } from '../kit';
import { apron, joint, under } from './coach200';
import type { Look } from './cr200jc-looks';
import { slice } from './crh';

/**
 * What the vehicles of a CR200J with bowed sides have in common at 1:160, and its coaches. Distances `d` are from the front end
 * of a vehicle, heights from the rails up.
 */

export const COACH = 159.4;
export const [DARK, INK, SKIRT] = ['#262a2e', '#23282c', '#6b6e73'];
/** The sides are widest below their windows, and the shoulders of the roof are round. */
export const SECTION = st(0, 27.65, 6.1, 10.42, 9.05, 4.42, 0.217);

/** How far from its middle a body reaches at a height. */
export const reach = (y: number, section: Station = SECTION): number => slice(section, y, y)[0][0];

/** A skin over the gap at an end: a line of (z, y) points from the right-hand side over to the left, at distances outside of the end wall, drawn in there by so much. */
function sleeve(end: number, line: readonly [number, number][], steps: readonly (readonly [out: number, inset: number])[]): ReturnType<typeof loft> {
  const out = Math.sign(end);
  const rows = steps.map(([x, inset]) => line.map(([z, y]): [number, number, number] => [end + out * x, y - (y > 22.5 ? inset : 0), z * (1 - inset / 10.4)]));
  return loft(out > 0 ? rows : rows.reverse(), 0.7);
}

/** Half of what closes the gap to the next vehicle: a dark arch of rubber over the top, at the sides a strip of the body and pale rubber behind it. */
export function gap(kit: Car, end: number, low: number, strip: number, body: string): void {
  const out = Math.sign(end);
  kit.add(paint('#3b3937'), box(2.4, 15, 18.4, end + out * 0.9, 13.4, 0), box(2.4, 5.4, 15, end + out * 0.9, 23.5, 0));
  const arch = slice(SECTION, 22.45, SECTION.top);
  kit.add(paint('#b5ada3'), sleeve(end, [...arch, ...arch.slice(0, -1).reverse().map(([z, y]): [number, number] => [-z, y])], [[0, 0.25], [2.3, 0.25], [2.3, 1.2]]));
  for (const s of [1, -1]) {
    const flank = [low, 8.5, 12, 15, 17.5, 19.2, 20.8, 22.45].map((y): [number, number] => [s * reach(y), y]);
    const line = s > 0 ? flank : flank.reverse();
    kit.add(paint(body), sleeve(end, line, [[0, 0], [strip, 0], [strip, 0.5]]));
    kit.add(paint('#b3aa9c'), sleeve(end, line, [[strip, 0.32], [2.25, 0.32], [2.25, 1]]));
  }
}

// ---------------------------------------------------------------------------
// The sides, by distances from the rear end

type Span = readonly [from: number, to: number];

/** A window with a raised rim round it, or a pair of panes of which the upper one can be opened. */
export function window(pen: SidePen, [x0, x1]: Span, look: Look, split = false): void {
  pen.round(x0 - 0.5, x1 + 0.5, 12.86, 18.28, 0.85, look.rim);
  pen.round(x0 - 0.38, x1 + 0.38, 12.98, 18.16, 0.75, look.band);
  if (split) {
    pen.pane(x0, x1, 13.35, 15.3, 0.3, INK, 0.12);
    pen.pane(x0, x1, 15.95, 17.7, 0.3, INK, 0.12);
    pen.fill(x0 + 0.1, x1 - 0.1, 15.3, 15.42, '#c8ccc9');
  } else pen.pane(x0, x1, 13.35, 17.75, 0.45, INK, 0.12);
}

/** The outline of a door, which the paint goes through, with an oval window at `eye`, its handle, and a gutter over it. */
export function door(pen: SidePen, [x0, x1]: Span, eye: number): void {
  const [y0, y1, r] = [7.8, 20.7, 0.55];
  pen.line([[x0, y0 + r], [x0, y1 - r], [x0 + 0.16, y1 - 0.16], [x0 + r, y1], [x1 - r, y1], [x1 - 0.16, y1 - 0.16], [x1, y1 - r], [x1, y0 + r], [x1 - 0.16, y0 + 0.16], [x1 - r, y0], [x0 + r, y0], [x0 + 0.16, y0 + 0.16], [x0, y0 + r]], 0.28, INK);
  pen.fill(x0 + r, x1 - r, y1 - 0.3, y1 + 0.1, INK);
  pen.pane(eye - 1.3, eye + 1.3, 13.95, 18.5, 1.3, INK, 0.15);
  const grip = eye + (eye > (x0 + x1) / 2 ? 1 : -1) * 0.5;
  pen.fill(grip - 0.08, grip + 0.08, 9.25, 10.35, INK);
  pen.fill(x0 - 1.4, x1 + 0.35, 21.28, 21.42, '#7d8284');
}

/** The sign that tells where the train goes. */
export function sign(pen: SidePen, x: number, look: Look): void {
  const [y, half] = look.over ? [20.85, 1.9] : [17.85, 1.1];
  pen.round(x - half - 0.12, x + half + 0.12, y - 0.72, y + 0.72, 0.15, look.over ? '#8d9294' : look.rim);
  pen.fill(x - half, x + half, y - 0.6, y + 0.6, '#231f20');
  for (const [dy, long] of [[0.22, 0.72], [-0.22, 0.5]]) pen.fill(x - half * long, x + half * long, y + dy - 0.12, y + dy + 0.12, '#d9813c');
}

/** A small plate with two sockets for the lamps at the end of a train. */
export function plate(pen: SidePen, x: number): void {
  pen.round(x - 0.5, x + 0.5, 10.02, 11.38, 0.15, '#8d9294');
  pen.round(x - 0.4, x + 0.4, 10.12, 11.28, 0.12, '#e9e7df');
  for (const y of [10.45, 10.95]) pen.disc(x, y, 0.13, INK);
}

/** An air intake high up in the wall, by its middle. */
export function intake(pen: SidePen, x: number, y = 21.1): void {
  pen.round(x - 1.75, x + 1.75, y - 0.72, y + 0.72, 0.2, '#a9ada9');
  pen.round(x - 1.65, x + 1.65, y - 0.62, y + 0.62, 0.15, '#dcdcd5');
  pen.louvre(x - 1.4, x + 1.4, y - 0.42, y + 0.45, 5, '#8c918f', '#c3c5bf');
}

/** The class of a car in two languages, and its number, by their middles. */
export function lettering(pen: SidePen, [title, english]: readonly [string, string], x: number, number: string, at: number): void {
  pen.text(title, x, 9.72, 0.66, INK, 4, 'hei');
  pen.text(english, x, 9.12, 0.3, INK, 4, 'hei');
  pen.text(number, at, 9.5, 0.98, INK, 4.1, 'narrow');
}

/** The lid over the machines at an end of the roof, by distances from that end: slits, a louvre, and openings along its upper edge. */
export function lid(pen: SidePen, at: (from: number) => number): void {
  pen.line([[at(0.5), 23.25], [at(20.2), 23.25], [at(20.2), pen.high]], 0.13, INK);
  for (const e of [1.6, 8.2, 14.6, 19.2]) pen.poly([[at(e), 25.05], [at(e + 0.24), 25.05], [at(e + 0.34), 24.2], [at(e - 0.3), 24.2]], '#6a6e70');
  for (const e of [1.9, 8.4, 15, 19.4]) pen.poly([[at(e), 26.4], [at(e + 0.24), 26.4], [at(e + 0.34), 25.9], [at(e - 0.3), 25.9]], INK);
  const [x0, x1] = [at(10.7), at(13.3)].sort((a, b) => a - b);
  pen.louvre(x0, x1, 23.95, 25.9, 9, '#8f9391', '#c6c8c3');
  for (let e = 4.9; e < 13; e += 2.25) pen.fill(at(e), at(e + 1.7), 27.06, 27.44, INK);
}

/** A slot along either side of the roof with rungs in it. */
export function slot(pen: SidePen, x0: number, x1: number): void {
  pen.fill(x0, x1, 27, 27.3, INK);
  for (let x = x0 + 1; x < x1; x += 1.95) pen.fill(x, x + 0.18, 27.3, 27.5, INK);
}

/** Windows `each` wide with their middles `pitch` apart. */
const row = (first: number, pitch: number, count: number, each: number): Span[] => Array.from({ length: count }, (_, i) => [first + i * pitch - each / 2, first + i * pitch + each / 2]);

/** What a coach is, and where things are on it. All have a door in front. */
interface Plan {
  letters: string;
  title: readonly [string, string];
  /** Set and car, where they are not those of a train with a control car. */
  number: string;
  panes: readonly Span[];
  split: readonly Span[];
  /** It has another door at the rear end. */
  both?: true;
  signs: readonly number[];
  intakes: readonly number[];
  /** Title and number near the rear end and near the front end. */
  words: readonly (readonly [title: number, number: number])[];
}

const PLANS: Record<string, Plan> = {
  coach: {
    letters: 'ZE', title: ['二等座车', 'Second Class Coach'], number: '01', both: true,
    panes: [[21.2, 24.3], ...row(43.45, 11.34, 7, 7.1), [130.5, 133.5]], split: [[28.5, 35.6], [119.2, 126.3]],
    signs: [13.2, 144.75], intakes: [144.35], words: [[15.3, 18.9], [143.5, 139.9]],
  },
  bar: {
    letters: 'ZEC', title: ['二等座车/餐车', 'Second Class/Dining Coach'], number: '04',
    panes: [[88.5, 95.6], [99.7, 107.2], [111.2, 118.6], [138.1, 144.1]], split: [[81.1, 84.4], [122.7, 130.1]],
    signs: [135.45], intakes: [23.65], words: [[20.4, 25.1], [142.2, 137.5]],
  },
  sleeper: {
    letters: 'WY', title: ['一等卧车', 'First Class Sleeping Coach'], number: '503311',
    panes: row(20.8, 11.84, 10, 7.2), split: [],
    signs: [145.05], intakes: [8.7, 145.3], words: [[15.5, 19.35], [144.25, 140.4]],
  },
  couchette: {
    letters: 'WE', title: ['二等卧车', 'Second Class Sleeping Coach'], number: '503305',
    panes: [[9.1, 12.7], ...row(31.4, 11.2, 8, 6.8), [128.2, 131.6]], split: [[16.7, 23.8], [117.4, 124.4]],
    signs: [145.05], intakes: [8.7, 145.3], words: [[15, 19.15], [144.25, 140.4]],
  },
  survey: {
    letters: '', title: ['综合检测车', 'Inspection Coach'], number: '02',
    panes: [[50.7, 57.9], [61.4, 68.7], [72.1, 79.4], [82.8, 90.1], [93.4, 100.7], [124.9, 128.2]], split: [[39.5, 46.7], [104, 111.1]],
    signs: [145.05], intakes: [], words: [[15.5, 19.2], [143.6, 139.9]],
  },
};

/** Where the signs are on a coach that has them over its band. */
const HIGH_SIGNS = [30.3, 124.15];

function coachSide(pen: SidePen, look: Look, plan: Plan): void {
  look.ground(pen, 'coach');
  pen.fill(0, COACH, 25.8, pen.high, look.hood);
  for (const pane of plan.panes) window(pen, pane, look);
  for (const pane of plan.split) window(pen, pane, look, true);
  door(pen, [151.6, 158], 154.7);
  if (plan.both) door(pen, [0.6, 6.7], 3.5);
  for (const x of look.over ? HIGH_SIGNS : plan.signs) sign(pen, x, look);
  for (const x of plan.intakes) intake(pen, x);
  for (const x of plan.both ? [12.8, 146.1] : [146.1]) plate(pen, x);
  const number = plan.number.length > 2 ? plan.number : look.set + plan.number;
  for (const [title, at] of plan.words) lettering(pen, plan.title, title, `${plan.letters} ${number}`.trim(), at);
  pen.text('160 km/h', 23.45, 6.75, 0.5, look.over ? INK : '#e6e4da', 2.2, 'hei');
  slot(pen, 2.5, 16.7);
  pen.fill(17.44, 17.56, 25.8, pen.high, INK);
  lid(pen, (from) => COACH - from);
  pen.fill(0, COACH, pen.low, pen.low + 0.12, '#33403a');
}

/** What hangs under a coach or a control car: a long skirt from `x0` to `x1` with its joints and the openings in it, and a short one at an end that a gap follows. */
export function skirts(kit: Car, ends: readonly number[], [x0, x1]: Span, lean: Span, joints: readonly number[], openings: readonly number[]): void {
  const [half, top] = [reach(6.1) - 0.05, 6.12];
  apron(kit, SKIRT, [x0, x1], lean, half, top, 2.8);
  for (const x of joints) joint(kit, x, half, top, 2.8);
  for (const end of ends) apron(kit, SKIRT, end > 0 ? [end - 7.4, end - 0.7] : [end + 0.7, end + 7.4], end > 0 ? [2.3, 0] : [0, 2.3], half, top, 4.45);
  for (const x of [...openings, ...ends.map((end) => end - Math.sign(end) * 4.2)]) {
    for (const s of [-1, 1]) kit.add(paint(DARK), box(1, 0.62, 0.12, x, 5.45, s * (half + 0.02)));
  }
}

/** The open part of the roof on a coach of the inspection train: its two ends, and how high its floor is. */
const [WELL, FLOOR] = [[3, 54.6], 24.9];

/** The instruments in it: cabinets under a yellow frame, cameras and lamps on top of that, and more of them on a yellow slope in front. */
function instruments(kit: Car): void {
  const [yellow, grey, dark, pale] = [paint('#d9a83c'), paint('#9fadb3'), paint('#39434d'), paint('#dcdad2')];
  const at = (x: number): number => x - COACH / 2;
  for (const s of [-1, 1]) {
    const line = [[52.6, 25.4], [47.5, 28.5], [27.5, 28.5], [19.5, 25.1]].map(([x, y]): [number, number, number] => [at(x), y, s * 5.2]);
    line.slice(1).forEach((to, i) => kit.add(yellow, bar(line[i], to, 0.55)));
    for (const x of [47.2, 37.5, 27.8]) kit.add(yellow, box(0.5, 3.6, 0.5, at(x), 26.75, s * 5.2));
  }
  for (const x of [47.5, 37.5, 27.5]) kit.add(yellow, box(0.55, 0.5, 10.4, at(x), 28.5, 0));
  for (const [x, long, high, z, wide] of [[43.5, 4.2, 2.7, -2.2, 3.4], [42.5, 5, 2, 2.4, 3], [33.5, 4.6, 2.9, 0.6, 5.2], [22.5, 3, 2.1, -2.6, 3], [12.5, 5.4, 1.6, 1.4, 5]]) {
    kit.add(grey, box(long, high, wide, at(x), FLOOR + high / 2 - 0.05, z));
  }
  kit.add(paint('#c9cf86'), box(3, 2.2, 3.2, at(17.5), FLOOR + 1.05, 2.4));
  for (const x of [46.5, 38.5, 28.5]) {
    for (const z of [-3.4, 3.4]) kit.add(dark, rod(0.55, 1.9, 'x', at(x), 29.2, z, 10), box(0.4, 0.5, 0.4, at(x), 28.72, z));
    for (const z of [-3.4, 3.4]) kit.add(pale, rod(0.46, 0.12, 'x', at(x) + 1, 29.2, z, 10));
  }
  // the slope in front of the opening, with three lamps
  kit.add(yellow, loft([[54.2, 27.95], [57.5, 28.25], [61, 27.72]].map(([x, y]) => [4.6, 0, -4.6].map((z): [number, number, number] => [at(x), y, z])), 0.3), box(0.6, 3.1, 9.2, at(54.2), 26.4, 0));
  for (const z of [-3.2, 0, 3.2]) kit.add(pale, rod(0.62, 2.6, 'x', at(57.4), 28.75, z, 10));
}

/** A coach of the second class (`coach`), the one with the bar, and those with beds for the long trains. */
export function coach(kind: string, look: Look): Car {
  const L = COACH / 2;
  const open = !!look.survey && kind === 'bar';
  const [from, to] = [COACH - WELL[1], COACH - WELL[0]];
  const cut = SECTION.top - FLOOR;
  return buildStreamliner({
    length: COACH,
    px: 14,
    stations: open
      ? [SECTION, { ...SECTION, d: from - 0.05 }, { ...SECTION, d: from, cut }, { ...SECTION, d: to, cut }, { ...SECTION, d: to + 0.05 }, { ...SECTION, d: COACH }]
      : [SECTION, { ...SECTION, d: COACH }],
    wells: open,
    side: (pen) => {
      coachSide(pen, look, PLANS[look.survey ? 'survey' : kind]);
      if (open) pen.fill(WELL[0], WELL[1], FLOOR - 0.06, pen.high, '#a5a29a');
    },
    endWall: DARK,
    fit: (kit) => {
      if (open) {
        instruments(kit);
        kit.add(M.dark, box(COACH - 4, 1, 15.6, 0, 7, 0));
      }
      for (const end of [-L, L]) {
        gap(kit, end, 6.1, 0.9, look.body);
        under(kit, end - Math.sign(end) * 23.45, 19, 6.6);
      }
      skirts(kit, [-L, L], [39.5 - L, 119.9 - L], [2.3, 4.7], [47.3, 72.2, 86.6, 97.2].map((x) => x - L), [75.35 - L]);
    },
  });
}
