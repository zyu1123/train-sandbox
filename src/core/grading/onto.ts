import type { Layout } from '../layout';
import type { Pose } from '../math';
import { LEVEL } from '../pieces';
import { type GroundAt, LEVEL as ON_TABLE } from '../piers';
import { madeOn } from '../terrain/field';
import { LOW } from '../terrain/ways';
import { onStep } from './bedding';

/** New track, which is laid by the ground too where the track goes up and down with that. */

type Shaped = Pick<Layout, 'terrain'>;

/** How high track lies that is put on the ground at a spot. Never lower than the table: there it has a bank across whatever has been dug. */
const bedAt = ({ terrain }: Shaped, x: number, y: number): number => (terrain ? Math.max(+onStep(madeOn(terrain, x, y)).toFixed(3), 0) : 0);

/** The same anywhere on a table, or none of the ground counts if the track does not go along with that. */
export const bedOf = (layout: Shaped, follows: boolean): GroundAt => (follows && layout.terrain ? (x, y) => bedAt(layout, x, y) : ON_TABLE);

/** How low and how high a slope may take a line from where it goes on. */
export interface Reach {
  least: number;
  most: number;
  /** The line comes from below the top of a hill there, and the slope has got to its end once it is as high as that. */
  ends: boolean;
}

/** A slope goes by the ground so far beyond its end as well: most hills have a flank before they get to the top. */
const [BEYOND, STEP] = [150, 30];
/** What lies on the ground can go up from there, even if that gets a little higher further on. */
const [ON_IT, UNDER, A_LITTLE] = [1, 0.05, 3];

/**
 * The same from one end of a piece to the other, of which both look outwards.
 * It ends where it comes down to the ground or up to it, and otherwise as high
 * above that as a viaduct is above the table.
 */
export function reachOf(from: Pose, to: Pose, layout: Shaped): Reach {
  const near = bedAt(layout, from.x, from.y);
  let far = 0;
  for (let on = 0; on <= BEYOND; on += STEP) far = Math.max(far, bedAt(layout, to.x + on * Math.cos(to.h), to.y + on * Math.sin(to.h)));
  const isBelow = (ground: number): boolean => ground > LOW && from.z < ground - (Math.abs(from.z - near) < ON_IT ? A_LITTLE : UNDER);
  // the hill may be over before the line has got as high as that
  const top = Math.max(near, far);
  const ends = isBelow(top);
  return { least: isBelow(far) ? 0 : Math.min(far, from.z), most: ends ? top : Math.max(LEVEL + (near > LOW ? near : 0), from.z), ends };
}
