import type { Patch, SceneryDef } from './catalogue';

/**
 * Platforms, and how they are made to measure. An island is as wide as there
 * is room for between the two tracks that it lies between, and beside a line
 * on a viaduct any platform is as high as that, on columns of its own. The
 * name of a kind says so: `island~31.9^55` is 31.9 mm wide, and lies beside a
 * line 55 mm up.
 */

/**
 * A platform edge is 11.8 mm from the centre line. That leaves a commuter car a
 * gap of 2.5 mm and a Shinkansen car one of 1.2 mm. Near a curve the long cars
 * swing wide: keep 70 mm of straight track between a platform and a curve of
 * 541 mm, and 90 mm before a tighter one.
 */
export const PLATFORM_GAP = 11.8;
/** Height of a platform above the table: 1.1 m above the rail head. */
export const PLATFORM_TOP = 12.7;
/** One of boards is lower: whoever gets out there takes a step down. */
export const BOARDS_TOP = 10.7;

/** Half the length of a platform, and half the width of one that has trains on one side only. */
export const [HALF_LENGTH, HALF_WIDTH] = [70, 11];
const [LONG, WIDE] = [HALF_LENGTH, HALF_WIDTH];
/** How wide an island can be. The usual one fits between two tracks with room for a third. */
const [NARROWEST, USUAL, WIDEST] = [24, 50.4, 92];
/** How high a line on a viaduct may lie for a platform beside it: there has to be room under that for the arms that carry it. */
const DECKS = [20, 165] as const;
export const isDeck = (level: number): boolean => level >= DECKS[0] && level <= DECKS[1];

const PLATFORM = {
  sort: 'platform',
  footprint: { shape: 'rect', w: 2 * LONG, d: 2 * WIDE },
  height: 37,
  trackside: { offset: PLATFORM_GAP + WIDE, straightOnly: true, step: LONG },
  clearance: PLATFORM_GAP - 0.2,
  top: PLATFORM_TOP,
} as const;
const ISLAND = { ...PLATFORM, island: true, footprint: { ...PLATFORM.footprint, d: USUAL }, trackside: { ...PLATFORM.trackside, offset: PLATFORM_GAP + USUAL / 2 } } as const;
/** The last of a row is half as long as the others. */
const END = { ...PLATFORM.footprint, w: LONG };
/** That of boards has its hut behind it. */
const HALT = 30;

export const PLATFORMS: readonly SceneryDef[] = [
  { id: 'platform', ...PLATFORM, rises: true },
  { id: 'platform-roof', ...PLATFORM, rises: true },
  { id: 'platform-stairs', ...PLATFORM, rises: true },
  { id: 'platform-doors', ...PLATFORM, height: 38, rises: true },
  { id: 'platform-end', ...PLATFORM, footprint: END, height: 24, rises: true, last: true },
  { id: 'platform-wood', ...PLATFORM, footprint: { ...PLATFORM.footprint, d: HALT }, height: 31, trackside: { ...PLATFORM.trackside, offset: PLATFORM_GAP + HALT / 2 }, top: BOARDS_TOP },
  { id: 'island', ...ISLAND, rises: true },
  { id: 'island-roof', ...ISLAND, height: 39, rises: true },
  { id: 'island-stairs', ...ISLAND, height: 39, rises: true },
  { id: 'island-doors', ...ISLAND, height: 38, rises: true },
  { id: 'island-end', ...ISLAND, footprint: { ...END, d: USUAL }, height: 24, rises: true, last: true },
];

// ---------------------------------------------------------------------------
// To measure

const MADE = /^([a-z-]+?)(?:~(\d{2}(?:\.\d)?))?(?:\^(\d{2,3}(?:\.\d)?))?(-cn)?$/;

/** What the name of a kind says: which of those in the box it is, how wide it is if not as wide as usual, and how high the line lies that it is beside. */
export interface Measures {
  plain: string;
  wide?: number;
  level: number;
}

export function measuresOf(kind: string): Measures {
  const [, base, wide, level, country = ''] = MADE.exec(kind) ?? [];
  if (!base || (!wide && !level)) return { plain: kind, level: 0 };
  return { plain: base + country, wide: wide ? Number(wide) : undefined, level: Number(level ?? 0) };
}

/** The kind in the box that something is of, whatever its size. */
export const plainKind = (kind: string): string => measuresOf(kind).plain;

/** The name of a kind in the box, made so wide, and for a line so high. */
export function toMeasure(plain: string, { wide = USUAL, level = 0 }: Partial<Measures>): string {
  const [, base = plain, , , country = ''] = MADE.exec(plain) ?? [];
  const size = [wide === USUAL ? '' : `~${+wide.toFixed(1)}`, level ? `^${+level.toFixed(1)}` : ''].join('');
  return size ? `${base}${size}${country}` : plain;
}

/** How wide an island is that lies between two tracks so far apart. Null if it would be too narrow to walk on, or as wide as a square. */
export function widthBetween(apart: number): number | null {
  const wide = Math.round((apart - 2 * PLATFORM_GAP) * 10) / 10;
  return wide >= NARROWEST && wide <= WIDEST ? wide : null;
}

/** So far below the floor of a raised platform there is nothing but its columns. */
const FLOOR = 11;
/** How large the foot of a column is, along the platform and across it. */
const FOOT = [8, 7] as const;
/** From the middle of a platform to the row of its columns: those of one beside a line stand behind its deck, however wide that is. */
export const rowOf = (island: boolean): number => (island ? 0 : -6);
/** Where the stairs come down to the ground, from the end of a raised platform on, and how wide they are with their walls. */
export const FLIGHT = { from: -62, to: 50 } as const;
export const flightWidth = (wide: number, island: boolean): number => (island ? Math.min(16, wide - 15) : 7.8);
/** Where the columns stand along a platform so long: clear of the stairs, if there are any. */
export const columnsOf = (plain: string, long: number): readonly number[] => (plain.includes('stairs') ? [-66, 62] : long > LONG ? [-LONG / 2, LONG / 2] : [0]);

/** What a raised platform takes of the ground under it. */
function feetOf(plain: string, long: number, wide: number, island: boolean): Patch[] {
  const y = rowOf(island);
  const columns = columnsOf(plain, long).map((x) => ({ x, y, w: FOOT[0], d: FOOT[1] }));
  if (!plain.includes('stairs')) return columns;
  return [...columns, { x: (FLIGHT.from + FLIGHT.to) / 2, y, w: FLIGHT.to - FLIGHT.from, d: flightWidth(wide, island) }];
}

/** One of those in the box made to measure, or null if there can be none like that. */
export function madeToMeasure(kind: string, inBox: (plain: string) => SceneryDef | undefined): SceneryDef | null {
  const { plain, wide, level } = measuresOf(kind);
  const def = plain === kind ? undefined : inBox(plain);
  if (!def || def.footprint.shape !== 'rect' || !def.trackside || def.sort !== 'platform') return null;
  if (wide !== undefined && (!def.island || wide < NARROWEST || wide > WIDEST)) return null;
  if (level && (!def.rises || !isDeck(level))) return null;
  const { w } = def.footprint;
  const d = wide ?? def.footprint.d;
  return {
    ...def,
    id: kind,
    footprint: { shape: 'rect', w, d },
    trackside: { ...def.trackside, offset: PLATFORM_GAP + d / 2 },
    ...(level && {
      level,
      height: def.height + level,
      top: (def.top ?? 0) + level,
      feet: { under: level + PLATFORM_TOP - FLOOR, on: feetOf(plain, w, d, !!def.island) },
    }),
  };
}
