import type { Car } from '../../kit';
import { type Stock, engine, fumes, pulling } from '../../stock';
import { coaches } from '../kit/coaches';
import { domeCar } from './coaches/dome-car';
import { FOUR_WHEELS, SIX_WHEELS } from './coaches/heavy-trucks';
import { baggage as heavyBaggage, coach as heavyCoach, diner as heavyDiner, roundCoach } from './coaches/heavyweight';
import { observation } from './coaches/observation';
import { TRUCK_STEEL, baggage, diner, sleeper } from './coaches/stainless';
import { SUPERLINERS, TRUCK_SUPERLINER } from './coaches/superliner';
import { f7 } from './diesel/f7';
import { BLOMBERG } from './diesel/f7-truck';
import { p42 } from './diesel/p42';
import { TRUCK_P42 } from './diesel/p42-truck';
import { sd70 } from './diesel/sd70';
import { TRUCKS_70 } from './diesel/sd70-truck';
import { ACELA } from './electric/acela';
import { gg1 } from './electric/gg1';
import { WHEELS_GG1 } from './electric/gg1-truck';
import { MODERN, modernTruck } from './modern';
import { BIG_BOY } from './steam/bigboy';
import { GS4 } from './steam/gs4';
import { J3A } from './steam/j3a';
import { usTruck, usWagon } from './wagons';

/** The red coaches of riveted steel behind the GG1. */
const RIVETED = coaches({ baggage: heavyBaggage, coach: heavyCoach, round: roundCoach, diner: heavyDiner });
const DOUBLE_DECK = coaches(SUPERLINERS);
const FREIGHT = coaches(MODERN);

/** The steel coaches behind the F7, the last of which closes the train and is never found anywhere else in it. */
const STAINLESS: Record<string, () => Car> = { baggage, sleeper, dome: domeCar, diner, observation };

const F7: Stock = {
  body: (kind, livery) => f7(kind, livery).body(),
  trucks: () => [BLOMBERG, BLOMBERG],
  stacks: fumes((kind) => (kind === 'second-b' ? [[-4.1, 28.7, 0], [-16.4, 28.7, 0]] : [[-4.9, 28.7, 0], [-17.7, 28.7, 0]])),
};

/** Its body rests on no truck of its own, as each group of wheels finds its way by itself. */
const GG1: Stock = { body: (_kind, livery) => gg1(livery).body(), trucks: () => [null, null, ...WHEELS_GG1] };

const SD70: Stock = {
  body: (kind, livery) => sd70(kind, livery).body(),
  trucks: (_kind, id) => TRUCKS_70[id],
  stacks: fumes(() => [[8.4, 29.6, 0]]),
};

export const AMERICAN: Record<string, Stock> = {
  bigboy: pulling(BIG_BOY, usWagon, usTruck),
  f7: pulling(F7, (kind) => STAINLESS[kind](), () => TRUCK_STEEL),
  gg1: { ...pulling(GG1, RIVETED.load, (kind) => (kind.startsWith('diner') ? SIX_WHEELS : FOUR_WHEELS)), alike: RIVETED.alike },
  gs4: GS4,
  j3a: J3A,
  p42: {
    ...pulling({ ...engine(p42, [TRUCK_P42, TRUCK_P42]), stacks: fumes(() => [[-20.3, 28.1, 0]]) }, DOUBLE_DECK.load, () => TRUCK_SUPERLINER),
    alike: DOUBLE_DECK.alike,
  },
  acela: ACELA,
  sd70: { ...pulling(SD70, FREIGHT.load, modernTruck), alike: FREIGHT.alike },
};
