import { type Layout, buildTopology } from '../../core/layout';
import { holding } from '../../core/resize';
import { SAMPLES } from '../../core/samples';
import { type SaveData, type Unreadable, parseFile, parseSave } from '../../core/save';
import { isOwn, standBack } from '../../core/scenery';
import { placeOf } from '../../core/turntable';
import { EXTRAS, trainType } from '../../data/trains';
import { typesIn } from '../../data/trains/row';
import { t } from '../../lang';
import { MOST_LOOSE, MOST_TRAINS, canGo, isLoose, normalSpec, sim, trainLength } from '../fleet';
import { seal } from './shelf';
import type { Mode, Origin, State } from './state';
import { type Table, putThose, setTable, toast } from './table';

/** The table as it is written down, and how it is put up again from that. */

export const STORAGE_KEY = 'train-sandbox';
export const MODE_KEY = 'train-sandbox:mode';
export const ORIGIN_KEY = 'train-sandbox:origin';

/** All there is on the table now. */
export function saveOf(s: State): SaveData {
  return {
    ...s.layout,
    // a turntable that is on its way has got there as soon as it is written down
    switches: Object.fromEntries(Object.entries(s.switches).map(([id, state]) => [id, placeOf(state)])),
    held: s.held,
    trains: s.trains.map(({ id, direction, spec, dark }) => {
      const { route, front } = sim.get(id)!.at;
      return { id, route, front, direction, spec, ...(dark?.length && { dark: [...dark] }) };
    }),
    chosen: s.chosen,
    boxed: s.boxed,
  };
}

/** A train that somebody has brought along may not be here. Nothing takes its place then, for whatever that were, it would be written down in place of it. */
const isHere = ({ spec: { type, row } }: SaveData['trains'][number]): boolean => [type, ...typesIn(row ?? [])].every((id) => !isOwn(id) || trainType(id).id === id);

/** Put a table up as it was written down. One from an earlier version is brought up to what this one expects. */
export function tableFrom(data: SaveData): Table {
  const { pieces, terrain } = data;
  const scenery = standBack(data.scenery, pieces);
  const layout: Layout = { pieces, scenery, board: holding({ board: data.board, pieces, scenery }), ...(terrain && { terrain }) };
  const topo = buildTopology(layout);
  const here = data.trains.filter(isHere);
  const [numbered, loose] = [here.filter(({ id }) => !isLoose(id)).slice(0, MOST_TRAINS), here.filter(({ id }) => isLoose(id)).slice(0, MOST_LOOSE)];
  const trains = putThose(
    topo,
    [...numbered, ...loose].flatMap(({ id, route, front, direction, spec: saved, dark }) => {
      const spec = normalSpec(saved);
      // those without an engine have letters, and nobody else has
      return canGo(spec) === isLoose(id) ? [] : [{ train: { id, spec, throttle: 0, direction, ...(dark && { dark: EXTRAS.filter((one) => dark.includes(one)) }) }, at: { route, front, length: trainLength(spec) } }];
    }),
    data.switches,
  );
  const chosen = trains.find(({ id }) => id === data.chosen) ?? trains[0];
  return { layout, topo, switches: data.switches, held: data.held, trains, chosen: chosen?.id ?? null, boxed: normalSpec(data.boxed) };
}

/** What `writeOrigin` has written, for the same layout read again. */
function readOrigin(layout: Layout): Origin | null {
  let origin: unknown;
  try {
    origin = JSON.parse(localStorage.getItem(ORIGIN_KEY) ?? 'null');
  } catch {
    return null;
  }
  if (typeof origin !== 'object' || !origin || !('id' in origin) || typeof origin.id !== 'string') return null;
  return { id: origin.id, layout: 'same' in origin && origin.same === true ? layout : null };
}

/** Where a table came from, and whether it is still the same as it was there. */
export const writeOrigin = ({ origin, layout }: State): string => JSON.stringify(origin && { id: origin.id, same: origin.layout === layout });

type Restored = Table & Pick<State, 'mode' | 'origin'>;

/** The table as it has been written down, or null if this version can make nothing of that. */
function restore(text: string): Restored | null {
  try {
    const data = parseSave(text);
    if (!data) return null;
    const table = tableFrom(data);
    const mode: Mode = localStorage.getItem(MODE_KEY) === 'run' ? 'run' : 'build';
    return { mode, ...table, origin: readOrigin(table.layout) };
  } catch {
    // it is not what it seemed to be
    return null;
  }
}

const UNREAD: Record<Unreadable, string> = {
  newer: t('上次的桌面是更新的版本存的，这一版打不开。没有丢，更新以后就在“我的布局”里'),
  broken: t('上次的桌面打不开，存的内容损坏了。原样留着一份，没有删掉'),
};

/** Put such a table with the layouts, or the next one would be written over it. Returns what there is to say about that. */
function setAside(text: string): string {
  // first out of its place: there may be no room for it twice
  localStorage.removeItem(STORAGE_KEY);
  seal(text, t('上次的桌面'));
  const file = parseFile(text);
  return UNREAD[typeof file === 'string' ? file : 'broken'];
}

/** What there is to begin with: the table as it was left the last time, or a sample with trains ready to drive. */
export function opening(): Restored & Pick<State, 'toast'> {
  let told: State['toast'] = null;
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    const back = text && restore(text);
    if (back) return { ...back, toast: null };
    if (text) told = toast(setAside(text));
  } catch {
    // there is nowhere to keep anything, as in the tests
  }
  const [sample] = SAMPLES;
  const table = setTable(sample);
  return { mode: 'run', ...table, origin: { id: sample.id, layout: table.layout }, toast: told };
}
