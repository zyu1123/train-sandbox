import { create } from 'zustand';
// what has been brought along has to be known before there is a table with it
import '../own/known';
import { USUAL } from '../../core/gradient';
import { recall } from '../memo';
import { building } from './actions/building';
import { carrying } from './actions/carrying';
import { coupling } from './actions/coupling';
import { driving } from './actions/driving';
import { layouts } from './actions/layouts';
import { lifting } from './actions/lifting';
import { looking } from './actions/looking';
import { FOLLOWS, shaping } from './actions/shaping';
import { tables } from './actions/tables';
import { opening } from './saved';
import { readShelf } from './shelf';
import type { State } from './state';

/**
 * The store: everything about the table that the page shows, and all that can
 * be done to it. What it holds is listed in state.ts, what can be done is in
 * the folder `actions`, and the other files here do parts of the work.
 */

export * from './state';

export const useStore = create<State>()((set, get) => ({
  ...opening(),
  past: [],
  future: [],
  // after the table, which is with them now if it could not be read. The folder is looked into later
  ...readShelf(),
  place: null,
  naming: null,
  tool: { type: 'select' },
  gradient: USUAL,
  brushSize: 1,
  follows: recall(FOLLOWS) === 'on',
  shaping: false,
  carrying: null,
  ghost: null,
  prop: null,
  aloft: null,
  selected: null,
  hovered: null,
  waiting: {},
  aspects: {},
  closed: [],
  placingTrain: false,
  adding: false,
  shunting: false,
  view: { preset: 'angled', nonce: 0 },
  seat: 'table',
  stood: null,
  car: 0,
  admiring: false,
  drawer: null,
  shown: null,

  ...building(set, get),
  ...lifting(set, get),
  ...shaping(set, get),
  ...carrying(set, get),
  ...tables(set, get),
  ...layouts(set, get),
  ...driving(set, get),
  ...coupling(set, get),
  ...looking(set, get),
}));
