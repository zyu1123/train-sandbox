/** The pictures of a while, and how long they have taken. */

/** So many are looked at together, which is the last ten seconds as a rule. */
const MANY = 600;
/** Nobody overlooks it when it takes more than so many milliseconds until the next one. */
const LONG = 50;

/** What there is to say about a list of milliseconds. All but one in twenty are no more than `p95`. */
export interface Times {
  mean: number;
  p95: number;
  most: number;
}

export function timesOf(list: readonly number[]): Times | null {
  if (!list.length) return null;
  const sorted = [...list].sort((a, b) => a - b);
  return { mean: sorted.reduce((sum, one) => sum + one, 0) / sorted.length, p95: sorted[Math.ceil(0.95 * sorted.length) - 1], most: sorted[sorted.length - 1] };
}

function keep(list: number[], value: number): void {
  list.push(value);
  if (list.length > MANY) list.shift();
}

export class Frames {
  /** Milliseconds from each picture to the next, as long as something moves, and that the page has worked on each. */
  readonly gaps: number[] = [];
  readonly works: number[] = [];
  /** How many have been late enough for anybody to notice, since the beginning. */
  long = 0;
  /** When the last ones were drawn. */
  private readonly drawn: number[] = [];

  /** There is a new one. The `gap` is null if nothing had moved before it. */
  add(now: number, gap: number | null, work: number): void {
    this.drawn.push(now);
    keep(this.works, work);
    if (gap === null) return;
    keep(this.gaps, gap);
    if (gap > LONG) this.long++;
  }

  /** How many there have been within a second. */
  rate(now: number): number {
    while (this.drawn.length && this.drawn[0] <= now - 1000) this.drawn.shift();
    return this.drawn.length;
  }
}
