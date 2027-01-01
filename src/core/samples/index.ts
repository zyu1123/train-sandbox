import { alps } from './alps';
import { branch } from './branch';
import { city } from './city';
import { eight } from './eight';
import { flyover } from './flyover';
import { hub } from './hub';
import type { Sample, SampleLayout } from './kit';
import { oldTown } from './old-town';
import { pass } from './pass';
import { redRock } from './red-rock';
import { shinkansen } from './shinkansen';
import { start } from './start';
import { town } from './town';
import { tram } from './tram';
import { valley } from './valley';
import { yard } from './yard';

export type { Sample, SampleLayout, SampleTrain } from './kit';

/** The layouts that come with the app, in the order they are listed. The first is what a new visitor finds. */
export const SAMPLES: Sample[] = [town, start, tram, eight, flyover, pass, valley, shinkansen, city, yard, oldTown, branch, hub, alps, redRock];

export const sampleById = (id: string): Sample | undefined => SAMPLES.find((s) => s.id === id);

/** Those that have been laid out so far. */
const laid = new WeakMap<Sample, SampleLayout>();

/**
 * A sample laid out. That is done once, however often it is looked at or put
 * up: nothing on a table is ever changed. Whatever somebody does there makes
 * something new, and shares with the sample what it has left alone.
 */
export function laidOut(sample: Sample): SampleLayout {
  let one = laid.get(sample);
  if (!one) laid.set(sample, (one = sample.build()));
  return one;
}

/** Somebody else has laid it out. */
export function takeIn(sample: Sample, one: SampleLayout): void {
  if (!laid.has(sample)) laid.set(sample, one);
}
