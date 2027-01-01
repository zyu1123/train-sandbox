import * as THREE from 'three';
import { type Level, type Point, Shell, read } from './shell';

/**
 * The DF4D diesel locomotive in its three forms, measured with cameras fitted
 * to photographs of 0156, of 4134, 4204 and 4208, and of 3004 and 3208. Walls,
 * doors, aprons and the roof are the same on all of them. Cab I is in front, the
 * fans are next to cab II. Distances `d` are from the foremost point of a cab
 * backwards, `x` from the middle of the engine forwards, `a` off the centre line.
 */

export const LENGTH = 129.1;
export const HALF = LENGTH / 2;
export const WIDE = 9.73;

export const SHELL = new Shell({
  length: LENGTH,
  half: WIDE,
  reach: 10.4,
  foot: 7.58,
  bend: { bow: 0.55, across: 1.7, along: 2.7 },
  // the front leans forwards up to the foot of the windscreens, and back from there
  profile: [[1.25, 0.9], [4.07, 1.6], [7.1, 1.36], [10, 0.96], [12.3, 0.62], [16.6, 0], [17.3, 0.08], [23.3, 1.95]],
  // behind the door of the cab the brow comes down to the gutter along the side
  eaves: [[0, 23.1], [12.85, 23.1], [13.8, 22.6]],
});

/** What turns the parts of cab I round to cab II. */
export const TURNED = new THREE.Matrix4().makeRotationY(Math.PI);

/** The slope of the roof between the gutter and the deck, as (a, height). */
export const SLOPE: readonly [Point, Point] = [[9.62, 23.2], [7.85, 27.15]];
/** The deck between the two slopes, a step higher than the hoods, as its outline against the sky and against the street shows. */
export const DECK: Point[] = [[7.95, 27], [7.95, 27.62], [7.55, 27.85], [6.5, 28.12], [4.6, 28.36], [2.6, 28.5], [0, 28.56]];
/** How far behind a front the hood over the cab gives way to that. */
export const JOINT = 13;

/** Height of the deck, a off the middle. */
export const deckAt = (a: number): number => read([...DECK].slice(1).reverse().map(([z, y]): Point => [z, y]), Math.abs(a));

/** Half the width of the roof by the height, and how far back the middle of the hood lies. */
const HALVES: Point[] = [[23.2, 9.62], [27.15, 7.85], [27.42, 7.5], [27.68, 6.5], [27.92, 4.6], [28.06, 2.6], [28.12, 0]];
const BACK: Point[] = [[23.1, 1.66], [23.24, 1.76], [24.57, 3.02], [26.09, 4.76], [27.08, 6], [27.57, 6.75], [27.95, 8.1], [28.12, 9.4]];

/** The hood over a cab. Its corners get rounder upwards, to the measure of `top`. */
export const hoodOf = ([across, along]: Point): Level[] =>
  [23.3, 23.75, 24.3, 24.9, 25.6, 26.3, 26.85, 27.15, 27.42, 27.68, 27.92, 28.06, 28.12].map((y) => {
    const up = Math.min((y - 23.1) / 4, 1);
    const half = read(HALVES, y);
    return { y, half, back: read(BACK, y), bow: 0.55, across: Math.min(half, 1.7 + (across - 1.7) * up), along: 2.7 + (along - 2.7) * up };
  });

/** Where the parts of a number end and begin, as parts of its length. */
type Parts = readonly [df: number, small: number, end: number, digits: number];

/** What differs between the three: the paint, the cab, and what the fast one has instead of the parts of the DF4B. */
export interface Look {
  /** The colours above and below the edge on the front, by its distance from the middle, down to the corner under the badge. */
  light: string;
  deep: string;
  edge: Point[];
  roof: string;
  apron: string;
  plough: string;
  badge: string;
  /** From no. 4094 on: windscreens with sharp corners and wipers below them, and no window in the door of the cab. */
  isNew: boolean;
  /** From no. 3001 on, for 170 km/h: trucks on coil springs, a smaller tank, slats instead of windows, and windows in the roof. */
  isFast: boolean;
  /** The corners of the hood where they are roundest. */
  hood: Point;
  /** The boxes with the lamps on either side of the front. */
  lamps: { from: number; to: number; low: number; high: number; y: number; white: number[]; red: number; r: number; coat: string };
  /** The rails to hold on to: their height on the front and from where to where they go; the same round the corner; the top of those at the doors. */
  rail: { y: number; from: number; to: number };
  round: { y: number; from: number; to: number };
  post: number;
  /** The number on the front, from the viewer's left, and its height; how it is divided: the end of DF, the small 4D, the start of the digits; and the height of that on the sides. */
  plate: [from: number, to: number, y: number];
  parts: Parts;
  flank: number;
  depot: string;
}

export const LOOKS: Record<string, Look> = {
  // 0156
  tiger: {
    light: '#e1cf86', deep: '#84213a', roof: '#9aa1a6', apron: '#66706c', plough: '#b02c34', badge: '#9c2a28',
    edge: [[9.3, 15.35], [7.3, 15.32], [5.25, 15.1], [3.9, 14.55], [3, 13.8], [2.25, 12.97], [1.83, 12.08]],
    isNew: false, isFast: false, hood: [3, 4.2],
    lamps: { from: 4.72, to: 7.98, low: 12.56, high: 14.29, y: 13.42, white: [6.95], red: 5.45, r: 0.6, coat: '#cfd2cf' },
    rail: { y: 16.55, from: 2.74, to: 7.16 }, round: { y: 16.3, from: 2.3, to: 4.5 }, post: 18.2,
    plate: [-3.7, 3.7, 11.3], parts: [0.25, 0.262, 0.464, 0.478], flank: 12.18, depot: '京局京段',
  },
  // 3004
  flower: {
    light: '#e2ce8a', deep: '#7e2038', roof: '#7d8d9b', apron: '#6c7680', plough: '#b02c34', badge: '#9c2a28',
    edge: [[9.7, 16.85], [7.9, 16.77], [5.6, 16.32], [4.4, 15.9], [3.5, 15.2], [2.8, 14.1], [2.2, 12.85], [1.9, 11.98]],
    isNew: false, isFast: true, hood: [3.3, 4.6],
    lamps: { from: 4.6, to: 7.94, low: 12.51, high: 14.27, y: 13.35, white: [7, 6.1], red: 5.05, r: 0.48, coat: '#a9aeb0' },
    rail: { y: 16.03, from: 2.36, to: 6.86 }, round: { y: 16.55, from: 2.3, to: 4.1 }, post: 18.45,
    plate: [-3.7, 4, 11.07], parts: [0.225, 0.25, 0.41, 0.45], flank: 12.65, depot: '京局津段',
  },
  // 4204
  blue: {
    light: '#ecdcb8', deep: '#2584be', roof: '#87949e', apron: '#777b7d', plough: '#b5323a', badge: '#c03030',
    edge: [[9.5, 15.12], [8, 15.1], [6.5, 15.01], [5.4, 14.9], [4.4, 14.6], [3.55, 14.05], [2.8, 13.35], [2.2, 12.65], [1.82, 12.04]],
    isNew: true, isFast: false, hood: [3, 4.2],
    lamps: { from: 4.58, to: 8, low: 12.55, high: 14.37, y: 13.42, white: [6.98], red: 5.53, r: 0.62, coat: '#2584be' },
    rail: { y: 15.56, from: 2.7, to: 7.24 }, round: { y: 15.36, from: 2.3, to: 3.85 }, post: 19.43,
    plate: [-3.5, 3.5, 11.14], parts: [0.286, 0.3, 0.45, 0.495], flank: 11.45, depot: '京局京段',
  },
};

export const WHITE = '#eeece4';
