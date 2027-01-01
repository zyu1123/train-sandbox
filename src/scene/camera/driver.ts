import * as THREE from 'three';
import { sim } from '../../app/fleet';
import { chosenTrain, useStore } from '../../app/store';
import { clamp, normAngle } from '../../core/math';
import { isEngine } from '../../data/trains';
import { TRACK } from '../drawing/look';
import { running } from '../fleet/running';
import { Gaze, ROUND } from './gaze';
import { type Course, TURN } from './steering';

/** What a driver sees through the front window. */
export const WINDOW = { fov: 50, near: 2 };
/** Height of a driver's eyes above the rails. */
const EYES = 17;
/** How far ahead of the train the driver looks, and how far down over that distance. */
const AHEAD = 400;
const DOWN = Math.atan(34 / AHEAD);
/** Seconds in which the driver's look follows a turn, more or less. */
const GLANCE = 0.14;
/** The eyes are so far ahead of the train, which would be in its own picture otherwise, and a little further while they look out at the side. */
const [CLEAR, FORTH] = [2, 3];
/** Whoever looks back along the train has their head so far out beyond the side of it. */
const OUT = 1.8;
/** Radians in a second that the head goes up or down for as long as a key is held. */
const NOD = 0.6;

/** The front of the chosen train as it is going, or as it is about to. */
interface Front {
  /** The middle of it, as high as the driver's eyes. */
  at: THREE.Vector3;
  facing: number;
  /** How far the first bogie has turned to the left already: it turns into a curve before the body does. */
  turning: number;
  /** How far it leans to the right. */
  lean: number;
  /** Half its width. */
  half: number;
  /** Whether that is the other end of the train. */
  back: boolean;
}

function frontOfTrain(): Front | null {
  const own = chosenTrain(useStore.getState());
  const train = own && running.get(own.id);
  // it may still be in the making, right after another layout has been put up
  if (!train) return null;
  const { units, poses, leans } = train;
  const last = units.length - 1;
  // going backwards, a train with a cab at its other end is driven from there
  const back = (sim.get(own.id)?.v || own.direction) < 0 && (!!units[last].turned || isEngine(units[last].model));
  const car = back ? last : 0;
  const { body, bogies } = poses[car];
  const about = back ? Math.PI : 0;
  const facing = body.h + about;
  const { length, width } = units[car];
  return {
    at: new THREE.Vector3(body.x + (Math.cos(facing) * length) / 2, body.z + TRACK.railTop + EYES, -body.y - (Math.sin(facing) * length) / 2),
    facing,
    turning: normAngle((back ? bogies[1] : bogies[0]).h + about - facing),
    lean: back ? -leans[car] : leans[car],
    half: width / 2,
    back,
  };
}

/** Whoever sits at the front of the chosen train, and looks where it goes or wherever else they like. */
export class Driver {
  private readonly gaze = new Gaze();
  /** Which way they faced in the last picture, whatever they looked at, and whether that was at the other end of the train. */
  private last: { heading: number; back: boolean } | null = null;

  /** They sit down, and look straight ahead. Returns what has them get up again. */
  sit(page: HTMLElement, moved: () => void): () => void {
    this.last = null;
    return this.gaze.listen(page, moved);
  }

  /** Shows what they see after `dt` seconds more, with somebody holding the keys for that `course` or none of them. Returns whether the picture goes on changing even if the train stands. */
  look(camera: THREE.PerspectiveCamera, target: THREE.Vector3, course: Course | null, dt: number): boolean {
    const front = frontOfTrain();
    if (!front) return false;
    const { at, facing, turning, lean, half, back } = front;
    const { gaze, last } = this;
    if (course) gaze.turn(clamp(course.aside + course.round, -1, 1) * TURN * dt, course.ahead * NOD * dt);
    // at the other end of the train they look out on the same side of the table as before
    if (last && last.back !== back) gaze.mirror();
    const isTurning = gaze.step(dt, !!course);
    const { right, up } = gaze.now;

    // the driver looks where the track goes, but out at the side everything goes by as the train turns
    const wanted = facing + 1.4 * turning * Math.max(Math.cos(right), 0);
    const off = last && last.back === back ? normAngle(last.heading - wanted) : 0;
    // a train that is turned round is seen from there at once
    const rest = Math.abs(off) > 1.5 ? 0 : off * Math.exp(-dt / GLANCE);
    const heading = wanted + rest;
    this.last = { heading, back };

    const on = CLEAR + FORTH * Math.abs(Math.sin(right));
    const aside = (Math.sign(right) * (half + OUT) * (1 - Math.cos(right))) / (1 - Math.cos(ROUND));
    const [cos, sin] = [Math.cos(facing), Math.sin(facing)];
    camera.position.set(at.x + cos * on + sin * aside, at.y, at.z - sin * on + cos * aside);
    const [way, tilt] = [heading - right, up - DOWN - 0.5 * lean * Math.sin(right)];
    target.set(Math.cos(way), Math.tan(tilt), -Math.sin(way)).multiplyScalar(AHEAD).add(camera.position);
    if (camera.fov !== WINDOW.fov) Object.assign(camera, WINDOW).updateProjectionMatrix();
    camera.lookAt(target);
    camera.rotateZ(-0.5 * lean * Math.cos(right));
    // a key that has been let go is heard of in the pictures after that
    return !!course || isTurning || Math.abs(rest) > 1e-3;
  }
}
