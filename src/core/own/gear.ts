import { type Bounds, type Soup, boundsOf, pieces, places } from './soup';

/**
 * Most trains that somebody brings along are one lump from the roof to the
 * wheels. In a curve the trucks of a real one turn under it. So this looks for
 * wheels, that is for round things on the rails, sees which of them belong
 * together, and takes whatever is around them for the truck.
 */

export interface Truck {
  /** Where its pivot is, ahead of the middle of the vehicle, and how far ahead of that its axles are. */
  at: number;
  axles: number[];
  /** The radius of its wheels. */
  wheel: number;
  /** The faces that belong to it, but for its wheels. */
  frame: Uint32Array;
  /** Those of one pair of its wheels, and how far ahead of the middle of the vehicle that is. Null if they are not to be had by themselves: then they are among the others. */
  pair: { at: number; faces: Uint32Array } | null;
}

/** What touches the rails comes down to so many millimetres above them. */
const LOW = 0.9;
/** How large a wheel may be from one side to the other: from those of a low-floor wagon to those of a steam engine. */
const [SMALLEST, LARGEST] = [3.2, 15];
/** Wheels on one axle are not further apart along the track than this. */
const SAME = 1.3;
/** A truck in one lump, with its wheels, is so long. */
const [SHORT, LONG] = [9, 50];
/** How far a truck may reach beyond its outer axles, and above its wheels. */
const [BEYOND, ABOVE] = [6.5, 4.6];
/** The next truck begins where it is this much further to the next axle than between the nearest two. */
const FURTHER = 1.35;
/** No truck has more axles than that, or it is an engine with rods from wheel to wheel. */
const MOST = 3;

interface Piece extends Bounds {
  faces: Uint32Array;
}

/** Places along the track, those that are close to each other as one. */
function gathered(spots: readonly number[], near: number): number[] {
  const groups: number[][] = [];
  for (const spot of [...spots].sort((a, b) => a - b)) {
    const last = groups[groups.length - 1];
    if (last && spot - last[last.length - 1] < near) last.push(spot);
    else groups.push([spot]);
  }
  return groups.map((group) => (group[0] + group[group.length - 1]) / 2);
}

const middle = ({ min, max }: Bounds): number => (min[0] + max[0]) / 2;
/** How high the middle of something is above the rails. */
const axis = ({ min, max }: Bounds): number => (min[1] + max[1]) / 2;

const isWheel = ({ min, max }: Bounds): boolean => {
  const [long, high] = [max[0] - min[0], max[1]];
  return high >= SMALLEST && high <= LARGEST && Math.abs(long - high) < 0.22 * high;
};

/** Where a lump with several wheels in it stands on the rails. */
function feetOf({ position, order }: Soup, { faces }: Piece): number[] {
  const spots: number[] = [];
  for (const face of faces) for (let k = 0; k < 3; k++) if (position[3 * order[3 * face + k] + 1] < LOW / 3) spots.push(position[3 * order[3 * face + k]]);
  return gathered(spots, 3);
}

const flat = (lists: readonly Uint32Array[]): Uint32Array => {
  const all = new Uint32Array(lists.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const list of lists) {
    all.set(list, at);
    at += list.length;
  }
  return all;
};

/** No wheel touches the rails along so many millimetres, and none does so near to an end of a vehicle, as a part of its length: a plough may. */
const [FLAT, END] = [8, 0.06];
/** What stands on its lower edge along so much of its length has nothing hanging under its floor. */
const STANDING = 0.45;
/** Is it only the shell of a vehicle, without anything to roll on, as many of them are printed? It may be `bare`, or have boxes under its floor. It has to be on the rails already. */
export function shellOf(soup: Soup): 'bare' | 'boxes' | null {
  const { position, order } = soup;
  const { min, max } = boundsOf(soup);
  const down = new Uint8Array(Math.ceil(max[0] - min[0]) + 1);
  for (let i = 0; i < order.length; i += 3) {
    const low = [order[i], order[i + 1], order[i + 2]].filter((corner) => position[3 * corner + 1] < min[1] + LOW).map((corner) => position[3 * corner] - min[0]);
    if (low.length > 1) down.fill(1, Math.floor(Math.min(...low)), Math.ceil(Math.max(...low)) + 1);
  }
  let [run, longest, sum] = [0, 0, 0];
  /** Is there anything on the rails in front of its middle, and behind it? */
  const stands = [false, false];
  down.forEach((one, x) => {
    run = one ? run + 1 : 0;
    longest = Math.max(longest, run);
    sum += one;
    const at = x / down.length;
    if (one && at > END && at < 1 - END) stands[at < 0.5 ? 0 : 1] = true;
  });
  if (longest < FLAT && stands[0] && stands[1]) return null;
  return sum > STANDING * down.length ? 'bare' : 'boxes';
}

/** A vehicle taken apart: its trucks, the front one first, and the faces of all the rest. */
export interface Apart {
  trucks: Truck[];
  body: Uint32Array;
}

/** Takes a vehicle apart that stands on the rails with its middle at nought. It has no trucks if nobody can tell them from the rest. */
export function apart(soup: Soup): Apart {
  const all = pieces(soup, places(soup, 0.01)).map((faces): Piece => ({ faces, ...boundsOf(soup, faces) }));
  const whole = { trucks: [], body: Uint32Array.from({ length: soup.order.length / 3 }, (_, face) => face) };
  const low = all.filter(({ min }) => min[1] < LOW);
  const wheels = low.filter(isWheel);
  const lumps = low.filter((piece) => !wheels.includes(piece) && piece.max[0] - piece.min[0] >= SHORT && piece.max[0] - piece.min[0] <= LONG && piece.max[1] < LARGEST);
  const axles = gathered([...wheels.map(middle), ...lumps.flatMap((lump) => feetOf(soup, lump))], SAME).reverse();
  if (axles.length < 3) return whole;

  const gaps = axles.slice(1).map((x, i) => axles[i] - x);
  const next = Math.max(FURTHER * Math.min(...gaps), 12);
  const groups = [[axles[0]]];
  gaps.forEach((gap, i) => (gap > next ? groups.push([axles[i + 1]]) : groups[groups.length - 1].push(axles[i + 1])));
  if (groups.length < 2 || groups.some(({ length }) => length > MOST)) return whole;

  const taken = new Set<Piece>();
  const trucks = groups.map((group): Truck => {
    const [front, rear] = [group[0], group[group.length - 1]];
    const at = (front + rear) / 2;
    const own = wheels.filter((wheel) => group.some((x) => Math.abs(middle(wheel) - x) < SAME));
    const wheel = own.length ? own.reduce((sum, piece) => sum + axis(piece), 0) / own.length : 2.9;
    const theirs = all.filter((piece) => piece.min[0] > rear - BEYOND && piece.max[0] < front + BEYOND && piece.max[1] < 2 * wheel + ABOVE && piece.min[1] < 2 * wheel);
    for (const piece of theirs) taken.add(piece);

    // what is round about an axle turns with it, but for the boxes at its ends, which are beside the wheels
    const side = Math.max(...own.map(({ min, max }) => Math.max(max[2], -min[2])));
    const sets = group.map((x) =>
      theirs.filter((piece) => {
        const [long, high] = [piece.max[0] - piece.min[0], piece.max[1] - piece.min[1]];
        const isRound = Math.abs(long - high) < 0.22 * high && Math.abs(middle(piece) - x) < 0.3 && Math.abs(axis(piece) - wheel) < 0.12 * wheel;
        return isRound && piece.max[2] < side + 0.3 && piece.min[2] > -side - 0.3;
      }),
    );
    // one pair of wheels does for all of them if every axle has its own, and they are alike
    const large = sets.map((set) => Math.max(0, ...set.map(({ min, max }) => max[1] - min[1])));
    const isAlike = own.length > 0 && !lumps.some((lump) => theirs.includes(lump)) && sets.every((set, i) => set.length === sets[0].length && Math.abs(large[i] - large[0]) < 0.05 * large[0]) && own.every((piece) => sets.some((set) => set.includes(piece)));
    const turning = new Set(isAlike ? sets.flat() : []);
    return {
      at,
      axles: group.map((x) => x - at),
      wheel,
      frame: flat(theirs.filter((piece) => !turning.has(piece)).map(({ faces }) => faces)),
      pair: isAlike ? { at: front, faces: flat(sets[0].map(({ faces }) => faces)) } : null,
    };
  });
  return { trucks, body: flat(all.filter((piece) => !taken.has(piece)).map(({ faces }) => faces)) };
}
