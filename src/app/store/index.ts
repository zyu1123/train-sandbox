import { create } from 'zustand';
import { building } from './actions/building';
import { carrying } from './actions/carrying';
import { driving } from './actions/driving';
import { layouts } from './actions/layouts';
import { looking } from './actions/looking';
import { shaping } from './actions/shaping';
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
  brushSize: 1,
  carrying: null,
  ghost: null,
  prop: null,
  selected: null,
  hovered: null,
  waiting: {},
  aspects: {},
  closed: [],
  placingTrain: false,
  adding: false,
  view: { preset: 'angled', nonce: 0 },
  seat: 'table',
  admiring: false,
  drawer: null,
  shown: null,

  ...building(set, get),
  ...shaping(set, get),
  ...carrying(set, get),
  ...tables(set, get),
  ...layouts(set, get),
  ...driving(set, get),
  ...looking(set, get),
}));
