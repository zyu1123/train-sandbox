import {
  type Control,
  type Diesel,
  type Drive,
  GTO_300,
  GTO_500,
  GTO_NANKAI,
  type HornName,
  IGBT_285,
  IGBT_BULLET,
  IGBT_CITY,
  IGBT_HITACHI,
  KEIKYU,
  type Motors,
  PHASE,
  SIC,
  STEPS,
} from '../drives';

const motors = (control: Control, motor: number, axle: number, wheel: number, on?: string[]): Motors => ({ control, gear: [motor, axle], wheel, on });

/** The Shinkansen has 60 waves a second in its wire west of Tokyo, and 50 north of it. Most have trailers at their ends. */
const MIDDLE = ['mate', 'motor', 'plain', 'green', 'green-mid'];
const west = (control: Control, motor: number, axle: number, on?: string[], wheel = 860): Drive => ({ motors: motors(control, motor, axle, wheel, on), mains: 60, horn: 'bullet' });
const north = (control: Control, motor: number, axle: number, on?: string[], wheel = 860): Drive => ({ ...west(control, motor, axle, on, wheel), mains: 50 });

const cars = (control: Control, motor: number, axle: number, on?: string[], horn: HornName = 'national', wheel = 860): Drive => ({ motors: motors(control, motor, axle, wheel, on), horn });

/** The engines have wheels of 1120 mm, and motors that hang on their axles. */
const engine = (control: Control, motor: number, axle: number): Drive => ({ motors: { ...motors(control, motor, axle, 1120, ['engine']), hung: true }, horn: 'engine' });

const railcar = (cylinders: number, engines: number, revs: Diesel['revs'], more?: Partial<Diesel>): Drive => ({ diesel: { cylinders, engines, revs, through: 'fluid', ...more }, horn: 'national' });
const dd51 = (...on: string[]): Drive => ({ ...railcar(12, 2, [600, 1500], { turbo: true, on }), horn: 'engine' });

/** What makes the trains of Japan go, by the id of their type. The gears are those that the Japanese Wikipedia gives, except where it says otherwise. */
export const JAPANESE_DRIVES: Record<string, Drive> = {
  s0: west(STEPS, 29, 63, undefined, 910),
  s200: north(PHASE, 29, 63, undefined, 910),
  s100: west(PHASE, 27, 65, ['motor', 'plain'], 910),
  s300: west(GTO_300, 23, 68, ['mate', 'motor']),
  s500: west(GTO_500, 28, 78),
  e2: north(IGBT_BULLET, 28, 85, MIDDLE),
  e4: north(IGBT_BULLET, 26, 94, ['motor'], 910),
  s700: west(IGBT_BULLET, 23, 68, MIDDLE),
  s923: west(IGBT_BULLET, 23, 68),
  s800: west(IGBT_BULLET, 28, 78),
  n700: west(IGBT_BULLET, 28, 78, MIDDLE),
  n700s: west(SIC, 28, 78, MIDDLE),
  e5: north(IGBT_BULLET, 31, 82, MIDDLE),
  e6: north(IGBT_BULLET, 31, 82, MIDDLE),
  e7: north(IGBT_BULLET, 28, 85, MIDDLE),
  e8: north(SIC, 31, 82, MIDDLE),

  '485': { ...cars(STEPS, 22, 77, ['motor']), mains: 60 },
  '583': { ...cars(STEPS, 22, 77, ['motor']), mains: 60 },
  '285': cars(IGBT_285, 17, 96, ['motor']),
  e353: cars(IGBT_CITY, 17, 96, ['motor']),
  rapit: cars(GTO_NANKAI, 14, 85, ['cab', 'motor'], 'chord'),
  mei7000: cars(STEPS, 16, 78, undefined, 'melody'),
  '885': { ...cars(IGBT_HITACHI, 18, 87, ['cab', 'motor'], 'national', 810), mains: 60 },

  '103': cars(STEPS, 15, 91, ['M', "M'"], 'national', 910),
  '115': cars(STEPS, 17, 82, ['power', 'motor']),
  e235: cars(SIC, 14, 99, ['motor']),
  e233: cars(IGBT_CITY, 16, 97, ['motor']),
  metro1000: cars(SIC, 14, 109, undefined, 'ginza'),
  hankyu1000: cars(SIC, 18, 96, ['power'], 'chord'),
  keikyu2100: cars(KEIKYU, 14, 83, ['cab'], 'chord'),
  enoden300: cars(STEPS, 13, 82, undefined, 'tram'), // no page gives its gears: these are usual ones for 45 km/h
  // ex-Nankai 22000 series, 1M1T: resistor control on 860 mm wheels; only the motor car MoHa 2275 pulls
  tama: cars(STEPS, 12, 83, ['cab'], 'national', 860),

  kiha40: railcar(6, 1, [600, 1800]),
  kiha58: railcar(8, 2, [550, 1500], { on: ['58'] }),
  kiha85: railcar(6, 2, [650, 2000], { turbo: true }),

  d51: { steam: true, horn: 'd51' },
  c62: { steam: true, horn: 'c62' },
  tsubame: { steam: true, horn: 'c62' },
  ef65: engine(STEPS, 18, 69),
  ef81: engine(STEPS, 18, 69),
  ef210: engine(IGBT_HITACHI, 16, 82),
  dd51: dd51('engine'),
  hokutosei: dd51('engine', 'second'),
};
