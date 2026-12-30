/** A part of a sheet, counted in pixels from the upper left corner. */
export interface Place {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A sheet that things are put on one after the other, each of them as high up as there is any room for it. */
export class Room {
  /** How far down it is taken, from left to right: each entry holds from its `x` to the next one's. */
  private taken: { x: number; y: number }[] = [{ x: 0, y: 0 }];

  constructor(
    private readonly width: number,
    private readonly height: number,
  ) {}

  /** How far down there is anything on it. */
  get depth(): number {
    return Math.max(...this.taken.map(({ y }) => y));
  }

  /** A place for something of this size, or null if there is none left. */
  take(width: number, height: number): Place | null {
    const { taken } = this;
    let [x, y] = [0, Infinity];
    for (const start of taken) {
      if (start.x + width > this.width) break;
      const top = Math.max(...taken.filter((t, i) => t.x < start.x + width && (taken[i + 1]?.x ?? this.width) > start.x).map((t) => t.y));
      if (top < y) [x, y] = [start.x, top];
    }
    const end = x + width;
    if (y + height > this.height) return null;
    const after = taken.filter((t) => t.x <= end).pop()!; // what the end of it stands on
    this.taken = [...taken.filter((t) => t.x < x), { x, y: y + height }, ...(end < this.width ? [{ x: end, y: after.y }] : []), ...taken.filter((t) => t.x > end)];
    return { x, y, width, height };
  }
}

type Size = readonly [width: number, height: number];

/** There is no graphics card left that has no room for a sheet as wide and as high as this. */
const LARGEST = 4096;
/** Seen from further off, a sheet is drawn from copies of half its size, a quarter, and so on. Four of them have a pixel for every four of the one before if its sides can be divided by this. */
const EVEN = 16;
const evened = (length: number): number => Math.ceil(length / EVEN) * EVEN;
/** So many ways of cutting the sheet are looked at. */
const TRIES = 60;

/** The orders in which things are put on a sheet. Which of them leaves the least of it empty depends on the things. */
const ORDERS: ((a: Size, b: Size) => number)[] = [(a, b) => b[1] - a[1] || b[0] - a[0], (a, b) => b[0] - a[0] || b[1] - a[1], (a, b) => b[0] * b[1] - a[0] * a[1]];

/** As wide as some of them are side by side: any other sheet has a strip along its edge with nothing on it. */
function widthsFor(sizes: readonly Size[]): number[] {
  const sums = new Set([0]);
  for (const [width] of sizes) for (const sum of [...sums]) if (sum + width <= LARGEST) sums.add(sum + width);
  const widest = Math.max(...sizes.map(([width]) => width));
  const widths = [...new Set([...sums].filter((sum) => sum >= widest).map(evened))].sort((a, b) => a - b);
  const every = Math.ceil(widths.length / TRIES);
  return widths.filter((_, i) => i % every === 0);
}

/** The smallest sheet that was found for all of these, and where on it each of them is. */
export function closely(sizes: readonly Size[]): { width: number; height: number; places: Place[] } {
  const covered = sizes.reduce((sum, [width, height]) => sum + width * height, 0);
  const tallest = Math.max(...sizes.map(([, height]) => height));
  let best = { width: 0, height: Infinity, places: [] as Place[] };
  let least = Infinity;
  const orders = ORDERS.map((order) => [...sizes.entries()].sort(([, a], [, b]) => order(a, b)));
  for (const width of widthsFor(sizes)) {
    if (Math.max(covered, width * tallest) >= least) continue;
    for (const order of orders) {
      const room = new Room(width, LARGEST);
      const places: Place[] = [];
      let height = 0;
      for (const [i, size] of order) {
        const place = room.take(...size);
        height = place ? Math.max(height, evened(place.y + place.height)) : Infinity;
        if (!place || width * height >= least) break;
        places[i] = place;
      }
      if (width * height >= least) continue;
      least = width * height;
      best = { width, height, places };
    }
  }
  return best;
}
