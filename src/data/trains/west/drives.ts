import { type Drive, GTO_300, PHASE, SIEMENS_350, STEPS } from '../drives';

/** What makes the trains of Europe and America go, by the id of their type. */
export const WESTERN_DRIVES: Record<string, Drive> = {
  tgvpse: { motors: { control: PHASE, gear: [31, 60], wheel: 920, on: ['cab', 'cab-up', 'first', 'last'] }, mains: 50, horn: 'high' },
  a3: { steam: true, horn: 'a3' },
  a4: { steam: true, horn: 'a4' },
  // a Paxman Valenta in each power car; the coaches have doors that people slam
  hst: {
    diesel: { cylinders: 12, engines: 1, revs: [600, 1500], through: 'generator', turbo: true, on: ['cab'] },
    motors: { control: STEPS, gear: [23, 59], wheel: 1020, on: ['cab'] },
    horn: 'twotone',
    slam: true,
  },
  e373: { motors: { control: GTO_300, gear: [21, 46], wheel: 920, on: ['cab', 'cab-next', 'first', 'last'] }, mains: 50, horn: 'high' },
  // its motors turn 1525 times a minute at 200 km/h; the teeth are chosen to go with that
  br103: { motors: { control: STEPS, gear: [34, 61], wheel: 1250, on: ['engine'] }, mains: 16.7, horn: 'high' },
  ice1: { motors: { control: SIEMENS_350, gear: [29, 75], wheel: 1040, on: ['cab', 'cab-next'] }, mains: 16.7, horn: 'high' },
  // its motors turn the shafts of the rods; the teeth are chosen to go with their ratio of 1 to 4.03
  croc: { motors: { control: STEPS, gear: [30, 121], wheel: 1350, on: ['engine', 'engine-rear'] }, mains: 16.7, horn: 'swiss' },
  // how its gears are made is not known; with these its motors turn 3100 times a minute at 100 km/h, as others of their kind do
  glacier: { motors: { control: SIEMENS_350, gear: [15, 94], wheel: 1070, on: ['engine'] }, mains: 16.7, horn: 'swiss' },
  bigboy: { steam: true, horn: 'bigboy' },
  f7: {
    diesel: { cylinders: 16, engines: 1, revs: [275, 800], through: 'generator', on: ['engine', 'second-b', 'second-l'] },
    motors: { control: STEPS, gear: [21, 56], wheel: 1016, hung: true, on: ['engine', 'second-b', 'second-l'] },
    horn: 'five',
  },
  // twelve armatures in pairs, whose hollow shafts lie round the axles
  gg1: { motors: { control: STEPS, gear: [24, 77], wheel: 1448, on: ['engine'] }, mains: 25, horn: 'honk' },
  gs4: { steam: true, horn: 'gs4' },
  j3a: { steam: true, horn: 'j3a' },
  // its gears are not known; these let the motors run as fast as such motors do
  p42: {
    diesel: { cylinders: 16, engines: 1, revs: [200, 1050], through: 'generator', turbo: true, on: ['engine'] },
    motors: { control: STEPS, gear: [23, 69], wheel: 1016, hung: true, on: ['engine'] },
    horn: 'k5la',
  },
  // north of New York the wire has 60 cycles, and south of it 25
  acela: { motors: { control: GTO_300, gear: [23, 71], wheel: 1016, on: ['cab', 'cab-next'] }, mains: 60, horn: 'k5la' },
  sd70: {
    diesel: { cylinders: 16, engines: 1, revs: [318, 904], through: 'generator', turbo: true, on: ['engine', 'second'] },
    motors: { control: GTO_300, gear: [17, 70], wheel: 1067, hung: true, on: ['engine', 'second'] },
    horn: 'k5la',
  },
};
