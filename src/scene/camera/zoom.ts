import { create } from 'zustand';

/** How near the camera is to what it looks at, as a number of times nearer than one stands at the table. */

/** Millimetres from there to the middle of an ordinary table. */
const STANDING = 3740;
/** The camera goes no nearer than this, so that whatever is on the near side of a coach is still in front of it. */
export const NEAREST = 75;

export const timesAt = (distance: number): number => STANDING / distance;
export const distanceAt = (times: number): number => STANDING / times;

interface Zoom {
  times: number;
  least: number;
  /** Where the control has been set to, until the camera has got there. */
  wanted: number | null;
}
export const MOST = timesAt(NEAREST);
export const useZoom = create<Zoom>()(() => ({ times: 1, least: 0.25, wanted: null }));

/** Ask for so many times, within what there is. */
export const zoomTo = (times: number): void => useZoom.setState(({ least }) => ({ wanted: Math.min(Math.max(times, least), MOST) }));

/** Tell the control where the camera is now, if that makes a difference to what it shows. */
export function tell(distance: number, farthest: number): void {
  const [times, least] = [timesAt(distance), timesAt(farthest)];
  const now = useZoom.getState();
  if (Math.abs(times / now.times - 1) > 0.004 || least !== now.least) useZoom.setState({ times, least });
}

/** Seconds in which the camera gets to where the control has been set, more or less. */
const EASE = 0.12;

/** The distance a moment later on the way there, and whether that is the end of the way. */
export function nearing(distance: number, wanted: number, dt: number): { distance: number; there: boolean } {
  const goal = distanceAt(wanted);
  const next = distance * (goal / distance) ** (1 - Math.exp(-dt / EASE));
  return Math.abs(next / goal - 1) < 0.002 ? { distance: goal, there: true } : { distance: next, there: false };
}
