import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import type { Room } from '../cabs';
import { type Assembly, bar, box, rod, skin } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { type Point, SIDES, type Side, bent, drawn, lathed, over, pierced, stick, turned } from '../china/engines';
import { emblem } from './emblem';
import { type Setting, word } from './lettering';
import { CREW, type Person, TRAVELLERS, person } from '../people';
import { type BogieStyle, Car, M, type Outline, type Shape, type SidePen, bothSides, loft, oval, prism, roofAt, slabUp, wallPiece } from '../kit';

/**
 * The coaches of the Rheingold of 1928, whose windows are all real openings:
 * one looks into the saloons, where there is a lamp on every table, into the
 * kitchen and the washrooms, and into the van. Lengths, heights and windows
 * were measured in a side view to scale of a first class coach, and in
 * photographs of the others. Doors, roof, ends and bogies are as on models of
 * Brawa. The chairs, the tables and the lamps on them are as in a photograph
 * of the first class from that time. It has no colours: those in here are a
 * guess, and so is where the walls between the rooms are, and what is in the
 * kitchen and the van.
 *
 * Nothing hangs in the air here: a test sees to it that every part touches
 * another, as far as the shell.
 */

/** Over the body, and half of what it measures over the buffers. */
const [LONG, BUFFERS] = [139.3, 73.45];
const SHAPE: Shape = { half: 9.15, bottom: 6.1, gutter: 20.5, rise: 4.9, flat: 2.3 };
/** At either end the walls are set back as far as from `SET` to `NOOK`, where the doors are: half the width there. */
const [SET, NOOK, SLIM] = [5.3, 6.2, 8.35];
/** Lower and upper edge of the windows, the floor, and the ceiling along the walls. */
const [SILL, HEAD, FLOOR, CORNICE] = [13.9, 19.15, 7.8, 20.2];
/** Half the width inside, and that at the doors. */
const [WITHIN, HALL] = [8.65, 7.9];

const GOLD = '#d9b04e';
const CREAM = '#e9d7a6';
const SOLE = '#2c2b2d';
const BLACK = paint('#3a3a3c', 'bare');
const BRASS = paint('#c99c45', 'bare');
const STEEL = paint('#c9ccca', 'bare');
const SILVER = paint('#c2c5c3');
const SHINY = paint('#b4b8b6', 'bare');

type Window = readonly [x0: number, x1: number];
/** A place along the side view, in which the body begins at 37, and there are 6.84 pixels to a millimetre. */
const px = (u: number): number => (u - 37) * 0.1462;
const inMm = (...windows: Window[]): Window[] => windows.map(([a, b]) => [px(a), px(b)]);
const evenly = (from: number, count: number, wide: number, pitch: number): Window[] => Array.from({ length: count }, (_, i) => [from + i * pitch, from + i * pitch + wide]);

/** What is between two walls. */
type Kind = 'saloon' | 'kitchen' | 'pantry' | 'wash' | 'cloaks' | 'luggage' | 'office';
interface Coach {
  class: 1 | 2;
  number: string;
  /** Windows of the saloons and compartments, each with a table or two behind it. They are counted from one end, like all that is here. */
  saloon: Window[];
  /** Those of all the other rooms. */
  small: Window[];
  /** Everything between the two entrances: what it is, and where it ends. */
  rooms: (readonly [Kind, number])[];
}

/** Where the wall is between an entrance and the first room. */
const ENTRY = 7;
const LAST = LONG - ENTRY;
const COACHES: Record<string, Coach> = {
  a: {
    class: 1,
    number: '20 508',
    saloon: inMm([180, 222], [256, 314], [352, 410], [447, 505], [541, 599], [637, 695], [740, 798]),
    small: inMm([107, 140], [833, 875]),
    rooms: [['wash', 17], ['saloon', 29.5], ['saloon', 43.5], ['saloon', 114.5], ['wash', LAST]],
  },
  ak: {
    class: 1,
    number: '20 507',
    saloon: [[44.6, 53.6], [59.8, 68.8], [74, 83], [88, 97], [102, 111]],
    small: [[9.3, 14], [16, 21], [27.1, 32.3], [34, 38.9], [114.9, 119.7], [125.7, 129.8]],
    rooms: [['wash', 15], ['kitchen', 33.1], ['pantry', 42], ['saloon', 113], ['cloaks', 123], ['wash', LAST]],
  },
  b: { class: 2, number: '24 508', saloon: evenly(17.6, 9, 7.5, 12.1), small: [[9.6, 13], [126.3, 129.7]], rooms: [['wash', 15.2], ['saloon', 64.1], ['saloon', 124.4], ['wash', LAST]] },
  bk: {
    class: 2,
    number: '24 507',
    saloon: evenly(53.9, 6, 7.5, 12.1),
    small: [[9.3, 14], [16, 21], [27.1, 32.3], [34, 38.9], [126.3, 129.7]],
    rooms: [['wash', 15], ['kitchen', 33.1], ['pantry', 51.5], ['saloon', 76.2], ['saloon', 124.4], ['wash', LAST]],
  },
  van: {
    class: 2,
    number: '90 203',
    saloon: [],
    // two doors on either side have a window in each of their leaves
    small: [[12, 16], [32.4, 35], [37, 39.6], [63.9, 67.9], [79.3, 83.3], [99.7, 102.3], [104.3, 106.9], [119.3, 123.3]],
    rooms: [['luggage', 22], ['luggage', 58], ['office', 74], ['luggage', 113], ['luggage', LAST]],
  },
};
const isVan = ({ rooms }: Coach): boolean => rooms[0][0] === 'luggage';
/** A place inside, ahead of the middle. */
const along = (x: number): number => x - LONG / 2;
const middle = ([a, b]: Window): number => along((a + b) / 2);
/** Every room with its two ends, as such places. */
const roomsOf = ({ rooms }: Coach): { kind: Kind; from: number; to: number }[] => rooms.map(([kind, to], i) => ({ kind, from: along(i ? rooms[i - 1][1] : ENTRY), to: along(to) }));

// ---------------------------------------------------------------------------
// Outside

/** The doors, and the window in each of them. They are alike at both ends. */
const DOOR: Window = [0.95, 4.55];
const PANE: Window = [1.75, 3.75];
const [LOW, HIGH] = [14.2, 18.7];
const atBoth = (window: Window): Window[] => [window, [LONG - window[1], LONG - window[0]]];

function side(pen: SidePen, livery: Livery, coach: Coach): void {
  const L = pen.width;
  const van = isVan(coach);
  pen.fill(0, L, pen.low, pen.high, livery.body);
  pen.fill(0, L, pen.low, 7.5, SOLE);
  if (!van) pen.fill(NOOK, L - NOOK, SILL - 0.35, HEAD + 0.25, CREAM);
  // thin lines of gold round the panel below, and over the windows
  const [x0, x1] = [NOOK, L - NOOK];
  for (const y of [8.3, 13.2]) pen.stripe(x0 + 0.6, x1 - 0.6, y, y + 0.13, GOLD);
  for (const x of [x0 + 0.6, x1 - 0.73]) pen.stripe(x, x + 0.13, 8.3, 13.33, GOLD);
  if (!van) for (const y of [SILL - 0.45, HEAD + 0.25]) pen.stripe(x0, x1, y, y + 0.16, GOLD);
  for (const [a, b] of atBoth(DOOR)) {
    // cream round the window, in an arch, and a frame of gold below
    if (!van) pen.round(a + 0.35, b - 0.35, 13.75, 19.3, 1, CREAM);
    pen.seam(a, b, 7.7, 19.8, '#231733', 0.16);
    for (const y of [8.5, 12.9]) pen.stripe(a + 0.45, b - 0.45, y, y + 0.1, GOLD);
    for (const x of [a + 0.45, b - 0.55]) pen.stripe(x, x + 0.1, 8.5, 13, GOLD);
  }
  for (const [a, b] of atBoth(PANE)) pen.round(a - 0.16, b + 0.16, LOW - 0.16, HIGH + 0.16, 0.4, '#4a382a');
  const words = (text: string, x: number, y: number, size: number, color = GOLD): void => pen.text(text, x, y, size, color, undefined, 'hei');
  words(coach.number, L / 2 + 5, 9, 0.6);
  // what every coach says about itself, low on the left
  for (const [i, line] of ['56,6 t   Kksbr Hnbr', 'LüP 23,5 m'].entries()) words(line, NOOK + 6.5, 7.15 - i * 0.55, 0.36, '#d8d6cf');
  if (!van) {
    // the board with the way that it goes
    const at = coach.saloon[coach.saloon.length - 1][1] + 1.9;
    pen.fill(at - 1.45, at + 1.45, 15.2, 17.5, '#f3f0e6');
    for (const [i, line] of ['AMSTERDAM', 'KÖLN', 'MANNHEIM', 'LUZERN'].entries()) pen.text(line, at, 17.1 - i * 0.52, 0.36, '#2a2a2c', 2.6, 'hei');
  } else {
    // the two wide doors for the luggage on either side
    for (const x of [36, LONG - 36]) {
      pen.seam(x - 6, x + 6, 7.7, 20, '#231733', 0.2);
      pen.line([[x, 7.7], [x, 20]], 0.16, '#231733');
    }
  }
  // where there are openings, the frames are all that is left of this
  for (const [a, b] of [...coach.saloon, ...coach.small]) pen.round(a - 0.2, b + 0.2, SILL - 0.2, HEAD + 0.2, 0.45, '#4a382a');
}

/** An opening with round corners, as the outline of a hole. */
function openingOf([x0, x1]: Window, y0 = SILL, y1 = HEAD, r = 0.35): Point[] {
  const corners = [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180], [x1 - r, y0 + r, 270]];
  return corners.flatMap(([x, y, from]) => [0, 30, 60, 90].map((more): Point => {
    const a = ((from + more) * Math.PI) / 180;
    return [x + r * Math.cos(a), y + r * Math.sin(a)];
  }));
}
const paneOf = (window: Window): Point[] => openingOf(window, LOW, HIGH);

/** How much of its rise the roof has left at a place along it: it comes down towards both ends. */
const SLOPE = 6.5;
const risen = (x: number): number => {
  const part = Math.min((LONG / 2 - Math.abs(x)) / SLOPE, 1);
  return part >= 1 ? 1 : 0.7 + 0.3 * Math.sin((Math.PI / 2) * part);
};
/** The height of the roof at any place on it. */
const roofOver = (x: number, z: number): number => SHAPE.gutter + (roofAt(SHAPE, z) - SHAPE.gutter) * risen(x);
const across = (x: number, lift = 0, steps = 24): [number, number, number][] => Array.from({ length: steps + 1 }, (_, i) => {
  const z = SHAPE.half * Math.cos((Math.PI * i) / steps);
  return [x, roofOver(x, z) + lift, z];
});

/** Walls, ends and roof. */
function shell(kit: Car, livery: Livery, coach: Coach): void {
  const violet = paint(livery.body);
  const windows = [...coach.saloon, ...coach.small].map((window) => openingOf(window));
  bothSides(LONG, SHAPE.bottom, SHAPE.gutter, 20, (pen) => side(pen, livery, coach)).forEach((drawing, i) => {
    const s = i ? -1 : 1;
    const piece = (from: Point, to: Point, openings?: Outline[]): void => void kit.paste(drawing, wallPiece(SHAPE, LONG, s, from, to, openings));
    const [fore, aft] = atBoth(PANE).map(paneOf);
    piece([0, SLIM], [SET, SLIM], [fore]);
    piece([SET, SLIM], [NOOK, SHAPE.half]);
    piece([NOOK, SHAPE.half], [LONG - NOOK, SHAPE.half], windows);
    piece([LONG - NOOK, SHAPE.half], [LONG - SET, SLIM]);
    piece([LONG - SET, SLIM], [LONG, SLIM], [aft]);
  });
  const half = LONG / 2;
  const stations = [-half - 0.25, ...[0, 0.2, 0.45, 0.7, 1].map((t) => t * SLOPE - half), ...[1, 0.7, 0.45, 0.2, 0].map((t) => half - t * SLOPE), half + 0.25];
  kit.add(SILVER, loft(stations.map((x) => across(x))));
  kit.add(M.dark, box(LONG - 2 * NOOK, 0.3, 2 * SHAPE.half - 0.1, 0, SHAPE.bottom + 0.2, 0));
  for (const e of SIDES) {
    const end = e * half;
    kit.add(M.dark, box(NOOK + 0.1, 0.3, 2 * SLIM - 0.1, e * (half - NOOK / 2), SHAPE.bottom + 0.2, 0));
    // the end wall is a plate, over it the roof is closed, and under its edge over the doors as well
    kit.add(violet, box(0.3, SHAPE.gutter - 7.4, 2 * SLIM, end - e * 0.15, (SHAPE.gutter + 7.4) / 2, 0));
    kit.add(BLACK, box(0.5, 1.5, 2 * SLIM, end - e * 0.2, 6.8, 0));
    const cap = across(end).map(([, y, z]): Point => [z, y]);
    kit.add(violet, prism(cap, ...(e > 0 ? [half - 0.3, half + 0.2] : [-half - 0.2, 0.3 - half]) as [number, number]));
    for (const s of SIDES) kit.add(violet, box(NOOK + 0.3, 0.14, 1.1, e * (half - NOOK / 2 + 0.05), SHAPE.gutter - 0.02, s * (SHAPE.half - 0.5)));
  }
}

/** The names of the train and of the two companies are raised letters of gilded metal, and the emblem between them is a cast plate. */
const GILT = paint('#e6bd55', 'bare');
function names(kit: Car, coach: Coach): void {
  const wall = SHAPE.half;
  const [large, small] = [{ high: 1.95, thick: 0.45, apart: 0.5, deep: 0.3 }, { high: 0.95, thick: 0.2, apart: 0.3, deep: 0.16 }];
  for (const s of SIDES) {
    const put = (text: string, x: number, y: number, setting: Setting): void => void kit.add(GILT, ...word(text, [x, y], s, wall, setting));
    // they are what one looks for on a coach, also from further off
    kit.dear(4, () => {
      emblem(kit, 1.45, [0, 10.8], s, wall);
      put('DEUTSCHE REICHSBAHN', 0, 20.02, small);
      if (isVan(coach)) return;
      for (const e of SIDES) {
        put('RHEINGOLD', e * (LONG / 2 - 33), 10.8, large);
        put('MITROPA', e * (LONG / 2 - 21), 20.02, small);
        put(String(coach.class), e * (LONG / 2 - 8.6), 10.8, large);
      }
    });
  }
}

/** The two doors at one end of the coach, on both sides: what one takes hold of, steps on and sees by. */
function doors(kit: Car, e: Side): void {
  /** A place so far in from the end. */
  const at = (x: number): number => e * (LONG / 2 - x);
  for (const s of SIDES) {
    // long rails on either side of the door, bent back into the wall at both ends, each on a small round foot
    for (const x of [0.45, 5]) {
      kit.add(BRASS, ...bent(0.22, 0.45, ...over(s, [at(x), 8.4, SLIM - 0.1], [at(x), 8.4, SLIM + 0.55], [at(x), 17.5, SLIM + 0.55], [at(x), 17.5, SLIM - 0.1])));
      for (const y of [8.4, 17.5]) kit.add(BRASS, rod(0.24, 0.12, 'z', at(x), y, s * (SLIM + 0.04), 12));
    }
    // the handle turns on a pin, and the door on three hinges
    kit.add(STEEL, rod(0.09, 0.4, 'z', at(4.1), 12.3, s * (SLIM + 0.15), 8), box(0.75, 0.13, 0.13, at(3.85), 12.3, s * (SLIM + 0.33)), rod(0.2, 0.08, 'z', at(4.1), 12.3, s * (SLIM + 0.03), 12));
    for (const y of [9, 13.3, 19.2]) kit.add(BLACK, rod(0.11, 0.6, 'y', at(DOOR[0]), y, s * (SLIM + 0.04), 8));
    // two steps hang between two cheeks
    for (const x of [0.9, 4.6]) kit.add(BLACK, slabUp([[at(x) - 0.45, 3], [at(x) + 0.45, 3], [at(x) + 0.55, 6.5], [at(x) - 0.55, 6.5]], 0.11, s * 7.35), box(0.14, 3.6, 1.3, at(x), 4.7, s * 7.95), box(0.14, 0.9, 0.5, at(x), 3.25, s * 8.6));
    for (const [y, out] of [[3, 8.1], [4.7, 7.85]]) {
      kit.add(BLACK, box(3.84, 0.16, 1.5, at(2.75), y, s * out));
      for (let k = 0; k < 9; k++) kit.add(STEEL, box(0.1, 0.06, 1.2, at(1.15 + k * 0.4), y + 0.1, s * out));
    }
    // a lamp under the edge of the roof shines down on them: its bulb is in the room, where the light of the coach is made
    kit.add(STEEL, box(0.9, 0.24, 0.5, at(2.75), 20.35, s * (SLIM + 0.2)));
  }
}

/** One end of the coach with all that belongs to it. */
function endOf(kit: Car, e: Side): void {
  const half = LONG / 2;
  const at = (x: number): number => e * (half + x);
  // folding bellows of leather round the way to the next coach
  kit.add(BLACK, box(3.5, 12.1, 6.1, at(1.72), 14.1, 0));
  for (let k = 0; k < 7; k++) kit.add(BLACK, box(0.26, 13.1, 7.3, at(0.35 + k * 0.5), 14.3, 0));
  // a frame of iron closes them, and the way through it is shut by a roller blind
  const [x0, x1] = [at(3.45), at(3.62)].sort((a, b) => a - b);
  kit.add(STEEL, drawn([[-3.8, 7.6], [3.8, 7.6], [3.8, 21], [-3.8, 21]], x0, x1, [[[-2.9, 8.2], [2.9, 8.2], [2.9, 20], [-2.9, 20]]]));
  for (let y = 8.7; y < 20; y += 0.8) kit.add(BLACK, box(0.1, 0.12, 5.6, at(3.5), y, 0));
  kit.add(BLACK, box(1.9, 0.3, 5, at(0.9), 7.6, 0));
  for (const s of SIDES) {
    const z = s * 5.47;
    kit.add(BLACK, rod(0.5, 3.7, 'x', at(1.7), 6.7, z, 12), rod(0.78, 1.5, 'x', at(0.6), 6.7, z, 16), box(0.2, 1.7, 1.9, at(0.12), 6.75, z), turned([[0, 0.16], [0.9, 0.12], [1.4, 0], [1.5, -0.12], [1.5, -0.24], [0, -0.24]], 0, 0, 24).rotateY(e > 0 ? 0 : Math.PI).translate(e * (BUFFERS - 0.16), 6.7, z));
    // brake and steam hoses
    kit.add(BLACK, ...bent(0.34, 0.5, ...over(s, [at(-0.1), 6.9, 2.4], [at(1), 6.9, 2.4], [at(1.7), 4.6, 2.3], [at(1.1), 3.6, 2.2])), rod(0.26, 0.5, 'y', at(1.1), 3.6, s * 2.2, 10));
    // a socket at each corner, for a lantern
    kit.add(BLACK, box(0.5, 0.2, 0.7, at(-0.55), 18.2, s * (SLIM + 0.25)), box(0.16, 0.8, 0.14, at(-0.55), 18.4, s * (SLIM + 0.02)));
  }
  kit.add(BLACK, box(1.3, 0.8, 0.5, at(0.6), 6.7, 0), ...bent(0.3, 0.3, [at(1.1), 6.7, 0], [at(2), 6.7, 0], [at(2.4), 5.5, 0], [at(2), 5.1, 0]), box(0.3, 0.3, 1.3, at(1.5), 6.7, 0));
  // a ladder stands off the wall on brackets, and its rails bend over on to the roof
  for (const z of [5.3, 6.7]) {
    const top = roofOver(at(-2.2), z);
    kit.add(BLACK, ...bent(0.2, 0.7, [at(0.55), 7.4, z], [at(0.55), top + 1, z], [at(-2.2), top + 1, z], [at(-2.2), top - 0.1, z]));
    for (const y of [7.8, 13.5, 19.5]) kit.add(BLACK, box(0.7, 0.14, 0.14, at(0.25), y, z));
  }
  for (let y = 8.4; y < 20.5; y += 1.5) kit.add(BLACK, rod(0.08, 1.4, 'z', at(0.55), y, 6, 8));
}

/** Along the roof. */
function roofing(kit: Car, coach: Coach): void {
  const van = isVan(coach);
  // its sheets are riveted together under straps
  for (const x of [-58, -46.4, -34.8, -23.2, -11.6, 0, 11.6, 23.2, 34.8, 46.4, 58]) {
    kit.add(SILVER, skin(across(x, 0.03).map(([, y, z]): Point => [z, y]), x - 0.3, x + 0.3));
    kit.dear(0.4, () => {
      for (let i = 2; i <= 30; i++) {
        const z = SHAPE.half * Math.cos((Math.PI * i) / 32);
        for (const e of SIDES) kit.add(SHINY, rod(0.07, 0.1, 'y', x + e * 0.17, roofOver(x, z) + 0.04, z, 5));
      }
    });
  }
  const isFree = (x: number, z: number): boolean => !van || Math.abs(x - CUPOLA) > 5.5 || Math.abs(z) > 5;
  // ventilators in pairs, each a mushroom on a round saucer
  for (let i = 0; i < 8; i++) for (const s of SIDES) {
    const [x, z] = [-52.5 + i * 15 + s * 0.9, s * 1.9];
    if (!isFree(x, z)) continue;
    const y = roofOver(x, z);
    kit.add(SHINY, lathed(([[0.95, -0.35], [0.95, 0.06], [0.42, 0.12], [0.34, 0.55], [0.72, 0.62], [0.74, 0.74], [0.5, 0.98], [0, 1.05]] as Point[]).map(([r, up]): Point => [r, y + up]), x, z, 16));
  }
  // at one end there is a hatch with a lid on four feet, and at both a gangplank leads on from the ladder
  for (const e of SIDES) {
    const y = roofOver(0, 0);
    for (const s of SIDES) {
      const z = s * 0.75 + 4.4;
      const high = roofOver(0, 4.4) + 0.45;
      kit.add(SHINY, box(7.4, 0.1, 0.62, e * (LONG / 2 - 9.6), high, z));
    }
    for (const x of [6.4, 9.6, 12.8]) kit.add(BLACK, box(0.24, 0.9, 2.1, e * (LONG / 2 - x), roofOver(0, 4.4) + 0.02, 4.4));
    if (e < 0) continue;
    for (const dx of [-3, 3]) for (const s of SIDES) kit.add(SHINY, box(0.3, 0.7, 0.3, 47.2 + dx, y + 0.1, s * 0.9));
    kit.add(SHINY, box(7.6, 0.34, 2.6, 47.2, y + 0.5, 0), box(7, 0.14, 2.1, 47.2, y + 0.72, 0));
  }
  // what the kitchen gives off goes out through two pipes with hoods
  for (const { kind, from } of roomsOf(coach)) if (kind === 'kitchen') for (const [x, z] of [[from + FLUE, 6.3], [from + FLUE - 3, -3.4]]) {
    const y = roofOver(x, z);
    kit.add(BLACK, lathed([[0.55, y - 0.8], [0.55, y + 0.9], [0.95, y + 1], [0.95, y + 1.12], [0, y + 1.5]], x, z, 16), lathed([[0.9, y - 0.45], [0.9, y + 0.1], [0.5, y + 0.25]], x, z, 16));
  }
  if (van) cupola(kit);
}

/** The guard looks along the train from a seat under a box on the roof, which has a window at either end. */
const CUPOLA = along(66);
function cupola(kit: Car): void {
  const [half, wide, low] = [4.2, 4.4, 23.6];
  const line = (out: number, top: number): Point[] => [[wide + out, low], [wide + out, 26], [3.2, top - 0.25], [1.6, top], [-1.6, top], [-3.2, top - 0.25], [-wide - out, 26], [-wide - out, low]];
  const outline = line(0, 26.9);
  const pane = (s: number): Point[] => openingOf([s * 2 - 1.5, s * 2 + 1.5], 25.45, 26.5, 0.15);
  for (const e of SIDES) {
    kit.add(SILVER, drawn(outline, CUPOLA + e * half - 0.12, CUPOLA + e * half + 0.12, SIDES.map(pane)));
    for (const s of SIDES) kit.lens('glass', box(0.04, 1.05, 3, CUPOLA + e * half, 25.97, s * 2));
  }
  for (const s of SIDES) kit.add(SILVER, box(2 * half, 26 - low, 0.24, CUPOLA, (26 + low) / 2, s * (wide - 0.1)));
  const lid = line(0.2, 27.05).filter(([, y]) => y > low);
  kit.add(SHINY, drawn([...lid, ...[...lid].reverse().map(([z, y]): Point => [z * 0.99, y - 0.2])], CUPOLA - half - 0.35, CUPOLA + half + 0.35));
}

/** What hangs under the floor, all of it from the floor itself. */
function underneath(kit: Car): void {
  /** Everything ends in the floor above. */
  const UP = SHAPE.bottom + 0.2;
  const hung = (x: number, z: number, long: number, low: number, wide: number): void => void kit.add(BLACK, box(long, UP - low, wide, x, (UP + low) / 2, z));
  const strap = (x: number, z: number, r: number, y: number): void => {
    for (const s of SIDES) kit.add(BLACK, box(0.3, UP - y, 0.12, x, (UP + y) / 2, z + s * (r + 0.02)));
    kit.add(BLACK, rod(r + 0.07, 0.3, 'x', x, y, z, 18));
  };
  for (const s of SIDES) {
    // a girder along either side, held from below by a rod that runs over two posts
    hung(0, s * 7.2, 69, 5.35, 0.4);
    const [post, foot] = [11, 3.5];
    for (const x of [-post, post]) kit.add(BLACK, box(0.5, UP - foot, 0.5, x, (UP + foot) / 2, s * 7.2));
    kit.add(BLACK, ...bent(0.3, 0.6, [-33, 5.6, s * 7.2], [-post, foot, s * 7.2], [post, foot, s * 7.2], [33, 5.6, s * 7.2]));
    for (const x of [-22, 0, 22]) kit.add(BLACK, box(0.3, 0.3, 14.4, x, 5.5, 0));
    // boxes for the batteries, each with two doors, their hinges and a handle
    const bx = s * 19;
    hung(bx, s * 6.1, 9.4, 2.9, 2.7);
    for (const d of SIDES) {
      const door = bx + d * 2.3;
      kit.add(BLACK, box(4.2, 2.5, 0.12, door, 4.4, s * 7.48));
      kit.add(STEEL, box(0.7, 0.14, 0.12, door, 3.7, s * 7.58));
      for (const h of SIDES) kit.add(BLACK, rod(0.11, 0.4, 'x', door + h * 1.3, 5.6, s * 7.55, 8));
    }
    // the white enamel handle of the brake, on a plate at the edge of the floor
    kit.add(BLACK, box(1.1, 1.3, 0.12, s * 27.5, 6.1, s * 9.16)).add(paint('#efe9d8', 'bare'), box(0.24, 0.9, 0.16, s * 27.5, 6, s * 9.26));
  }
  // tanks for air and gas lie in straps
  for (const [x, z, r, long, y] of [[-3.5, 3.4, 1.2, 9.5, 4.5], [7.5, -3.6, 1, 7.5, 4.7], [-5.5, -4, 0.85, 6, 4.9]]) {
    kit.add(BLACK, turned([[0, long / 2], [r * 0.6, long / 2 - 0.1], [r * 0.93, long / 2 - 0.35], [r, long / 2 - 0.7], [r, 0.7 - long / 2], [r * 0.93, 0.35 - long / 2], [r * 0.6, 0.1 - long / 2], [0, -long / 2]], 0, 0, 20).translate(x, y, z));
    for (const e of SIDES) strap(x + e * long * 0.3, z, r, y);
  }
  // the brake: a cylinder with its lever, and rods to both bogies that hang from the floor every now and then
  hung(-12, 0, 1.6, 4.4, 1.6);
  kit.add(BLACK, rod(1.05, 3.6, 'x', -12, 4.4, 0, 18), rod(0.35, 3, 'x', -8.9, 4.4, 0, 10), box(0.3, 0.5, 5, -7.6, 4.4, 0));
  for (const z of [-2.1, 2.1]) {
    kit.add(BLACK, rod(0.13, 74, 'x', 0, 4.4, z, 8));
    for (const x of [-34, -24, 2, 15, 25, 34]) kit.add(BLACK, box(0.14, UP - 4.35, 0.14, x, (UP + 4.35) / 2, z));
  }
  // a pipe for steam and one for the brake run from end to end
  for (const [z, y] of [[-5.3, 5.9], [5.2, 5.95]]) kit.add(BLACK, rod(0.2, 70, 'x', 0, y, z, 8));
  // and the dynamo next to a bogie, with its pulley
  hung(-31.5, 2, 1.2, 4.5, 1.2);
  kit.add(BLACK, rod(1.15, 2.6, 'x', -31.5, 4.2, 2, 18), rod(0.75, 0.5, 'z', -31.5, 4.2, 3.4, 16), rod(0.25, 1.8, 'z', -31.5, 4.2, 2.8, 10));
}

/**
 * What the last coach of a train carries: a lantern at either upper corner,
 * which stands out so far that the men on the engine can see from there that
 * the train is whole. It shows red to the rear and white forwards, and by day
 * a square of red and white to the side. Below hangs the round red disc with a
 * white rim that was to be there as well until 1935.
 */
function lanterns(kit: Assembly): void {
  const [x, y] = [-(LONG / 2 - 0.55), 18.95];
  const [red, white] = [paint('#b8281f', 'bare'), paint('#f4f0e6', 'bare')];
  for (const s of SIDES) {
    const z = s * (SHAPE.half + 0.35);
    kit.add(BLACK, box(1.1, 1.1, 1.1, x, y, z), box(0.4, 0.14, 1.1, x, 18.35, z - s * 0.4), lathed([[0.42, y + 0.5], [0.42, y + 0.75], [0.56, y + 0.8], [0.3, y + 1.02], [0, y + 1.06]], x, z, 14));
    kit.add(BLACK, ...bent(0.09, 0.3, [x - 0.45, y + 0.5, z], [x - 0.4, y + 1.35, z], [x + 0.4, y + 1.35, z], [x + 0.45, y + 0.5, z]));
    for (const e of SIDES) kit.add(BLACK, rod(0.46, 0.14, 'x', x + e * 0.6, y, z, 18));
    kit.add(paint('#6e1a18', 'bare'), rod(0.38, 0.04, 'x', x - 0.68, y, z, 18));
    kit.add(paint('#fff2cf', 'lamp'), rod(0.38, 0.04, 'x', x + 0.68, y, z, 18));
    // the sign for the day, in four triangles round the middle
    const h = 0.55;
    const corner = (k: number): Point => [x + h * [1, -1, -1, 1][k % 4], y + h * [1, 1, -1, -1][k % 4]];
    for (let k = 0; k < 4; k++) kit.add(k % 2 ? white : red, slabUp([[x, y], corner(k), corner(k + 1)], 0.03, z + s * 0.57));
  }
  const at = -LONG / 2;
  kit.add(BLACK, box(0.7, 0.24, 0.24, at - 0.3, 10.9, -5.6), box(0.1, 1.1, 0.2, at - 0.6, 10.5, -5.6));
  kit.add(white, rod(1.1, 0.1, 'x', at - 0.68, 9.8, -5.6, 28)).add(red, rod(0.88, 0.1, 'x', at - 0.72, 9.8, -5.6, 28));
}

// ---------------------------------------------------------------------------
// Inside

/** Plush for the chairs, its pattern, wood, carpet and curtains of the two classes. */
const ROOMS = {
  1: { plush: paint('#c4a468', 'bare'), deep: paint('#a07a3e', 'bare'), wood: paint('#6b3d27', 'bare'), floor: paint('#6d3a35', 'bare'), cloth: paint('#b08a4a', 'cloth') },
  2: { plush: paint('#8f5a63', 'bare'), deep: paint('#6f3e49', 'bare'), wood: paint('#94683f', 'bare'), floor: paint('#4f4a5a', 'bare'), cloth: paint('#a8747c', 'cloth') },
} as const;
const CEILING = paint('#efe6d0', 'bare');
const TABLE = paint('#4a2a1c', 'bare');
const LINEN = paint('#f3eee0', 'bare');
const ENAMEL = paint('#e8e9e4', 'bare');
const TILES = paint('#dfe3df', 'bare');
const IRON = paint('#3b3c40', 'bare');
const COPPER = paint('#b87440', 'bare');
const MIRROR = paint('#b9c9cf', 'bare');
const DEAL = paint('#a98555', 'bare');
const LEATHER = ['#7a4a2c', '#4e3526', '#94683f', '#2f3a36', '#6b2f2c'].map((color) => paint(color, 'bare'));
const SHADE = paint('#ffdf9c', 'lamp');
const BULB = paint('#fff2cf', 'lamp');

/** The table, and how high the lamps stand on it. */
const TOP = 12.55;
/** Where the bulb of a lamp is: in the middle of its shade. */
const BULB_AT = TOP + 2.15;

/**
 * A lamp for the table: a broad round foot, a turned stem of brass, and a
 * shade of pleated cloth, which is narrow at the top and open at both ends.
 */
function lamp(kit: Assembly, x: number, z: number): void {
  const turn = (points: [number, number][], sides = 16): THREE.BufferGeometry => lathed(points.map(([r, y]) => [r, TOP + y]), x, z, sides);
  kit.add(BRASS, turn([[0.56, 0], [0.56, 0.08], [0.5, 0.15], [0.2, 0.22], [0.12, 0.34], [0.17, 0.46], [0.11, 0.6], [0.08, 0.95], [0.14, 1.08], [0.08, 1.2], [0.06, 1.55], [0.05, 2.7]]));
  const [low, high, wide, narrow] = [1.38, 2.72, 1.08, 0.48];
  // the pleats: every other corner lies a little further in
  const folds = 40;
  const ring = (r: number, y: number): [number, number, number][] => Array.from({ length: folds + 1 }, (_, i) => {
    const a = (i * 2 * Math.PI) / folds;
    const own = r * (i % 2 ? 0.94 : 1);
    return [x + own * Math.cos(a), TOP + y, z - own * Math.sin(a)];
  });
  const [foot, top] = [ring(wide, low), ring(narrow, high)];
  const corners = foot.slice(1).flatMap((b, i) => [foot[i], b, top[i + 1], foot[i], top[i + 1], top[i]]).flat();
  const shade = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  shade.setIndex(Array.from({ length: corners.length / 3 }, (_, i) => i));
  shade.computeVertexNormals();
  kit.add(SHADE, shade);
  // bands of braid along both edges, and a knob on top
  const braid = paint('#d8a24a', 'lamp');
  kit.add(braid, turn([[wide + 0.02, low - 0.03], [wide + 0.02, low + 0.1]], 40), turn([[narrow + 0.02, high - 0.08], [narrow + 0.02, high + 0.02]], 40));
  kit.add(BULB, turn([[0, low + 0.05], [wide * 0.96, low + 0.06]], 20), turn([[narrow * 0.92, high - 0.05], [0, high - 0.04]], 16));
  kit.add(BRASS, rod(0.07, 0.24, 'y', x, TOP + high + 0.08, z, 8));
}

/** A chair with wings, which looks along the coach in the direction given. */
function chair(kit: Assembly, x: number, z: number, looks: 1 | -1, wide: number, { plush, deep }: (typeof ROOMS)[1 | 2]): void {
  const half = wide / 2;
  const back = x - looks * 1.55;
  const seats = wide > 5 ? 2 : 1;
  kit.add(plush, box(3.4, 1.05, wide - 0.7, x, 10.2, z));
  // the back leans a little, and is round on top
  const shape: [number, number][] = [[0, 9.6], [0.75, 9.6], [0.35, 15], [0.15, 15.45], [-0.2, 15.5], [-0.45, 15.2], [-0.35, 13]];
  const leaning = shape.map(([d, y]): [number, number] => [back + looks * d, y]);
  kit.add(plush, slabUp(looks > 0 ? leaning : leaning.reverse(), half - 0.25, z));
  // quilted in three rows of cushions for each seat
  for (let k = 0; k < seats * 3; k++) {
    const wz = z + ((k + 0.5) / (seats * 3) - 0.5) * (wide - 0.9);
    for (const [y, d] of [[11.6, 0.68], [12.9, 0.58], [14.2, 0.48]]) kit.add(k % 2 ? plush : deep, box(0.2, 1.1, (wide - 0.9) / (seats * 3) - 0.1, back + looks * d, y, wz));
  }
  for (const s of SIDES) {
    const wing: [number, number][] = [[-0.3, 9.6], [3.1, 9.6], [3.2, 11.3], [2.9, 11.85], [1.5, 11.9], [1.35, 13], [1.5, 14.6], [1, 15.3], [0, 15.45], [-0.4, 15]];
    const placed = wing.map(([d, y]): [number, number] => [back + looks * d, y]);
    kit.add(deep, slabUp(looks > 0 ? placed : placed.reverse(), 0.24, z + s * (half - 0.24)));
    for (const d of [0.1, 2.9]) kit.add(TABLE, box(0.28, 1.9, 0.28, back + looks * d, FLOOR + 0.95, z + s * (half - 0.4)));
  }
}

/** Where the lamps of a coach stand: one on every table, on both sides of the aisle. */
const LAMP_OUT = 7.2;
/** The bulb of a lamp under the ceiling, and that of one over a door. */
const HANGS = CORNICE + 1.55;
type Lamp = readonly [x: number, y: number, z: number, where?: 'outside' | 'ceiling'];
/** Everything that is lit: first the tables, then the ceiling over the aisle, the other rooms and the two entrances, and the lamps over the doors outside. */
const lampsIn = (coach: Coach): Lamp[] => [
  ...coach.saloon.flatMap((window) => SIDES.map((s): Lamp => [middle(window), BULB_AT, s * LAMP_OUT])),
  ...coach.saloon.map((window): Lamp => [middle(window), HANGS, 0, 'ceiling']),
  ...roomsOf(coach).filter(({ kind }) => kind !== 'saloon').map(({ from, to }): Lamp => [(from + to) / 2, HANGS, 0]),
  ...SIDES.flatMap((e) => [[e * (LONG / 2 - 2.75), HANGS, 0] as Lamp, ...SIDES.map((s): Lamp => [e * (LONG / 2 - 2.75), 20.05, s * (SLIM + 0.25), 'outside'])]),
];

/** All of them, by the kind of coach. */
export const TABLE_LAMPS = Object.fromEntries(Object.entries(COACHES).map(([kind, coach]) => [kind, lampsIn(coach)]));

/** Who sits at a window of a coach: on which side of the aisle, on which side of the table, and how far from the middle of the chair. */
interface Sitter {
  window: Window;
  side: Side;
  looks: Side;
  /** Where two sit beside each other, one sits so far to the side. */
  by: number;
  who: Person;
}
/** About every other chair is taken, always the same ones. */
function sittersIn(coach: Coach): Sitter[] {
  const sitters: Sitter[] = [];
  const first = coach.class === 1;
  coach.saloon.forEach((window, i) => SIDES.forEach((side, j) => SIDES.forEach((looks, k) => {
    const places = first || side < 0 ? [0] : [-1.7, 1.7];
    places.forEach((by, p) => {
      const n = i * 7 + j * 5 + k * 3 + p * 4 + coach.number.length + (first ? 1 : 2);
      // more of them look back, so that whoever gets in finds a chair and has somebody to look at
      if ((n * 11) % 9 < (looks < 0 ? 5 : 2)) sitters.push({ window, side, looks, by, who: TRAVELLERS[(n * 3 + i) % TRAVELLERS.length] });
    });
  })));
  return sitters;
}

/** The middle of a chair along the coach, and of the chairs and the table on one side of the aisle across it. */
const deepOf = (coach: Coach): number => (coach.class === 1 ? 4.6 : 3.9);
const chairAt = (coach: Coach, window: Window, looks: Side): number => middle(window) - looks * (deepOf(coach) / 2 + 1.75);
/** In the second class two sit beside each other on one side of the aisle. */
const wideOf = (coach: Coach, side: Side): number => (coach.class === 1 ? 4.3 : side > 0 ? 7 : 3.9);
const outOf = (coach: Coach, side: Side): number => side * (WITHIN - 0.25 - wideOf(coach, side) / 2);

/** How far the middle of the aisle is beside that of the coach: in the second class the chairs on one side are wider. */
const aisleOf = (coach: Coach): number => (wideOf(coach, -1) - wideOf(coach, 1)) / 2;

/**
 * Where one can sit in each kind of coach, the best first: in the chairs at the
 * windows of the largest saloon, looking forwards over the table, and the
 * aisle between its walls.
 */
export const SALOONS: Readonly<Record<string, Room>> = Object.fromEntries(['a', 'ak', 'b', 'bk'].map((kind) => {
  const coach = COACHES[kind];
  const { class: best, saloon } = coach;
  const [{ from, to }] = roomsOf(coach).filter((room) => room.kind === 'saloon').sort((a, b) => b.to - b.from - (a.to - a.from));
  const inside = saloon.filter(([a, b]) => along(a) > from && along(b) < to);
  inside.sort((a, b) => Math.abs(2 * middle(a) - from - to) - Math.abs(2 * middle(b) - from - to));
  const taken = sittersIn(coach).filter(({ looks }) => looks > 0);
  const out = best === 1 ? 5.9 : 6.2;
  const seats = inside.flatMap((window) => SIDES.filter((s) => !taken.some((one) => one.window === window && one.side === -s)).map((s) => [middle(window) - (best === 1 ? 3.7 : 3.3), 15.7, -s * out] as const));
  return [kind, { seats, aisle: { y: 17.6, from: from + 1.5, to: to - 1.5, z: aisleOf(coach) }, pitch: -0.1, yaw: 0.22 }];
}));

/** A lamp under the ceiling: a rose of brass, a stem, and one round bulb in the middle under it. */
function hanging(kit: Assembly, x: number, z = 0): void {
  kit.add(BRASS, lathed([[0, CORNICE + 2], [0.16, CORNICE + 1.95], [0.13, CORNICE + 2.25], [0.7, CORNICE + 2.3], [0.72, CORNICE + 2.75], [0, CORNICE + 2.8]], x, z, 16));
  kit.add(BULB, lathed([[0, HANGS - 0.36], [0.22, HANGS - 0.3], [0.36, HANGS - 0.08], [0.34, HANGS + 0.14], [0.17, HANGS + 0.36], [0.12, HANGS + 0.46]], x, z, 14));
}

/** Two chairs on either side of a table at one window of a saloon, with all that belongs to them. */
function table(kit: Assembly, coach: Coach, window: Window, s: Side): void {
  const look = ROOMS[coach.class];
  const first = coach.class === 1;
  const x = middle(window);
  const [wide, deep] = [window[1] - window[0], deepOf(coach)];
  const [cross, z] = [wideOf(coach, s), outOf(coach, s)];
  for (const looks of SIDES) chair(kit, chairAt(coach, window, looks), z, looks, cross, look);
  const reach = cross - 0.5;
  const tz = s * (WITHIN - 0.1 - reach / 2);
  // one end of it is fixed to the wall, and the other stands on a foot
  kit.add(TABLE, box(deep - 0.9, 0.28, reach + 0.2, x, TOP - 0.17, tz + s * 0.1), lathed([[0.8, FLOOR - 0.05], [0.8, FLOOR + 0.12], [0.24, FLOOR + 0.4], [0.22, TOP - 0.2]], x, tz - s * (reach / 2 - 0.9), 14));
  kit.add(first ? BRASS : LINEN, box(deep - 1.15, 0.04, reach - 0.25, x, TOP - 0.02, tz));
  if (first) kit.add(TABLE, box(deep - 1.4, 0.05, reach - 0.5, x, TOP, tz));
  lamp(kit, x, s * LAMP_OUT);
  // plates and a cup on them
  for (const looks of SIDES) {
    const at = x - looks * (deep / 2 - 1.05);
    kit.add(LINEN, rod(0.5, 0.08, 'y', at, TOP + 0.03, tz - s * 0.6, 14), lathed([[0.14, TOP + 0.05], [0.2, TOP + 0.1], [0.24, TOP + 0.34], [0.2, TOP + 0.34], [0, TOP + 0.3]], at, tz - s * 0.6, 10));
  }
  // curtains, tied back with a band, and a net for hats and bags on brackets of brass
  const wall = s * (WITHIN - 0.08);
  for (const e of SIDES) {
    const cx = x + e * (wide / 2 + 0.1);
    curtain(kit, look.cloth, cx, e, wall - s * 0.12, s);
    kit.add(BRASS, box(0.95, 0.16, 0.5, cx + e * 0.2, 14.5, wall - s * 0.1));
    kit.add(BRASS, slabUp([[cx - 0.07, 19.5], [cx + 0.07, 19.5], [cx + 0.07, 20], [cx - 0.07, 20]], 0.95, s * (WITHIN - 0.85)), bar([cx, 18.9, s * (WITHIN - 0.05)], [cx, 19.55, s * (WITHIN - 1.6)], 0.14));
  }
  // a short one hangs in folds over the whole width
  const long = wide / 2 + 0.2;
  kit.add(look.cloth, box(2 * long, 0.2, 0.3, x, 19.5, wall), folded([[19.55, -long, long], [18.8, -long, long]], 22, x, wall - s * 0.2));
  kit.add(BRASS, rod(0.08, wide + 0.5, 'x', x, 20, s * (WITHIN - 1.75), 6));
  for (let k = 0; k < 4; k++) kit.add(BRASS, rod(0.05, wide + 0.3, 'x', x, 19.75, s * (WITHIN - 0.35 - k * 0.42), 5));
}

/**
 * Cloth that hangs in folds: at every height from where to where it reaches.
 * It is flat, and only the way in which its corners face goes to and fro, so
 * that the light makes folds of it. It is seen from either side.
 */
function folded(rows: readonly (readonly [y: number, from: number, to: number])[], strips: number, x: number, z: number): THREE.BufferGeometry {
  const [position, normal, index]: [number[], number[], number[]] = [[], [], []];
  for (const e of SIDES) for (const [y, from, to] of rows) for (let i = 0; i <= strips; i++) {
    position.push(x + from + ((to - from) * i) / strips, y, z + e * 0.03);
    normal.push(i % 2 ? 0.78 : -0.78, 0, e * 0.626);
  }
  const wide = strips + 1;
  for (const k of [0, 1]) for (let r = 1; r < rows.length; r++) for (let i = 0; i < strips; i++) {
    const a = (k * rows.length + r - 1) * wide + i;
    const [b, c, d] = [a + 1, a + wide, a + wide + 1];
    index.push(...(k === Number(SIDES[1] > 0) ? [a, c, d, a, d, b] : [a, d, c, a, b, d]));
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(position, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setIndex(index);
  return g;
}

/** One half of a pair of curtains, drawn to the side `e` of its window and gathered by a band, with a braid along its foot. `s` is the side of the coach. */
function curtain(kit: Assembly, cloth: Paint, x: number, e: Side, z: number, s: Side): void {
  const rows = ([[19.5, 1.35, 0.6], [17.9, 1.1, 0.6], [16.2, 0.62, 0.6], [14.5, 0.14, 0.5], [13.5, 0.3, 0.58], [12.6, 0.36, 0.6]] as const).map(([y, inner, outer]) => [y, ...[-e * inner, e * outer].sort((a, b) => a - b)] as [number, number, number]);
  kit.add(cloth, folded(rows, 12, x, z));
  const [, from, to] = rows[rows.length - 1];
  kit.add(BRASS, box(to - from + 0.04, 0.16, 0.1, x + (from + to) / 2, 12.66, z - s * 0.02));
}

/** What the travellers have put up in the nets over the windows: a case, and now and then a smaller one or a round box for a hat beside it. */
function belongings(kit: Assembly, coach: Coach): void {
  const sitters = sittersIn(coach);
  for (const window of coach.saloon) for (const s of SIDES) {
    if (!sitters.some((one) => one.window === window && one.side === s)) continue;
    const x = middle(window);
    const n = Math.abs(Math.round(x * 3) + s);
    const z = s * (WITHIN - 1);
    suitcase(kit, x - 1 + (n % 3) * 0.3, 19.8, z, 3, 1, 1.4, n);
    if (n % 3 === 0) suitcase(kit, x + 2, 19.8, z, 1.8, 0.8, 1.2, n + 2);
    if (n % 3 === 1) {
      const turn = (points: Point[]): THREE.BufferGeometry => lathed(points.map(([r, y]): Point => [r, 19.8 + y]), x + 2.1, z, 20);
      kit.add(LEATHER[(n + 1) % LEATHER.length], turn([[0, 0], [0.66, 0], [0.66, 0.62], [0, 0.62]])).add(LINEN, turn([[0.66, 0.6], [0.72, 0.6], [0.72, 0.8], [0, 0.84]]));
    }
  }
}

/** A suitcase or a trunk that stands on a height, `n` saying which. */
function suitcase(kit: Assembly, x: number, y: number, z: number, long: number, high: number, wide: number, n: number): void {
  kit.add(LEATHER[n % LEATHER.length], box(long, high, wide, x, y + high / 2, z));
  for (const e of SIDES) kit.add(BRASS, box(0.16, high + 0.04, wide + 0.06, x + e * long * 0.32, y + high / 2, z));
}

/** How far from its first wall the chimney of the range is in a kitchen. */
const FLUE = 8.9;
/** Everything stands along the two sides, with the way through the coach in between. */
function kitchen(kit: Assembly, from: number, to: number): void {
  const wall = WITHIN + 0.1;
  // the range, with its doors, a rail in front and pots on it
  const [x0, x1] = [from + 1.2, from + 12.2];
  const x = (x0 + x1) / 2;
  kit.add(IRON, box(x1 - x0, 4.5, wall - 4.7, x, FLOOR + 2.2, (wall + 4.7) / 2), box(x1 - x0 + 0.3, 0.2, wall - 4.5, x, FLOOR + 4.5, (wall + 4.5) / 2));
  for (const [i, d] of [1.6, 4.3, 7, 9.5].entries()) {
    kit.add(IRON, box(2.1, i === 3 ? 1.3 : 2.4, 0.16, x0 + d, i === 3 ? 11 : 10.4, 4.64));
    kit.add(STEEL, box(1, 0.14, 0.24, x0 + d, i === 3 ? 11.2 : 11.1, 4.5));
  }
  kit.add(BRASS, rod(0.1, x1 - x0 - 0.4, 'x', x, 12.05, 4.1, 8));
  for (const d of [-4.6, 0, 4.6]) kit.add(BRASS, box(0.14, 0.14, 0.7, x + d, 12.05, 4.4));
  const top = FLOOR + 4.55;
  for (const [d, z, r, h, hue] of [[1.5, 6.1, 0.85, 1.2, COPPER], [3.6, 7.3, 0.7, 0.8, COPPER], [5.3, 5.8, 1, 0.6, IRON], [6.2, 7.6, 0.6, 1.3, STEEL], [9.6, 6, 0.75, 1, COPPER]] as const) {
    kit.add(hue, lathed([[r, top - 0.05], [r, top + h], [r + 0.06, top + h], [r + 0.06, top + h + 0.08], [0.12, top + h + 0.22], [0.16, top + h + 0.42], [0, top + h + 0.45]], x0 + d, z, 18));
    kit.add(hue, stick([x0 + d - r * 0.9, top + h * 0.8, z - 0.1], [x0 + d - r * 0.9 - 0.9, top + h * 0.9, z - 0.7], 0.08, 6));
  }
  kit.add(IRON, rod(0.55, 24 - top, 'y', from + FLUE, (24 + top) / 2, 6.3, 16));
  // a boiler for hot water beside it, and a hopper of coal
  kit.add(COPPER, lathed([[1.3, FLOOR - 0.05], [1.3, 14.2], [1.1, 14.9], [0.2, 15.2], [0.2, 20.4]], x1 + 2, 6.9, 20));
  kit.add(STEEL, rod(0.12, 1, 'z', x1 + 2, 11, 5.4, 8));
  // a dresser with the sink along the other side, and shelves between the windows
  const out = -(wall + 5) / 2;
  kit.add(ENAMEL, box(to - from - 1.4, 4.3, wall - 5, (from + to) / 2, FLOOR + 2.1, out)).add(STEEL, box(to - from - 1.2, 0.16, wall - 4.8, (from + to) / 2, FLOOR + 4.3, -(wall + 4.8) / 2));
  const count = Math.floor((to - from - 2) / 2.6);
  for (let i = 0; i < count; i++) {
    const dx = from + 1.9 + i * 2.6;
    kit.add(ENAMEL, box(2.3, 3.2, 0.14, dx, FLOOR + 2, -4.95)).add(BRASS, rod(0.14, 0.3, 'z', dx + 0.8, FLOOR + 2.8, -4.8, 8));
  }
  const sink = from + 3.4;
  kit.add(IRON, box(3, 0.04, 2, sink, FLOOR + 4.38, -6.7)).add(STEEL, ...bent(0.16, 0.3, [sink, FLOOR + 4.2, -8.2], [sink, FLOOR + 6, -8.2], [sink, FLOOR + 6, -7], [sink, FLOOR + 5.5, -7]));
  for (const [i, d] of [7.4, 9, 10.6].entries()) for (let k = 0; k < 5 - i; k++) kit.add(LINEN, lathed([[0.3, 0], [0.64, 0.12], [0.64, 0.17], [0, 0.1]].map(([r, y]): Point => [r, FLOOR + 4.36 + k * 0.13 + y]), from + d, -6.8, 16));
  for (const y of [15, 16.9, 18.8]) {
    kit.add(DEAL, box(5, 0.16, 1.5, from + FLUE, y, -(WITHIN - 0.65)));
    for (let k = 0; k < 6; k++) kit.add([COPPER, ENAMEL, LINEN, BRASS][(k + Math.round(y)) % 4], lathed([[0.3, y], [0.33, y + 0.8 + (k % 3) * 0.15], [0.16, y + 1], [0, y + 1.05]], from + FLUE - 2 + k * 0.8, -(WITHIN - 0.75), 12));
  }
}

/** Where the dishes are brought from, with glasses, a large urn for the coffee and a cupboard for ice. */
function pantry(kit: Assembly, from: number, to: number): void {
  const wall = WITHIN + 0.1;
  for (const s of SIDES) {
    const long = to - from - 4.6;
    const x = from + 0.5 + long / 2;
    kit.add(DEAL, box(long, 4.1, wall - 5.4, x, FLOOR + 2, (s * (wall + 5.4)) / 2)).add(LINEN, box(long + 0.1, 0.14, wall - 5.2, x, FLOOR + 4.1, (s * (wall + 5.2)) / 2));
    for (let dx = from + 1.8; dx < from + long; dx += 2.5) kit.add(DEAL, box(2.2, 3, 0.14, dx, FLOOR + 1.9, s * 5.35)).add(BRASS, rod(0.13, 0.3, 'z', dx + 0.7, FLOOR + 2.7, s * 5.22, 8));
    // the cupboard goes up to the ceiling
    kit.add(s > 0 ? ENAMEL : DEAL, box(3.4, CORNICE + 0.6 - FLOOR, wall - 5, to - 2.1, (CORNICE + 0.6 + FLOOR) / 2 - 0.05, (s * (wall + 5)) / 2));
    for (const [y, h] of [[10.6, 4.6], [16.2, 5.4]]) kit.add(s > 0 ? ENAMEL : DEAL, box(2.9, h, 0.14, to - 2.1, y, s * 4.95)).add(BRASS, box(0.18, 0.9, 0.2, to - 3.1, y, s * 4.82));
    const top = FLOOR + 4.16;
    if (s > 0) kit.add(COPPER, lathed([[0.9, top - 0.05], [0.9, top + 0.1], [0.5, top + 0.3], [0.85, top + 0.6], [0.95, top + 2.2], [0.5, top + 2.8], [0.14, top + 2.9], [0.2, top + 3.2], [0, top + 3.25]], from + 2.6, 7, 18)).add(BRASS, rod(0.1, 0.7, 'z', from + 2.6, top + 0.9, 5.9, 8));
    for (let k = 0; k < 8; k++) kit.add(LINEN, lathed([[0.2, top - 0.03], [0.2, top + 0.04], [0.05, top + 0.1], [0.05, top + 0.5], [0.24, top + 0.7], [0.26, top + 1.1], [0, top + 1.05]], from + (s > 0 ? 4.6 : 1.4) + (k % 4) * 0.7, s * (6.3 + Math.floor(k / 4) * 0.8), 12));
  }
}

/** On one side of the way through there is a basin with a mirror, on the other a closet, each behind a wall of its own. */
function washroom(kit: Assembly, from: number, to: number, windows: Window[]): void {
  const x = (from + to) / 2;
  const wall = WITHIN + 0.05;
  for (const s of SIDES) {
    const inner = s * 3.1;
    kit.add(ROOMS[1].wood, pierced([[from, FLOOR - 0.05], [to, FLOOR - 0.05], [to, CORNICE + 2.2], [from, CORNICE + 2.2]], [openingOf([x - 1.6, x + 1.6], FLOOR + 0.3, 18.6).reverse()], 0.13, inner));
    // the door in it is glazed above
    kit.add(ROOMS[1].wood, pierced([[x - 1.62, FLOOR + 0.25], [x + 1.62, FLOOR + 0.25], [x + 1.62, 18.65], [x - 1.62, 18.65]], [openingOf([x - 1.1, x + 1.1], 13.5, 17.9).reverse()], 0.08, inner)).add(BRASS, rod(0.16, 0.5, 'z', x + 1.3, 12.6, inner, 8));
    kit.add(TILES, pierced([[from + 0.1, FLOOR - 0.05], [to - 0.1, FLOOR - 0.05], [to - 0.1, SILL - 0.3], [from + 0.1, SILL - 0.3]], [], 0.08, s * (WITHIN - 0.03)), box(0.3, SILL - 0.3 - FLOOR, 5.3, from + 0.15, (SILL - 0.3 + FLOOR) / 2, s * 5.9));
  }
  const bz = WITHIN - 1.5;
  kit.add(ENAMEL, lathed([[0.5, FLOOR - 0.05], [0.34, FLOOR + 0.5], [0.36, 11.3], [1.3, 12.3], [1.42, 12.75], [1.3, 12.8], [0.5, 12.2], [0, 12.15]], from + 2, bz, 20), box(2.8, 1, 1.2, from + 2, 12.3, WITHIN - 0.5));
  kit.add(BRASS, ...bent(0.16, 0.25, [from + 2, 12.6, WITHIN - 0.5], [from + 2, 13.6, WITHIN - 0.5], [from + 2, 13.6, WITHIN - 1.3], [from + 2, 13.3, WITHIN - 1.3]));
  kit.add(BRASS, box(0.1, 3.8, 2.9, from + 0.1, 16.4, bz)).add(MIRROR, box(0.1, 3.5, 2.6, from + 0.16, 16.4, bz));
  kit.add(LINEN, box(0.16, 1.9, 1.1, from + 0.36, 11.8, bz - 2.1)).add(BRASS, rod(0.08, 1.5, 'z', from + 0.36, 12.8, bz - 2.1, 8), rod(0.07, 0.4, 'x', from + 0.2, 12.8, bz - 2.1, 8));
  kit.add(ENAMEL, lathed([[0.75, FLOOR - 0.05], [0.6, FLOOR + 0.4], [0.7, FLOOR + 1.4], [1.15, FLOOR + 2.2], [1.15, FLOOR + 2.4], [0, FLOOR + 2.4]], from + 2.2, -bz, 18)).add(DEAL, lathed([[0, FLOOR + 2.38], [1.2, FLOOR + 2.38], [1.2, FLOOR + 2.6], [0, FLOOR + 2.65]], from + 2.2, -bz, 18));
  kit.add(ENAMEL, box(1.3, 1.5, 2.2, from + 0.75, 17.6, -bz)).add(STEEL, rod(0.14, 8, 'y', from + 0.6, 13.6, -bz, 8));
  // white gauze hangs in folds over the lower part of the window, and one sees in over it
  for (const [a, b] of windows) for (const s of SIDES) {
    const [x0, x1, top] = [along(a) - 0.25, along(b) + 0.25, SILL + 3.3];
    kit.add(BRASS, rod(0.08, x1 - x0 + 0.2, 'x', (x0 + x1) / 2, top, s * (wall - 0.22), 8));
    for (const e of [x0, x1]) kit.add(BRASS, rod(0.16, 0.5, 'z', e, top, s * (wall - 0.1), 8));
    const folds = Math.round((x1 - x0) / 0.3);
    for (let k = 0; k < folds; k++) kit.add(LINEN, box((x1 - x0) / folds + 0.02, 3.6, 0.1, x0 + ((k + 0.5) * (x1 - x0)) / folds, top - 1.75, s * (wall - 0.22 - (k % 2) * 0.09)));
  }
  hanging(kit, x);
}

/** Racks for coats and for what is too large for the nets. */
function cloakroom(kit: Assembly, from: number, to: number): void {
  const x = (from + to) / 2;
  for (const s of SIDES) {
    const z = s * (WITHIN - 1.5);
    for (const y of [FLOOR + 0.8, FLOOR + 4.3]) kit.add(DEAL, box(to - from, 0.2, 3.4, x, y, z));
    for (const [i, d] of [1.6, 4.4, 7.2].entries()) {
      suitcase(kit, from + d, FLOOR + 0.9, z, 2.5, 2 + (i % 2) * 0.7, 2.4, i + (s > 0 ? 1 : 3));
      if (d < to - from - 3) suitcase(kit, from + d + 0.6, FLOOR + 4.4, z + s * 0.3, 2, 1.2, 1.5, i * 2 + (s > 0 ? 0 : 1));
    }
  }
  hanging(kit, x);
}

/** Trunks, cases and crates in heaps along the walls, lower where there is a door. */
function luggage(kit: Assembly, from: number, to: number, seed: number): void {
  for (const s of SIDES) {
    let x = from + 0.6;
    for (let n = seed + (s > 0 ? 0 : 4); ; n++) {
      const long = 2.6 + ((n * 5) % 4) * 0.55;
      if (x + long > to - 0.5) break;
      const isDoor = [36, LONG - 36].some((door) => Math.abs(along(door) - x - long / 2) < 5.6);
      let y = FLOOR;
      for (let k = 0; !isDoor && k < 3; k++) {
        const [high, wide] = [1.5 + ((n + k * 3) % 3) * 0.6, 3.4 - ((n * 2 + k) % 3) * 0.5];
        if (k && (n + k) % 4 === 0) break;
        const less = k * 0.25;
        if ((n * 3 + k) % 5 === 0) {
          const z = s * (WITHIN - wide / 2 - 0.1);
          kit.add(DEAL, box(long - less, high, wide, x + long / 2, y + high / 2, z));
          for (const e of [0.12, 0.5, 0.88]) kit.add(DEAL, box(long - less + 0.12, 0.3, wide + 0.12, x + long / 2, y + high * e, z));
        } else suitcase(kit, x + long / 2, y, s * (WITHIN - wide / 2 - 0.1), long - less, high, wide, n + k * 2);
        y += high;
      }
      x += long + 0.25;
    }
  }
  hanging(kit, (from + to) / 2);
}

/** Where the guard of the train has a desk, pigeonholes, and steps up to the seat under the roof. */
function office(kit: Assembly, from: number, to: number): void {
  kit.add(DEAL, box(6, 0.24, 3.2, from + 3.6, 12.4, WITHIN - 1.5), box(0.24, 4.6, 3, from + 1, 10.1, WITHIN - 1.5), box(2, 4.6, 3, from + 5.5, 10.1, WITHIN - 1.5));
  kit.add(LINEN, box(1.4, 0.05, 1, from + 3, 12.54, WITHIN - 1.6)).add(BRASS, lathed([[0.4, 12.5], [0.1, 12.6], [0.08, 13.6], [0.6, 13.7], [0.3, 14.3], [0, 14.35]], from + 4.9, WITHIN - 1.2, 14));
  kit.add(TABLE, lathed([[0.8, FLOOR - 0.05], [0.2, FLOOR + 0.2], [0.2, 10.5], [0.95, 10.6], [0.95, 10.85], [0, 10.85]], from + 3.4, 4.1, 16));
  for (let y = 12; y <= 18; y += 1) kit.add(DEAL, box(0.9, 0.12, 4.4, from + 0.55, y, -(WITHIN - 2.2)));
  for (let k = 0; k <= 4; k++) kit.add(DEAL, box(0.9, 6.2, 0.12, from + 0.55, 15, -(WITHIN - 0.1 - k * 1.1)));
  const x = CUPOLA;
  kit.add(DEAL, box(4.4, 0.24, 4, x, 16.4, -2), ...[-2, 2].flatMap((d) => [-3.8, -0.2].map((z) => box(0.24, 8.7, 0.24, x + d, 12.1, z))), ...[9.6, 11.3, 13, 14.7].map((y) => box(0.8, 0.14, 3.6, x + 2.1, y, -2)));
  kit.add(LEATHER[0], box(2, 0.5, 2.2, x - 0.4, 18.1, -2)).add(DEAL, box(1.6, 1.7, 1.8, x - 0.4, 17.2, -2));
  hanging(kit, (from + to) / 2);
}

/** The way in behind the doors, with a seat that folds down and a hand brake. */
function entrance(kit: Assembly, e: Side): void {
  const x = e * (LONG / 2 - 2.75);
  hanging(kit, x);
  for (const s of SIDES) {
    kit.add(BULB, lathed([[0, 19.78], [0.2, 19.84], [0.32, 20.02], [0.32, 20.26]], x, s * (SLIM + 0.25), 14));
    // rails across the window of the door, and a mat in front of it
    for (const y of [LOW + 0.9, LOW + 1.5]) kit.add(BRASS, rod(0.07, 2.3, 'x', x, y, s * (HALL + 0.16), 6));
    kit.add(IRON, box(2.6, 0.08, 1.5, x, FLOOR + 0.02, s * (HALL - 1)));
  }
  const wall = e * (LONG / 2 - 0.38);
  // the end of the coach is panelled on the inside, with a door to the next one
  kit.add(ROOMS[1].wood, box(0.16, CORNICE + 2.4 - FLOOR, 2 * HALL + 0.2, wall, (CORNICE + 2.3 + FLOOR) / 2, 0), box(0.14, 11.4, 4.2, wall - e * 0.1, FLOOR + 5.7, 0));
  kit.add(MIRROR, box(0.1, 5.4, 2.8, wall - e * 0.16, 15.6, 0)).add(BRASS, rod(0.14, 0.4, 'x', wall - e * 0.3, 11.9, 1.6, 8));
  kit.add(ROOMS[1].wood, box(0.24, 1.8, 2, wall - e * 0.1, 12, 5.6)).add(IRON, stick([wall, 13.2, -5.6], [wall - e * 0.9, 13.2, -5.6], 0.14, 8), rod(1, 0.14, 'x', wall - e * 0.85, 13.2, -5.6, 22));
}

function furnish(kit: Assembly, coach: Coach): void {
  const look = ROOMS[coach.class];
  const van = isVan(coach);
  const [near, far] = [LONG / 2 - NOOK, LONG / 2 - 0.35];
  const floorOf: Partial<Record<Kind, typeof look.floor>> = { kitchen: paint('#8d5347', 'bare'), pantry: paint('#8d5347', 'bare'), wash: paint('#b9b6a8', 'bare'), luggage: paint('#7d6545', 'bare'), office: paint('#7d6545', 'bare') };
  const woodOf: Partial<Record<Kind, typeof look.wood>> = { kitchen: TILES, pantry: TILES, luggage: paint('#b39a6c', 'bare'), office: paint('#b39a6c', 'bare') };
  const rooms = roomsOf(coach);
  kit.add(look.floor, box(2 * near, 0.3, 2 * WITHIN + 0.2, 0, FLOOR - 0.17, 0));
  for (const e of SIDES) kit.add(look.floor, box(far - near + 0.1, 0.3, 2 * HALL + 0.2, e * ((far + near) / 2 - 0.05), FLOOR - 0.17, 0));
  for (const { kind, from, to } of rooms) if (floorOf[kind]) kit.add(floorOf[kind], box(to - from, 0.1, 2 * WITHIN, (from + to) / 2, FLOOR - 0.04, 0));
  // the ceiling is a flat vault, a little lower over the entrances
  const vault = (x0: number, x1: number, half: number, rise: number): void => {
    const line = Array.from({ length: 13 }, (_, i): Point => {
      const z = half * Math.cos((Math.PI * i) / 12);
      return [z, CORNICE + rise * Math.sqrt(Math.max(1 - (z / half) ** 2, 0)) ** 0.8];
    });
    for (let i = 1; i < line.length; i++) {
      const [[z0, y0], [z1, y1]] = [line[i - 1], line[i]];
      kit.add(CEILING, box(x1 - x0, 0.16, Math.hypot(z1 - z0, y1 - y0) + 0.05).rotateX(-Math.atan2(y1 - y0, z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
    }
  };
  vault(-near, near, WITHIN, 2.6);
  for (const e of SIDES) vault(...(e > 0 ? [near - 0.1, far] : [-far, 0.1 - near]) as [number, number], HALL, 2.6);
  for (const s of SIDES) {
    // the walls with their openings, seen from inside and in the depth of the windows, each room's in its own colour
    for (const [i, { kind, from, to }] of rooms.entries()) {
      const [x0, x1] = [i ? from : -near, i < rooms.length - 1 ? to : near];
      const holes = [...coach.saloon, ...coach.small].filter(([a, b]) => along(a) > x0 && along(b) < x1).map(([a, b]) => openingOf([along(a), along(b)]).reverse());
      kit.add(woodOf[kind] ?? look.wood, pierced([[x0, FLOOR - 0.1], [x1, FLOOR - 0.1], [x1, CORNICE + 0.2], [x0, CORNICE + 0.2]], holes, 0.18, s * (WITHIN + 0.2)));
      if (kind === 'saloon') kit.add(look.wood, box(x1 - x0, 0.25, 0.4, (x0 + x1) / 2, CORNICE, s * (WITHIN - 0.05)));
    }
    for (const e of SIDES) {
      const [x0, x1] = e > 0 ? [near - 0.2, far] : [-far, 0.2 - near];
      const hole = paneOf(atBoth(PANE)[e > 0 ? 1 : 0].map(along) as unknown as Window).reverse();
      kit.add(look.wood, pierced([[x0, FLOOR - 0.1], [x1, FLOOR - 0.1], [x1, CORNICE + 0.2], [x0, CORNICE + 0.2]], [hole], 0.16, s * (HALL + 0.2)));
      // where it gets wider there is a strip across
      kit.add(look.wood, box(0.2, CORNICE + 0.2 - FLOOR, 1, e * near, (CORNICE + 0.2 + FLOOR) / 2, s * (HALL + 0.55)));
    }
  }
  for (const x of [rooms[0].from, ...rooms.map(({ to }) => to)]) {
    // there is a door in each wall where the way through is, and it has glass in it
    const way = rooms.some(({ kind, from, to }) => kind === 'saloon' && (from === x || to === x)) ? aisleOf(coach) : 0;
    const wall: Point[] = [[-WITHIN - 0.05, FLOOR - 0.05], [WITHIN + 0.05, FLOOR - 0.05], [WITHIN + 0.05, CORNICE], [4.5, CORNICE + 2.1], [-4.5, CORNICE + 2.1], [-WITHIN - 0.05, CORNICE]];
    kit.add(look.wood, pierced(wall, [openingOf([-1.5 - way, 1.5 - way], 12.5, 18.3).reverse()], 0.15).rotateY(Math.PI / 2).translate(x, 0, 0));
    for (const e of SIDES) for (const z of [-1.95, 1.95]) kit.add(look.wood, box(0.12, 11.6, 0.2, x + e * 0.18, FLOOR + 5.8, way + z));
    for (const e of SIDES) kit.add(BRASS, rod(0.14, 0.4, 'x', x + e * 0.3, 11.9, way + 1.6, 8));
    for (const y of [FLOOR + 0.5, 19.2]) kit.add(BRASS, box(0.42, 0.12, 2 * WITHIN - 0.4, x, y, 0));
  }
  rooms.forEach(({ kind, from, to }, i) => {
    const windows = coach.small.filter(([a, b]) => along(a) > from && along(b) < to);
    if (kind === 'wash') washroom(kit, from, to, windows);
    else if (kind === 'cloaks') cloakroom(kit, from, to);
    else if (kind === 'luggage') luggage(kit, from, to, i * 3 + 1);
    else if (kind === 'office') office(kit, from, to);
    else if (kind !== 'saloon') {
      (kind === 'kitchen' ? kitchen : pantry)(kit, from, to);
      hanging(kit, (from + to) / 2);
    }
    // where things are kept there is a grille in the window: upright bars, and one across them
    if (kind === 'wash' || kind === 'saloon' || (van && kind === 'office')) return;
    for (const [a, b] of windows) for (const s of SIDES) {
      const z = s * (WITHIN + 0.28);
      const count = Math.round((b - a) / 0.58);
      for (let k = 1; k < count; k++) kit.add(STEEL, rod(0.06, HEAD - SILL + 0.1, 'y', along(a + ((b - a) * k) / count), (HEAD + SILL) / 2, z, 6));
      kit.add(STEEL, rod(0.07, b - a + 0.1, 'x', along((a + b) / 2), (HEAD + SILL) / 2, z, 6));
    }
  });
  for (const e of SIDES) entrance(kit, e);
  for (const window of coach.saloon) {
    for (const s of SIDES) table(kit, coach, window, s);
    hanging(kit, middle(window));
  }
}

/** Those who travel in it, and those who look after them. */
function board(kit: Assembly, coach: Coach): void {
  belongings(kit, coach);
  for (const { window, side: s, looks, by, who } of sittersIn(coach)) person(kit, who, [chairAt(coach, window, looks) + looks * 0.2, 10.7, outOf(coach, s) + by], looks > 0 ? 0 : Math.PI, 10.7 - FLOOR);
  for (const { kind, from, to } of roomsOf(coach)) {
    if (kind === 'kitchen') person(kit, CREW.cook, [from + 6.5, FLOOR, 3], -Math.PI / 2, null);
    // the waiter has come out of the pantry, and stands in the aisle with the tray at the first table
    if (kind === 'pantry') {
      const first = coach.saloon.filter(([a]) => along(a) > to).sort((a, b) => a[0] - b[0])[0];
      if (first) person(kit, CREW.waiter, [middle(first), FLOOR, aisleOf(coach)], Math.PI / 2, null);
    }
    if (kind === 'office') person(kit, CREW.guard, [from + 3.4, 10.85, 4.3], -Math.PI / 2, 10.85 - FLOOR);
  }
}

// ---------------------------------------------------------------------------
// The vehicles

export function coachOf(kind: string, livery: Livery): Car {
  const coach = COACHES[kind];
  const car = new Car();
  shell(car, livery, coach);
  names(car, coach);
  roofing(car, coach);
  underneath(car);
  for (const e of SIDES) {
    endOf(car, e);
    doors(car, e);
  }
  for (const s of SIDES) {
    const pane = ([a, b]: Window, y0: number, y1: number, z: number): void => void car.lens('glass', box(b - a, y1 - y0, 0.04, middle([a, b]), (y0 + y1) / 2, s * z));
    for (const window of [...coach.saloon, ...coach.small]) pane(window, SILL, HEAD, SHAPE.half - 0.15);
    for (const window of atBoth(PANE)) pane(window, LOW, HIGH, SLIM - 0.12);
  }
  car.room(kind, (kit) => furnish(kit, coach)).folk((kit) => board(kit, coach), kind);
  // the last one of a train carries its lanterns, which are red behind
  car.lanterns(lanterns);
  for (const s of SIDES) car.lens('rear-tail', rod(0.37, 0.05, 'x', -(LONG / 2 - 0.55) - 0.71, 18.95, s * (SHAPE.half + 0.35), 18), true);
  return car;
}

/** Görlitz bogies: a deep frame of riveted plate, a spring of leaves under each axle box that hangs from a coil at either end, and long springs in the middle that carry the coach. */
function goerlitz(kit: Assembly): void {
  const half = 11.25;
  for (const s of SIDES) {
    const z = s * 6.5;
    const plate: Point[] = [[-15.6, 4.6], [-14.9, 3.9], [-13, 3.9], [-12.9, 5], [-9.6, 5], [-8.4, 2.7], [8.4, 2.7], [9.6, 5], [12.9, 5], [13, 3.9], [14.9, 3.9], [15.6, 4.6], [15.6, 5.9], [-15.6, 5.9]];
    kit.add(BLACK, pierced(plate, [oval(-4.6, 4.1, 1.9, 0.75, 16).reverse(), oval(4.6, 4.1, 1.9, 0.75, 16).reverse()], 0.25, z));
    kit.add(BLACK, box(31.2, 0.22, 1.1, 0, 5.9, z), box(16.8, 0.22, 1, 0, 2.7, z));
    // rivets along both edges
    kit.dear(0.5, () => {
      for (let x = -15; x <= 15; x += 0.75) kit.add(BLACK, rod(0.09, 0.12, 'z', x, 5.5, s * 6.8, 6));
      for (let x = -7.5; x <= 7.5; x += 0.75) kit.add(BLACK, rod(0.09, 0.12, 'z', x, 3.05, s * 6.8, 6));
    });
    for (const x of [-half, half]) {
      // the axle box slides between two cheeks, and has a round lid with a ring of bolts
      for (const e of SIDES) kit.add(BLACK, box(0.35, 4, 1, x + e * 1.35, 3.9, s * 6.75));
      kit.add(BLACK, box(2.4, 2.2, 1.7, x, 3.125, s * 6.8), rod(0.95, 0.24, 'z', x, 3.125, s * 7.72, 18), rod(0.55, 0.2, 'z', x, 3.125, s * 7.9, 14));
      for (let k = 0; k < 6; k++) kit.add(BLACK, rod(0.1, 0.14, 'z', x + 0.76 * Math.cos((k * Math.PI) / 3), 3.125 + 0.76 * Math.sin((k * Math.PI) / 3), s * 7.88, 6));
      kit.add(BLACK, box(0.7, 1.1, 1, x, 1.7, s * 7));
      for (let k = 0; k < 5; k++) kit.add(BLACK, box(8.6 - k * 1.6, 0.17, 0.8, x, 2 - k * 0.165, s * 7));
      for (const e of SIDES) {
        // the coil stands between a plate on the frame and one on the rod that the end of the spring hangs from
        const cx = x + e * 3.8;
        kit.add(BLACK, rod(0.15, 3.9, 'y', cx, 3.85, s * 7, 8), box(1.3, 0.2, 1.3, cx, 4.75, s * 6.95), box(1.1, 0.2, 1.1, cx, 2.85, s * 7), rod(0.3, 0.34, 'y', cx, 1.9, s * 7, 8), rod(0.36, 1.8, 'y', cx, 3.8, s * 7, 10), box(1.3, 0.8, 0.3, cx, 5.2, s * 6.65));
        for (let k = 0; k < 5; k++) kit.add(BLACK, rod(0.56, 0.2, 'y', cx, 3.05 + k * 0.38, s * 7, 14));
        // a brake block on either side of each wheel, on a hanger from the frame
        const bx = x + e * 3.5;
        kit.add(BLACK, box(0.5, 1.9, 0.8, bx, 3.1, s * 5), box(0.24, 3.2, 0.3, bx + e * 0.3, 4.3, s * 5));
      }
    }
    // the cradle rests on a pair of long springs, which hang from the frame at their ends
    for (const d of [0, 0.95]) {
      const out = s * (7.15 + d);
      for (let k = 0; k < 6; k++) kit.add(BLACK, box(12.4 - k * 1.7, 0.16, 0.8, 0, 2.05 - k * 0.155, out));
      kit.add(BLACK, box(0.9, 1.3, 1, 0, 1.75, out));
    }
    for (const e of SIDES) kit.add(BLACK, box(0.3, 3.1, 0.3, e * 6, 3.3, s * 7.6), box(0.8, 0.3, 1.9, e * 6, 2.05, s * 7.6), box(0.7, 0.5, 1.1, e * 6, 4.7, s * 7.1));
    kit.add(BLACK, box(3.4, 0.9, 1.9, 0, 2.5, s * 7.5), box(3, 1.2, 1.5, 0, 4.7, s * 7.1));
  }
  // what goes across: the cradle with the pivot, the ends of the frame, the plank between the springs, and the beams of the brake
  kit.add(BLACK, box(3.6, 1.4, 14.4, 0, 4.5, 0), rod(1.3, 1.6, 'y', 0, 5.6, 0, 18), box(0.6, 1.3, 13, 15.3, 5.2, 0), box(0.6, 1.3, 13, -15.3, 5.2, 0));
  for (const x of [-half, half]) for (const e of SIDES) kit.add(BLACK, box(0.5, 0.4, 13, x + e * 3.9, 5.5, 0), box(0.35, 0.35, 10, x + e * 3.75, 2.75, 0));
  for (const z of [-2.1, 2.1]) kit.add(BLACK, rod(0.13, 30.4, 'x', 0, 5.3, z, 8));
}
export const GOERLITZ: BogieStyle = { base: 22.5, wheel: 3.125, frame: 'none', wheels: ['#9a948a', '#48464a', '#48464a'], own: goerlitz };
