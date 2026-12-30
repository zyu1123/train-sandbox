import { DEG } from '../core/math';
import type { Switches } from '../core/train';
import { isTurning, placeOf } from '../core/turntable';

/** Who works the turntables. */

/** A bridge on its way: how far it still lies from where it goes, in radians, anticlockwise from there if that is more than nothing, and how fast it turns. */
interface Turn {
  off: number;
  speed: number;
}

/** The bridges that are turning now, by the turntable. Like the trains they move every frame, and are kept out of the store. */
export const turning = new Map<string, Turn>();

/** No faster than this in a second, and so much faster or slower with every second. */
const [FASTEST, GAINING] = [26 * DEG, 32 * DEG];
/** With less than this left it has got there. */
const THERE = 0.02 * DEG;

/** Move a bridge on. Returns whether it is still on its way. */
function moveOn(turn: Turn, dt: number): boolean {
  const left = Math.abs(turn.off);
  turn.speed = Math.min(turn.speed + GAINING * dt, FASTEST, Math.sqrt(2 * GAINING * left));
  turn.off -= Math.sign(turn.off) * Math.min(turn.speed * dt, left);
  return Math.abs(turn.off) > THERE;
}

/** The bridges that turn, each with the part of its full speed that it turns at. */
export const paces = (): [id: string, pace: number][] => [...turning].map(([id, { speed }]) => [id, speed / FASTEST]);

let settled: Switches | null = null;

/** Turn all the bridges on by so much time. Returns how they and the points lie then, which is the same as before unless one of them has got there. */
export function turnOn(dt: number, switches: Switches): Switches {
  if (switches === settled && !turning.size) return switches;
  const arrived: Record<string, number> = {};
  for (const [id, state] of Object.entries(switches)) {
    if (!isTurning(state)) continue;
    const turn = turning.get(id);
    if (turn && moveOn(turn, dt)) continue;
    // one that nobody is turning was on its way when the table was put away
    arrived[id] = placeOf(state);
  }
  for (const id of turning.keys()) if (id in arrived || !isTurning(switches[id])) turning.delete(id);
  const next = Object.keys(arrived).length ? { ...switches, ...arrived } : switches;
  if (!turning.size) settled = next;
  return next;
}
