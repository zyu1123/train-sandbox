import { type TrainSpec, normalSpec, trainLength, unitsOf } from '../../app/fleet';
import { type Layout, type Topology, buildTopology } from '../../core/layout';
import { SAMPLES, type Sample } from '../../core/samples';
import type { SaveData } from '../../core/save';
import { type TrainState, carPoses, placeTrain, trainFits } from '../../core/train';
import { liveryOf, trainType } from '../../data/trains';
import type { TrainOnMap } from './LayoutMap';

/** What there is to draw on the plan of a layout. */
export interface Plan {
  layout: Layout;
  trains: (TrainOnMap & { name: string })[];
}

function onMap(topo: Topology, spec: TrainSpec, at: TrainState | undefined): Plan['trains'][number] {
  const type = trainType(spec.type);
  const units = unitsOf(spec);
  return {
    name: type.name,
    colour: liveryOf(type, spec.livery).body,
    cars: at ? carPoses(topo, at, units, type.gap).map((car, i) => ({ at: car.body, length: units[i].length })) : [],
  };
}

function planOfSample({ build }: Sample): Plan {
  const { layout, trains } = build();
  const topo = buildTopology(layout);
  return { layout, trains: trains.map(({ at, ...spec }) => onMap(topo, spec, placeTrain(topo, {}, at, trainLength(spec))?.train)) };
}

/** The samples laid out and ready to be drawn, as many as there are by now. They never change, so once is enough. */
let samples: readonly { sample: Sample; plan: Plan }[] = [];
export const samplePlans = (): typeof samples => samples;

/** Lay out the next one. False if there was none left. */
export function nextSample(): boolean {
  const sample = SAMPLES[samples.length];
  if (sample) samples = [...samples, { sample, plan: planOfSample(sample) }];
  return !!sample;
}

/** Neither do those that have been put away, until they are put away again. */
const known = new WeakMap<SaveData, Plan>();

export function planOf(data: SaveData): Plan {
  let plan = known.get(data);
  if (!plan) {
    const topo = buildTopology(data);
    const trains = data.trains.map(({ route, front, spec: saved }) => {
      const spec = normalSpec(saved);
      const at = { route, front, length: trainLength(spec) };
      return onMap(topo, spec, trainFits(topo, at) ? at : undefined);
    });
    known.set(data, (plan = { layout: data, trains }));
  }
  return plan;
}
