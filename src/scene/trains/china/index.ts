import { type Livery, isOpen, litModels } from '../../../data/trains';
import { COACH_MODELS } from '../../../data/trains/china/coaches';
import { type BogieStyle, type Car, lampsOfRoom } from '../kit';
import { type Stock, engine, fumes, pulling, set } from '../stock';
import { ROOMS, coach, coachBogie } from './coaches';
import { COACH_BOGIE, ENGINE_BOGIE, cr200j } from './cr200j';
import { cr200jc } from './cr200jc';
import { cr300af } from './cr300af';
import { cr300bf } from './cr300bf';
import { ROOMS_AF, cr400af } from './cr400af';
import { cr400afz } from './cr400afz';
import { cr400bf } from './cr400bf';
import { cr400bfz } from './cr400bfz';
import { crh2a } from './crh2a';
import { crh380a } from './crh380a';
import { crh380b } from './crh380b';
import { crh5a } from './crh5a';
import { dc01 } from './dc01';
import { df11, stacks11 } from './df11';
import { df11g, stacks11g } from './df11g';
import { df4b, stacks4 } from './df4b';
import { df4d } from './df4d';
import { stacksD } from './df4d-roof';
import { BOGIE_HXD1, REAR_HXD1, hxd1 } from './hxd1';
import { hxd1d } from './hxd1d';
import { BOGIE_HXD1D, REAR_HXD1D } from './hxd1d-bogie';
import { BOGIE_HXD3D, REAR_HXD3D, hxd3d } from './hxd3d';
import { QJ } from './qj';
import { RM } from './rm';
import { drawnToo, furnished } from './rooms';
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

for (const { name, lamps, old } of ROOMS) lampsOfRoom(name, lamps, old ? { hue: '#ffd093', each: 0.9 } : { hue: '#e4efff', each: 0.96 });

for (const { name, lamps } of ROOMS_AF) lampsOfRoom(name, lamps, { hue: '#ffe9c4', each: 0.9, bright: 1.6 });

/** What is behind the windows of these is only drawn. */
const DRAWN = '-drawn';

/** An engine with coaches behind it, whatever their class and colour. The last of them has its lamps on. */
const withCoaches = (first: Stock): Stock => ({
  ...pulling(first, (kind, livery) => coach(kind.replace(DRAWN, ''), kind.endsWith(DRAWN), livery), coachBogie),
  alike: Object.fromEntries(COACH_MODELS.flatMap((kind) => [...litModels(kind), ...[kind, ...litModels(kind)].map((one) => one + DRAWN)].map((other) => [other, kind]))),
  drawn: (kind) => (/-(seat|sleeper|soft|diner)(-last(-turned)?)?$/.test(kind) ? kind + DRAWN : null),
});

/** An engine with goods wagons behind it. */
const withWagons = (first: Stock): Stock => pulling(first, wagon, wagonBogie);

const DATONG: Stock = { body: (kind, livery) => hxd1(livery, kind === 'half-b' ? 'B' : 'A').body(), trucks: () => [BOGIE_HXD1, REAR_HXD1] };

/** The freight engine and the one for passengers are built alike and geared differently. Both are known for their black smoke. */
const DALIAN: Stock = { ...engine(df4b, TRUCKS4), stacks: fumes(stacks4, 2.4) };

/** The newer one from there, of which only the fast passenger engines run on trucks like those of the DF11. */
const DALIAN_D: Stock = { ...engine(df4d, TRUCKS4), trucks: (_kind, liveryId) => (liveryId === 'flower' ? TRUCKS11 : TRUCKS4), stacks: fumes(stacksD, 1.6) };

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

/** An engine that stays with its coaches, which have a control car at the other end. */
const pushPull = (build: (kind: string, livery: Livery) => Car): Stock => ({
  body: (kind, livery) => build(kind, livery).body(),
  trucks: (kind) => (kind.startsWith('engine') ? [ENGINE_BOGIE, ENGINE_BOGIE] : [COACH_BOGIE, COACH_BOGIE]),
});

/** A train that one can look into. */
const inhabited = (id: string, build: (kind: string, livery: Livery) => Car, bogie: BogieStyle, alike?: Stock['alike']): Stock => ({ ...set(furnished(id, build), bogie), ...drawnToo(id, alike) });

/** How the trains of China are built, by the id of their type. */
export const CHINESE: Record<string, Stock> = {
  cr400af: { ...set(cr400af, FUXING_BOGIE), drawn: (kind) => (isOpen(kind) ? null : kind + DRAWN) },
  cr400bf: inhabited('cr400bf', cr400bf, FUXING_BOGIE),
  cr400afz: inhabited('cr400afz', cr400afz, FUXING_BOGIE, { 'pan-down': 'pan' }),
  cr400bfz: inhabited('cr400bfz', cr400bfz, FUXING_BOGIE, { 'pan-down': 'pan' }),
  cr300af: inhabited('cr300af', cr300af, FUXING_BOGIE),
  cr300bf: inhabited('cr300bf', cr300bf, FUXING_BOGIE),
  crh2a: inhabited('crh2a', crh2a, SIFANG_BOGIE),
  crh380a: inhabited('crh380a', crh380a, SIFANG_BOGIE),
  crh380b: inhabited('crh380b', crh380b, FUXING_BOGIE, { 'panto-down': 'panto', 'panto-down-long': 'panto-long' }),
  crh5a: inhabited('crh5a', crh5a, { base: 16.9, wheel: 2.78, frame: 'slim' }),
  cr200j: { ...pushPull(furnished('cr200j', cr200j)), ...drawnToo('cr200j') },
  cr200jc: { ...pushPull(furnished('cr200jc', cr200jc)), ...drawnToo('cr200jc') },
  hxd3d: withCoaches(engine(hxd3d, [BOGIE_HXD3D, REAR_HXD3D])),
  hxd1d: withCoaches(engine(hxd1d, [BOGIE_HXD1D, REAR_HXD1D])),
  hxd1: withWagons(DATONG),
  ss1: withWagons(engine(ss1, TRUCKS1)),
  ss8: withCoaches(engine(ss8, TRUCKS8)),
  ss9: withCoaches(engine(ss9, TRUCKS9)),
  df4b: withWagons(DALIAN),
  df4bk: withCoaches(DALIAN),
  df4d: withCoaches(DALIAN_D),
  df4dh: withWagons(DALIAN_D),
  df11: withCoaches({ ...engine(df11, TRUCKS11), stacks: fumes(stacks11) }),
  df11g: withCoaches(PAIR),
  qj: withWagons(QJ),
  rm: withCoaches(RM),
  dc01: set(dc01, METRO_BOGIE),
  sfm04: BEIJING,
};
