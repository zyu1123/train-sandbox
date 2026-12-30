/**
 * What the graphics card of this computer can do, as far as it has shown.
 *
 * The more pixels there are in a picture, and the more triangles, the longer
 * it takes. But how many pixels a triangle is worth differs from card to card:
 * two on one of them, and twenty on another. So what has been seen is
 * remembered, and what agrees with it best is taken for the truth. Then it
 * can be told beforehand how long something takes that has not been tried yet.
 *
 * There is one difficulty. A card with little to do slows down to save power,
 * and takes longer than it would have to. Only while it is busy all the time
 * is it known what it can do; otherwise it can do that much at least.
 */

/** What there is in a picture, in millions. */
export interface Work {
  pixels: number;
  triangles: number;
}

interface Seen extends Work {
  /** Milliseconds that it took. */
  time: number;
  /** It was too much: the card was busy all the time, and pictures came late. */
  full: boolean;
}

/** How much is known: nothing but what is usual, that it can do so much at least, or what it can do and no more. */
type Knowledge = 'guess' | 'least' | 'all';

/** A triangle is worth as much as one of these numbers of pixels, and if nothing speaks against it, the usual one. */
const WORTHS = [0.5, 1, 2, 3, 5, 8, 13, 20, 32, 50];
const USUAL = 3;
/** How much it takes to believe anything else. */
const FAITH = 0.01;

/** So much of what has been seen is remembered. Two that are no further apart than this are the same thing. */
const MEMORY = 12;
const ALIKE = 1.06;
/** If a card is suddenly so many times worse than it has been, something keeps it from its work. That this is over shows only when it is a great deal better again, as it does what is easy for it faster than one would think. */
const WORSE = 1.6;
const BETTER = 2.5;

/** In a sixtieth of a second a card that nobody knows can do so much, in millions of pixels. */
const UNKNOWN = 6;
export const SIXTIETH = 1000 / 60;

/** With so much of its time a card gets a picture ready, as far as anybody knows. It has other things to do that cannot be timed, like putting the page on the screen. */
const EASY = 0.9;
/** What has been too much was so many times as long as it should have been, at least. */
const TOO_LONG = 1.05;

const isAlike = (a: number, b: number): boolean => Math.max(a, b) <= ALIKE * Math.min(a, b) + 0.01;
const square = (value: number): number => value * value;

export class Card {
  /** Millions of pixels that it can do in a millisecond, with every triangle counted as so many of them. */
  private speed: number;
  private worth = USUAL;
  /** The part of its time that it has for these pictures. */
  private part = EASY;
  knows: Knowledge = 'guess';
  /** It has been better than it is now, so that there must be something that keeps it from its work. */
  isHeldUp = false;
  /** It does better than what was too much for it would have one believe. */
  isBetter = false;
  /** What has been seen of it, the newest first. */
  private seen: Seen[] = [];

  /** One that nobody knows yet, or one of which something can be told by its name: how much it can do in a sixtieth of a second. */
  constructor(able = UNKNOWN) {
    this.speed = able / SIXTIETH;
  }

  /** Milliseconds that there have to be from one picture to the next with so much in them, by all that is known. */
  needs({ pixels, triangles }: Work): number {
    return (pixels + this.worth * triangles) / this.speed / this.part;
  }

  /** It took so many milliseconds for so much. If it was too much, there would have been room for so many. */
  saw(work: Work, time: number, room?: number): void {
    const full = room !== undefined;
    if (full) this.part = Math.min(this.part, time / room / TOO_LONG);
    const same = this.seen.find((one) => one.full === full && isAlike(one.pixels, work.pixels) && isAlike(one.triangles, work.triangles));
    // with little to do it is slower at one time than at another, and the shortest time tells the most
    const shortest = same && !full ? Math.min(same.time, time) : time;
    this.seen = [{ ...work, time: shortest, full }, ...this.seen.filter((one) => one !== same)].slice(0, MEMORY);
    this.think();
    const isFaster = (one: Seen, times: number): boolean => !one.full && this.speedOf(one, this.worth) > times * this.speed;
    this.isBetter = !full && isFaster(this.seen[0], BETTER);
    if (!full || !this.seen.some((one) => isFaster(one, WORSE))) return;
    // it is not what it was
    this.isHeldUp = true;
    this.seen = this.seen.filter((one) => !isFaster(one, WORSE));
    this.think();
  }

  /** What was too much for it need not be any more. */
  relent(): void {
    this.isBetter = this.isHeldUp = false;
    this.seen = this.seen.filter((one) => !one.full);
    if (this.seen.length) this.think();
  }

  /** What has been seen, to be kept until the next time. */
  toString(): string {
    const seen = this.seen.map(({ pixels, triangles, time, full }) => [pixels, triangles, time].map((value) => value.toFixed(2)).join(' ') + (full ? ' !' : ''));
    return [this.part.toFixed(2), ...seen].join(', ');
  }

  /** One of which something has been written down before. */
  static from(text: string | null): Card | null {
    const [part, ...seen] = text?.split(', ') ?? [];
    const card = new Card();
    card.part = Math.min(Number(part), EASY);
    card.seen = seen.slice(0, MEMORY).map((one) => {
      const [pixels, triangles, time] = one.split(' ').map(Number);
      return { pixels, triangles, time, full: one.endsWith('!') };
    });
    if (!(card.part > 0.1 && card.seen.length && card.seen.every(({ pixels, triangles, time }) => pixels > 0 && triangles >= 0 && time > 0))) return null;
    card.think();
    return card;
  }

  private speedOf({ pixels, triangles, time }: Seen, worth: number): number {
    return (pixels + worth * triangles) / time;
  }

  /** Find what agrees best with everything that has been seen. */
  private think(): void {
    const { seen } = this;
    const full = seen.filter((one) => one.full);
    if (!full.length) {
      this.speed = Math.max(...seen.map((one) => this.speedOf(one, this.worth)));
      this.knows = 'least';
      return;
    }
    let best = Infinity;
    for (const worth of WORTHS) {
      const speeds = full.map((one) => Math.log(this.speedOf(one, worth)));
      // what has been seen last counts most
      const all = speeds.reduce((sum, _, i) => sum + 1 / (1 + i), 0);
      const speed = speeds.reduce((sum, one, i) => sum + one / (1 + i), 0) / all;
      let doubt = FAITH * square(Math.log(worth / USUAL));
      for (const one of speeds) doubt += square(one - speed);
      // what does not go with the rest at all says nothing about the worth of a triangle
      for (const one of seen) if (!one.full) doubt += square(Math.min(Math.max(Math.log(this.speedOf(one, worth)) - speed, 0), Math.log(WORSE)));
      if (doubt >= best) continue;
      best = doubt;
      [this.worth, this.speed] = [worth, Math.exp(speed)];
    }
    this.knows = 'all';
  }
}
