import { paint } from '../../drawing/ink';
import { curve, over } from '../bullet';
import { type Car, type Hull, type SidePen, twin } from '../kit';
import { crMark, railwayBadge, spaced } from './cr400bf';

/**
 * The colours that CR400AF have worn. Their lines were read off photographs
 * whose camera was worked out from the lamps, windows and doors of the body,
 * so that every point of the paint could be laid on it where it belongs.
 */

type Line = ReadonlyArray<readonly [d: number, y: number]>;

/** The car that is painted: whether it has a cab, whether it is of a train of sixteen, and its number. */
export interface Painted {
  cab: boolean;
  long: boolean;
  pan: boolean;
  number: number;
}

export interface Look {
  /** What the flanks look like under their windows and doors. */
  ground(pen: SidePen, car: Painted): void;
  /** What is written on them. */
  words(pen: SidePen, car: Painted): void;
  /** What is laid on the nose from above, round the windscreen, and on its flanks. There may be a `hole` in it where the glass is. */
  nose(kit: Car, hull: Hull, hole?: Line): void;
  /** The colour of the body, for what stands up in it on the roof. */
  body: string;
  /** The pane beside the driver, and the covers between the cars. */
  pane: string;
  hood: string;
  /** How high the skirts reach, and the line along their upper edge. */
  skirt: readonly [top: number, edge: string];
  seam: string;
  /** What stands on the roof, the trough along it, what is between the troughs, and the covers of the air conditioning. */
  roof: readonly [plate: string, trough: string, middle: string, grey: string];
  /** The windows in the rising part of the band, and the first of the others in a car with a cab, how many, how wide and how far apart. */
  rising: readonly Line[];
  /** The first of them is only black glass: what is behind it belongs to the driver. */
  blind?: true;
  row: readonly [from: number, count: number, wide: number, pitch: number];
  /** One half as wide after those. */
  half?: number;
  /** A hatch in the nose, on either side. */
  hatch?: true;
  /** How much higher the glass lies, over paint in several layers. */
  rise?: number;
}

/** Points at distances from the front end of a car, for a pen that measures from its rear end. */
const from = (pen: SidePen) => (points: Line) => points.map(([d, y]) => [pen.width - d, y] as const);

/** The upper edge of the black band where it comes down to a point, further back than the first of its points. */
const BAND_TOP = [[23.1, 9.33], [24.7, 9.95], [26.9, 10.9], [29.3, 11.8], [31.7, 12.68], [34, 13.42], [36.2, 14.05], [38.5, 14.55], [43, 15.27], [47.6, 15.85], [52.2, 16.35], [56.8, 16.7], [61.5, 17], [66.2, 17.2], [70.7, 17.35], [75.3, 17.4]] as const;
const BAND_LOW = [[75.3, 11.5], [66.2, 11.4], [56.8, 11.2], [47.6, 10.98], [38.3, 10.45], [29.1, 9.8]] as const;

/** The windows in the rising part of that band. */
const RISING = [
  [[34.4, 10.65], [35.1, 11.8], [36.4, 13.7], [37.4, 14.1], [39.1, 14.6], [40.9, 14.88], [42.5, 14.85], [42.1, 13.1], [41.5, 11.4], [41, 11.05], [38.3, 10.85]],
  [[46.2, 11.25], [46.4, 12.2], [47.1, 14.5], [47.6, 15.5], [48.5, 15.78], [53.5, 16], [56.4, 16.05], [56.8, 15.75], [56.3, 13.6], [55.7, 11.9], [55, 11.45], [49.7, 11.25]],
  [[60.2, 11.8], [60.6, 13.3], [61.2, 15.7], [61.8, 16.4], [66.2, 16.5], [70.7, 16.6], [71, 16.3], [70.5, 15], [69.7, 12.6], [69, 12], [63.6, 11.8]],
] as const;

/** Half the dark front, seen from above, as far back as it is the same on all of them, and where it ends on the roof. */
const FRONT = [[8.1, 0], [8.2, 0.9], [8.6, 1.8], [9.6, 2.65], [10.7, 3.1], [11.9, 3.42], [13.4, 3.62], [15.2, 3.87], [17.6, 4.25], [20.2, 4.55], [24.1, 4.95], [28.2, 5.32], [32, 5.7], [36.5, 6.08]] as const;
const REAR = [[75.4, 5.9], [74.5, 3.3], [73.8, 0]] as const;

/* The red dragon: silver, with a red line that spreads out along the nose. */

const RED = '#b3303a';
const PANEL = '#3a4046';
const [SILVER, SHADE] = ['#d0cec6', '#bfbdb5'];
const HEAD = [...curve([...FRONT, [41, 6.27], [46, 6.45], [52, 6.75], [57, 7.1], [64, 7.45], [75.6, 7.55]], 2), ...REAR];
/** The edge of red round that. */
const RIM = [
  ...curve([[7.25, 0], [7.35, 1], [7.9, 2], [8.9, 2.8], [10, 3.4], [11.4, 3.8], [13, 4.02], [15, 4.3], [17.9, 4.7], [20.8, 5], [23.5, 5.3], [27.2, 5.65], [30.7, 5.9], [35, 6.25], [40.7, 6.42], [46, 6.45]], 2),
  [46, 0],
] as const;
const SWOOSH = [
  ...curve([[9.5, 7], [11.1, 7.8], [12.9, 8.6], [15.2, 9.6], [17.4, 10.5], [19.8, 11.3], [22.1, 12], [24.5, 12.65], [26.8, 13.25], [29.1, 13.75], [31.5, 14.25], [33.8, 14.65], [36.2, 15], [38.3, 15.27], [40.9, 15.65], [43.4, 15.95], [45.9, 16.17], [49.5, 16.4]], 2),
  ...curve([[49.5, 16.4], [45.9, 16.08], [41.8, 15.5], [38.3, 14.98], [36, 14.52], [33.8, 13.88], [31.5, 13.08], [29.1, 12.18], [26.7, 11.28], [24.5, 10.42], [22.8, 9.66], [21, 8.8]], 2).slice(1),
  ...curve([[21, 8.8], [24.5, 9.07], [29.1, 9.6], [38.3, 10.1], [44, 10.38]], 2).slice(1),
  ...curve([[44, 9.68], [38.3, 9.4], [29.1, 8.9], [24.5, 8.52], [19.8, 8.17], [15.2, 7.7], [12.3, 7.35], [9.5, 7]], 2),
];

/** The words on the trains that China Railway runs: its class at `code`, the number of the car at `plate`, and the name of the trains so high up. */
function railwayWords(pen: SidePen, { cab, long, pan, number }: Painted, code: number, plate: number, name = 19.05): void {
  const at = (d: number): number => pen.width - d;
  const no = `${number}`.padStart(4, '0');
  if (!cab) {
    const coach = `${no}0${pan ? 3 : 7}`;
    pen.text(`二等座车 ZE ${coach}`, at(21.5), 8.45, 0.9, '#45494c', undefined, 'hei');
    pen.text(`ZE ${coach} 二等座车`, at(136), 8.45, 0.9, '#45494c', undefined, 'hei');
    return;
  }
  spaced(pen, '复兴号', at(114.9), name, 2.6, 5, '#26292c');
  crMark(pen, at(158.2), 12.75, '#eeeae0');
  pen.text(`CR400AF-${long ? 'A-' : ''}${no}`, at(code), 8.45, 1.2, '#26292c', undefined, 'hei');
  pen.text(long ? `ZYS ${no}00` : `ZE ${no}08`, at(plate), 8.45, 0.9, '#45494c', undefined, 'hei');
  pen.text(`350km/h  ${long ? 414 : 209}m`, at(112.2), 6.8, 0.6, '#55595b', undefined, 'hei');
}

const DRAGON: Look = {
  ground(pen, { cab }) {
    const L = pen.width;
    const [at, line] = [(d: number) => L - d, from(pen)];
    pen.fill(0, L, pen.low, pen.high, SILVER);
    // a dark strip along the shoulders of the roof, which is paler above it
    pen.fill(0, L, 24.5, pen.high, '#bcbfc3');
    pen.fill(0, cab ? at(60) : L, 23.7, 24.5, '#4d5359');
    if (!cab) {
      pen.fill(0, L, 4.8, 10.2, SHADE);
      pen.fill(0, L, pen.low, 4.8, '#7c7b74');
      pen.fill(0, L, 11.5, 17.4, '#363b40');
      pen.fill(0, L, 10.2, 11, RED);
      return;
    }
    pen.poly([[0, 10.2], ...line([[75.3, 10.2], [66.2, 10.2], [56.8, 10], [47.6, 9.8], [38.3, 9.4], [29.1, 8.9], [19.8, 8.15], [9.5, 7], [4, 6.2], [0, 5.8]]), [L, pen.low], [0, pen.low]], SHADE);
    pen.poly([[0, 4.8], ...line([[30, 4.8], [24, 4.72], [19.2, 4.45], [15.2, 4.1], [10.7, 3.7], [6, 3]]), [at(5.4), pen.low], [0, pen.low]], '#7c7b74');
    pen.poly([[0, 17.4], ...line([...BAND_TOP].reverse()), ...line([...BAND_LOW].reverse()), [0, 11.5]], '#363b40');
    pen.poly([[0, 11], ...line([[75.3, 11], [66.2, 10.9], [56.8, 10.75], [47.6, 10.5], [43, 10.33], [43, 9.63], [47.6, 9.8], [56.8, 10], [66.2, 10.2], [75.3, 10.2]]), [0, 10.2]], RED);
  },
  words: (pen, car) => railwayWords(pen, car, 50.2, 140.6),
  nose(kit, hull, hole) {
    kit.add(paint(RED), hull.onTop(twin(RIM), hole));
    kit.add(paint(PANEL), over(hull.onTop(twin(HEAD), hole)));
    railwayBadge(kit, hull, 11.05, 1.25, '#b0713c');
    for (const s of [1, -1] as const) kit.add(paint(RED), hull.onSide(SWOOSH, s));
  },
  body: SILVER,
  pane: PANEL,
  hood: '#c6c3ba',
  skirt: [4.8, '#5e5d57'],
  seam: '#85847d',
  roof: ['#c9c8c2', '#474d53', '#a2a49f', '#a99a7c'],
  rising: RISING,
  blind: true,
  row: [97.7, 4, 8.9, 12.85],
  hatch: true,
};

/* The blue dolphin, one of the two trains that all others were developed from. It has fewer windows in front, and they are further apart. */

const [PEARL, BLUE, SLATE, ROOF] = ['#ebe8df', '#4a70b3', '#4b5158', '#737b83'];
const BACK = [...curve([...FRONT, [41, 6.45], [46, 6.8], [54.6, 7.27], [60.3, 7.58], [67.5, 7.62], [75.6, 7.15]], 2), ...REAR];
const LEAP = [
  ...curve([[13.4, 7.7], [16.1, 8.9], [19.5, 10.1], [22.7, 11.2], [26, 12.3], [29.5, 13.2], [33.2, 14.1], [37.1, 14.8], [45.1, 16.1], [50.8, 16.9], [57, 17.5], [63.8, 17.9], [72.8, 18.2], [82.5, 18.25], [89.4, 18.2]], 3),
  ...curve([[89.4, 17.65], [82.1, 17.75], [72.3, 17.7], [63.4, 17.4], [56.4, 16.8], [51.5, 16.1], [47, 15.2], [42.4, 14.1], [38.5, 13.1], [34.7, 11.9], [31.9, 10.7], [29.3, 9.5]], 3),
  ...curve([[29.3, 9.5], [25.4, 9.1], [21.7, 8.7], [18.1, 8.3], [13.4, 7.7]], 2).slice(1),
];
const ARCH = curve([[32.3, 9.7], [33.9, 10.6], [36.1, 11.6], [38.8, 12.5], [41.9, 13.4], [45.9, 14.3], [49.6, 15.1], [53.4, 15.7], [57.6, 16.3], [62.1, 16.7], [66.3, 17], [74, 17.1]], 3);

const DOLPHIN: Look = {
  ground(pen, { cab }) {
    const L = pen.width;
    const line = from(pen);
    pen.fill(0, L, pen.low, pen.high, PEARL);
    pen.fill(0, L, 24, pen.high, ROOF);
    if (!cab) {
      pen.fill(0, L, 11.4, 17.1, SLATE);
      pen.fill(0, L, 17.65, 18.2, BLUE);
      pen.fill(0, L, pen.low, 5.8, '#6d6b66');
      return;
    }
    pen.poly([...line([[79.2, 24], [70, 23.88], [70, pen.high]]), [0, pen.high], [0, 24]], ROOF);
    pen.poly([[0, 17.1], ...line([...ARCH].reverse()), ...line([[38.5, 10.2], [47.8, 10.7], [55.3, 11], [64.3, 11.3], [74.3, 11.4]]), [0, 11.4]], SLATE);
    pen.poly(line(LEAP), BLUE);
    pen.fill(0, L - 88, 17.65, 18.2, BLUE);
    pen.poly([[0, 5.8], ...line([[64.4, 5.8], [53, 5.6], [35, 4.9], [28, 4.6], [22, 4.3], [16.3, 4], [11.8, 3.5], [8.3, 3.1], [6, 2.6]]), [L - 5.4, pen.low], [0, pen.low]], '#6d6b66');
  },
  words: (pen, car) => railwayWords(pen, car, 56, 142.4, 20.1),
  nose(kit, hull, hole) {
    kit.add(paint(ROOF), hull.onTop(twin(BACK), hole));
    railwayBadge(kit, hull, 11.05, 1.25, '#b9914f');
  },
  body: PEARL,
  pane: '#4f5961',
  hood: '#d6d2c6',
  skirt: [4.4, '#96948d'],
  seam: '#8f8e87',
  roof: ['#8b9298', '#4f565c', '#7c848a', '#6b7278'],
  rising: [
    [[46.3, 13.4], [46.7, 13.6], [49.4, 14.72], [54.5, 15.5], [55.1, 15.35], [54.9, 12], [54.5, 11.7], [47.2, 11.3], [46.5, 11.4]],
    [[60.3, 15.95], [60.9, 16.15], [68.7, 16.5], [69.3, 16.3], [68.8, 12.4], [68.2, 12.2], [60.4, 12], [59.8, 12.2]],
  ],
  row: [97.7, 3, 8.6, 14.4],
  half: 140.1,
};

/* The train between Jakarta and Bandung: silver and red, with a front of red facets, two waves of silver in a red field, and red ends. */

const [CORAL, DEEP, FLAME, SATIN] = ['#c5313d', '#a02639', '#dc4636', '#dedcd5'];
/** Half its front from above, up to where the strips along the roof begin. It is blunter than that of the others, and reaches further down. */
const CROWN = [
  ...curve([[3.75, 0], [3.95, 1.3], [4.7, 2.35], [6.2, 3.15], [8.4, 3.62], [12.6, 4], [17.9, 4.6], [23.2, 5.18], [30, 5.7], [37, 6.1], [46.6, 6.54], [54, 6.95], [61.3, 7.16], [75.4, 7.15]], 3),
  ...REAR,
];
/** The edge of the rubber round the windscreen, which shows against the red: a little outside the glass. */
const RUBBER = curve([[16.55, 0], [16.7, 1.3], [17.1, 2.7], [17.75, 3.6], [19.1, 4.2], [21, 4.45], [24.1, 4.7], [27.6, 4.95], [30, 4.95], [31.7, 4.45], [33, 3.5], [33.85, 2.3], [34.1, 0.8], [34.1, 0]], 2);
/** What is darker and what is brighter in it: two points where the lines meet, neither of them in the middle, and where they go from there. */
const FACETS: ReadonlyArray<readonly [string, Line]> = [
  [DEEP, [[13.9, 4.1], [12.7, 2.7], [11.9, -0.85], [8.1, 1.5], [8.4, 2.7], [8, 3.5], [10.4, 3.76], [12.6, 3.95]]],
  [FLAME, [[8.1, 1.5], [4.1, 1.35], [4, 0], [4.05, -1.3], [4.75, -2.25], [5.4, -2.7]]],
  [DEEP, [[11.9, -0.85], [8.1, 1.5], [5.4, -2.7]]],
  [FLAME, [[11.9, -0.85], [5.6, -2.8], [6.3, -3.1], [8.4, -3.54], [12.6, -3.92]]],
  [DEEP, [[11.9, -0.85], [12.7, -3.93], [17.2, -4.45]]],
  [FLAME, [[11.9, -0.85], [16.2, -1.6], [16.4, 2.2]]],
];
const CUT = [[16.4, 8], [18.3, 8.8], [21, 9.8], [24.5, 11.05], [28, 12.1], [31.8, 13], [34, 13.5], ...BAND_TOP.slice(6)] as const;
/** The field behind the first door, and the second of the waves that come down into it from the roof. */
const FIELD = [
  ...curve([[80.8, 24.2], [83.1, 23.6], [84.6, 22.9], [86, 21.7], [87.9, 19.8], [91, 17.4]], 3),
  ...curve([[104.7, 17.4], [105.2, 18.5], [106.4, 19.2], [108, 18.8], [110.9, 17.4]], 3),
  ...curve([[125.7, 17.4], [125.2, 18.8], [124.4, 20.5], [123.2, 21.9], [121.8, 23], [120, 24.2]], 3),
];
const WAVES = [
  curve([[83.2, 24.2], [84.9, 23.3], [87.6, 22.3], [90.9, 21.3], [93.9, 21], [96.2, 21.5], [97.2, 22.4], [97.3, 23.3], [95.4, 24.2]], 3),
  curve([[102.2, 24.2], [106.2, 23], [109.4, 22], [112.9, 21.7], [115.5, 22], [116.5, 22.6], [116.8, 23.4], [115, 24.2]], 3),
];

const RAPID: Look = {
  ground(pen, { cab }) {
    const L = pen.width;
    const [at, line] = [(d: number) => L - d, from(pen)];
    pen.fill(0, L, pen.low, pen.high, SATIN);
    pen.fill(0, L, pen.low, 10.6, '#cfcdc6');
    pen.fill(0, L, 24.9, pen.high, '#cfcfca');
    if (cab) {
      // nothing on the nose is as dark as the skirts behind its bogie
      pen.poly(line([[75, 10.6], [65, 10.6], [51.8, 10.4], [38, 9.65], [27.3, 8.97], [20.7, 8.3], [16.4, 8], [9.5, 7], [4, 6.2], [0, 5.8], [0, 10.6]]), SATIN);
      pen.fill(0, at(44), pen.low, 4.2, '#716f69');
      pen.poly([[0, 24.35], ...line([[153, 24.4], [152, 24.9], [46, pen.high], [46, 21.9], [49.3, 22.35], [54.6, 23], [61.3, 23.6], [75.4, 23.95], [90, 24.05], [107, 24.2], [125, 24.3], [152, 24.35]])], CORAL);
      pen.fill(0, at(153), 24, 24.95, SATIN);
      pen.poly(line(FIELD), CORAL);
      for (const wave of WAVES) pen.poly(line(wave), SATIN);
      pen.poly([[0, 17.4], ...line([...CUT].reverse()), ...line([[23.9, 9.2], [28.5, 9.8], [38, 10.45], [51.8, 11.2], [65, 11.42]]), [0, 11.45]], '#33383d');
      pen.poly([[0, 11.45], ...line([[65, 11.42], [51.8, 11.2], [38, 10.45], [28.5, 9.8], [23.9, 9.2], [16.4, 8], [20.7, 8.3], [27.3, 8.97], [38, 9.65], [51.8, 10.4], [65, 10.6]]), [0, 10.6]], CORAL);
    } else {
      pen.fill(0, L, pen.low, 4.2, '#716f69');
      // the strip along the roof runs from behind the air conditioning into the red of the rear end
      pen.poly(line([[24.5, 24.9], [26, 24.35], [28.5, 24.1], [60, 24.1], [138, 24.15], [143.5, 23.8], [146.4, 22.7], [147.9, 20.8], [147.9, 24.9]]), CORAL);
      pen.fill(0, L, 11.45, 17.4, '#33383d');
      pen.fill(0, L, 10.6, 11.45, CORAL);
    }
    // the ends of the cars, of the same facets as the front. That of one behind another is narrower towards the roof
    const end = (d: number, s: 1 | -1, top: Line): void => {
      const own = (points: Line) => points.map(([out, y]) => [at(d - s * out), y] as const);
      pen.poly(own([[0, 4.2], [9.3, 4.2], [9.3, 20.8], ...top]), CORAL);
      pen.poly(own([[9.3, 19.4], [0, 10.9], [9.3, 10.9]]), DEEP);
      pen.poly(own([[9.3, 19.4], [0, 10.9], [0, 19.4]]), FLAME);
      pen.poly(own([[9.3, 10.9], [0, 10.9], [9.3, 4.2]]), FLAME);
      pen.poly(own([[0, 10.9], [9.3, 4.2], [0, 4.2]]), DEEP);
    };
    end(L, 1, [[9.3, 24.9], [0, 24.9]]);
    if (!cab) end(0, -1, [[8.4, 22.6], [5.8, 24], [0, 24.9]]);
  },
  words(pen, { cab, number, pan }) {
    const at = (d: number): number => pen.width - d;
    const set = `${Math.floor(number / 100)} ${`${number % 100}`.padStart(2, '0')}`;
    if (cab) {
      pen.text(`400AF ${set}`, at(58.5), 8.55, 1.15, '#2c2f31', undefined, 'narrow');
      pen.text('350 km/h  209 m', at(114.7), 6.7, 0.55, '#55595b', undefined, 'narrow');
      pen.text(`K1 1 ${set.slice(0, 2)} 35`, at(148), 8.5, 1.1, '#2c2f31', undefined, 'narrow');
      return;
    }
    for (const d of [20.4, 136.5]) pen.text(`K1 1 ${set.slice(0, 2)} ${pan ? 33 : 34}`, at(d), 8.65, 1.1, '#2c2f31', undefined, 'narrow');
  },
  nose(kit, hull, hole) {
    kit.add(paint(CORAL), over(hull.onTop(twin(CROWN), hole), 0.02));
    for (const [colour, facet] of FACETS) kit.add(paint(colour), over(hull.onTop(facet, hole), 0.07));
    kit.add(paint('#30343a'), over(hull.onTop(twin(RUBBER), hole), 0.11));
  },
  body: SATIN,
  pane: '#596168',
  hood: '#d8d5cc',
  skirt: [4.2, '#e6e4dc'],
  seam: '#8f8e87',
  roof: ['#d2d1cb', '#4b5157', '#b9bab6', '#a5a49c'],
  rising: RISING,
  blind: true,
  row: [97.7, 4, 8.9, 12.85],
  hatch: true,
  rise: 0.07,
};

/** By the names of the liveries. */
export const LOOKS: Record<string, Look> = { red: DRAGON, blue: DOLPHIN, java: RAPID };
