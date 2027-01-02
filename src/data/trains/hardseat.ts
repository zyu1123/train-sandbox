/**
 * The hard seat coach of class 25G. What is behind its windows is made
 * (scene/trains/china/insides.ts), and where the computer has enough to do it
 * is there but in the eye (`inkSeats` in scene/drawing/seats.ts). Both go by
 * these measures. Distances are from the end that leads.
 */
export const HARD_SEAT = {
  /** The coach, the saloon in it, and how long the piece of it is that belongs to one window. */
  long: 159.4,
  from: 17.02,
  pitch: 10.16,
  bays: 12,
  floor: 7.7,
  ceiling: 22.3,
  /** Half the width inside. */
  within: 9.25,
  /** The cushions: how high, and how far they come out from the middle of the backs. */
  cushion: 10.5,
  deep: 3.3,
  /** Upper edge of the backs, and half of how thick two of them are. */
  back: 15.1,
  thick: 0.42,
  /** Where the seats for three and for two end at the aisle. */
  three: -0.3,
  two: 2.9,
  table: 12.35,
  rack: 19.45,
  /** How far off the middle the tubes are. */
  tube: 2.6,
} as const;

/** Whether somebody sits there, in the one coach as in the other: the bay, which of its two benches, and the place on that, counted from the side with three. */
export const isTaken = (bay: number, bench: number, place: number): boolean => (bay * 3 + bench * 5 + place * 2 + bay * place) % 7 < 2;
/** The places across the coach. */
export const PLACES = [-7.75, -4.75, -1.75, 4.45, 7.65] as const;
/** What they wear, by a number that comes from where they sit. */
export const COATS = ['#a8443c', '#3d5a80', '#5b6b4a', '#c9b48a', '#3a3d44', '#7a5575', '#d8d4c8'] as const;
export const coatAt = (bay: number, bench: number, place: number): number => (bay * 3 + bench * 2 + place * 5) % COATS.length;
