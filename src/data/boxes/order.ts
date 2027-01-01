import { BOARD } from '../../core/board';
import { partsUsed, stepOf } from '../../core/inventory';
import { type Layout, type PlacedPiece, isSignal } from '../../core/layout';
import { type Pose, pose } from '../../core/math';
import { type System, getDef } from '../../core/pieces';
import { type Pier, piersUnder } from '../../core/piers';
import { groundOf } from '../../core/terrain/ground';
import { PIERS, SIGNAL_BOXES, WITH_PIERS, WITH_TRACK, inBox } from './index';

/** What to buy to build a layout with real parts. */

/** A box by its number: what is wanted out of it, and how many such boxes that takes. */
export interface Line {
  /** Nothing for a part that nobody sells. */
  no: string;
  /** How many of each part that is in it. What is no track goes by the number of the box. */
  wanted: { part: string; count: number }[];
  /** So many of them lie in other boxes on the list, which have these numbers. */
  given: number;
  from: string[];
  boxes: number;
  /** Which pieces of track on the table it is about, or else where the things stand. */
  pieces: string[];
  spots: Pose[];
}

export interface Order {
  track: Line[];
  /** The track that nobody sells, a line for each sort. */
  own: Line[];
  piers: Line[];
  signals: Line[];
}

const line = (no: string, boxes: number, rest: Partial<Line> & Pick<Line, 'wanted'>): Line => ({ no, given: 0, from: [], pieces: [], spots: [], ...rest, boxes });

const numberOf = (part: string): string | undefined => getDef(part).model?.no;

/** The track, a line for every number. Some boxes have parts of more than one length in them. */
function trackLines(pieces: readonly PlacedPiece[]): Pick<Order, 'track' | 'own'> {
  const used = partsUsed(pieces).map((one) => ({ ...one, no: numberOf(one.part) }));
  /** The crossings and the points that a part comes with, and how many of it. */
  const beside = (part: string): { no: string; count: number }[] =>
    used.flatMap(({ no = '', count }) => {
      const each = WITH_TRACK[no]?.[part];
      return each ? [{ no, count: each * count }] : [];
    });
  const [lines, own] = [new Map<string, Line>(), [] as Line[]];
  for (const { part, count, no, pieces: those } of used) {
    if (!no) {
      own.push(line('', 0, { wanted: [{ part, count }], pieces: those }));
      continue;
    }
    const others = beside(part);
    const given = Math.min(count, others.reduce((sum, other) => sum + other.count, 0));
    const boxes = Math.ceil((count - given) / inBox(no, part));
    const found = lines.get(no) ?? line(no, 0, { wanted: [] });
    lines.set(no, line(no, Math.max(boxes, found.boxes), {
      wanted: [...found.wanted, { part, count }],
      given: found.given + given,
      from: [...new Set([...found.from, ...others.map((other) => other.no)])],
      pieces: [...found.pieces, ...those],
    }));
  }
  return { track: [...lines.values()], own };
}

/** The bridges for one track, or for two, that have piers with them, and how many of the highest these are. */
function withBridges(track: readonly Line[], system: System, two: boolean): { from: string[]; count: number } {
  const those = track.filter(({ no, wanted: [{ part }] }) => {
    const def = getDef(part);
    return WITH_PIERS.has(no) && def.system === system && (def.kind === 'double') === two;
  });
  return { from: those.map(({ no }) => no), count: those.reduce((sum, { wanted: [{ count }] }) => sum + 2 * count, 0) };
}

/** A line for some of the piers, and where each of them stands. */
const ofPiers = (no: string, piers: readonly Pier[], boxes: number, rest: Partial<Line> = {}): Line[] =>
  piers.length ? [line(no, boxes, { wanted: [{ part: no, count: piers.length }], spots: piers.map(({ x, y, h, foot }) => pose(x, y, h, onGround(foot))), ...rest })] : [];

/** Whoever builds it has hills as well, but digs no hollows into the table. */
const onGround = (foot: number): number => Math.max(foot, 0);

/** The piers of one maker under a single line, or under a double one: a box has one of every height or two, and those as high as a viaduct come by themselves. */
function pierLines(piers: readonly Pier[], track: readonly Line[], system: System, two: boolean): Line[] {
  const { slopes, top } = PIERS[system][two ? 'two' : 'one'];
  const own = piers.filter((pier) => pier.system === system && (pier.form === 'wide') === two);
  const stepUnder = ({ z, foot }: Pier): number => Math.min(stepOf({ z: z - onGround(foot) }), top.step);
  const tops = own.filter((pier) => stepUnder(pier) === top.step);

  /** So many of the highest are left over from the boxes for slopes, which have these numbers. */
  const over: { no: string; count: number }[] = [];
  const low = slopes.flatMap(({ no, steps, each, tops: more = 0 }) => {
    const those = own.filter((pier) => steps.includes(stepUnder(pier)));
    const most = Math.max(...steps.map((step) => those.filter((pier) => stepUnder(pier) === step).length));
    const boxes = Math.ceil(most / each);
    if (boxes * more) over.push({ no, count: boxes * more });
    return ofPiers(no, those, boxes);
  });

  // those of a bridge stand under it, and nowhere else
  const bridges = withBridges(track, system, two);
  const underBridges = Math.min(tops.filter(({ form }) => form !== 'post').length, bridges.count);
  const fromSlopes = Math.min(tops.length - underBridges, over.reduce((sum, { count }) => sum + count, 0));
  const given = underBridges + fromSlopes;
  const from = [...(underBridges ? bridges.from : []), ...(fromSlopes ? over.map(({ no }) => no) : [])];
  return [...low, ...ofPiers(top.no, tops, Math.ceil((tops.length - given) / top.each), { given, from })];
}

const SYSTEMS: readonly System[] = ['t', 'k'];

/** Everything that a layout takes, apart from the scenery and from what makes it run. */
export function orderFor({ pieces, scenery, terrain, board = BOARD }: Pick<Layout, 'pieces' | 'scenery' | 'terrain'> & Partial<Pick<Layout, 'board'>>): Order {
  const lines = trackLines(pieces);
  const ground = groundOf({ pieces, scenery, terrain, board });
  const piers = piersUnder(pieces, (x, y) => ground.at(x, y));
  const signals = Object.entries(SIGNAL_BOXES).flatMap(([kind, no]) => {
    const those = scenery.filter((item) => isSignal(item) && item.kind === kind);
    return those.length ? [line(no, Math.ceil(those.length / inBox(no, no)), { wanted: [{ part: no, count: those.length }], spots: those.map(({ pose }) => pose) })] : [];
  });
  return { ...lines, piers: SYSTEMS.flatMap((system) => [false, true].flatMap((two) => pierLines(piers, lines.track, system, two))), signals };
}

/** How many boxes that is. */
export const boxesOf = ({ track, piers, signals }: Order): number => [...track, ...piers, ...signals].reduce((sum, { boxes }) => sum + boxes, 0);
