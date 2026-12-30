/**
 * A model takes some milliseconds to make, and a table that has just been put
 * up may need a hundred of them. Whoever needs any leaves a job here, and a
 * little of the work is done before each picture, so that the page never
 * stands still for all of it. Some of it is done elsewhere, and whoever needs
 * that has to wait until it is brought.
 */

/** So many milliseconds may go into it before each picture. What has been begun is finished all the same. */
const SHARE = 12;

/** Does a little of its work whenever it is called, and says whether there is more, or that it waits for something. */
type Job = () => boolean | 'waiting';

/** Those that are not done, the oldest first. The short ones have hardly anything to do but to wait, and go before the others. */
const short = new Set<Job>();
const long = new Set<Job>();
let left = SHARE;

/** Go on with a job while there is time, and say how things stand with it then. */
function goOn(job: Job): ReturnType<Job> {
  while (left > 0) {
    const start = performance.now();
    const more = job();
    left -= performance.now() - start;
    if (more !== true) return more;
  }
  return true;
}

export const workshop = {
  /** What to do when something has been brought that a job may have been waiting for: see to it that there is another picture. */
  onRing: null as (() => void) | null,
  ring(): void {
    workshop.onRing?.();
  },
  /** Is there anything left to do? Pictures come late then, whatever the graphics card can do. */
  get busy(): boolean {
    return short.size + long.size > 0;
  },
  /** Have something done: at once if that does not take long, and as much as is left of it before the next pictures. What comes back calls it off. */
  take(job: Job, isShort = false): () => void {
    const list = isShort ? short : long;
    if (long.size && !isShort) long.add(job);
    else if (goOn(job)) list.add(job);
    return () => void list.delete(job);
  },
  /** To be called before every picture. Returns whether there is anything left that can be done now. */
  work(): boolean {
    left = SHARE;
    let isMore = false;
    for (const list of [short, long]) {
      for (const job of list) {
        const state = goOn(job);
        if (!state) list.delete(job);
        if (state !== true) continue;
        isMore = true;
        break;
      }
    }
    left = SHARE;
    return isMore;
  },
};
