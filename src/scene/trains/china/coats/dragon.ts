import { curve } from '../../bullet';
import { BAND, type Brush, EDGE, FLANK, FLOOR, type Line, SILVER, fold, silver, skirts } from './brush';

/**
 * 龙凤呈祥: ribbons of a dragon and a phoenix that run the length of the train and are the same from either end. All of
 * it was measured on photographs of single cars that were unrolled on the shape of the body.
 */

/** The colours of the ribbons of the dragon and the phoenix. */
interface Silk {
  main: string;
  deep: string;
  thin: string;
}
export const RED: Silk = { main: '#c43c33', deep: '#7e2d2f', thin: '#cf8a30' };
export const YELLOW: Silk = { main: '#eebd34', deep: '#cd8233', thin: '#c8402e' };

const EYE_TOP: Line = [[14.3, 10.5], [16, 11.05], [20, 12.15], [24, 13.25], [28, 14.3], [32, 15.28], [36, 16.15], [40, 16.8], [44, 17.3], [48, 17.6], [52, 17.75], [58, BAND.high]];
const EYE_LOW: Line = [[14.3, 10.5], [18, 10.72], [22, 10.98], [26, 11.25], [30, 11.45], [34, 11.6], [42, 11.92], [54, 11.95], [62, 11.72], [70, 11.55], [75, BAND.low]];
const BROW: Line = [[11.8, 10.05], [14, 10.6], [18, 11.82], [22, 12.98], [26, 14.06], [30, 15.04], [34, 15.98], [38, 16.72], [42, 17.42], [46, 18.05], [50, 18.5], [54, 18.74], [58, 18.86], [62, 18.85], [66, 18.66], [70, 18.23], [72, 17.85]];
const ARCH: Line = [[48, 18.3], [50, 18.7], [54, 19.05], [58, 19.3], [62, 19.45], [66, 19.5], [70, 19.4], [74, 19.05], [78, 18.47], [81.5, 17.85]];
const PLUME = {
  upper: [[62, 20.2], [66, 20.44], [70, 20.62], [72, 20.66], [76, 20.5], [80, 20.3], [84, 19.85], [88, 19.2], [92, 18.25], [93.4, 17.8]],
  lower: [[62, 20.2], [66, 20.24], [70, 20.34], [74, 20.22], [78, 19.82], [82, 19.16], [86, 18.3], [87.8, 17.8]],
} as const;
/** The lower edge of the broad ribbon, from its tip down to the floor. */
const CHEST: Line = [[11.8, 10], [14, 10.2], [18, 10.5], [22, 10.75], [26, 11], [30, 11.2], [34, 11.35], [38, 11.47], [42, 11.57], [46, 11.62], [50, 11.65], [54, 11.6], [58, 11.4], [62, 11.05], [66, 10.55], [70, 9.88], [74, 9], [78, 8.16], [82, 7.3], [86, 6.74], [90, 6.36], [94, 6.12], [96, FLOOR]];
const REIN = {
  upper: [[12, 9.75], [18, 10.14], [22, 10.42], [26, 10.62], [30, 10.7], [34, 10.86], [38, 11], [42, 11.08], [46, 11.16], [50, 11.08], [54, 10.78], [58, 10.36], [62, 9.5], [66, 8.5], [70, 7.62], [74, 6.78], [78.2, FLOOR]],
  lower: [[12, 9.75], [18, 10.02], [22, 10.22], [26, 10.42], [30, 10.5], [34, 10.6], [38, 10.7], [42, 10.76], [46, 10.78], [50, 10.74], [54, 10.36], [58, 9.76], [62, 8.8], [66, 7.7], [70, 6.7], [73.2, FLOOR]],
} as const;
/** Where the broad ribbon meets the dark one that hangs over it like a chain, that one's other edge, and its free end. */
const SWAG: Line = [[97.2, 11.5], [100, 10.72], [104, 9.66], [108, 8.76], [112, 7.96], [116, 7.44], [120, 7.04], [124, 6.76], [128, 6.6], [132, 6.56], [136, 6.6], [140, 6.72], [144, 7], [148, 7.3], [152, 7.65], [156, 8.1], [160, 8.8], [164, 9.6], [168, 10.55], [171.6, 11.5]];
const CHAIN = {
  upper: [[104.8, 11.5], [108, 10.64], [112, 9.72], [116, 8.88], [120, 8.1], [124, 7.65], [128, 7.3], [132, 7.14], [136, 7.12], [140, 7.24], [144, 7.48], [148, 7.8], [152, 8.35], [159.3, 9.5]],
  end: [[144, 7], [148, 7.56], [152, 8.25], [159.3, 9.5]],
} as const;
const TASSEL = {
  upper: [[119.2, 11.5], [122, 11.1], [126, 10.42], [130, 9.9], [134, 9.5], [138, 9.22], [142, 9.12], [146, 9.14], [150, 9.35], [155, 10]],
  lower: [[114.2, 11.5], [118, 10.46], [122, 9.78], [126, 9.18], [130, 8.8], [134, 8.52], [138, 8.4], [142, 8.45], [146, 8.65], [150, 9], [155, 10]],
} as const;
const TAIL = {
  upper: [[157, FLOOR], [160, 6.36], [164, 6.9], [168, 7.55], [172, 8.6], [176, 9.75], [177.8, 10.3]],
  lower: [[169, FLOOR], [172, 6.3], [174, 6.75], [176, 7.25], [177.8, 7.6]],
} as const;

function head(brush: Brush, silk: Silk): void {
  const L = brush.length;
  brush.shape([...curve(ARCH, 3), [81.5, 17], [48, 17]], silk.deep);
  brush.shape([...curve(BROW, 3), [72, 17], [60, 15], [14.3, 10.4]], silk.main);
  brush.ribbon(PLUME.upper, PLUME.lower, silk.thin);
  brush.ribbon(REIN.upper, REIN.lower, silk.thin);
  brush.shape([...curve(CHEST, 3), [L, FLOOR], [L, 11.5], [75, 11.5], [14, 10.4]], silk.main);
  brush.shape(curve(SWAG, 3), FLANK);
  brush.shape([...curve(CHAIN.upper, 3), ...curve(CHAIN.end, 3).reverse(), ...curve(SWAG.slice(0, 13), 3).reverse()], silk.deep);
  brush.ribbon(TASSEL.upper, TASSEL.lower, silk.thin);
  brush.ribbon(TAIL.upper, TAIL.lower, silk.deep);
  brush.shape([...curve(TAIL.lower, 3), [L, FLOOR]], FLANK);
  brush.shape([...curve(EYE_TOP, 3), [L, BAND.high], [L, BAND.low], ...curve(EYE_LOW, 3).reverse()], BAND.colour);
}

/** Above the windows of every other car: a thin ribbon that comes from the front, the broad one with the dark one on it, and a thin one that leaves it. */
const OVER = {
  first: { upper: [[7.1, 17.8], [10, 18.88], [12, 19.52], [14, 20], [16, 20.35], [18, 20.6], [22, 20.86], [24.9, 20.92]], lower: [[10.9, 17.8], [12, 18.24], [14, 18.88], [16, 19.44], [18, 19.94], [20, 20.32], [22, 20.62], [24.9, 20.92]] },
  broad: [[12.9, 17.8], [16, 18.36], [20, 18.84], [24, 19.16], [28, 19.38], [32, 19.38], [36, 19.16], [40, 18.84], [44, 18.28], [47, 17.8]],
  deep: [[14, 17.8], [18, 18.65], [20, 19], [24, 19.56], [28, 20], [32, 20.2], [36, 20.16], [40, 19.92], [44, 19.36], [48, 18.72], [52.8, 17.8]],
  last: { upper: [[43, 20.95], [46, 20.84], [50, 20.6], [54, 20.2], [58, 19.6], [62, 18.72], [65.2, 17.8]], lower: [[43, 20.95], [46, 20.68], [50, 20.12], [54, 19.44], [58, 18.48], [60.4, 17.8]] },
} as const;
/** And below them. */
const UNDER = {
  corner: [[0, 10.1], [2, 10.64], [4.6, 11.5]],
  shade: [[0, 8], [2, 8.52], [6, 9.72], [10, 10.76], [13.2, 11.5]],
  rein: {
    upper: [[10, 9.3], [14, 10.24], [18, 11], [22, 11.36], [26, 11.5], [38, 11.5], [42.8, 11.36], [46, 10.96], [50, 10.08], [54, 9.16], [58, 7.96], [62, 6.48], [63.2, FLOOR]],
    lower: [[10, 9.3], [14, 10.04], [18, 10.56], [22, 10.84], [26, 10.98], [30, 11.02], [34, 10.98], [38, 10.8], [42, 10.44], [46, 9.88], [50, 9.08], [54, 7.84], [58, FLOOR]],
  },
  chest: [[50.8, 11.5], [54, 10.6], [58, 9.68], [62, 8.28], [66, 6.6], [67.3, FLOOR]],
  swag: [[71.3, 11.5], [74, 10.72], [78, 9.6], [82, 8.64], [86, 7.8], [90, 7.16], [94, 6.88], [98, 6.72], [102, 6.68], [106, 6.74]],
  chain: { upper: [[76.3, 11.5], [80, 10.28], [84, 9.2], [88, 8.36], [92, 7.76], [96, 7.44], [100, 7.32], [104, 7.28], [108, 7.36], [112, 7.52], [116, 7.84], [121.8, 8.4]], end: [[106, 6.74], [110, 6.94], [114, 7.24], [118, 7.72], [121.8, 8.4]] },
  tassel: { upper: [[86.6, 11.5], [90, 10.64], [94, 9.72], [98, 9.12], [102, 8.8], [106, 8.68]], lower: [[81.9, 11.5], [86, 10.4], [90, 9.64], [94, 9], [98, 8.64], [102, 8.55], [106, 8.68]] },
  /** From where the dark ribbon lets go of it the broad one rises again to the rear end, with the dark one below it. */
  rise: [[106, 6.74], [110, 6.92], [114, 7], [118, 7.24], [122, 7.36], [126, 7.68], [130, 8.04], [134, 8.48], [138, 9.04], [142, 9.84], [146, 10.8], [148, 11.5]],
  tail: { upper: [[138, FLOOR], [142, 6.8], [146, 7.6], [150, 8.56], [154, 9.72], [157.2, 10.9]], lower: [[142, FLOOR], [146, 6.36], [150, 6.84], [154, 7.52], [157.2, 8.2]] },
} as const;
/** On the two cars in the middle of the train it runs out, and a thinner one begins that crosses from the one to the other. */
const MEETING = {
  end: { upper: [[104, 7.28], [106, 7.4], [110, 7.52], [114, 7.72], [118, 8.04], [121.7, 8.4]], deep: [[104, 6.68], [106, 6.76], [110, 6.96], [114, 7.28], [118, 7.8], [121.7, 8.4]], lower: [[103, FLOOR], [106, 6.12], [110, 6.4], [114, 6.8], [118, 7.52], [121.7, 8.4]] },
  next: { upper: [[123.3, 7.35], [126, 7.8], [130, 8.52], [134, 9.2], [138, 9.92], [142, 10.6], [146, 11.16], [148, 11.5]], lower: [[123.3, 7.35], [126, 7.6], [130, 8.16], [134, 8.84], [138, 9.28], [142, 9.88], [146, 10.28], [150, 10.44]] },
  shade: [[123.3, 7.35], [128, 7.7], [132, 8.12], [136, 8.64], [140, 9.28], [144, 10], [148, 10.4]],
  blade: { upper: [[122.7, 9.35], [128, 10.2], [131, 10.9], [133.8, 11.5]], lower: [[122.7, 9.35], [128, 9.84], [132, 10.44], [137, 11.5]] },
  above: [[143.4, 17.8], [146.5, 18.3], [150.5, 18.5], [148.5, 18.25], [146, 17.8]],
} as const;

function middle(brush: Brush, silk: Silk, meets: boolean): void {
  const { pen, length: L } = brush;
  brush.ribbon(OVER.first.upper, OVER.first.lower, silk.main);
  brush.shape(curve(OVER.deep, 3), silk.deep);
  brush.shape(curve(OVER.broad, 3), silk.main);
  brush.ribbon(OVER.last.upper, OVER.last.lower, silk.thin);
  brush.shape([...UNDER.shade, [0, 11.5]], silk.deep);
  brush.shape([...UNDER.corner, [0, 11.5]], silk.main);
  brush.ribbon(UNDER.rein.upper, UNDER.rein.lower, silk.thin);
  const chest = [...curve(UNDER.chest, 3).reverse(), ...curve(UNDER.swag, 3)];
  if (meets) {
    brush.shape([...chest, ...curve(MEETING.end.deep, 3).slice(3), ...curve(MEETING.end.lower, 3).reverse()], silk.main);
    brush.shape([...curve(UNDER.chain.upper.slice(0, 8), 3), ...curve(MEETING.end.upper, 3).slice(1), ...curve(MEETING.end.deep, 3).reverse(), ...curve(UNDER.swag, 3).reverse()], silk.deep);
    brush.ribbon(MEETING.next.upper, MEETING.shade, silk.deep);
    brush.shape([...curve(MEETING.next.upper, 3), [L, 11.5], [L, 10.44], ...curve(MEETING.next.lower, 3).reverse()], silk.main);
    brush.ribbon(MEETING.blade.upper, MEETING.blade.lower, silk.thin);
    brush.shape(MEETING.above, silk.thin);
  } else {
    brush.shape([...chest, ...curve(UNDER.rise, 3), [L, 11.5], [L, 10.9], ...curve(UNDER.tail.upper, 3).reverse()], silk.main);
    brush.shape([...curve(UNDER.chain.upper, 3), ...curve(UNDER.chain.end, 3).reverse(), ...curve(UNDER.swag, 3).reverse()], silk.deep);
    brush.ribbon(UNDER.tail.upper, UNDER.tail.lower, silk.deep);
  }
  brush.ribbon(UNDER.tassel.upper, UNDER.tassel.lower, silk.thin);
  pen.fill(0, L, BAND.low, BAND.high, BAND.colour);
}

export const silks = (silk: Silk) => (brush: Brush, kind: string): void => {
  silver(brush);
  const nose = kind === 'cab';
  if (nose) {
    brush.shape([[0, brush.pen.low], ...EDGE, [14.3, 10.7], [70, 12], [70, brush.pen.low]], brush.fading([0, '#aeada9'], [25, '#b9b8b3'], [70, FLANK]));
    brush.shape([...EDGE, [14.3, 10.7], [19, 12.1], [0, 12.1]], SILVER);
    head(brush, silk);
    fold(brush, '#dddcd6');
  } else middle(brush, silk, kind === 'four' || kind === 'bar');
  skirts(brush, nose);
};
