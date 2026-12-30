import { SAMPLES, type SampleLayout, laidOut } from '../../core/samples';
import { type MapDrawing, drawMap } from './map';

/** One of the samples, as it is handed over: laid out, and drawn. */
export type Made = readonly [id: string, laid: SampleLayout, map: MapDrawing];

/** This runs beside the page, which never stands still for it: it lays out one sample after the other, and hands each over as soon as it is done. */
for (const sample of SAMPLES) {
  const laid = laidOut(sample);
  postMessage([sample.id, laid, drawMap(laid.layout)] satisfies Made);
}
close();
