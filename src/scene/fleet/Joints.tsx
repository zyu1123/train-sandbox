import { type ThreeEvent, useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { type Train, rowOf } from '../../app/fleet';
import { canShunt, cutName, isStill, jointName, jointsHere } from '../../app/shunting';
import { type State, useStore } from '../../app/store';
import { sizesOf } from '../../data/trains/row';
import { grainAt } from '../camera/framing';
import { CLICK_SLOP } from '../crowds';
import { MAT, TRACK } from '../drawing/look';
import { KNOB, disc, inwards, twoWays } from '../knobs';
import { presses } from '../presses';
import { type Running, running } from './running';
import { endOf } from './trainModel';

/**
 * While trains are taken apart and coupled, every joint of those that stand
 * has a dot on it, and the one that the mouse is at becomes a knob: a click
 * parts the train there. Two ends that stand near enough to be coupled have
 * such a knob as well.
 */

/** In pixels: how large a dot is and the line of ink round it, how near to one the mouse has to be, and how near to each other two of them are drawn. */
const [DOT, INK, GRASP, APART] = [4.2, 1.5, 15, 13];
/** The knobs are a little smaller than those of the table. */
const SIZE = 0.82;
/** So high above the rails they are: half way up the cars. */
const HALF_WAY = 13;

interface Mark {
  name: string;
  at: THREE.Vector3;
  /** Which way the train goes there, in the scene. */
  way: THREE.Vector3;
  isCut: boolean;
  act(): void;
  /** How many millimetres a pixel is there, and whether there is room for it beside the others. */
  grain: number;
  isShown: boolean;
}

/** The middle between two spots on the line of a train. */
function between(name: string, isCut: boolean, [front, rear]: readonly { x: number; y: number; z: number }[], act: () => void): Mark {
  const [a, b] = [front, rear].map(({ x, y, z }) => new THREE.Vector3(x, z + TRACK.railTop + HALF_WAY, -y));
  return { name, isCut, act, at: a.clone().add(b).divideScalar(2), way: a.sub(b), grain: 1, isShown: true };
}

const endsOf = ({ poses, units }: Running, i: number) => ({ front: endOf(poses[i], units[i].length / 2), rear: endOf(poses[i], -units[i].length / 2) });

/** One for every joint of a train. */
function cutsIn({ id, spec }: Train, its: Running): Mark[] {
  const sizes = sizesOf(rowOf(spec));
  let behind = 0;
  return sizes.slice(0, -1).map((size, i) => {
    behind += size;
    return between(cutName(id, i + 1), true, [endsOf(its, behind - 1).rear, endsOf(its, behind).front], () => useStore.getState().uncouple(id, i + 1));
  });
}

/** All the marks that there are now. */
function marksOn(s: State): Mark[] {
  const marks = s.trains.flatMap((train) => {
    const its = running.get(train.id);
    return its && its.spec === train.spec && canShunt(train) && isStill(train) ? cutsIn(train, its) : [];
  });
  for (const joint of jointsHere(s)) {
    const { id, end, partner } = joint;
    const [own, other] = [running.get(id), running.get(partner.id)];
    if (!own || !other) continue;
    const spotAt = (its: Running, which: 1 | -1) => (which > 0 ? endsOf(its, 0).front : endsOf(its, its.poses.length - 1).rear);
    marks.push(between(jointName(joint), false, [spotAt(own, end), spotAt(other, partner.end)], () => useStore.getState().coupleUp(id, end, partner.id, partner.end)));
  }
  return marks;
}

const [UP, FLAT] = [new THREE.Vector3(0, 0, 1), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)];
const [way, turn, matrix, size] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Matrix4(), new THREE.Vector3()];

/** Everything that is drawn of them, and what the mouse finds of them. */
class Marks extends THREE.Group {
  private marks: readonly Mark[] = [];
  /** The dots, and what their lines are a part of, which is there as often and in the same places. */
  private dots: [THREE.InstancedMesh, THREE.InstancedMesh] | null = null;
  private readonly knobs: { knob: THREE.Group; arrows: THREE.Mesh }[] = [];

  show(marks: readonly Mark[]): void {
    this.marks = marks;
    const room = this.dots?.[0].instanceMatrix.count ?? 0;
    if (room >= marks.length) return;
    this.dispose();
    const [lines, dots] = [new THREE.InstancedMesh(disc(DOT + INK), MAT.knobMarkAbove, 2 * marks.length), new THREE.InstancedMesh(disc(DOT), MAT.knobAbove, 2 * marks.length)];
    dots.instanceMatrix = lines.instanceMatrix;
    [lines, dots].forEach((mesh, i) => Object.assign(mesh, { frustumCulled: false, renderOrder: 3 + i, raycast: () => undefined }));
    this.dots = [lines, dots];
    this.add(lines, dots);
  }

  /** The one whose name that is. */
  find(name: string | null): Mark | undefined {
    return this.marks.find((mark) => mark.name === name);
  }

  private knobAt(i: number): (typeof this.knobs)[number] {
    if (!this.knobs[i]) {
      const knob = new THREE.Group();
      const arrows = new THREE.Mesh(twoWays(), MAT.knobMarkAbove);
      const parts = [new THREE.Mesh(disc(KNOB + INK / SIZE), MAT.knobMarkAbove), new THREE.Mesh(disc(), MAT.knobAbove), arrows];
      parts.forEach((part, k) => Object.assign(part, { renderOrder: 5 + k, raycast: () => undefined }));
      this.knobs[i] = { knob: knob.add(...parts), arrows };
      this.add(knob);
    }
    return this.knobs[i];
  }

  /** All of them face the camera, as large as ever, and there are only as many dots as can be told from each other. */
  face(camera: THREE.PerspectiveCamera, height: number, hovered: string | null): void {
    let [dots, knobs] = [0, 0];
    let last: THREE.Vector3 | null = null;
    for (const mark of this.marks) {
      const { name, at, isCut } = mark;
      mark.grain = grainAt(camera, at, height);
      const isKnob = !isCut || name === hovered;
      mark.isShown = isKnob || !last || last.distanceTo(at) > APART * mark.grain;
      if (!mark.isShown) continue;
      last = at;
      // along the track, as that runs in the picture
      way.copy(mark.way).applyQuaternion(turn.copy(camera.quaternion).invert());
      turn.setFromAxisAngle(UP, Math.atan2(way.y, way.x)).premultiply(camera.quaternion).multiply(FLAT);
      if (!isKnob) {
        this.dots![0].setMatrixAt(dots++, matrix.compose(at, turn, size.setScalar(mark.grain)));
        continue;
      }
      const { knob, arrows } = this.knobAt(knobs++);
      arrows.geometry = isCut ? twoWays() : inwards();
      knob.position.copy(at);
      knob.quaternion.copy(turn);
      knob.scale.setScalar(SIZE * mark.grain * (name === hovered && !isCut ? 1.12 : 1));
    }
    for (const mesh of this.dots ?? []) mesh.count = dots;
    if (this.dots) this.dots[0].instanceMatrix.needsUpdate = true;
    this.knobs.forEach(({ knob }, i) => (knob.visible = i < knobs));
  }

  /** The nearest one to the mouse, in front of everything else there is. */
  override raycast({ ray }: THREE.Raycaster, hits: THREE.Intersection[]): void {
    let best: { mark: Mark; off: number } | null = null;
    for (const mark of this.marks) {
      const off = ray.distanceToPoint(mark.at) / mark.grain;
      if (off < (mark.isCut ? GRASP : KNOB * SIZE + 3) && off < (best?.off ?? Infinity)) best = { mark, off };
    }
    if (best) hits.push({ distance: 0, point: best.mark.at, object: this, instanceId: this.marks.indexOf(best.mark) });
  }

  at(e: ThreeEvent<MouseEvent>): Mark | undefined {
    return this.marks[e.instanceId ?? -1];
  }

  dispose(): void {
    for (const mesh of this.dots ?? []) mesh.removeFromParent().dispose();
    this.dots = null;
  }
}

function Shown() {
  const marks = useMemo(() => new Marks(), []);
  useEffect(
    () => () => {
      marks.dispose();
      const { hovered, hover } = useStore.getState();
      if (marks.find(hovered)) hover(null);
    },
    [marks],
  );

  /** What the marks have been made after: they are made again if any of that has changed. */
  const made = useMemo(() => ({ after: [] as unknown[] }), []);
  // once the trains and the camera are where they will be drawn
  useFrame(({ camera, size: { height } }) => {
    const s = useStore.getState();
    const after = [s.topo, s.switches, s.trains, ...s.trains.flatMap((train) => [isStill(train), isStill(train) && running.get(train.id)])];
    if (after.length !== made.after.length || after.some((one, i) => one !== made.after[i])) {
      made.after = after;
      marks.show(marksOn(s));
      if (/^(cut|joint):/.test(s.hovered ?? '') && !marks.find(s.hovered)) s.hover(null);
    }
    camera.updateMatrixWorld();
    marks.face(camera as THREE.PerspectiveCamera, height, useStore.getState().hovered);
  });

  const handlers = useMemo(() => {
    const { hover } = useStore.getState();
    return {
      onPointerMove: (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        hover(marks.at(e)?.name ?? null);
      },
      onPointerOut: () => {
        if (marks.find(useStore.getState().hovered)) hover(null);
      },
      onPointerDown: (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        presses.tell(null, e);
      },
      onClick: (e: ThreeEvent<MouseEvent>) => {
        if (e.delta > CLICK_SLOP) return;
        e.stopPropagation();
        marks.at(e)?.act();
      },
    };
  }, [marks]);

  return <primitive object={marks} {...handlers} />;
}

export function Joints() {
  // somebody who puts a train down clicks on the track for that, and a driver sees nothing of all this
  const isShown = useStore((s) => s.shunting && s.mode === 'run' && !s.placingTrain && !s.admiring && s.seat !== 'cab');
  return isShown ? <Shown /> : null;
}
