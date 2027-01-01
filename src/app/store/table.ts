import { type Layout, type SceneryItem, type Topology, buildTopology } from '../../core/layout';
import { type Sample, laidOut } from '../../core/samples';
import { hasTrack } from '../../core/signals';
import { isInLine } from '../../core/coupling';
import { groundOf } from '../../core/terrain/ground';
import { clearWay, inTheWay, trackBeyond } from '../../core/traffic';
import { type Switches, type TrainState, type TurnoutThrow, placeTrain, trainFits } from '../../core/train';
import { listed, t } from '../../lang';
import { type Train, holdFor, isLoose, nameOfTrain, normalSpec, othersThan, sim, standing, tagOf, trackOf, trainLength } from '../fleet';
import { ghosts } from './hand';
import { type State, type Step, type Tool, chosenTrain } from './state';

/** What has to follow when the table changes: its track, its scenery, and the trains that stand on it. */

let toastId = 0;
export const toast = (text: string, fine?: boolean) => ({ id: ++toastId, text, ...(fine && { fine }) });

/** Nothing in the hand and nothing picked out. */
export const EMPTY_HANDS = { tool: { type: 'select' }, ghost: null, prop: null, aloft: null, selected: null, placingTrain: false } satisfies Partial<State>;

/** What is still in hand on another table: nothing that was picked up from the one before, and of what was picked out only what there is on this one as well. */
function handsOn(tool: Tool, isThere: (name: string) => boolean): Tool {
  const held = tool.type === 'lift' ? tool.back : tool;
  if (held.type !== 'area') return held;
  const picked = held.picked.filter(isThere);
  return picked.length < held.picked.length ? { ...held, picked } : held;
}

export function withThrows(switches: Record<string, number>, throws: TurnoutThrow[]): Record<string, number> {
  if (!throws.length) return switches;
  const next = { ...switches };
  for (const t of throws) next[t.piece] = t.state;
  return next;
}

/** What to call a train in a message. It takes a number to tell it from others, and none if it is alone. */
export const called = (id: number, { trains }: Pick<State, 'trains'>): string => (trains.length > 1 || isLoose(id) ? nameOfTrain(id) : t('列车|桌上只有一列时，消息里这样叫它'));
/** What to call several of them. */
function allCalled(ids: readonly number[]): string {
  const [numbers, letters] = [ids.filter((id) => !isLoose(id)), ids.filter(isLoose).map(tagOf)];
  return listed([...(numbers.length ? [t('{ids} 号车', { ids: listed(numbers) })] : []), ...(letters.length ? [t('{letters} 组车厢', { letters: listed(letters) })] : [])]);
}

/** What has become of a train. If it is alone, nobody asks which one that is. */
export const byName = (id: number, what: string, s: Pick<State, 'trains'>): string =>
  s.trains.length > 1 ? t('{train}{what}|2 号车 + 前面没有轨道了，已自动停车', { train: called(id, s), what }) : what;

type Fleet = Pick<State, 'trains' | 'chosen' | 'boxed' | 'waiting' | 'seat'>;

/** Take trains off the table. If the chosen one is among them, it goes into the box and another one is chosen. */
export function takeOff(ids: number[], s: State): Fleet {
  for (const id of ids) sim.delete(id);
  const trains = s.trains.filter(({ id }) => !ids.includes(id));
  const lost = chosenTrain(s);
  const waiting = Object.fromEntries(Object.entries(s.waiting).filter(([id, by]) => ![Number(id), by].some((n) => ids.includes(n))));
  if (!lost || !ids.includes(lost.id)) return { trains, chosen: s.chosen, boxed: s.boxed, waiting, seat: s.seat };
  // rather one that can be driven
  const others = trains.some(({ id }) => !isLoose(id)) ? trains.filter(({ id }) => !isLoose(id)) : trains;
  const next = others.filter(({ id }) => id < lost.id).at(-1) ?? others[0];
  return { trains, chosen: next?.id ?? null, boxed: isLoose(lost.id) ? s.boxed : lost.spec, waiting, seat: 'table' };
}

/** So far above the table nothing stands on it any more. On a slope the post of a signal reaches down to where the ground is a little lower. */
const [OFF_IT, ON_SLOPE] = [0.5, 6];

/** The signals that hang in the air, because the line has gone that they hung on, or the ground that they stood on without one. */
export const hanging = (layout: Layout, topo: Topology): SceneryItem[] =>
  topo.signals.filter(({ id, pose }) => pose.z > OFF_IT && !hasTrack(topo, id) && groundOf(layout).under(pose) > (layout.terrain ? ON_SLOPE : OFF_IT));

function withoutHanging(layout: Layout, topo: Topology): Layout {
  const falls = hanging(layout, topo);
  return falls.length ? { ...layout, scenery: layout.scenery.filter((item) => !falls.includes(item)) } : layout;
}

/** Everything that has to follow when the track or the scenery changes. Nothing is put away as long as that is not `over`. */
export function withLayout(wanted: Layout, s: State, over = true): Partial<State> {
  const first = buildTopology(wanted, s);
  const layout = over ? withoutHanging(wanted, first) : wanted;
  const topo = layout === wanted ? first : buildTopology(layout, { layout: wanted, topo: first });
  const set = Object.entries(s.switches);
  const left = set.filter(([id]) => topo.pieces.has(id));
  // all that was found out about the way the points lie goes by this object, so it stays if they do
  const switches: Record<string, number> = left.length === set.length ? s.switches : Object.fromEntries(left);
  const still = s.held.filter((id) => topo.signals.some((signal) => signal.id === id));
  const held = still.length === s.held.length ? s.held : still;

  const next: Partial<State> = { layout, topo, switches, held, hovered: null };
  const stillThere = (id: string): boolean => topo.pieces.has(id) || layout.scenery.some((item) => item.id === id);
  if (s.selected && !stillThere(s.selected)) next.selected = null;
  next.tool = handsOn(s.tool, stillThere);
  const stranded = s.trains.map(({ id }) => id).filter((id) => !trainFits(topo, sim.get(id)!.at));
  if (stranded.length) {
    const told = s.trains.length > 1 ? t('脚下的轨道变了，{trains}已收回盒子', { trains: allCalled(stranded) }) : t('脚下的轨道变了，列车已收回盒子');
    Object.assign(next, takeOff(stranded, s), { toast: toast(told) });
  }
  return { ...next, ...ghosts({ ...s, ...next }) };
}

/** The table as it is now, to come back to. */
export function stepHere({ layout, switches, held, trains, chosen, boxed, origin }: State, whole: boolean): Step {
  if (!whole) return { layout };
  return { layout, setting: { switches, held, trains: trains.map((train) => ({ train, at: sim.get(train.id)!.at })), chosen, boxed, origin } };
}

const HISTORY_LIMIT = 100;

/** The history once the table has been changed, with what it was like before. */
export const withPast = ({ past }: State, before: Step): Pick<State, 'past' | 'future'> => ({ past: [...past, before].slice(-HISTORY_LIMIT), future: [] });

/** The same with the table as it is now. Ask before changing it: it keeps the train that is there. */
export const remember = (s: State, whole = false): Pick<State, 'past' | 'future'> => withPast(s, stepHere(s, whole));

/** Put these trains on the table in place of those that are there. All of them stand. */
function putAll(trains: { train: Train; at: TrainState }[]): Train[] {
  sim.clear();
  for (const { train, at } of trains) sim.set(train.id, standing(at));
  return trains.map(({ train }) => (train.throttle ? { ...train, throttle: 0 } : train));
}

/** Go to another step. If it has a setting, the trains and the points are put back as they were too. */
export function withStep({ layout, setting }: Step, s: State): Partial<State> {
  if (!setting) return withLayout(layout, s);
  const next = {
    layout,
    topo: buildTopology(layout, s),
    switches: setting.switches,
    held: setting.held,
    trains: putAll(setting.trains),
    chosen: setting.chosen,
    boxed: setting.boxed,
    origin: setting.origin,
    waiting: {},
    placingTrain: false,
    tool: handsOn(s.tool, () => false),
    seat: setting.trains.length ? s.seat : 'table',
    selected: null,
    hovered: null,
    toast: null, // it is about the change that has just been undone
  } satisfies Partial<State>;
  return { ...next, ...ghosts({ ...s, ...next }) };
}

export type Table = Pick<State, 'layout' | 'topo' | 'switches' | 'held' | 'trains' | 'chosen' | 'boxed'>;

/** The trains out of a list that fit on the track and are not in each other's way, put down on it. What has been taken apart stands much nearer to the rest of it than any two trains otherwise would. */
export function putThose(topo: Topology, list: { train: Train; at: TrainState | null }[], switches: Switches): Train[] {
  const good: { train: Train; at: TrainState }[] = [];
  for (const { train, at } of list) {
    if (!at || !trainFits(topo, at)) continue;
    const isClear = good.every(({ train: other, at: there }) => {
      const hold = holdFor(topo, {}, other, standing(there));
      return inTheWay(trackOf(topo, train.spec), at, [hold]) === null || isInLine(topo, switches, at, there, hold);
    });
    if (isClear) good.push({ train, at });
  }
  return putAll(good);
}

/** A sample as it is when the table has just been set: its trains standing on it. */
export function setTable(sample: Sample): Table {
  const { layout: laid, trains: list } = laidOut(sample);
  const layout = { ...laid };
  const topo = buildTopology(layout);
  let switches: Record<string, number> = {};
  const trains = putThose(
    topo,
    list.map(({ at, ...wanted }, i) => {
      const spec = normalSpec(wanted);
      const placed = placeTrain(trackOf(topo, spec), switches, at, trainLength(spec));
      switches = withThrows(switches, placed?.throws ?? []);
      return { train: { id: i + 1, spec, throttle: 0, direction: 1 }, at: placed?.train ?? null };
    }),
    switches,
  );
  return { layout, topo, switches, held: [], trains, chosen: trains[0]?.id ?? null, boxed: normalSpec(list[0]) };
}

/** The numbers of the trains that stand or run over a piece of track. */
export const trainsOver = (piece: string): number[] => [...sim].filter(([, { at }]) => at.route.some((seg) => seg.piece === piece)).map(([id]) => id);

/** The number of a train that would run into what another one holds before it could stop, if there is one, with the points as they are in `s`. */
export function tooLateFor(s: State): number | undefined {
  return s.trains.find(({ id, spec }) => {
    const { at, claim } = sim.get(id)!;
    if (!claim) return false;
    const needed = [...trackBeyond(s.topo, s.switches, at, claim > 0 ? 1 : -1, Math.abs(claim))];
    return clearWay(needed, othersThan(id, s).map((o) => o.hold), trackOf(s.topo, spec)).by !== null;
  })?.id;
}
