import { useEffect, useSyncExternalStore } from 'react';
import { type TrainSpec, normalSpec, trainLength, unitsOf } from '../../app/fleet';
import { type Topology, buildTopology } from '../../core/layout';
import { SAMPLES, type Sample, laidOut, sampleById, takeIn } from '../../core/samples';
import type { SaveData } from '../../core/save';
import { type TrainState, carPoses, placeTrain, trainFits } from '../../core/train';
import { liveryOf, trainType } from '../../data/trains';
import { trainName } from '../labels';
import type { Made } from './maker';
import { type MapDrawing, drawMap, drawTrain } from './map';

/** A train on a plan: a line for it, and the colour to draw that in. */
export interface TrainOnPlan {
  name: string;
  colour: string;
  line: string;
}

/** What there is to see of a layout in a list. */
export interface Plan {
  map: MapDrawing;
  /** Pieces of track. */
  pieces: number;
  trains: TrainOnPlan[];
}

function onPlan(topo: Topology, spec: TrainSpec, at: TrainState | undefined): TrainOnPlan {
  const type = trainType(spec.type);
  const units = unitsOf(spec);
  const cars = at ? carPoses(topo, at, units, type.gap).map((car, i) => ({ at: car.body, length: units[i].length })) : [];
  return { name: trainName(spec), colour: liveryOf(type, spec.livery).body, line: drawTrain(cars) };
}

const watchers = new Set<() => void>();
const tellAll = (): void => {
  for (const changed of watchers) changed();
};
const watch = (changed: () => void): (() => void) => {
  watchers.add(changed);
  return () => watchers.delete(changed);
};

// ---------------------------------------------------------------------------
// The samples

/** As many as there are by now. They never change, so once is enough. */
let samples: readonly { sample: Sample; plan: Plan }[] = [];
let isBegun = false;

function add(sample: Sample, map?: MapDrawing): void {
  const { layout, trains } = laidOut(sample);
  const topo = buildTopology(layout);
  const plan = { map: map ?? drawMap(layout), pieces: layout.pieces.length, trains: trains.map(({ at, ...spec }) => onPlan(topo, spec, placeTrain(topo, {}, at, trainLength(spec))?.train)) };
  samples = [...samples, { sample, plan }];
  tellAll();
}

/** Lay out what is left of them here, one between every two pictures. */
function goOn(): void {
  const next = SAMPLES[samples.length];
  if (!next) return;
  add(next);
  requestAnimationFrame(goOn);
}

/** Have all of them laid out and drawn. That takes too long for a page on which trains are running, so somebody does it beside it. */
function begin(): void {
  isBegun = true;
  if (typeof Worker === 'undefined') return goOn();
  const maker = new Worker(new URL('./maker.ts', import.meta.url), { type: 'module' });
  maker.onmessage = ({ data: [id, laid, map] }: MessageEvent<Made>) => {
    const sample = sampleById(id)!;
    takeIn(sample, laid);
    add(sample, map);
  };
  maker.onerror = goOn;
}

/** The samples with a plan of each. The first time they come one after the other. */
export function useSamples(): typeof samples {
  useEffect(() => {
    if (!isBegun) begin();
  }, []);
  return useSyncExternalStore(watch, () => samples);
}

// ---------------------------------------------------------------------------
// Those that have been put away

/** They do not change either, until they are put away again. */
const known = new WeakMap<SaveData, Plan>();
/** Those whose plans are still to be drawn. */
const wanted = new Set<SaveData>();

function planOf(data: SaveData): Plan {
  const topo = buildTopology(data);
  const trains = data.trains.map(({ route, front, spec: saved }) => {
    const spec = normalSpec(saved);
    const at = { route, front, length: trainLength(spec) };
    return onPlan(topo, spec, trainFits(topo, at) ? at : undefined);
  });
  return { map: drawMap(data), pieces: data.pieces.length, trains };
}

/** Draw one between every two pictures: there may be many of them, and large ones. */
function drawNext(): void {
  const [next] = wanted;
  if (!next) return;
  known.set(next, planOf(next));
  wanted.delete(next);
  tellAll();
  requestAnimationFrame(drawNext);
}

/** The plan of one of them, or null for as long as it has not been drawn. */
export function usePlan(data: SaveData): Plan | null {
  const plan = useSyncExternalStore(watch, () => known.get(data) ?? null);
  useEffect(() => {
    if (known.has(data)) return;
    if (!wanted.size) requestAnimationFrame(drawNext);
    wanted.add(data);
    return () => void wanted.delete(data);
  }, [data]);
  return plan;
}
