import * as THREE from 'three';
import type { LevelCrossing } from '../../core/crossings';
import type { Pose } from '../../core/math';
import type { Gate } from '../../core/roads/over';
import type { Light } from '../drawing/beams';
import { Crowd, type Placed } from '../drawing/crowd';
import { lightAt } from '../drawing/lights';
import { atHome, tracksOf } from './looks';
import { type Foot, LIT, armAt, armsAt, armsOf, barrier, lampsOf, lens, mastAlone, mastAt, mastsOf, worksAlone } from './models/crossing';

/**
 * What moves on the level crossings. First the lamps blink and the bell rings
 * by themselves. Then the arms come down that bar the way on to the track, and
 * those that bar the way off it a little later, so that nobody is shut in.
 */

/** Seconds that the lamps go by themselves, that the second pair of arms waits for the first, that an arm takes to come down, and to go up again. */
const [ALONE, LATER, FALL, RISE] = [0.8, 0.7, 1.5, 1.5];
/** After so long all of it is done. */
const DONE = ALONE + LATER + FALL;
/** Seconds after which one lamp goes out and the other one is lit. */
export const BLINK = 0.6;

/** How long a crossing has been closed, and how far down its arms are: those that bar the way on to the track, and the others. */
interface Working {
  since: number;
  entry: number;
  exit: number;
}

/** What there is of a crossing at one place, all in the frame of that: its arms and the masts with its lamps. */
interface Part {
  pose: Pose;
  arms: ReturnType<typeof armsOf>;
  masts: Foot[];
}

const upright = ({ x, z, floor }: Foot): THREE.Matrix4 => new THREE.Matrix4().makeTranslation(x, floor, z);

/** What stands on either side of a drawn road. Where a crossing has been laid all of it is a part of that but for the arms. */
function standingAt({ item: { id }, gates }: LevelCrossing): Placed[] {
  return (gates ?? []).flatMap((gate): Placed[] => [
    { id, model: mastAlone(), pose: gate.mast.at, fit: upright(mastAt(gate)) },
    ...armsAt(gate).map(({ x, z }): Placed => ({ id, model: worksAlone(), pose: gate.arms.at, fit: upright({ x, z, floor: gate.arms.floors[z > 0 ? 1 : 0] }) })),
  ]);
}

const partsOf = ({ item: { kind, pose }, gates }: LevelCrossing): Part[] =>
  gates?.flatMap((gate: Gate): Part[] => [{ pose: gate.arms.at, arms: armsAt(gate), masts: [] }, { pose: gate.mast.at, arms: [], masts: [mastAt(gate)] }]) ?? [{ pose, arms: armsOf(tracksOf(kind)), masts: mastsOf(tracksOf(kind)) }];

/** An arm starts gently, and is caught before it hits its rest. */
const eased = (down: number): number => down * down * (3 - 2 * down);

/** The way that the lamps look. */
const AHEAD = new THREE.Vector3(0, 0, 1);

export class Barriers {
  readonly crowd = new Crowd();
  private readonly working = new Map<string, Working>();

  /** Go on by `dt` seconds, the clock being at `now`, and show it. Returns whether anything is still to move. */
  step(crossings: readonly LevelCrossing[], closed: readonly string[], dt: number, now: number): boolean {
    let moving = false;
    for (const id of this.working.keys()) if (!crossings.some(({ item }) => item.id === id)) this.working.delete(id);
    const things: Placed[] = [];
    const lights: Light[] = [];
    for (const crossing of crossings) {
      const { id, kind } = crossing.item;
      const shut = closed.includes(id);
      let own = this.working.get(id);
      // one that nobody has seen before has been like this for a while
      if (!own) this.working.set(id, (own = shut ? { since: DONE, entry: 1, exit: 1 } : { since: 0, entry: 0, exit: 0 }));
      if (shut) {
        own.since = Math.min(own.since + dt, DONE);
        if (own.since > ALONE) own.entry = Math.min(own.entry + dt / FALL, 1);
        if (own.since > ALONE + LATER) own.exit = Math.min(own.exit + dt / FALL, 1);
      } else {
        own.since = 0;
        own.entry = Math.max(own.entry - dt / RISE, 0);
        own.exit = Math.max(own.exit - dt / RISE, 0);
      }
      moving ||= shut ? own.since < DONE || own.entry < 1 || own.exit < 1 : own.entry > 0 || own.exit > 0;

      const { entry, exit } = own;
      const others = Math.floor(now / BLINK) % 2 > 0;
      atHome(kind, () => {
        things.push(...standingAt(crossing));
        for (const { pose, arms, masts } of partsOf(crossing)) {
          for (const arm of arms) things.push({ id, model: barrier(), pose, fit: armAt(arm, eased(arm.entry ? entry : exit)) });
          if (!shut) continue;
          for (const fit of lampsOf(masts, others)) {
            things.push({ id, model: lens(), pose, fit, flat: true });
            lights.push(lightAt({ pose, fit }, LIT, AHEAD));
          }
        }
      });
    }
    this.crowd.show(things);
    this.crowd.group.userData.lights = lights;
    return moving;
  }
}
