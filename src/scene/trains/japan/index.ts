import { type Livery, litEnd, plainModel } from '../../../data/trains';
import { BULLET_BOGIE } from '../bullet';
import type { BogieStyle, Car } from '../kit';
import { type Stock, engine, fumes, pulling, set, steam } from '../stock';
import { enoden300, hankyu1000, keikyu2100, metro1000 } from './city';
import { TR23, maite49, oldCoach } from './coaches';
import { e235, jnr103 } from './commuter';
import { TRUCKS51, dd51, stacks51 } from './dd51';
import { kiha58, kiha85, stacks58, stacks85 } from './diesel';
import { LOCO_BOGIE, ef210, ef65, ef81 } from './electric';
import { e353, jnr583, k885, sunrise285 } from './express';
import { s800 } from './kyushu';
import { e4 } from './max';
import { e2, e8 } from './michinoku';
import { s300 } from './nozomi';
import { mei7000 } from './panorama';
import { rapit } from './private';
import { jnr485, kiha40 } from './regional';
import { s0, s200 } from './round';
import { s700 } from './series700';
import { sleeper } from './sleepers';
import { c62, d51, tenderC62, tenderD51, wheelsC62, wheelsD51 } from './steam';
import { e233, jnr115 } from './suburban';
import { n700s } from './supreme';
import { e5, e6, e7 } from './tohoku';
import { n700, s100, s500 } from './tokaido';
import { tama } from './tama';
import { wagon, wagonBogie } from './wagons';

const CAST: BogieStyle = { base: 14, wheel: 2.87, frame: 'cast' };
const SLIM: BogieStyle = { base: 14, wheel: 2.87, frame: 'slim' };
const PONY: BogieStyle = { base: 0, wheel: 2.87, frame: 'pony' };
const TRAM: BogieStyle = { base: 11, wheel: 2.87, frame: 'slim' };
/** Under tenders, under coaches from before the war and after it, and with three axles under an observation car. */
const D51_TENDER: BogieStyle = { base: 11.6, wheel: 2.87, frame: 'arch' };
const C62_TENDER: BogieStyle = { base: 13.3, wheel: 2.87, frame: 'cast' };
const TR47: BogieStyle = { base: 15.3, wheel: 2.87, frame: 'cast' };
const TR73: BogieStyle = { base: 23.3, wheel: 2.87, frame: 'cast', axles: [11.67, 0, -11.67] };

/** Under the electric engines, whose three trucks have two axles each. */
const THREE_TRUCKS = [LOCO_BOGIE, LOCO_BOGIE, LOCO_BOGIE];

/** One DD51, or the two of them in front of a night train, whose chimneys have hoods. */
const dd51s = (hooded: boolean): Stock => ({ body: (kind, livery) => dd51(kind, livery).body(), trucks: () => TRUCKS51, stacks: fumes(() => stacks51(hooded)) });

/** What the coaches wear, by the name of their set, whatever engine they are behind. */
const SETS: Record<string, Livery> = {
  brown: { id: 'brown', name: '葡萄色', body: '#5d4334', number: 1109 },
  navy: { id: 'navy', name: '蓝色', body: '#2c4a72', number: 1109 },
  blue: { id: 'blue', name: '特急色', body: '#2b559c' },
  hokutosei: { id: 'hokutosei', name: '北斗星色', body: '#2a5ca6' },
  twilight: { id: 'twilight', name: '暮光快车', body: '#2f5140' },
};

/** A coach by the name of its set and what it is. The last of a train shows its lamps. */
function coach(name: string, { nth }: Livery): Car {
  const last = litEnd(name) !== 0;
  const [set, ...rest] = plainModel(name).split('-');
  const [kind, livery] = [rest.join('-'), { ...SETS[set], nth }];
  if (kind === 'observation') return maite49(livery);
  // the last of some kinds has a closed end, or a room for the guard
  if (kind === 'suha45') return oldCoach(last ? 'suhafu44' : kind, livery, last);
  if (/^(oha|suha)/.test(kind)) return oldCoach(kind, livery, last);
  return sleeper(last && /^(sleeper|suite)$/.test(kind) ? `${kind}-tail` : kind, livery, last);
}
const under = (name: string): BogieStyle => (name.endsWith('observation') ? TR73 : name.includes('oha35') ? TR23 : name.includes('suha') ? TR47 : CAST);

/** An engine with coaches behind it. */
const withCoaches = (first: Stock): Stock => pulling(first, coach, under);
/** An engine with goods wagons behind it. */
const withWagons = (first: Stock): Stock => pulling(first, wagon, wagonBogie);

/** C62 with its tender. */
const SWALLOW: Stock = {
  body: (kind, livery) => (kind === 'engine' ? c62(livery) : tenderC62().body()),
  trucks: (kind) => {
    if (kind === 'engine') return [null, null, { base: 14.6, wheel: 2.87, frame: 'none' }, { base: 9, wheel: 2.87, frame: 'cast' }];
    return [C62_TENDER, C62_TENDER];
  },
  ...wheelsC62,
  stacks: steam([30.1, 26.45, 0], 9.16, [32.9, 2.9, 7.9]),
};

/** Where the cars with motors differ from those without only by a pantograph, or by what is under the floor. */
const MOTORS = { motor: 'plain' };

/** How the trains of Japan are built, by the id of their type. */
export const JAPANESE: Record<string, Stock> = {
  s0: set(s0, BULLET_BOGIE),
  s100: set(s100, BULLET_BOGIE),
  s200: set(s200, BULLET_BOGIE),
  s300: set(s300, BULLET_BOGIE, { trailer: 'plain' }),
  s500: set(s500, BULLET_BOGIE, MOTORS),
  s700: set(s700, BULLET_BOGIE, MOTORS),
  s923: set(s700, BULLET_BOGIE, MOTORS),
  s800: set(s800, BULLET_BOGIE, MOTORS),
  n700: set(n700, BULLET_BOGIE, MOTORS),
  n700s: set(n700s, BULLET_BOGIE, MOTORS),
  e2: set(e2, BULLET_BOGIE),
  e4: set(e4, BULLET_BOGIE, MOTORS),
  e5: set(e5, BULLET_BOGIE, MOTORS),
  e6: set(e6, BULLET_BOGIE, MOTORS),
  e7: set(e7, BULLET_BOGIE, MOTORS),
  e8: set(e8, BULLET_BOGIE, MOTORS),

  '485': set(jnr485, CAST),
  '583': set(jnr583, CAST),
  '285': set(sunrise285, SLIM),
  e353: set(e353, SLIM, MOTORS),
  '885': set(k885, SLIM, MOTORS),
  rapit: set(rapit, SLIM),
  mei7000: set(mei7000, CAST),

  '103': set(jnr103, CAST),
  '115': set(jnr115, CAST),
  e235: set(e235, SLIM, MOTORS),
  e233: set(e233, SLIM, MOTORS),
  metro1000: set(metro1000, SLIM),
  keikyu2100: set(keikyu2100, SLIM, { pan: 'plain' }),
  hankyu1000: set(hankyu1000, SLIM, { power: 'plain' }),
  // the bogie between the two bodies is drawn with the first of them
  enoden300: { ...set(enoden300, TRAM), trucks: (kind) => [kind === 'pan' ? TRAM : null, TRAM] },
  tama: set(tama, CAST),

  kiha40: { ...set((_kind, livery) => kiha40(livery), CAST), stacks: fumes(() => [[8, 25.4, 5.6]]) },
  kiha58: { ...set(kiha58, CAST), stacks: fumes(stacks58) },
  kiha85: { ...set(kiha85, SLIM), stacks: fumes(stacks85) },

  d51: withCoaches({
    body: (kind, livery) => {
      return kind === 'engine' ? d51(livery) : tenderD51().body();
    },
    trucks: (kind) => {
      if (kind === 'engine') return [null, null, PONY, PONY];
      return [D51_TENDER, D51_TENDER];
    },
    ...wheelsD51,
    stacks: steam([26, 25.85, 0], 7.3, [31.5, 2.2, 7.9]),
  }),
  c62: withCoaches(SWALLOW),
  tsubame: withCoaches(SWALLOW),
  ef65: withCoaches(engine(ef65, THREE_TRUCKS)),
  ef81: withCoaches(engine(ef81, THREE_TRUCKS)),
  ef210: withWagons(engine(ef210, THREE_TRUCKS)),
  dd51: withWagons(dd51s(false)),
  hokutosei: withCoaches(dd51s(true)),
};
