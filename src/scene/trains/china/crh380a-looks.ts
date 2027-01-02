import { paint } from '../../drawing/ink';
import { curve, over } from '../bullet';
import type { Car, Hull, SidePen } from '../kit';
import { drawnOut, emblem, railSign } from './crh';
import { onNose } from './sifang';

/** The colours that CRH380A have worn, and the windows that go with them: the later ones have a window to every row of seats in first class. */

type Line = ReadonlyArray<readonly [d: number, y: number]>;

/** The car that is painted. */
export interface Painted {
  cab: boolean;
  /** Of a train of sixteen. */
  long: boolean;
  kind: string;
  number: number;
}

export interface Look {
  /** What the flanks look like under their windows and doors. */
  ground(pen: SidePen, car: Painted): void;
  /** What is written on them. */
  words(pen: SidePen, car: Painted): void;
  /** What is painted and written on the nose, under the windscreen and round the lamps, which are the same on either side: half of it seen from above. */
  nose(kit: Car, hull: Hull, lamp: Line): void;
  /** How far whatever lies on the nose is raised above that. */
  rise: number;
  /** Half the dark round the windscreen, seen from above. */
  hood: ReadonlyArray<readonly [d: number, a: number]>;
  /** A second joint round the nose, behind that of the cover over the coupler. */
  joint?: number;
  /** The windows of a car with a cab: those of a shape of their own, and the others from one end to the other. */
  panes: readonly Line[];
  windows: ReadonlyArray<readonly [number, number]>;
  /** Above them: where the train is going, from one end to the other, the number of the car, and a lamp. */
  display: readonly [number, number, number];
  lamp: number;
}

export const WHITE = '#f1eee5';
const SKIRT = '#85847e';

/** Points at distances from the front end of a car, for a pen that measures from its rear end. */
const from = (pen: SidePen) => (points: Line) => points.map(([d, y]) => [pen.width - d, y] as const);

/** The lower edge of the paintwork on the nose, from the rear forwards. */
const SILL = [[30, 4.4], [23, 4.42], [17, 4.3], [13, 4.07], [10, 3.83], [7, 3.48], [4.6, 3.05]] as const;

function skirts(pen: SidePen, cab: boolean): void {
  if (cab) pen.poly([[0, 4.4], ...from(pen)(SILL), [pen.width, pen.low], [0, pen.low]], SKIRT);
  else pen.fill(0, pen.width, pen.low, 4.4, SKIRT);
}

/* 和谐号: white and silver, with a blue line under dark windows. */

const SILVER = '#b9c2c7';
const BAND = '#3b4046';
const BLUE = '#2f57ab';
/** The number of a CRH380AL, which has sixteen cars. */
const LONG = 2541;
/** Where the silver of the nose and the roof gives way to white. */
const EDGE = [
  ...curve([[4.4, 3], [4.7, 3.8], [5.1, 4.7], [6, 5.8], [7.2, 6.8], [8.6, 7.4], [11.3, 8.35], [14.2, 9.2], [18.4, 10.55], [22.4, 11.7], [27.5, 13.25], [32.4, 14.6], [37.5, 15.85], [42.6, 17.1], [47.5, 18.3], [53, 19.6], [59.3, 20.75], [66, 21.6], [74, 22.1], [84, 22.35]], 3),
] as const;
/** The dark of the windows and the blue line below it both come to a point in front. */
const BAND_TOP = [...curve([[29, 11.8], [31, 12.35], [33, 12.9], [36, 13.55], [39.5, 14.3], [42.4, 14.95], [47.4, 15.95], [50, 16.35], [52.5, 16.57], [55.5, 16.7], [60, 16.75]], 3)] as const;
const LINE_TOP = [...curve([[20.5, 9.33], [22.7, 9.95], [24.5, 10.37], [26.5, 10.75], [28.9, 10.93], [32, 10.98], [36, 10.98]], 3)] as const;
const LINE_LOW = [...curve([[36, 10.25], [32, 10.28], [28.7, 10.25], [27, 10.15], [25.3, 9.98], [23.9, 9.75], [20.5, 9.33]], 3)] as const;

const HARMONY: Look = {
  ground(pen, { cab }) {
    const L = pen.width;
    const line = from(pen);
    pen.fill(0, L, pen.low, pen.high, WHITE);
    skirts(pen, cab);
    if (cab) {
      pen.poly([[0, 22.4], ...line([...EDGE].reverse()), [L - 3.6, pen.low], [L, pen.low], [L, pen.high], [0, pen.high]], SILVER);
      pen.poly([[0, 11.8], ...line(BAND_TOP), [0, 16.75]], BAND);
      pen.poly([[0, 10.25], ...line(LINE_LOW), ...line(LINE_TOP), [0, 10.98]], BLUE);
    } else {
      pen.fill(0, L, 22.4, pen.high, SILVER);
      pen.fill(0, L, 11.8, 16.75, BAND);
      pen.fill(0, L, 10.25, 10.98, BLUE);
    }
  },
  words(pen, { cab, long, kind, number }) {
    const at = (d: number): number => pen.width - d;
    const code = `${long ? LONG : number}`;
    if (cab) {
      emblem(pen, [at(100.1), at(93.4), at(92.6), at(88.6)], 12.95, 2.45, 0.72, ['#eeeae0', '#eeeae0']);
      [123, 119.3, 115.6].forEach((d, i) => drawnOut(pen, '和谐号'[pen.far ? 2 - i : i], at(d), 18.05, 2.55, 1.24, '#2b3140', 'li'));
      railSign(pen, at(112), 17.05, 1.95, 1.6, '#3a4a78');
      pen.text(`CRH380A${long ? 'L' : ''}-${code}`, at(51.3), 8.55, 1.15, '#33383c', 6.2, 'hei');
      pen.text(`一等座车 ZYS ${code}0${long ? 0 : 1}`, at(144.6), 8.5, 0.85, '#45494c', undefined, 'hei');
      pen.text(`380km/h  ${long ? 403 : 203}m`, at(107.4), 5.6, 0.55, '#6b6e70', undefined, 'hei');
      return;
    }
    const coach = `${code}0${{ mid: 2, pan: 4, feed: 5, both: 5, down: 6 }[kind]}`;
    pen.text(`ZE ${coach}`, at(36.8), 8.5, 0.9, '#45494c', undefined, 'hei');
    pen.text('二等座车', at(32), 8.5, 0.8, '#45494c', undefined, 'hei');
    pen.text(`二等座车 ZE ${coach}`, at(129.8), 8.5, 0.85, '#45494c', undefined, 'hei');
  },
  nose(kit, hull) {
    for (const s of [1, -1] as const) onNose(kit, hull, { text: s > 0 ? '和' : '号', d: 14.75, a: s * 3.2, size: 2.35, wide: 1.25, turn: -s * 0.42 }, '#2b2e31', SILVER);
    onNose(kit, hull, { text: '谐', d: 13.25, a: 0, size: 2.35, wide: 1.25 }, '#2b2e31', SILVER);
  },
  rise: 0,
  hood: curve([[24.5, 0], [24.75, 1.2], [25.3, 2.3], [26.2, 3.2], [27.1, 3.8], [29, 4.75], [31, 5.4], [33, 5.8], [36.3, 6.1], [39.7, 6], [43, 5.45], [45.9, 4.35], [47.8, 3.15], [49.6, 1.45], [50.2, 0]], 3),
  // the driver's side window, whose upper edge follows the band
  panes: [[[40.2, 12.75], [40.2, 13.5], [40.5, 13.95], [41, 14.2], [43.5, 14.85], [45.5, 15.2], [46.2, 15.15], [46.4, 14.8], [46.4, 12.7], [46.2, 12.42], [45.8, 12.35], [40.8, 12.35], [40.4, 12.45]]],
  windows: [[55.3, 62.7], [66.5, 73.9], [103.8, 112.3], [117.8, 126.3], [132.2, 141], [146, 150.9]],
  display: [106, 109.3, 104.2],
  lamp: 132.4,
};

/*
 * 动感号, the trains of Hong Kong: silver, with a red hood round the windscreen and a loop of orange round the first
 * windows, and white that comes up from under the nose and goes on along the whole train in waves, down at every joint
 * between two cars and up in the middle of them. Its lines are the mean of what three photographs give, taken from the
 * platform on either side of it, and they agree to a quarter of a millimetre.
 */

const [STEEL, ORANGE, CRIMSON, JET] = ['#a1a7ab', '#e5611d', '#b1283a', '#2c3034'];
/** The upper and the lower edge of that wave, from the rear end of a car to its middle. */
const CREST = curve([[0, 18.95], [6, 19], [13, 19.2], [21, 19.65], [29, 20.1], [37, 20.5], [45, 20.85], [56, 21.2], [67, 21.4], [76.5, 21.45]], 3);
const HOLLOW = curve([[0, 17.4], [7, 17.5], [14, 17.85], [22, 18.35], [30, 18.9], [39, 19.4], [48, 19.85], [59, 20.25], [70, 20.45], [76.5, 20.5]], 3);
/** In front of that, from its highest point down to the tip of the nose, and its lower edge as far as the orange. */
const RISE = curve([[87, 21.45], [80, 21.45], [72, 21.35], [66, 21.1], [60, 20.65], [55, 20.05], [50, 19.2], [45, 18.2], [40, 17.05], [35, 15.8], [30, 14.4], [26, 13.15], [22, 11.8], [18, 10.3], [15, 9.05], [13.5, 8.35], [12, 7.6], [10, 6.55], [8.5, 5.75], [7, 4.9], [5.7, 4.1], [4.5, 3.4], [3.9, 3]], 3);
const UNDER = curve([[87, 20.5], [83, 20.45], [76, 20.35], [70, 20.1], [66, 19.85]], 3);
/** The loop: its outer edge from the upper point round the front to the lower one, and its inner edge back again. */
const LOOP = curve([[66, 19.85], [60, 19.4], [55, 18.8], [50, 18], [46, 17.2], [42, 16.25], [38, 15.3], [34, 14.2], [30, 13.05], [27, 12], [24, 10.77], [22.4, 9.8], [21.4, 9.1], [21.05, 8.6], [21.3, 8.2], [22, 7.98], [23, 7.8], [25, 7.72], [28, 7.8], [32, 8.08], [36, 8.44], [40, 8.78], [45, 9.22], [50, 9.72], [55.5, 10.3]], 3);
const INSIDE = curve([[55.5, 10.3], [52, 9.98], [48, 9.7], [44, 9.43], [40, 9.28], [37, 9.23], [34, 9.3], [32, 9.55], [30.8, 9.95], [30.25, 10.5], [30.25, 11.1], [30.9, 11.65], [32, 12.26], [34, 13.15], [37, 14.2], [40, 15], [44, 16], [48, 16.95], [52, 17.9], [56, 18.6], [60, 19.2], [66, 19.85]], 3);
/** The dark of the windows, which is round in front. */
const FIELD = curve([[78, 16.75], [64, 16.85], [58, 16.8], [53.5, 16.6], [50, 16.3], [47.5, 16], [44.2, 15.45], [41, 14.8], [38.4, 14], [36.6, 13.25], [35.6, 12.5], [35.25, 11.7], [35.5, 11.2], [36.5, 10.7], [38.4, 10.32], [41, 10.2], [45, 10.32], [50, 10.6], [54.5, 10.85], [61, 11.15], [67, 11.45], [78, 11.8]], 3);
/** The red below the joints, under the white, as far from the end of a car as it reaches; further on the first car than on the others. */
const ARC = curve([[0, 9.45], [7, 9.35], [14, 9.15], [20, 8.8], [26, 8.2], [31, 7.5], [35, 6.7], [38, 5.7], [39.7, 4.4]], 3);
const SMALL_ARC = curve([[0, 9.45], [7, 9.15], [13, 8.65], [19, 8], [24, 7.35], [29, 6.7], [35, 5.9], [41, 5], [44.5, 4.4]], 3);
const APRON = curve([[0, 11.15], [7, 10.75], [13.5, 10.25], [20.5, 9.65], [27, 9], [34, 8.25], [40, 7.6], [46, 6.95], [53, 6.1], [60, 5.1], [64.5, 4.4]], 3);

const VIBRANT: Look = {
  ground(pen, { cab }) {
    const L = pen.width;
    const line = from(pen);
    pen.fill(0, L, pen.low, pen.high, cab ? WHITE : STEEL);
    if (cab) {
      pen.poly([...CREST, ...line(RISE), [L, pen.low], [L, pen.high], [0, pen.high]], STEEL);
      pen.poly([...HOLLOW, ...line(UNDER), ...line([...INSIDE].reverse()), ...line([[59, 10.4], [64, 10.7], [68, 10.88], [78, 11.1], [90, 11.15]]), [0, 11.15]], STEEL);
      pen.poly([...line(LOOP), ...line(INSIDE)], ORANGE);
      pen.poly([[0, 16.75], ...line(FIELD), [0, 11.8]], JET);
      pen.poly([...ARC, [0, 4.4]], CRIMSON);
    } else {
      pen.fill(0, L, 11.8, 16.75, JET);
      const mirrored = (points: Line): Line => points.map(([s, y]) => [L - s, y] as const);
      pen.poly([...CREST, ...[...mirrored(CREST)].reverse(), ...mirrored(HOLLOW), ...[...HOLLOW].reverse()], WHITE);
      for (const end of [(points: Line) => points, mirrored]) {
        pen.poly([...end(APRON), ...end([[0, 4.4]])], WHITE);
        pen.poly([...end(SMALL_ARC), ...end([[0, 4.4]])], CRIMSON);
      }
    }
    skirts(pen, cab);
  },
  words(pen, { cab, kind, number }) {
    const at = (d: number): number => pen.width - d;
    const no = `${number}`.padStart(4, '0');
    // the class of a car beside its door
    const small = (chinese: string, english: string, d: number): void => {
      pen.text(chinese, at(d), 15.85, 0.62, '#d6d8d6', undefined, 'hei');
      pen.text(english, at(d), 15.2, 0.5, '#d6d8d6', undefined, 'latin');
    };
    if (cab) {
      // its name reads from the front on one side and towards it on the other
      const middle = 71.8;
      pen.text('動感號', at(middle - (pen.far ? -1.05 : 1.05)), 14.65, 1.95, '#e8702c', undefined, 'wei');
      pen.text('VIBRANT EXPRESS', at(middle - (pen.far ? -1.05 : 1.05)), 13.4, 0.62, '#c9cccb', 5.7, 'latin');
      pen.text('香港', at(middle + (pen.far ? -3.1 : 3.1)), 14.2, 1, '#c9cccb', undefined, 'hei');
      small('一等', 'First', 87.5);
      pen.text(`CRH380A-${no}`, at(57.2), 8.78, 1.2, '#33383c', 6.9, 'hei');
      pen.text(`ZY ${no}01`, at(156.6), 10.4, 0.62, '#6d7174', undefined, 'hei');
      return;
    }
    small('二等', 'Second', 28.6);
    small('二等', 'Second', 136.4);
    const coach = `ZE ${no}0${{ mid: 2, pan: 4, feed: 5, both: 5, down: 6 }[kind]}`;
    for (const d of [3.9, 149.2]) pen.text(coach, at(d), 10.2, 0.62, '#6d7174', undefined, 'hei');
  },
  nose(kit, hull, lamp) {
    const hood = curve([[14.6, 0], [14.7, 1], [15, 1.7], [16, 2.8], [17, 3.55], [18.4, 4.35], [20, 5.05], [23, 5.97], [26, 6.75], [28, 6.97], [30, 7.07], [34, 7.13], [38, 7.05], [42, 6.9], [46, 6.7], [50, 6.3], [54, 5.65], [57, 4.7], [59, 3.5], [60.2, 2], [60.6, 0]], 3);
    for (const s of [1, -1]) {
      const on = (half: Line): Line => half.map(([d, a]) => [d, s * a] as const);
      kit.add(paint(CRIMSON), over(hull.onTop(on(hood), on(lamp)), 0.03));
    }
  },
  rise: 0.1,
  hood: curve([[24, 0], [24.2, 1.2], [25, 2.4], [26, 3.2], [28, 4.2], [30, 4.9], [33, 5.6], [36, 6], [40, 6.1], [44, 6], [48, 5.6], [52, 5.05], [54.5, 4.1], [56.5, 2.6], [57.4, 1], [57.5, 0]], 3),
  joint: 5.55,
  panes: [
    [[39.3, 12.75], [39.5, 12.5], [43.8, 12.5], [44.4, 12.7], [44.7, 13.2], [44.8, 14.7], [44.6, 15.05], [44.1, 15.1], [42.4, 14.85], [40.8, 14.45], [40, 14.1], [39.5, 13.4]],
    [[50.1, 12.9], [50.4, 12.45], [56.8, 12.45], [57.2, 12.8], [57.3, 15.9], [57, 16.25], [56.4, 16.3], [51.2, 15.95], [50.5, 15.7], [50.2, 15.3]],
  ],
  windows: [[59.8, 66.4], ...Array.from({ length: 7 }, (_, i) => [88.75 + 7.27 * i, 93.45 + 7.27 * i] as const)],
  display: [88.9, 92.6, 87.2],
  lamp: 108,
};

/** By the names of the liveries. */
export const LOOKS: Record<string, Look> = { harmony: HARMONY, vibrant: VIBRANT };
