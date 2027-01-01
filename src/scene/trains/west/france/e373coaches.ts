import { box } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { along } from '../../bullet';
import { type BogieStyle, type Car, type SidePen, slabUp } from '../../kit';
import { type Rib, buildShell } from '../kit/shell';
import { BLUE, BODY, HEM, INK, POWERED, SLATS, SPRUNG, bands, brackets, cut, plates, rounding, slatted } from './e373parts';
import { BELLOWS, DARK, FAINT, FINE, placed } from './tgvparts';

/**
 * The trailers of the class 373: nine to each half of a train. The first of them has a bogie of its own next to the
 * power car, and so has the ninth next to the other half, which can be parted from this one; all others rest on bogies
 * that they share. Their windows and doors were measured on photographs of the sets 3206 and 3207 and on a drawing of the whole train.
 */

/** From the end of a trailer to the middle of the gap, where the pivot of a shared bogie is. */
const JOINT = 2.05;
const INNER = 112.775;
const FIRST = { length: 132.38, pivot: 17.3 };
const NINTH = { length: 131.86, pivot: 131.86 - 17.2 };
/** How far on either side of a pivot of its own the opening over a bogie is as high as it gets. */
const REACH = [10.7, 11.7] as const;

type Span = readonly [from: number, to: number];

interface Plan {
  length: number;
  /** The pivot of a bogie of its own. */
  pivot?: number;
  /** Dark fields with panes in them, as distances back from the front end. */
  fields: readonly (readonly [dark: Span, ...panes: Span[]])[];
  /** Small windows on their own. */
  small?: readonly Span[];
  doors: readonly Span[];
  /** Where there are louvres in the yellow band. */
  louvres: number;
}

/** A field with two wide panes. */
const pair = (from: number): readonly [Span, Span, Span] => [[from, from + 23.3], [from + 1.1, from + 10.5], [from + 12.8, from + 22.2]];

/** By the name of the model: the outermost trailer, one with seats, the bar, and the one at the middle of the train. */
const PLANS: Record<string, Plan> = {
  first: {
    ...FIRST,
    fields: [
      [[33.3, 65.6], [34, 36.9], [46.9, 52], [54.7, 64.5]],
      [[67.9, 92.3], [69, 78.9], [81.3, 91.2]],
      [[95.2, 119.3], [96.3, 106.1], [108.4, 118.2]],
    ],
    doors: [[31.7, 39.4]],
    louvres: 70,
  },
  two: {
    length: INNER,
    fields: [pair(13.85), pair(40.75), pair(67.65), [[94.2, 106.45], [95, 97.6], [101.4, 105.4]]],
    small: [[8.4, 9.9]],
    doors: [[92.75, 99.45]],
    louvres: 49,
  },
  bar: {
    length: INNER,
    fields: [[[12.2, 90], ...Array.from({ length: 6 }, (_, i): Span => [13.3 + i * 12.75, 25.2 + i * 12.75])]],
    small: [[95.2, 97.8]],
    doors: [[92.75, 99.45]],
    louvres: 49,
  },
  nine: {
    ...NINTH,
    fields: [
      [[17.65, 85.75], [18.75, 24.35], [27.45, 37.85], [40.85, 51.35], [54.2, 64.55], [67.65, 77.85], [80.75, 84.65]],
      [[94.2, 111.8], [95, 97.6], [106.1, 110.7]],
    ],
    small: [[5.65, 11.05], [120, 122.6]],
    doors: [[92.75, 99.45], [117, 125.7]],
    louvres: 49,
  },
};
/** The second half of a train is the first one turned round. */
const planOf = (kind: string): Plan => PLANS[{ last: 'first', ten: 'nine' }[kind] ?? kind];

const ribsOf = ({ length, pivot }: Plan): Rib[] => {
  const own = pivot === undefined ? [] : [...rounding(pivot - REACH[0], -1).reverse(), ...rounding(pivot + REACH[1], 1)];
  const [front, rear] = [[cut(0, HEM), ...rounding(REACH[1] - JOINT, 1)], [...rounding(length - REACH[1] + JOINT, -1).reverse(), cut(length, HEM)]];
  if (pivot === undefined) return [...front, ...rear];
  return pivot < length / 2 ? [cut(0, 2.31), ...own, ...rear] : [...front, ...own, cut(length, 2.31)];
};

/** The door, a rail beside it, and the step that comes out under it. */
function door(pen: SidePen, [from, to]: Span): void {
  const L = pen.width;
  pen.line(placed(pen, [[from, 8.2], [from, 18.9], [to, 18.9], [to, 8.2], [from, 8.2]]), FINE, FAINT);
  pen.fill(L - to - 0.6, L - from + 0.6, 7.95, 8.2, DARK);
  pen.fill(L - to - 2.9, L - to - 2.6, 9.6, 11.2, DARK);
}

/** What is next to the power car: grilles from top to bottom, a hatch with a small window, and louvres in the edge of the roof. */
function machinery(pen: SidePen): void {
  const L = pen.width;
  pen.line(placed(pen, [[2.6, 8.65], [2.6, 19.15], [23.6, 19.15], [23.6, 13.25], [29.2, 13.25], [29.2, 8.65], [2.6, 8.65]]), FINE, FAINT);
  slatted(pen, 3.1, 18, 8.9, 18.9);
  slatted(pen, 18.5, 23.3, 13.6, 18.9);
  slatted(pen, 18.5, 28.9, 8.9, 13);
  pen.round(L - 29, L - 24.6, 13.7, 18.2, 0.4, '#c5c6c1');
  pen.fill(L - 27.6, L - 26, 15, 16.6, DARK);
  for (let i = 0; i < 5; i++) pen.poly(placed(pen, [[5 + i * 4.6, 20.75], [5.5 + i * 4.6, 20.75], [7.6 + i * 4.6, 21.7], [7.1 + i * 4.6, 21.7]]), INK);
}

function sideOf(pen: SidePen, plan: Plan): void {
  const [L, { length, pivot }] = [pen.width, plan];
  bands(pen);
  if (pivot === undefined) plates(pen, REACH[1], length - REACH[1], 9);
  else if (pivot < length / 2) plates(pen, pivot + REACH[1], length - REACH[1], 9);
  else plates(pen, REACH[1], pivot - REACH[0], 9);
  for (const [[from, to], ...panes] of plan.fields) {
    pen.round(L - to, L - from, 11.95, 16.9, 0.75, BLUE);
    for (const [a, b] of panes) pen.pane(L - b, L - a, 12.5, 16.4, b - a < 3 ? 0.9 : 0.4, BLUE, 0);
  }
  for (const [a, b] of plan.small ?? []) pen.pane(L - b, L - a, 13, 16.5, 0.7, DARK, 0.12);
  for (const span of plan.doors) door(pen, span);
  if (plan === PLANS.first) machinery(pen);
  // louvres in two columns, and a slit that shows a light while a door is open
  for (const d of [plan.louvres, plan.louvres + 5.6]) for (let i = 0; i < 6; i++) pen.fill(L - d - 4.4, L - d, 6.4 + i * 0.42, 6.62 + i * 0.42, SLATS);
  pen.quiet(L - plan.louvres - 10.2, L - plan.louvres + 0.1, 6.3, 8.8);
  pen.fill(L - length + 4.6, L - length + 4.85, 15.2, 16.6, DARK);
}

/** The height of the roof at a distance from the middle. */
const CROWN = BODY.slice(4).map(([a, y]) => [a, y] as const).reverse();

function dressed(kit: Car, { length, pivot }: Plan): void {
  const half = length / 2;
  const isFirst = pivot !== undefined && pivot < half;
  for (const a of [1, 2.3, 3.6, 4.9]) for (const s of [1, -1]) kit.add(paint('#2b3556', 'bare'), box(length - 0.4, 0.13, 0.14, 0, along(CROWN, a) + 0.02, a * s));
  // where two trailers rest on one bogie there is a low black box on the roof of each, and bellows, which reach a little further than the middle of the gap
  for (const end of [1, -1] as const) {
    const isShared = pivot === undefined || (end > 0) !== isFirst;
    const x = end * half;
    if (isShared) {
      kit.add(paint('#393a40'), slabUp([[-1.6, 23.4], [1.6, 23.4], [1.1, 24.65], [-1.1, 24.65]].map(([dx, y]) => [x - end * 2 + dx, y] as const), 1.75));
      kit.add(BELLOWS, box(2.1, 14.4, 9.8, x + end * 1.05, 14.4, 0));
      // a core that still fills it where it opens in a curve
      if (end < 0) kit.add(BELLOWS, box(3.6, 14, 7, x - 1.8, 14.2, 0));
      brackets(kit, x - end * 1.7);
    } else kit.add(BELLOWS, box(isFirst ? 1.9 : 3.5, 16, 11.6, x + end * (isFirst ? 0.95 : 1.75), 12, 0));
  }
}

export function coach(kind: string): Car {
  const plan = planOf(kind);
  return buildShell({
    length: plan.length,
    ribs: ribsOf(plan),
    side: (pen) => sideOf(pen, plan),
    floor: '#5b5853',
    end: DARK,
    fit: (kit) => dressed(kit, plan),
  });
}

/** In the order of the train: a trailer brings the bogie behind it, and the two that have one of their own at the front that as well. */
export const coachTrucks = (kind: string): (BogieStyle | null)[] => {
  if (kind === 'first' || kind === 'ten') return [POWERED, SPRUNG];
  return [null, kind === 'nine' || kind === 'last' ? POWERED : SPRUNG];
};
