import type { BogieStyle } from '../kit';
import { type Stock, engine, fumes, pulling, set } from '../stock';
import { coach, coachBogie } from './coaches';
import { COACH_BOGIE, ENGINE_BOGIE, cr200j } from './cr200j';
import { cr400af } from './cr400af';
import { cr400bf } from './cr400bf';
import { crh2a } from './crh2a';
import { crh380a } from './crh380a';
import { crh380b } from './crh380b';
import { crh5a } from './crh5a';
import { dc01 } from './dc01';
import { df11, stacks11 } from './df11';
import { df11g, stacks11g } from './df11g';
import { df4b, stacks4 } from './df4b';
import { BOGIE_HXD1, REAR_HXD1, hxd1 } from './hxd1';
import { BOGIE_HXD3D, REAR_HXD3D, hxd3d } from './hxd3d';
import { QJ } from './qj';
import { RM } from './rm';
import { sfm04 } from './sfm04';
import { TRUCKS1, ss1 } from './ss1';
import { TRUCKS8, ss8 } from './ss8';
import { TRUCKS9, ss9 } from './ss9';
import { TRUCKS11, TRUCKS4 } from './trucks';
import { wagon, wagonBogie } from './wagons';

/** Wheels of 920 mm, 2.5 m from axle to axle: under all the fast trains with names of their own. */
const FUXING_BOGIE: BogieStyle = { base: 15.6, wheel: 2.87, frame: 'slim' };

/** Under the trains from Sifang: wheels of 860 mm. */
const SIFANG_BOGIE: BogieStyle = { base: 15.625, wheel: 2.69, frame: 'slim' };

/** Under the trains of the Beijing subway: wheels of 840 mm, 2.2 m from axle to axle. */
const SUBWAY_BOGIE: BogieStyle = { base: 13.75, wheel: 2.625, frame: 'slim' };
const SHOD_BOGIE: BogieStyle = { ...SUBWAY_BOGIE, shoes: true };

/** Under the first trains of the Shanghai metro: wheels of 850 mm, 2.5 m from axle to axle. */
const METRO_BOGIE: BogieStyle = { base: 15.6, wheel: 2.66, frame: 'slim' };

/** An engine with coaches of one class and colour behind it. The last of them has its lamps on. */
const withCoaches = (first: Stock, which: string): Stock => ({
  ...pulling(first, (kind) => coach(which, kind.replace('-last', ''), kind.endsWith('-last')), () => coachBogie(which)),
  alike: { 'seat-last': 'seat', 'soft-last': 'soft', 'sleeper-last': 'sleeper', 'power-last': 'power' },
});

/** An engine with goods wagons behind it. */
const withWagons = (first: Stock): Stock => pulling(first, wagon, wagonBogie);

const DATONG: Stock = { body: (kind, livery) => hxd1(livery, kind === 'half-b' ? 'B' : 'A').body(), trucks: () => [BOGIE_HXD1, REAR_HXD1] };

/** The freight engine and the one for passengers are built alike and geared differently. Both are known for their black smoke. */
const DALIAN: Stock = { ...engine(df4b, TRUCKS4), stacks: fumes(stacks4, 2.4) };

/** The second half of the pair has the next number. */
const PAIR: Stock = {
  body: (kind, livery) => df11g(kind === 'engine-b' ? { ...livery, number: livery.number! + 1 } : livery).body(),
  trucks: () => TRUCKS11,
  stacks: fumes(stacks11g),
};

/** They have no pantographs. Shoes are on the bogies at both sides of the first gap from either end, and on the next after those. */
const BEIJING: Stock = {
  ...set(sfm04, SUBWAY_BOGIE),
  trucks: (kind) => (/^cab|[45]$/.test(kind) ? [SUBWAY_BOGIE, SHOD_BOGIE] : [SHOD_BOGIE, SUBWAY_BOGIE]),
};

/** How the trains of China are built, by the id of their type. */
export const CHINESE: Record<string, Stock> = {
  cr400af: set(cr400af, FUXING_BOGIE),
  cr400bf: set(cr400bf, FUXING_BOGIE),
  crh2a: set(crh2a, SIFANG_BOGIE),
  crh380a: set(crh380a, SIFANG_BOGIE),
  crh380b: set(crh380b, FUXING_BOGIE, { 'panto-down': 'panto', 'panto-down-long': 'panto-long' }),
  crh5a: set(crh5a, { base: 16.9, wheel: 2.78, frame: 'slim' }),
  cr200j: {
    body: (kind, livery) => cr200j(kind, livery).body(),
    trucks: (kind) => (kind === 'engine' ? [ENGINE_BOGIE, ENGINE_BOGIE] : [COACH_BOGIE, COACH_BOGIE]),
  },
  hxd3d: withCoaches(engine(hxd3d, [BOGIE_HXD3D, REAR_HXD3D]), 'green25'),
  hxd1: withWagons(DATONG),
  ss1: withWagons(engine(ss1, TRUCKS1)),
  ss8: withCoaches(engine(ss8, TRUCKS8), 'blue25'),
  ss9: withCoaches(engine(ss9, TRUCKS9), 'white25'),
  df4b: withWagons(DALIAN),
  df4bk: withCoaches(DALIAN, 'green22'),
  df11: withCoaches({ ...engine(df11, TRUCKS11), stacks: fumes(stacks11) }, 'red25'),
  df11g: withCoaches(PAIR, 'white25'),
  qj: withWagons(QJ),
  rm: withCoaches(RM, 'green22'),
  dc01: set(dc01, METRO_BOGIE),
  sfm04: BEIJING,
};
