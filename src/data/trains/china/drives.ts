import { type Control, type Diesel, type Drive, type HornName, IGBT_BEIJING, IGBT_BULLET, IGBT_CITY, IGBT_HITACHI, IGBT_SIFANG, type Motors, PHASE, SIEMENS_350, STEPS } from '../drives';

/** All the wires here have 50 waves a second, but for those of the metros, which have a direct current. */
const MAINS = 50;

const motors = (control: Control, motor: number, axle: number, wheel: number, on?: string[]): Motors => ({ control, gear: [motor, axle], wheel, on });

/** The fast trains. */
const swift = (control: Control, motor: number, axle: number, on?: string[], wheel = 920): Drive => ({ motors: motors(control, motor, axle, wheel, on), mains: MAINS, horn: 'emu' });

/** The engines have wheels of 1250 mm. */
const engine = (control: Control, motor: number, axle: number, horn: HornName, hung?: true): Drive => ({
  motors: { ...motors(control, motor, axle, 1250, ['engine', 'half-a', 'half-b']), hung },
  mains: MAINS,
  horn,
});

/** A diesel makes the current for the motors on its axles, whose wheels are 1050 mm across. */
const diesel = (revs: Diesel['revs'], motor: number, axle: number, on = ['engine']): Drive => ({
  diesel: { cylinders: 16, engines: 1, revs, through: 'generator', turbo: true, on },
  motors: { ...motors(STEPS, motor, axle, 1050, on), hung: true },
  horn: 'low',
});

/** What makes the trains of China go, by the id of their type. Where no page gave the gears they are usual ones for the speed of the train. */
export const CHINESE_DRIVES: Record<string, Drive> = {
  crh2a: swift(IGBT_SIFANG, 28, 85, ['green', 'green-even', 'pan', 'even'], 860),
  crh5a: swift(IGBT_CITY, 36, 90, undefined, 890),
  crh380a: swift(IGBT_SIFANG, 29, 69, ['mid', 'pan', 'both'], 860),
  crh380b: swift(SIEMENS_350, 34, 83, ['cab', 'plain']),
  cr400af: swift(IGBT_SIFANG, 29, 73, ['mid', 'pan']),
  cr400bf: swift(IGBT_BULLET, 29, 73, ['mid', 'pan']),
  cr400afz: swift(IGBT_SIFANG, 29, 73, ['mid', 'four', 'bar']),
  cr400bfz: swift(IGBT_BULLET, 29, 73, ['mid', 'four', 'bar']),
  cr300af: swift(IGBT_SIFANG, 29, 73, ['mid']),
  cr300bf: swift(IGBT_BULLET, 29, 73, ['mid']),
  cr200j: engine(IGBT_HITACHI, 23, 85, 'high'),
  cr200jc: engine(IGBT_HITACHI, 23, 102, 'high'),

  ss1: engine(STEPS, 19, 88, 'low', true),
  ss8: engine(PHASE, 31, 77, 'high'),
  ss9: engine(PHASE, 31, 77, 'high'),
  hxd1: engine(SIEMENS_350, 17, 106, 'low', true),
  hxd3d: engine(IGBT_HITACHI, 23, 85, 'high'),
  hxd1d: engine(SIEMENS_350, 23, 85, 'high'),

  df4b: diesel([430, 1000], 14, 63),
  df4bk: diesel([430, 1000], 21, 71),
  df4d: diesel([430, 1000], 24, 68),
  df4dh: diesel([430, 1000], 14, 63),
  df11: diesel([400, 1000], 29, 76),
  df11g: diesel([400, 1000], 29, 76, ['engine', 'engine-b']),

  qj: { steam: true, horn: 'qj' },
  rm: { steam: true, horn: 'rm' },

  dc01: { motors: motors({ by: 'chopper', hz: 500, loud: 0.45 }, 19, 113, 850, ['b-92022', 'c-92033', 'b-92042', 'c-92053', 'b-93382', 'c-93393']), horn: 'metro' },
  sfm04: { motors: motors(IGBT_BEIJING, 16, 101, 840, ['mid2', 'mid4', 'mid5']), horn: 'metro' },
};
