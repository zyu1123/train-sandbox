import { branch } from './branch';
import { city } from './city';
import { eight } from './eight';
import { flyover } from './flyover';
import { hub } from './hub';
import type { Sample } from './kit';
import { oldTown } from './old-town';
import { pass } from './pass';
import { shinkansen } from './shinkansen';
import { start } from './start';
import { town } from './town';
import { tram } from './tram';
import { valley } from './valley';
import { yard } from './yard';

export type { Sample, SampleLayout, SampleTrain } from './kit';

/** The layouts that come with the app, in the order they are listed. The first is what a new visitor finds. */
export const SAMPLES: Sample[] = [town, start, tram, eight, flyover, pass, valley, shinkansen, city, yard, oldTown, branch, hub];

export const sampleById = (id: string): Sample | undefined => SAMPLES.find((s) => s.id === id);
