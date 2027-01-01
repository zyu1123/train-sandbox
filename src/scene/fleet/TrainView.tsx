import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { type Train, type TrainSpec, powerOf, sim, unitsOf } from '../../app/fleet';
import { runSim } from '../../app/sim';
import { type State, canPick, liftedNow, useStore } from '../../app/store';
import { turning } from '../../app/turner';
import type { Topology } from '../../core/layout';
import { type Pose, compose, pose, seenFrom } from '../../core/math';
import { Ride } from '../../core/motion';
import { type Motion, STILL } from '../../core/moving';
import { getDef } from '../../core/pieces';
import { type CarPose, type TrainState, carPoses, trainFits } from '../../core/train';
import { type TrainType, type Unit, mannerOf, trainType } from '../../data/trains';
import { CLICK_SLOP } from '../crowds';
import { TRACK, placeAt } from '../drawing/look';
import { workshop } from '../drawing/workshop';
import { presses } from '../presses';
import { prepare } from './bodies';
import { Exhaust } from './exhaust';
import { running } from './running';
import { Smoke } from './smoke';
import { TrainModel } from './trainModel';

/** How far beside a car a click still counts as one on it, and how high the cars are. */
const NEAR_IT = 5;
const HIGH = 30;

const frame = new THREE.Object3D();
const ray = new THREE.Ray();
const box = new THREE.Box3();
const hit = new THREE.Vector3();

/** What the mouse can take hold of: a box round every car of a train. It is never drawn. */
class Handle extends THREE.Object3D {
  constructor(private readonly train: number) {
    super();
  }

  override raycast(caster: THREE.Raycaster, hits: THREE.Intersection[]): void {
    const train = running.get(this.train);
    train?.poses.forEach(({ body }, i) => {
      const { length, width } = train.units[i];
      placeAt(frame, body, TRACK.railTop);
      frame.updateMatrix();
      ray.copy(caster.ray).applyMatrix4(frame.matrix.clone().invert());
      box.min.set(-length / 2, -TRACK.railTop, -width / 2 - NEAR_IT);
      box.max.set(length / 2, HIGH, width / 2 + NEAR_IT);
      if (!ray.intersectBox(box, hit)) return;
      const point = hit.clone().applyMatrix4(frame.matrix);
      hits.push({ distance: caster.ray.origin.distanceTo(point), point, object: this });
    });
  }
}

/** Would a click on this train take its controls? Not while the mouse is wanted for something else. */
function canTake(id: number): boolean {
  const { tool, placingTrain, chosen, seat } = useStore.getState();
  return tool.type === 'select' && !placingTrain && chosen !== id && seat !== 'cab';
}

/** A train that is on the table to be seen, and what it was made after. */
interface OnShow {
  spec: TrainSpec;
  type: TrainType;
  units: Unit[];
  model: TrainModel;
  ride: Ride;
  exhaust: Exhaust;
  /** The track that it was last seen on, and where on it, if it stands there and no part of it moves. */
  topo?: Topology;
  still?: TrainState;
  /** Its couplings had no play in them, because trains were being taken apart. */
  taut?: boolean;
  /** How far it has been carried with that track. */
  aloft?: Motion;
}

/** The same cars, but only as far round as the bridge is that they stand on, if it turns. */
function onItsBridge(poses: CarPose[], piece: string, { pieces }: Topology): CarPose[] {
  const turn = turning.get(piece);
  if (!turn) return poses;
  const { pose: at, def } = pieces.get(piece)!;
  const middle = { ...compose(at, pose(getDef(def).paths[0].len / 2)), z: 0, h: 0 };
  const round = (one: Pose): Pose => compose({ ...middle, h: turn.off }, { ...one, ...seenFrom(middle, one.x, one.y) });
  return poses.map((car) => ({ ...car, body: round(car.body), bogies: car.bogies.map(round) }));
}

/** The same cars, carried along with the track that they stand on. */
const carriedWith = (poses: CarPose[], way: Motion): CarPose[] => poses.map((car) => ({ ...car, body: compose(way, car.body), bogies: car.bogies.map((one) => compose(way, one)) }));

/** How far somebody has moved the track that a train stands on, and has not put it down yet. */
const carriedNow = (s: State, id: number): Motion => (s.aloft && liftedNow(s)?.trains.includes(id) ? s.aloft.motion : STILL);

/** One train: its cars where the track takes them, swaying and leaning, and what comes out of its chimneys. */
function TrainView({ train: { id, spec, direction }, smoke }: { train: Train; smoke: Smoke }) {
  const invalidate = useThree((s) => s.invalidate);
  const holder = useMemo(() => new THREE.Group(), []);
  const onShow = useRef<OnShow | null>(null);
  const putAway = (): void => {
    onShow.current?.model.group.removeFromParent();
    onShow.current?.model.dispose();
    onShow.current = null;
    running.delete(id);
  };

  const facing = useRef(direction);
  useLayoutEffect(() => {
    facing.current = direction;
    onShow.current?.model.light(direction);
  }, [direction]);

  // some of its cars may have to be made first, and for as long as that takes the train stays as it was, unless it is on another table now
  useLayoutEffect(() => {
    if (onShow.current?.topo !== useStore.getState().topo) putAway();
    const [type, units] = [trainType(spec.type), unitsOf(spec)];
    // what it has been made out of is gone from the table, and nobody is to see that
    const isFresh = !!sim.get(id)?.fresh;
    const cars = prepare(type, units, spec.livery, isFresh);
    invalidate();
    const make = (): boolean | 'waiting' => {
      const { done, value } = cars.next();
      if (!done) return value ?? true;
      const model = new TrainModel(type, units, spec.livery);
      model.light(facing.current);
      model.lightUp();
      putAway();
      const leaning = units.map(({ of }) => mannerOf(of ? trainType(of.type) : type).lean);
      const ride = new Ride(units, mannerOf(type), leaning);
      const { come = 0, fresh } = sim.get(id) ?? {};
      if (fresh) {
        ride.part(fresh.behind, fresh.open);
        delete sim.get(id)!.fresh;
      }
      onShow.current = { spec, type, units, model, ride, exhaust: new Exhaust(model, smoke, come) };
      holder.add(model.group);
      return false;
    };
    let more: ReturnType<typeof make> = true;
    while (isFresh && more === true) more = make();
    const callOff = more ? workshop.take(make, true) : () => undefined;
    return () => {
      callOff();
      cars.return();
    };
  }, [id, holder, smoke, spec, invalidate]);
  const name = `train:${id}`;
  useLayoutEffect(() => () => {
    putAway();
    // the mouse is over it no longer, although it has not moved
    const { hovered, hover } = useStore.getState();
    if (hovered === name) hover(null);
  }, []);

  useFrame((_, dt) => {
    const moving = sim.get(id);
    const train = onShow.current;
    // one that has become another just now is so in the next picture, and until then it stays where it was
    if (!moving || !train || moving.fresh) return;
    const { at, v, a, come } = moving;
    const { spec: made, type, units, model, ride, exhaust } = train;
    const { topo, shunting: taut } = useStore.getState();
    const carried = turning.has(at.route[0].piece);
    const aloft = carriedNow(useStore.getState(), id);
    if (train.still === at && train.topo === topo && train.aloft === aloft && train.taut === taut && !v && !carried) return;
    const { top, pull, brake } = powerOf(made);
    Object.assign(train, { topo, aloft, taut });
    const jostling = ride.couple(v, dt, taut);
    const there = onItsBridge(carPoses(topo, at, units, type.gap, ride.closed), at.route[0].piece, topo);
    const poses = aloft === STILL ? there : carriedWith(there, aloft);
    const rocking = ride.rock(poses, v / top, a / brake, come / top, dt);
    model.place(poses, come, ride);
    exhaust.step({ travelled: come, speed: v, effort: (a * Math.sign(v)) / pull }, dt);
    running.set(id, { spec: made, units, poses, leans: ride.leans, travelled: come, axles: model.axles, beat: model.beat });
    if (jostling || rocking) invalidate();
    train.still = v || a || carried || jostling || rocking ? undefined : at;
  }, -2);

  const handle = useMemo(() => new Handle(id), [id]);
  const handlers = useMemo(() => {
    const { hover, clickTrain } = useStore.getState();
    return {
      onPointerMove: (e: ThreeEvent<PointerEvent>) => {
        if (!canTake(id)) return;
        e.stopPropagation();
        hover(name);
      },
      onPointerOut: () => {
        if (useStore.getState().hovered === name) hover(null);
      },
      // it is in front of the track that it stands on
      onPointerDown: (e: ThreeEvent<PointerEvent>) => {
        if (!canPick(useStore.getState())) return;
        e.stopPropagation();
        presses.tell(null, e);
      },
      onClick: (e: ThreeEvent<MouseEvent>) => {
        if (e.delta > CLICK_SLOP || !canTake(id)) return;
        e.stopPropagation();
        clickTrain(id);
        hover(null);
      },
    };
  }, [id]);

  return (
    <>
      <primitive object={holder} name={name} />
      <primitive object={handle} {...handlers} />
    </>
  );
}

/** All the trains on the table. This also drives them, a little in every frame, before anything that follows them. */
export function Trains() {
  const trains = useStore((s) => s.trains);
  const invalidate = useThree((s) => s.invalidate);
  const smoke = useMemo(() => new Smoke(), []);
  useEffect(() => () => smoke.dispose(), [smoke]);

  useFrame((_, dt) => {
    const smoking = smoke.step(dt);
    try {
      if (runSim(dt) || smoking) invalidate();
    } catch {
      // the track under a train is not what the train remembers: take it off rather than crash
      const { trains: all, topo, removeTrain } = useStore.getState();
      const lost = all.filter(({ id }) => !trainFits(topo, sim.get(id)!.at));
      for (const { id } of lost.length ? lost : all) removeTrain(id);
    }
  }, -3);

  return (
    <>
      {trains.map((train) => (
        <TrainView key={train.id} train={train} smoke={smoke} />
      ))}
      <primitive object={smoke.group} />
    </>
  );
}
