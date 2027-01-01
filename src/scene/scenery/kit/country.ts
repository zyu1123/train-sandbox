import type { Region } from '../../../core/scenery';

/**
 * In which part of the world the thing stands that is being made just now.
 * Much of what a railway and a town need is alike everywhere, but for what is
 * written on it, a few colours, and the side of the road that one drives on.
 */

let region: Region = 'japan';
/** How many times somebody has asked, so that a drawing can tell whether the answer matters to it. */
let asked = 0;

/** Make something as it stands there. */
export function asIn<T>(where: Region, make: () => T): T {
  const before = region;
  region = where;
  try {
    return make();
  } finally {
    region = before;
  }
}

/** The first in Japan, the second in China, the third in Europe and America. */
export function here<T>(japan: T, china: T, west: T): T {
  asked++;
  return region === 'japan' ? japan : region === 'china' ? china : west;
}

/** Do this, and tell whether it would have come out another way somewhere else. */
export function dependsOnRegion(work: () => void): boolean {
  const before = asked;
  work();
  return asked > before;
}
