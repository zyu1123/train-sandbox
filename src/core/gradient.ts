import { GRADE } from './pieces';

/** How steep slopes are laid, told as railways do it: by how many thousandths of its length a line climbs. */

/** The usual one: a step of the piers for every straight of 140, which comes to this all but a fraction. */
export const USUAL = 36;

/**
 * A step of the one who sets it is from one of these to the next, and anything
 * between them can be written. With less than the first there is hardly a slope
 * at all, and with more than the last what hangs under the cars would touch the
 * rails where they go over the top.
 */
export const GRADIENTS: readonly number[] = [10, 15, 20, 25, 30, USUAL, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100];
export const LEAST = GRADIENTS[0];
export const STEEPEST = GRADIENTS[GRADIENTS.length - 1];

/** The next one that is steeper, or gentler if `way` is -1. After the last one there is only that again. */
export const nextGradient = (from: number, way: 1 | -1): number =>
  way > 0 ? (GRADIENTS.find((one) => one > from) ?? STEEPEST) : (GRADIENTS.filter((one) => one < from).at(-1) ?? LEAST);

/** The same as the height that is gained for every millimetre. */
export const gradeOf = (gradient: number): number => (gradient === USUAL ? GRADE : gradient / 1000);

/** And the other way about, to a tenth. */
export const gradientOf = (grade: number): number => (Math.abs(grade - GRADE) < 5e-5 ? USUAL : +(grade * 1000).toFixed(1));
