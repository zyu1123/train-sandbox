import type { Seen } from '../../sound';
import type { TrainModel } from './trainModel';

/** A train as it is in the frame being drawn, front car first. */
export interface Running extends Seen {
  /** How far each body leans to the right, in radians. */
  leans: readonly number[];
  /** Its bodies, for whoever gets in. */
  model: Pick<TrainModel, 'bodyOf' | 'enter'>;
}

/**
 * All the trains on the table by number, for whoever wants to go along with
 * one, to point at it or to take hold of it. Like `sim`, this changes every
 * frame and so is kept out of the store.
 */
export const running = new Map<number, Running>();
